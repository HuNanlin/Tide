// The house has its own centimetre-scale detail but shares the world's metre grid.
// Static surfaces are baked by material *inside* each moving or pickable group.
export function createHouse(T, scene, register) {
  const root = new T.Group();
  root.name = '木屋与露台';
  scene.add(root);
  const PI = Math.PI, TAU = PI * 2, {sin,cos,pow} = Math;
  let seed = 5678339;
  const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const one = a => a[Math.floor(rand()*a.length)];
  const V = (x,y,z)=>new T.Vector3(x,y,z);
  const sat = x=>Math.min(1,Math.max(0,x));
  const doorway = [-1.05,1.05], colliders = [];
  function obstacle(x,z,w,d){ colliders.push([x-w/2,x+w/2,z-d/2,z+d/2]); }
  const groups = new Map(), picks=[];
  function group(x=0,y=0,z=0,key='',parent=root){
    const g = new T.Group();
    parent.add(g); g.position.set(x,y,z);
    g.name=key||'furnishing'; groups.set(g,new Map());
    if(key)picks.push([g,key]);
    return g;
  }
  function texture(w,h,paint,repeat=false){
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const a=new T.CanvasTexture(c);a.colorSpace=T.SRGBColorSpace;a.anisotropy=4;
    if(repeat)a.wrapS=a.wrapT=T.RepeatWrapping;
    return a;
  }
  const material = (props={})=>new T.MeshStandardMaterial({roughness:.83,vertexColors:true,...props});
  const matte=material(), brass=material({metalness:.34,roughness:.39});
  const clay=material({roughness:.29});
  const silk=material({side:T.DoubleSide});
  const glow=material({emissive:0xffad54,emissiveIntensity:.1});
  // Local coordinates stay attached to the sash when the window swings out.
  // The pane reflects the two real light fixtures without a screen-copy pass.
  const clear=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    uniforms:{uTime:{value:0},uRain:{value:0},uNight:{value:0},uLamp:{value:0},uLow:{value:0}},
    vertexShader:`
      varying vec2 vGlass;
      varying vec3 vPos,vPlane;
      void main(){
        vGlass=uv;
        vPos=(modelMatrix*vec4(position,1.)).xyz;
        vPlane=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      }
    `,
    fragmentShader:`
      varying vec2 vGlass;
      varying vec3 vPos,vPlane;
      uniform float uTime,uRain,uNight,uLamp,uLow;
      vec3 hash(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yxz+33.33);
        return fract((a.xxy+a.yzz)*a.zyx);
      }
      // xy is the lens normal, z a coverage mask, w is the runoff film.
      vec4 beads(vec2 uv,float cells) {
        vec2 p=uv*cells;
        vec3 n=hash(floor(p));
        vec2 q=(fract(p)-.5-(n.xy-.5)*.67)/(.021+.118*n.z*n.z);
        q.y*=.94+.08*q.y/(1.+abs(q.y));
        float len=length(q);
        return vec4(q,1.-smoothstep(.64,1.11,len),0.);
      }
      vec4 rivulet(vec2 p) {
        float track=floor(p.x*14.);
        vec3 rnd=hash(vec2(track,1.));
        float phase=uTime*(.09+.16*rnd.y)+rnd.x*4.;
        float slip=phase+.096*sin(phase*6.283)+.021*sin(phase*12.566);
        vec2 uv=vec2(p.x*14.,p.y*(1.13+.79*rnd.z)+slip);
        vec3 n=hash(floor(uv));
        float y=fract(uv.y)-.2;
        float x=fract(uv.x)-.5-.41*(n.x-.5)
            -.042*sin(p.y*33.+n.y*22.)-.017*sin(p.y*113.);
        float width=.036+.071*n.z;
        vec2 q=vec2(x,y*6.)/width;
        float head=1.-smoothstep(.8,1.1,length(q));
        float tail=(1.-smoothstep(.02,.26+.46*rnd.z,y))*smoothstep(-.014,.008,y);
        float trackWidth=(1.-smoothstep(.34,1.,abs(x)/width))*tail;
        float film=.34*trackWidth;
        float remnant=trackWidth*smoothstep(.71,.97,sin(p.y*387.+rnd.x*61.));
        return vec4(q,head,film+.6*remnant)*vec4(1.,1.,vec2(smoothstep(.06,.21,n.y)));
      }
      void main(){
        vec3 D=vPos-cameraPosition,N=normalize(vPlane),I=normalize(D);
        vec3 R=reflect(I,N);
        float edge=pow(1.-abs(dot(I,N)),3.);
        float wet=uRain*(1.-smoothstep(3.,10.,length(D)));
        float glint=0.,mask=0.,film=0.;
        if(wet>.01){
          vec4 lens=beads(vGlass,24.);
          if(uLow<.5&&dot(D,D)<12.25){
            vec4 pin=beads(vGlass+1.37,52.);
            pin.z*=.57;
            if(pin.z>lens.z)lens=pin;
          }
          vec4 drip=rivulet(vGlass);
          if(drip.z>lens.z)lens=drip;
          mask=lens.z*wet;
          film=drip.w*wet;
          vec2 q=clamp(lens.xy,vec2(-1.),vec2(1.));
          glint=1.7*exp(-12.*dot(q-vec2(-.32,.42),q-vec2(-.32,.42)))+
              .63*smoothstep(.31,.86,-q.y);
          R=normalize(R+vec3(q.x,q.y,.0)*mask*.43);
        }
        vec3 lamp=normalize(vec3(4.423,3.364,12.473)-vPos);
        vec3 pendant=normalize(vec3(0.,4.47,14.43)-vPos);
        vec3 a=(R-lamp)*vec3(1.,1.2,1.),b=R-pendant;
        float spec=uLamp*(.57*exp(-63.*dot(a,a))+.22*exp(-8.*dot(a,a)))
            +.24*uLamp*exp(-104.*dot(b,b))*(.16+uNight);
        vec3 rgb=mix(vec3(.24,.44,.53),vec3(.035,.078,.122),uNight);
        float glare=.033+.21*edge+.056*uRain;
        vec3 highlights=vec3(1.,.58,.27)*spec+rgb*glare;
        highlights+=vec3(.6,.76,.87)*film*.38+mix(vec3(.012,.019,.024),vec3(1.,1.13,1.21),glint)*.72*mask;
        float alpha=min(.94,glare+spec*.68+mask*.66+film*.39);
        gl_FragColor=vec4(highlights/alpha,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const tint=(hex,k=.05)=>new T.Color(hex).multiplyScalar(1+(rand()-.5)*2*k);
  // Grain at two scales, with localized growth-ring perturbations around knots.
  const timberMap=texture(768,256,(ctx,w,h)=>{
    const p=ctx.createImageData(w,h), d=p.data, knots=[[.2,.32],[.69,.76],[.86,.21]];
    const rough=Array.from({length:512},()=>rand()-.5);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/w,y=j/h;
      let v=y+.009*sin(x*TAU+y*10)+.0044*sin(x*TAU*3-y*11)+.001*sin(x*TAU*9+y*52);
      let k=0;
      for(const [a,b] of knots){
        const u=(x-a)*4.8,dy=y-b,r=1+140*(u*u+dy*dy);
        v+=dy*1.12/r;
        if(r<4)k+=Math.max(0,(4-r)/3)*(70/(1+60*(r-1))+6*cos(r*43));
      }
      const rings=sin(v*TAU*24+1.7*sin(v*TAU*3)+sin(x*TAU)*.64);
      const dark=pow(Math.max(0,rings),7)*14;
      const density=15*rough[Math.floor(v*416+512)&511]+sin(v*TAU*62)*3;
      const shade=233+sin(v*TAU*6)*4+sin(v*TAU*91)*4+sin((x+v*2)*TAU)*3+13*(rand()-.5)-dark+density-k;
      const idx=(j*w+i)*4; d[idx]=shade+2;d[idx+1]=shade;d[idx+2]=shade-1;d[idx+3]=255;
    }
    ctx.putImageData(p,0,0);
  },true);
  const wood=material({map:timberMap,roughness:.73,bumpMap:timberMap,bumpScale:.004});
  const linen=material({map:texture(96,96,(ctx,w,h)=>{
    const p=ctx.createImageData(w,h),d=p.data;
    for(let i=0;i<w*h;i++){let v=220+rand()*25+((i%3)===0?8:-4)+(Math.floor(i/w)%3===0?8:-4);
      d.set([v,v,v,255],i*4);
    }
    ctx.putImageData(p,0,0);
  },true),side:T.DoubleSide});
  const shadeMap=texture(128,128,c=>{
    let gr=c.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'#ffffff');gr.addColorStop(.44,'#ffffffad');gr.addColorStop(.74,'#ffffff34');gr.addColorStop(1,'#ffffff00');
    c.fillStyle=gr;c.fillRect(0,0,128,128);
  });
  const ao=new T.MeshBasicMaterial({map:shadeMap,vertexColors:true,transparent:true,opacity:.57,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1});
  function mesh(g,geometry,m,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,uvMode=''){
    const byMat=groups.get(g);
    if(!byMat.has(m))byMat.set(m,{p:[],n:[],uv:[],rgb:[],idx:[]});
    const a=byMat.get(m),off=a.p.length/3;
    const {position:p,normal:n,uv,color:colors}=geometry.attributes;
    const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    const v=V(0,0,0), color=new T.Color(c);
    const u0=rand(), v0=rand();
    for(let i=0;i<p.count;i++){
      const px=p.getX(i)*sx,py=p.getY(i)*sy,pz=p.getZ(i)*sz;
      v.set(px,py,pz).applyQuaternion(q);
      a.p.push(v.x+x,v.y+y,v.z+z);
      v.set(n.getX(i)/sx,n.getY(i)/sy,n.getZ(i)/sz).normalize().applyQuaternion(q);
      a.n.push(v.x,v.y,v.z);
      if(uvMode==='boards'){
        if(sx>=sy&&sx>=sz)a.uv.push(px*.6+u0,(pz+py)*2+v0);
        else if(sy>=sz)a.uv.push(py*.55+u0,(px+pz)*2+v0);
        else a.uv.push(pz*.55+u0,(px+py)*2+v0);
      }else if(m===clear)a.uv.push(px+u0*11,py+v0*8);
      else if(uvMode==='top')a.uv.push(px*.74+.5,pz*2+.5);
      else if(m===linen)a.uv.push((px+pz)*4+u0,(py+pz)*4+v0);
      else a.uv.push(uv?uv.getX(i):0,uv?uv.getY(i):0);
      if(colors)a.rgb.push(colors.getX(i)*color.r,colors.getY(i)*color.g,colors.getZ(i)*color.b);
      else a.rgb.push(color.r,color.g,color.b);
    }
    if(geometry.index) for(const f of geometry.index.array)a.idx.push(f+off);
    else for(let i=0;i<p.count;i++)a.idx.push(off+i);
  }
  function bake(){
    for(const [g,mats] of groups){
      for(const [mat,a] of mats){
        const b=new T.BufferGeometry();
        for(const [k,arr,n] of [['position',a.p,3],['normal',a.n,3],['uv',a.uv,2],['color',a.rgb,3]])b.setAttribute(k,new T.Float32BufferAttribute(arr,n));
        b.setIndex(a.idx);b.computeBoundingSphere();
        const o=new T.Mesh(b,mat);
        o.castShadow=!mat.transparent && mat!==glow;o.receiveShadow=!mat.transparent;
        if(mat===clear)o.renderOrder=3; // Through the glass the sea draws first.
        if(mat===ao){o.renderOrder=1;o.raycast=()=>{};}
        g.add(o);
      }
    }
    groups.clear();
    for(const [g,key] of picks)register(g,key);
  }
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8),flat=new T.PlaneGeometry(1,1);
  const box=(g,x,y,z,w,h,d,c,m=wood,rx=0,ry=0,rz=0)=>mesh(g,cube,m,c,x,y,z,w,h,d,rx,ry,rz,m===wood?'boards':'');
  const oval=(g,x,y,z,w,h,d,c,m=matte,rx=0,ry=0,rz=0)=>mesh(g,ball,m,c,x,y,z,w,h,d,rx,ry,rz);
  const cyl=(g,x,y,z,rt,rb,h,c,m=matte,seg=20,rx=0,rz=0)=>mesh(g,new T.CylinderGeometry(rt,rb,h,seg),m,c,x,y,z,1,1,1,rx,0,rz,m===wood?'top':'');
  const ring=(g,x,y,z,r,th,c,m=matte,rx=PI/2)=>mesh(g,new T.TorusGeometry(r,th,6,40),m,c,x,y,z,1,1,1,rx);
  const shadow=(g,x,y,z,w,d)=>mesh(g,flat,ao,0x26130b,x,y,z,w,d,1,-PI/2);
  const rod=(g,pts,r,c,m=matte)=>mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),Math.max(6,pts.length*3),r,7,false),m,c,0,0,0);
  const page=(g,x,y,z,w,h,map,ry=0)=>mesh(g,flat,material({map}),0xffffff,x,y,z,w,h,1,-PI/2,ry);
  const teak=0xb68557, dark=0x684327,edge=0x714627, gold=0xdcad67, cream=0xfff0d7;
  const teaGreen=0x306b68;
  const facade=group(), decking=group(), room=group();
  // Low chamfered slats and recessed fasteners catch the light at grazing angles.
  function slat(g,x,y,z,w,h,d,c){
    const b=.006,shape=new T.Shape();
    shape.moveTo(-h*.5,-d*.5); shape.lineTo(h*.5-b,-d*.5);shape.lineTo(h*.5,-d*.5+b);shape.lineTo(h*.5,d*.5-b);shape.lineTo(h*.5-b,d*.5);shape.lineTo(-h*.5,d*.5);shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false,steps:1});
    geo.translate(0,0,-w*.5);geo.rotateZ(PI/2);geo.rotateY(PI/2);
    mesh(g,geo,wood,c,x,y,z,1,1,1,0,0,0,'boards');
  }
  box(decking,.25,1.965,9.06,10.5,.10,4.92,0x443127);
  for(let i=0;i<24;i++){
    const z=6.6+(i+.5)*4.9/24;let divisions=[-5,-2.9+(i%3)*.88,1.4+(i%3)*.88,5.5];
    for(let j=1;j<divisions.length;j++){
      const lo=divisions[j-1],hi=divisions[j];
      slat(decking,(lo+hi)/2,2.0575,z,hi-lo-.004,.085,4.9/24-.005,tint(one([0xc59667,0xbb8859,0xb88b63,0xb77e51]),.08));
      for(let x of [lo+.044,hi-.044])for(let dz of [-.061,.061])cyl(decking,x,2.1,z+dz,.005,.005,.001,0x664730,matte,6);
    }
  }
  for(let i=0;i<7;i++){
    const y=1.15+.95*(i+1)/7,z=4.2+(i+.5)*2.4/7;
    box(decking,-.65,y-.08,z,3,.13,.323,0x8f6243);
    for(let side of [-1,1])slat(decking,-.65,y-.023,z+side*.086,3.03,.046,.169,tint(0xbd8c61));
  }
  for(let x of [-2.04,.74])box(decking,x,1.49,5.407,.14,.15,2.61,dark,wood,-Math.atan(.95/2.4));
  for(let z of [6.8,9.1,11.5,14.5,17.3]){
    box(facade,.25,1.86,z,10.5,.24,.19,edge);
    for(let x of [-4.88,-2.06,.76,3.05,5.36])box(facade,x,1.13,z,.21,1.41,.21,dark);
  }
  box(facade,.25,1.91,6.67,10.51,.21,.15,0x936139);
  for(let x of [-4.83,-1.88,4.97]){
    let z=7.35;
    box(facade,x,3.25,z,.19,2.35,.195,tint(0x955f36));
    box(facade,x,2.15,z,.221,.1,.223,0x45342b,brass);
    box(facade,x,4.29,z+.386,.12,.12,1.17,dark,wood,-PI/4);
    if(x!==4.97)box(facade,x-.32,4.02,z,.94,.103,.114,dark,wood,0,0,-.82);
    obstacle(x,z,.21,.21);
    shadow(decking,x,2.102,z,.68,.72);
  }
  // Rafters and shingled overhang. The front edge just clips the seated field of view.
  box(facade,.25,4.34,7.35,11.27,.19,.21,0x7a4426);
  box(facade,.25,4.33,6.35,11.45,.193,.156,0x765032);
  const pitch=.153;
  for(let i=0;i<29;i++){
    const z=6.34+(i+.5)*.187;
    box(facade,.25,4.50+(z-6.34)*pitch,z,11.58,.08,.189,tint(0xbd8b55,.095),wood,-pitch);
  }
  for(let x=-5.25;x<6.1;x+=.52)box(facade,x,4.833,9.04,.089,.16,5.69,edge,wood,-pitch);
  box(facade,.25,4.98,8.93,11.73,.105,5.71,0x393d3e,matte,-pitch);
  for(let x of [-5.57,6.07])box(facade,x,4.86,8.93,.174,.26,5.69,dark,wood,-pitch);
  box(facade,.25,4.494,6.115,11.75,.27,.1,0x714628);
  for(let x of [-4.9,5.4]){
    box(facade,x,2.94,9.34,.14,.125,4.2,teak);
    for(let z=7.45;z<11.5;z+=.62)box(facade,x,2.5,z,.07,.83,.067,teak);
    obstacle(x,9.35,.11,4.2);
  }

  // Ceramic turned on a wheel. Thin raised throwing lines, speckling and a warmer bare foot.
  function lathe(g,x,y,z,profile,color,m=clay,steps=48,speckle=false){
    const b=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),steps);
    const colors=[];
    for(let i=0;i<b.attributes.position.count;i++){
      const j=i%profile.length,k=(profile[j][2]||1)*(speckle?(.945+.075*rand()):1);
      colors.push(k,k,k);
    }
    b.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    mesh(g,b,m,color,x,y,z);
  }
  const table=group(.96,2.72,7.85);
  obstacle(.96,7.85,1.14,1.14);
  shadow(table,0,-.618,0,1.69,1.63);
  for(let i=0;i<4;i++){
    const a=i*PI/2+.74,x=.38*cos(a),z=.38*sin(a);
    cyl(table,x,-.34,z,.043,.031,.56,dark,wood,12);
    shadow(table,x,-.617,z,.23,.23);
  }
  cyl(table,0,-.088,0,.538,.49,.11,dark,wood,64);
  cyl(table,0,-.036,0,.625,.613,.064,0xac743e,wood,96);
  cyl(table,0,-.0035,0,.62,.625,.007,0xd4a16b,wood,96);
  ring(table,0,-.007,0,.621,.005,0xaf7844,wood);
  ring(table,0,.0001,0,.579,.0014,0x8e6139);
  for(let z of [-.36,-.18,.025,.225,.426]){
    const w=2*Math.sqrt(.615*.615-z*z);
    box(table,0,.0001,z,w,.00029,.0014,0x81572f,matte);
  }
  // Woven rush tray, teapot, tea bowl and a hollow bamboo handle.
  const tea=group(0,0,0,'tea',table);
  shadow(tea,.045,.001,.218,.94,.81);
  cyl(tea,.045,.007,.218,.365,.36,.012,0xb68956,wood,64);
  for(let i=0;i<33;i++){
    mesh(tea,new T.TorusGeometry(.031+i*.0101,.0034,4,16+i),matte,tint(0xe6b976,.15),.045,.013,.218,1,1,1,PI/2);
  }
  const pot=group(.168,.017,.318,'',tea);
  const foot=0xab7949;
  shadow(tea,.168,.017,.318,.46,.407);
  cyl(pot,0,.009,0,.094,.088,.018,foot,clay,40);
  lathe(pot,0,0,0,[[.058,.01,.6],[.091,.013,.73],[.117,.029,.8],[.135,.052],[.144,.078],[.146,.098],[.141,.122],[.131,.141],[.11,.159],[.084,.174],[.08,.185,.82],[.068,.185]],teaGreen,clay,64,true);
  for(let i=0;i<5;i++)ring(pot,0,.068+i*.004,0,.142+i*.0008,.00095,0x417370,clay);
  ring(pot,0,.18,0,.079,.0022,0xc69659,brass);
  lathe(pot,0,.185,0,[[.082,0],[.085,.004],[.079,.013],[.055,.021],[.015,.023],[0,.023]],0x3c7771,clay,48,true);
  cyl(pot,0,.216,0,.016,.011,.018,edge,wood,20);
  oval(pot,0,.227,0,.021,.01,.021,0x906135,wood);
  // Side spout follows a hand-built tapered spline and aims at the cup.
  const spout=group(0,0,0,'',pot);
  spout.rotation.y=.14;
  lathe(spout,-.095,.076,0,[[.043,0],[.046,.03],[.031,.081],[.021,.137],[.025,.161],[.021,.164],[.017,.159,.25],[.014,.128,.12]],teaGreen,clay,32,true);
  // Tilt only the spout, keeping local heights along its centreline.
  const spData=groups.get(spout).get(clay);
  for(let j=0;j<spData.p.length;j+=3){
    const x=spData.p[j]+.095, y=spData.p[j+1]-.076;
    const theta=.99-2.1*y;
    spData.p[j]=-.095+x*cos(theta)-y*.904;spData.p[j+1]=.076+x*sin(theta)+y*(.36+y*1.1);
    const nx=spData.n[j],ny=spData.n[j+1];
    spData.n[j]=nx*cos(theta)-ny*sin(theta);spData.n[j+1]=nx*sin(theta)+ny*cos(theta);
  }
  oval(spout,-.237,.154,0,.015,.009,.016,0x103a37,clay,0,0,.66);
  const handle=[[-.093,.142,-.081],[-.102,.204,-.102],[-.091,.295,-.091],[-.06,.345,-.06],[0,.369,0],[.06,.345,.06],[.091,.295,.091],[.102,.204,.102],[.093,.142,.081]];
  rod(pot,handle,.0105,0x664022,wood);
  rod(pot,handle.slice(2,7),.0132,0xd29f59,wood);
  const rope=new T.CatmullRomCurve3(handle.slice(2,7).map(pt=>V(...pt)));
  for(let j=0;j<22;j++){
    const pts=[];
    for(let k=0;k<=8;k++){
      const u=(j+k/8)/22,p=rope.getPoint(u),dr=rope.getTangent(u),side=V(.7071,0,-.7071),n=side.clone().cross(dr);
      p.addScaledVector(side,cos(k*TAU/8)*.0132).addScaledVector(n,sin(k*TAU/8)*.0132);
      pts.push(p.toArray());
    }
    rod(pot,pts,.0012,tint(0xa96c32,.15),matte);
  }
  for(let s of [-1,1])oval(pot,.096*s,.148,.096*s,.019,.018,.019,teaGreen,clay);
  const saucer=group(-.15,.018,.39,'cup',table);
  const cup=group(0,0,0,'',saucer);
  cup.scale.set(1.145,1.04,1.145);
  shadow(saucer,0,-.001,0,.31,.28);
  cyl(saucer,0,.006,0,.096,.092,.012,0x65442c,wood,48);
  ring(saucer,0,.012,0,.094,.003,0x956138,wood);
  lathe(cup,0,.012,0,[[.034,0],[.036,.006],[.04,.009],[.055,.028],[.059,.067],[.061,.096],[.062,.106],[.06,.11],[.056,.11],[.055,.104,.89],[.054,.064,.8],[.047,.028,.66],[.038,.018,.58],[0,.018,.55]],cream,clay,48,true);
  ring(cup,0,.121,0,.059,.0018,0x67432d,clay);
  ring(cup,0,.066,0,.0575,.0011,0x537675,clay);ring(cup,0,.071,0,.058,.0007,0x577579,clay);
  for(let i=0;i<9;i++){
    let a=i*TAU/9;
    oval(cup,.059*cos(a),.085,.059*sin(a),.004,.007,.0039,teaGreen,clay,0,-a,.38);
  }
  const brewed=group(0,.102,0,'',cup);
  cyl(brewed,0,0,0,.055,.053,.004,0xb47821,clay,48);
  ring(brewed,0,.002,0,.054,.0013,0xcd9f41,clay);
  const pourRibbon=group(-.15,.12,.39,'',tea);
  const jet=new T.Mesh(new T.CylinderGeometry(.0047,.0036,1,10),new T.MeshStandardMaterial({color:0xf3b754,transparent:true,opacity:.85,roughness:.21}));
  pourRibbon.add(jet);
  const tip=V(-.241,.16,0).applyEuler(spout.rotation), jetVector=V(0,0,0), axisUp=V(0,1,0);
  const steamMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:0},strength:{value:.55}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform float t;uniform float strength;void main(){float y=v.y;float a=0.;for(int i=0;i<3;i++){float f=float(i);float k=6.*y-t*1.65+f*2.;float x=(v.x-.5)-(.078+.11*y)*sin(k)-.15*y-.055*cos(13.*y+t+f*4.);a+=exp(-x*x/(.00095+.006*y))*(.46+.34*sin(10.*y-t*2.4+f*3.));}gl_FragColor=vec4(1.,.975,.92,strength*.24*a*smoothstep(.0,.08,y)*(1.-smoothstep(.16,.98,y)));}'
  });
  const steam=new T.Mesh(new T.PlaneGeometry(.25,.395),steamMat);
  steam.raycast=jet.raycast=()=>{};
  cup.add(steam);steam.position.set(0,.296,0);steam.rotation.y=-.44;
  const holder=group(-.41,.005,-.21,'incense',table);
  shadow(holder,0,.0005,0,.205,.203);
  lathe(holder,0,0,0,[[.034,.001],[.043,.007],[.076,.029],[.073,.037],[.069,.039],[.061,.033],[.037,.016],[0,.015]],0x526158,clay,36);
  ring(holder,0,.038,0,.071,.0019,gold,brass);
  cyl(holder,0,.023,0,.053,.042,.012,0xc9b49b,matte);
  oval(holder,0,.032,0,.021,.012,.021,0xb88d44,brass);
  const incense=group(0,.029,0,'',holder);
  incense.rotation.z=.18;
  cyl(incense,0,.12,0,.002,.00235,.222,0x8e4524,matte,9);
  cyl(incense,0,.229,0,.0021,.0021,.012,0xd2c3a1,matte,9);
  const ember=new T.Mesh(new T.SphereGeometry(.0048,9,6),new T.MeshBasicMaterial({color:0xff7439}));
  incense.add(ember);ember.position.y=.222;
  const wisp=new T.Mesh(new T.PlaneGeometry(.089,.35),steamMat.clone());
  wisp.raycast=()=>{};
  incense.add(wisp);wisp.position.set(.027,.396,0);wisp.rotation.set(0,-.34,-.18);wisp.material.uniforms.strength.value=1.1;
  // Strike a long match and touch the ember. The stick stays visible when cold.
  const match=group(0,0,0,'',table);
  const stick=new T.Mesh(new T.CylinderGeometry(.0035,.0035,1,8),new T.MeshStandardMaterial({color:0xdb9d53}));
  const flame=new T.Mesh(new T.SphereGeometry(1,10,6),new T.MeshBasicMaterial({color:0xffc161}));
  stick.raycast=flame.raycast=()=>{};
  match.add(stick,flame);
  match.visible=false;
  // A hand-drawn field journal with an indigo binding, deckled leaves and bookmark.
  const notes=group(-.062,.009,-.276,'book',table);
  notes.rotation.y=.16;
  shadow(notes,0,-.006,0,.815,.506);
  box(notes,0,.005,0,.474,.012,.303,0x354f50,linen);
  for(let s of [-1,1]){
    box(notes,s*.115,.022,0,.224,.024,.285,0xf5e3bd,matte,0,0,-.021*s);
    for(let j=0;j<3;j++)box(notes,s*.115,.018+j*.004,.1422,.222,.00035,.0015,0xb09569,matte);
  }
  const journal=texture(768,480,(c,w,h)=>{
    c.fillStyle='#fff3d8';c.fillRect(0,0,w,h);
    for(let i=0;i<2800;i++){c.fillStyle='rgba(80,51,17,.12)';c.fillRect(rand()*w,rand()*h,1+rand(),1);}
    // Painted islands fading into a pale wash of sea.
    c.save();c.beginPath();c.rect(38,64,303,182);c.clip();
    const grad=c.createLinearGradient(0,64,0,246);grad.addColorStop(0,'#9cbfca');grad.addColorStop(.55,'#fbdbad');grad.addColorStop(.56,'#6c9ea6');grad.addColorStop(1,'#80b8af');
    c.fillStyle=grad;c.fillRect(38,64,303,182);c.fillStyle='#fff0bd';c.beginPath();c.arc(249,128,22,0,TAU);c.fill();
    for(let n=0;n<3;n++){c.fillStyle=['#849992','#587970','#355653'][n];c.beginPath();c.moveTo(0,186+n*22);for(let x=0;x<370;x+=4)c.lineTo(x,115+37*n+15*sin(x*.031+2*n)+rand()*5+x*.19);c.fill()}
    for(let i=0;i<112;i++){c.fillStyle='rgba(255,232,179,.73)';c.fillRect(241+rand()*57-22,169+rand()*78,rand()*15,rand()*2)}
    c.restore();
    c.fillStyle='#464639';c.font='italic 24px Georgia, serif';c.fillText('Field notes',432,73);c.font='12px Georgia, serif';c.fillText('T H E    S H O R E',42,45);c.fillText('16:30',659,74);
    for(let s of [0,1]){
      for(let y=s?110:283;y<436;y+=23){
        const x0=s?434:39;let x=x0;
        while(x<x0+250){
          let len=15+rand()*66;
          c.strokeStyle='rgba(53,69,59,.85)';c.lineWidth=1.27;c.beginPath();c.moveTo(x,y);
          for(let a=0;a<len;a+=5)c.quadraticCurveTo(x+a+rand()*9,y-rand()*14,x+a+4,y+rand()*3);
          c.stroke();x+=len+7+rand()*14;
        }
      }
    }
    const g=c.createLinearGradient(337,0,432,0);g.addColorStop(0,'#7b502600');g.addColorStop(.5,'#795f3d66');g.addColorStop(1,'#7b502600');c.fillStyle=g;c.fillRect(337,0,95,h);
  });
  const leaves=new T.PlaneGeometry(.456,.285,48,4);
  leaves.rotateX(-PI/2);
  for(let i=0;i<leaves.attributes.position.count;i++){
    let x=Math.abs(leaves.attributes.position.getX(i));
    leaves.attributes.position.setY(i,.037+.008*sin(x*PI/.235)-.008*Math.exp(-x*124));
  }
  leaves.computeVertexNormals();
  mesh(notes,leaves,material({map:journal}),0xffffff,0,0,0);
  box(notes,.004,.034,.158,.013,.002,.073,0x99462c,linen);
  const card=group(.367,.009,-.107,'card',table);
  card.rotation.y=-.46;
  shadow(card,0,-.019,0,.38,.25);
  box(card,0,0,0,.244,.004,.17,cream,matte);
  const postcard=texture(456,306,(c,w,h)=>{
    c.fillStyle='#fdf3d2';c.fillRect(0,0,w,h);c.fillStyle='#7aadb5';c.fillRect(15,15,426,276);
    c.fillStyle='#eed8a4';c.beginPath();c.arc(300,104,49,0,TAU);c.fill();
    for(let i=0;i<3;i++){
      c.fillStyle=['#627e6b','#87a965','#c6bd61'][i];c.beginPath();c.moveTo(15,291);
      for(let x=15;x<442;x+=2)c.lineTo(x,150+i*44+29*sin(x*.013+i*1.9));c.lineTo(441,291);c.fill();
    }
    for(let i=0;i<900;i++) {c.fillStyle=one(['#fff4cd','#546937','#c8a344']);c.fillRect(16+rand()*423,219+rand()*67,2,rand()*6);}
    c.fillStyle='#f4e7c8';c.font='bold 23px Georgia, serif';c.fillText('Steppe',31,50);
  });
  page(card,0,.0021,0,.244,.17,postcard);


  // Furin. Thin transparent glass, a painted wave crest, brass bead and a washi sail.
  const chime=group(-1.18,4.166,7.38,'chime');
  cyl(facade,-1.18,4.225,7.38,.0025,.0025,.143,0x694728);
  const bellGlass=material({transparent:true,opacity:.24,side:T.DoubleSide,roughness:.13,depthWrite:false});
  rod(chime,[[0,0,0],[-.004,-.258,0],[0,-.46,0]],.0026,0x503f27);
  ring(chime,0,-.013,0,.021,.004,gold,brass,0);
  cyl(chime,0,-.333,0,.013,.023,.019,0xba803e,brass);
  lathe(chime,0,-.474,0,[[.087,0],[.095,.028],[.093,.067],[.079,.1],[.052,.122],[.022,.132],[.009,.134]],0x8bd6db,bellGlass,48);
  ring(chime,0,-.474,0,.087,.0032,0x70afb0,clay);
  for(let j=0;j<2;j++){
    const pts=[];
    for(let i=0;i<=36;i++){const a=i*TAU/36;pts.push([.094*cos(a),-.445+.008*sin(a*4+j*.65)+.0035*j,.094*sin(a)])}
    rod(chime,pts,.00155,j?0x28667b:0xe6f0df,clay);
  }
  rod(chime,[[-.085,-.43,.038],[-.076,-.404,.041],[-.059,-.383,.048],[-.037,-.364,.052]],.0026,0xfff9e9,glow);
  for(let j=0;j<8;j++){
    const a=j*TAU/8+.12;
    oval(chime,.091*cos(a),-.419+.013*cos(a*2),.091*sin(a),.006,.004,.006,j%2?0x468a95:0xf4ece0,clay);
  }
  const paper=group(0,-.431,0,'',chime);
  oval(paper,0,0,0,.019,.029,.019,0x6c5636,brass);
  cyl(paper,0,-.06,0,.0018,.0021,.121,0x744b2a);
  const strip=texture(120,560,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff0ce');g.addColorStop(.6,'#e9e7c5');g.addColorStop(1,'#65b4b7');c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<2000;i++){c.fillStyle='rgba(90,68,33,.14)';c.fillRect(rand()*w,rand()*h,rand()*2,rand()*4)}
    c.fillStyle='#264e5b';c.font='54px serif';c.textAlign='center';c.fillText('等',60,152);c.fillText('潮',60,227);
    c.fillStyle='#af4331';c.fillRect(40,268,37,37);c.fillStyle='#ffeccf';c.font='26px serif';c.fillText('海',58,296);
    for(let i=0;i<24;i++){c.beginPath();c.strokeStyle=i%2?'#fff8e5':'#408887';c.lineWidth=2.25;c.arc(28+i%4*45,466+Math.floor(i/4)*17,34,PI,TAU);c.stroke()}
  });
  mesh(paper,flat,material({side:T.DoubleSide,map:strip}),0xffffff,0,-.235,0,.061,.266,1,0,.39);
  ring(paper,.001,-.116,.003,.0046,.0018,dark,brass,0);
  // Casual seating. Both camera stations retain a clear view to the south.
  function chair(x,z,lean,key){
    const g=group(x,2.1,z,key);
    const w=lean?.82:.73, d=lean?1.30:.59,back=lean?.73:.26;
    shadow(g,0,.003,0,w*1.86,d*1.96);
    for(const s of [-1,1]){
      for(const t of [-1,1])box(g,s*w*.46,.183,t*d*.41,.056,.37,.056,dark);
      box(g,s*w*.47,.326,0,.07,.079,d+.066,teak);
      box(g,s*w*.48,.556,.082,.065,.048,.72,teak);
      box(g,s*w*.48,.43,-.222,.047,.237,.053,edge);
    }
    for(let i=0;i<8;i++)box(g,0,.323,d*((i+.5)/8-.5),w,.047,d/8-.005,teak);
    box(g,0,.395,0,w*.89,.094,d*.95,cream,linen);
    const rest=group(0,.476,d*.43,'',g);
    g.backrest=rest;
    box(rest,0,.244,.38*sin(back),w*.85,.83,.094,0x946037,wood,back);
    box(rest,0,.271,-.055+.38*sin(back),w*.80,.75,.096,0xf6e8c9,linen,back);
    for(const s of [-1,1])box(rest,s*w*.30,.291,-.106+.38*sin(back),.028,.745,.01,0x789893,linen,back);
    if(lean)oval(g,0,.922,d*.43+.56*sin(back)-.18,.29,.094,.097,0x4a7979,linen,back);
    return g;
  }
  // Leave the central passage from the double doors to the steps clear.
  // Oil-finished steamer chairs, with hand-turned spindles and boxed cushions.
  // The pivot on each frame matches the avatar's hip, not the centre of its footprint.
  const loungers=[];
  const puff=new T.SphereGeometry(1,28,16);
  const pp=puff.attributes.position;
  const soft=(value,p)=>Math.sign(value)*pow(Math.abs(value),p);
  for(let i=0;i<pp.count;i++){
    const x=soft(pp.getX(i),.278),z=soft(pp.getZ(i),.274),y=soft(pp.getY(i),.478);
    pp.setXYZ(i,x,y*(1.1-.1*x*x-.08*z*z),z);
  }
  puff.computeVertexNormals();
  function chaise(x,side,colour){
    const z=8.86,i=loungers.length,slope=.58,g=group(x,2.1,z,'sunbed'),frame=0xa86b43;
    const seat={id:32+i,kind:'terrace',seatY:.41,recline:slope,yaw:0,x,z,approach:{x:x+side*.664,z:z+.053}};
    loungers.push(seat);g.userData.seat=seat;
    shadow(g,0,.003,-.093,1.44,2.75);
    for(const s of [-1,1]){
      const u=s*.367;
      box(g,u,.269,-.07,.051,.071,1.67,frame);
      box(g,u,.209,.071,.043,.042,1.206,edge);
      for(const d of [-1,1]){
        box(g,u,.144,d*.607-.057,.056,.306,.059,teak,wood,d*-.33);
        cyl(g,u,.021,d*.655-.057,.037,.039,.034,edge,brass,10);
        shadow(g,u,.004,d*.655-.057,.18,.23);
      }
      // Brass hinge and a notched back stay.
      box(g,u,.47,.47,.039,.045,.789,frame,wood,-slope);
      box(g,u,.448,.672,.035,.537,.037,teak,wood,-.36);
      for(let j=0;j<5;j++)box(g,u,.311,.39+.083*j,.044,.031,.038,dark);
      for(const [y,d] of [[.288,.054],[.637,.602],[.268,-.683],[.268,.523]])
        cyl(g,u+s*.028,y,d,.018,.018,.01,gold,brass,12,0,PI/2);
      for(const d of [-.31,.221])cyl(g,u,.405,d,.017,.027,.294,teak,wood,12);
      mesh(g,puff,wood,0xc48b5e,u,.565,-.052,.04,.022,.386,0,0,0,'boards');
      rod(g,[[u,.614,.688],[u,.724,.836],[u,.74,.868],[u-s*.041,.754,.886],[0,.754,.886]],.021,frame,wood);
    }
    for(let j=0;j<9;j++)box(g,0,.296,-.874+.105*j,.70,.026,.093,teak);
    for(let j=0;j<7;j++)box(g,0,.313+j*.062,.115+j*.095,.7,.023,.104,teak,wood,-slope);
    // Cushions use a rounded perimeter; contrast welt and woven edge tapes.
    function cushion(y,z,length,a){
      const plane=(d,h)=>[y+cos(a)*h+sin(a)*d,z+cos(a)*d-sin(a)*h];
      mesh(g,puff,linen,0xfff3d9,0,y,z,.348,.054,length*.5,-a);
      for(const s of [-1,1]){
        rod(g,[-.46,-.24,0,.24,.46].map(f=>[s*.346,...plane(length*f,.016)]),.004,colour,linen);
        for(const [u,w] of [[.262,.029],[.294,.005]]){
          const [Y,Z]=plane(0,.052-(u-.262)*.19);
          box(g,s*u,Y,Z,w,.007,length*.923,colour,linen,-a);
        }
      }
    }
    cushion(.358,-.435,1.016,0);
    cushion(.586,.458,.92,slope);
    mesh(g,puff,linen,colour,0,.737,.529,.285,.073,.119,-slope);
    for(let j of [-1,1]){
      box(g,j*.192,.806,.487,.021,.004,.196,cream,linen,-slope);
      box(g,j*.219,.799,.491,.007,.005,.18,cream,linen,-slope);
    }
    obstacle(x,z-.07,.76,1.81);
  }
  chaise(-4.04,1,0x327875);chaise(-2.65,1,0xd28a53);
  chaise(2.02,-1,0x54778a);chaise(3.34,-1,0x4b8980);chaise(4.66,-1,0xd38765);
  // The passage is centred on the deck. All windows sit above a solid wall.
  for(let z of [11.5,17.5])for(let x of [-4.88,5.38])box(facade,x,3.645,z,.226,3.11,.225,edge);
  for(let i=0;i<35;i++)box(room,.25,2.041,11.5+(i+.5)*6/35,10.5,.118,6/35-.002,tint(0xc49c75));
  for(let z of [11.51,17.48])box(facade,.25,4.893,z,10.52,.67,.155,teak);
  box(facade,.25,3.385,17.46,10.5,2.55,.17,0xe1c694,matte);
  for(let x of [-4.95,5.45]){
    box(facade,x,4.804,14.5,.149,.806,6,0xe0bb8d,matte);
    box(facade,x,3.64,14.5,.184,3.14,.14,dark);
    obstacle(x,14.5,.19,6);
  }
  for(let x=-4.63;x<5.5;x+=.32)box(facade,x,3.368,17.375,.014,2.52,.007,0xab8a60);
  for(let y of [2.17,4.565])box(facade,.25,y,17.339,10.42,.129,.1,edge);
  for(let x of [-4.77,-2.04,.92,3.53,5.35])box(facade,x,3.525,17.33,.13,2.79,.155,dark);
  obstacle(.25,17.5,10.5,.2);obstacle(-3.025,11.5,3.95,.22);obstacle(3.275,11.5,4.45,.22);
  for(let z=11.36;z<17.76;z+=.317)box(facade,.25,5.04,z,11.11,.109,.318,tint(0xae7c51));
  for(let x=-4.68;x<5.85;x+=1.39)box(facade,x,4.969,14.51,.14,.21,6.52,edge);
  box(facade,.25,5.217,14.55,11.33,.24,6.82,0x45413b);
  box(facade,.25,4.598,11.5,10.5,.181,.244,edge);
  // Full-height sliding leaves ride on a brass rail. Leave both leading
  // stiles exposed when open so the pull handles are reachable from indoors.
  const sliders=[], jambs=group(0,2.1,11.5,'door');
  const panelBrown=0x885937, walnut=0x59351f, pull=0xd7ae69;
  box(facade,0,2.107,11.352,3.98,.014,.091,0x846744,brass);
  box(facade,0,4.478,11.334,4.12,.12,.179,walnut);
  for(const s of [-1,1]){
    const g=group(s*.525,2.11,11.352,'door');
    sliders.push(g);
    box(jambs,s*1.096,1.211,0,.104,2.422,.172,walnut);
    for(const u of [-1,1]){
      box(g,u*.465,1.158,0,.117,2.316,.069,panelBrown);
      box(g,u*.406,1.566,0,.022,1.313,.073,teak);
    }
    for(const [y,h] of [[.077,.148],[.84,.129],[2.255,.122]])
      box(g,0,y,0,.817,h,.067,panelBrown);
    // Solid lower panel with inset boards and a glazed, full-width upper light.
    for(let i=0;i<6;i++)box(g,-.3375+.135*i,.461,0,.133,.626,.041,tint(0xab774b,.1));
    for(const y of [.154,.766,.903,2.19])box(g,0,y,0,.819,.026,.075,dark);
    for(const u of [-1,1])box(g,u*.397,.458,0,.025,.609,.074,dark);
    mesh(g,flat,clear,0xb8d3d5,0,1.545,0,.804,1.282,1);
    box(g,0,1.91,0,.809,.046,.044,edge);
    for(const u of [-1,1])box(g,u*.137,2.06,0,.031,.272,.039,edge);
    for(const dir of [-1,1]){
      const x=-s*.462;
      box(g,x,1.072,.039*dir,.066,.46,.012,0x63452d,brass);
      for(const y of [.877,1.266]){
        cyl(g,x,y,.053*dir,.024,.024,.023,pull,brass,12,PI/2);
        cyl(g,x,y,.078*dir,.013,.013,.05,pull,brass,10,PI/2);
      }
      cyl(g,x,1.072,.103*dir,.017,.017,.433,pull,brass,14);
    }
  }
  // A pocket to each side of the doorway separates the sliding hardware
  // from the casements. The clear opening at full travel remains 1.78 m.
  for(const s of [-1,1]){
    box(facade,s*1.605,3.315,11.51,.926,2.43,.145,0xead6b7,matte);
    for(let i=0;i<6;i++)box(facade,s*(1.22+i*.154),2.564,11.59,.153,.927,.026,tint(0xa87650,.12));
    for(const y of [2.159,3.034])box(facade,s*1.605,y,11.595,.935,.072,.068,edge);
    box(facade,s*2.07,3.31,11.51,.135,2.42,.197,dark);
  }
  // Two outward-opening centre sashes flanked by fixed sidelights.
  // The two facade windows and four side windows have separate pivots.
  const windows=[], curtains=[];
  const sashPaint=0x9eaf9d, bead=0xe4e1ca, trim=0x48625b;
  const voile=new T.MeshStandardMaterial({color:0xfff8ec,map:linen.map,transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false});
  const curtainWind={value:0};
  // The rod stays fixed. The corners below the tieback move independently.
  voile.onBeforeCompile=shader=>{
    shader.uniforms.breezeClock=curtainWind;
    shader.vertexShader='uniform float breezeClock;\nattribute float pull;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float v=1.-uv.y;
      float phase=breezeClock*1.48-3.12*v+2.1*uv.x+modelMatrix[3].x*1.7;
      float force=v*v*pull;
      transformed.z+=force*(.066+.046*sin(phase)+.018*sin(3.1*phase));
      transformed.x+=force*.023*sin(.63*phase);
      transformed.y+=force*.014*(1.+sin(phase));
    `);
  };
  const aperture=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
  function casement(x,z,width,turn,initial){
    const opening=group(x,2.1,z,'window');
    opening.rotation.y=turn;
    const frame=group(x,2.1,z);
    frame.rotation.y=turn;
    const w=width/2, h=1.32, y=.963, pane=.58;
    const bay={opening,leaves:[],angle:initial,goal:initial,stop:null,x,z};
    windows.push(bay);
    // A ray can close a window through the void even when its leaves are edge-on.
    const hit=new T.Mesh(flat,aperture);
    hit.scale.set(width-.16,h,1);hit.position.set(0,y+h*.5,0);opening.add(hit);
    box(frame,0,.438,0,width,.876,.155,0xbd996d);
    const count=Math.round(width/.154);
    for(let i=0;i<count;i++){
      const px=(i+.5)*width/count-w;
      box(frame,px,.454,0,width/count-.004,.816,.178,tint(0xab7f56,.13));
    }
    box(frame,0,.047,0,width,.094,.211,dark);
    box(frame,0,.851,0,width,.095,.206,edge);
    box(frame,0,.916,0,width+.048,.068,.334,teak);
    box(frame,0,2.341,0,width,.118,.174,edge);
    for(const s of [-1,1]){
      box(opening,s*(w-.044),1.62,0,.088,1.351,.123,trim);
      box(opening,s*(pane+.024),1.62,0,.063,1.351,.09,trim);
      const widthSide=w-.085-(pane+.055);
      const centre=s*(w-.085-widthSide/2);
      mesh(opening,flat,clear,0xadd4d3,centre,y+h*.5,.01,widthSide,h,1);
      box(opening,centre,y+.825,0,widthSide,.042,.055,sashPaint);
      box(opening,centre,y+.037,0,widthSide,.074,.062,sashPaint);
      const leaf=group(-s*pane,y,-.044,'',opening);
      bay.leaves.push({leaf,s});
      for(const u of [.028,pane-.028])box(leaf,s*u,h/2,0,.053,h,.052,sashPaint);
      for(const u of [.033,.825,h-.032])box(leaf,s*pane/2,u,0,pane-.106,u===.825?.034:.064,.051,sashPaint);
      for(const u of [.065,.798,.853,h-.066])box(leaf,s*pane/2,u,0,pane-.109,.015,.042,bead);
      mesh(leaf,flat,clear,0xb8d6d9,s*pane/2,h*.5,0,pane-.089,h-.123,1);
      for(const u of [.167,h-.167])cyl(leaf,0,u,-.03,.012,.012,.087,0x605647,brass,8);
      const u=s*(pane-.028);
      box(leaf,u,.37,.031,.032,.122,.017,0x62513c,brass);
      rod(leaf,[[u,.415,.041],[u,.413,.067],[u-s*.085,.377,.07]],.009,pull,brass);
    }
    box(opening,0,y+h-.024,0,width-.15,.048,.082,trim);
    if(turn===0){
      // The collision envelope follows the swinging part, not the entire wall.
      bay.stop=[x-pane-.028,x+pane+.028,z-.092,z+.042];colliders.push(bay.stop);
      cyl(frame,0,2.334,.182,.016,.016,width+.054,0x957546,brass,12,0,PI/2);
      for(const s of [-1,1]){
        for(let k=0;k<8;k++){
          const px=s*(w-.38+k*.059);
          ring(frame,px,2.321,.182,.025,.0032,gold,brass,0);
        }
        const b=new T.PlaneGeometry(.57,1.38,42,16),p=b.attributes.position;
        for(let i=0;i<p.count;i++){
          const u=p.getX(i),v=p.getY(i),r=(.675-v)/1.35;
          const gathered=1-.22*Math.exp(-Math.pow((r-.67)*6,2));
          p.setXYZ(i,u*gathered+s*(1-gathered)*.11,v+.007*sin(32*u),.045*sin(57*u+.38*r)+.014*sin(23*u)+.014*r);
        }
        b.computeVertexNormals();
        const m=new T.Mesh(b,voile);
        m.position.set(s*(w-.177),1.626,.186);m.receiveShadow=true;m.renderOrder=4;frame.add(m);
        const pull=new T.BufferAttribute(new Float32Array(p.count),1).setUsage(T.DynamicDrawUsage);
        b.setAttribute('pull',pull);
        curtains.push({m,bay,pull});
      }
    }
  }
  casement(-3.455,11.51,2.65,0,0);
  casement(3.706,11.51,3.15,0,0);
  for(const z of [13,16]){
    casement(-4.95,z,2.92,PI/2,0);
    casement(5.45,z,2.92,-PI/2,0);
  }
  let lastFrame;
  function toggleWindow(item){
    const bay=windows.find(a=>a.opening===item)||windows[1];
    bay.goal=1-bay.goal;
    return !!bay.goal;
  }
  function windowLevels(target=false){return windows.map(w=>target?w.goal:w.angle)}
  function setWindows(levels){
    if(!Array.isArray(levels))return;
    windows.forEach((w,i)=>{if(Number.isFinite(levels[i]))w.goal=levels[i]>=.5?1:0});
  }
  // A single window near the listener matters more than six distant ones.
  function windowOpenness(x,z){
    let closed=1;
    for(const w of windows){
      const d=Math.max(0,Math.hypot(w.x-x,w.z-z)-1.5);
      closed*=1-w.angle/(1+.29*d*d);
    }
    return 1-closed;
  }
  // A framed cyanotype and a woven sun hat make the two door pockets easy
  // to recognise from inside, even with the sliding leaves retracted.
  const print=texture(240,320,(c,w,h)=>{
    c.fillStyle='#f5e6ce';c.fillRect(0,0,w,h);
    const dye=c.createLinearGradient(0,16,w,h);
    dye.addColorStop(0,'#244f5c');dye.addColorStop(1,'#618c92');
    c.fillStyle=dye;c.fillRect(16,16,w-32,h-40);
    c.fillStyle=c.strokeStyle='#efe7cd';
    c.lineWidth=2;c.beginPath();c.moveTo(88,286);c.quadraticCurveTo(67,216,154,34);c.stroke();
    for(let k=0;k<17;k++){
      const t=.12+.046*k,u=1-t,x=88*u*u+134*t*u+154*t*t,y=286*u*u+432*t*u+34*t*t;
      const s=k%2?-1:1,r=(1-t*t)*55;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*r*.64,y-4,x+s*r,y-r*.63);
      c.quadraticCurveTo(x+s*r*.22,y-r*.45,x,y);c.fill();
    }
  });
  box(room,-1.592,3.785,11.612,.456,.60,.046,edge);
  mesh(room,flat,material({map:print}),0xffffff,-1.592,3.785,11.636,.42,.56,1);
  box(room,1.593,3.856,11.616,.705,.075,.062,dark);
  for(const x of [1.354,1.593,1.832])cyl(room,x,3.857,11.671,.017,.013,.099,pull,brass,12,PI/2+.25);
  const hat=group(1.593,3.674,11.671);
  hat.rotation.x=-.155;hat.rotation.z=.095;
  cyl(hat,0,0,0,.224,.229,.022,0xe4bc78,linen,36,PI/2);
  cyl(hat,0,0,.057,.107,.127,.107,0xe3b673,linen,36,PI/2);
  cyl(hat,0,0,.034,.121,.129,.042,0x374b47,linen,36,PI/2);
  for(const r of [.136,.151,.166,.181,.196,.211,.224])
    ring(hat,0,0,.011,r,.0018,0xb48d52,matte,0);
  // Bed, woven flooring, cushions, bookcase and indoor reading spot.
  // A stuffed linen cushion, with creases converging towards its piped seam.
  const pillow=new T.SphereGeometry(1,30,18);
  const cushion=pillow.attributes.position;
  const rounded=(v,e)=>Math.sign(v)*pow(Math.abs(v),e);
  const upholstery=[];
  for(let i=0;i<cushion.count;i++){
    const a=rounded(cushion.getX(i),.50),b=rounded(cushion.getY(i),.50),c=rounded(cushion.getZ(i),.76);
    const folds=sin(23*a+6*b)*Math.pow(b,4)+cos(25*b-4*a)*Math.pow(a,4);
    cushion.setXYZ(i,a*(1-.055*b*b),b*(1-.063*a*a),c*(1+.074*folds));
    const shade=.87+.10*Math.abs(c)+.06*folds;
    upholstery.push(shade,shade,shade);
  }
  pillow.setAttribute('color',new T.Float32BufferAttribute(upholstery,3));pillow.computeVertexNormals();
  const bed=group(-3.47,2.10,15.83,'bed');
  obstacle(-3.47,15.83,2.07,2.66);
  function rug(x,z,w,d){
    box(room,x,2.106,z,w,.012,d,0xb49e71,linen);
    for(let i=0;i<5;i++)box(room,x,2.115,z+d*((i+.5)/5-.5),w-.07,.011,d/5-.025,0xe1ce9a,linen);
    for(let s of [-1,1])box(room,x+s*(w/2-.062),2.12,z,.04,.004,d,0x477074,linen);
  }
  rug(-3.17,15.15,3.13,3.60);rug(1.9,15.31,4.41,3.36);
  box(bed,0,.19,0,2.05,.321,2.627,dark);
  box(bed,0,.432,0,1.96,.224,2.57,cream,linen);
  box(bed,0,.57,-.192,1.989,.13,2.145,0xf8ecd4,linen);
  box(bed,0,.562,1.29,2.07,1.07,.093,teak);
  for(let s of [-1,1])mesh(bed,pillow,linen,0xfff4df,s*.47,.631,.875,.442,.307,.145,PI/2-.17,s*.09);
  box(bed,0,.649,-.714,2.01,.046,.669,0x638987,linen);
  for(let s of [-1,1])box(bed,0,.674,-.714+s*.263,2.018,.007,.025,0xe4d4a9,linen);
  for(let z of [-.92,.89])shadow(bed,0,.023,z,3,1.92);
  box(room,1.73,2.314,16.36,2.57,.35,1.035,dark);
  box(room,1.73,2.752,16.736,2.59,1.01,.25,0xc4ae8a,linen,.16);
  for(let x of [.901,1.73,2.56]){
    box(room,x,2.571,16.211,.816,.226,.81,0xe0cda8,linen);
    const side=Math.sign(x-1.73);
    const backing=side===0?0xd5a575:side>0?0x5b8581:0x39625f;
    mesh(room,pillow,linen,backing,x-side*.055,2.997,16.376,.361,.344,.134,.25,-side*.18,.13*side-.048);
    shadow(room,x,2.685,16.345,.96,.61);
    box(room,x,2.562,15.805,.79,.009,.005,0xb59c81,linen);
  }
  for(let s of [-1,1])box(room,1.73+s*1.235,2.597,16.292,.159,.553,1.02,teak);
  obstacle(1.73,16.35,2.65,1.146);
  const shelf=group(-.528,2.1,17.023);
  for(let x of [-.628,.628])box(shelf,x,.919,0,.056,1.825,.469,dark);
  for(let i=0;i<5;i++){
    box(shelf,0,.128+i*.423,0,1.26,.045,.47,teak);
    if(i<4)for(let x=-.58;x<.5;){
      const w=.029+rand()*.069,h=.218+rand()*.145,c=one([0x697986,0xa97446,0xd4aa61,0x665546,0xded4ac,0x854638,0x778558]);
      box(shelf,x+w*.5,.148+i*.423+h*.5,-.039,w,h,.297,c,matte);
      box(shelf,x+w*.5,.187+i*.423,-.189,w*.89,.009,.008,0xefdaac,matte);
      x+=w+.004;
    }
  }
  obstacle(-.528,17.023,1.335,.461);
  const desk=group(3.68,2.1,12.395);
  shadow(desk,0,.004,0,3.35,1.46);
  box(desk,0,.736,0,2.242,.073,.86,0xb98a5f);
  box(desk,0,.703,0,2.244,.013,.864,edge);
  box(desk,0,.651,.287,1.936,.102,.12,edge);
  for(const s of [-1,1]){
    box(desk,s*.474,.65,.354,.935,.086,.018,0xbc8755);
    rod(desk,[[s*.474-.046,.656,.363],[s*.474-.046,.656,.389],[s*.474+.046,.656,.389],[s*.474+.046,.656,.363]],.005,pull,brass);
  }
  for(let x of [-.97,.97])for(let z of [-.305,.305])box(desk,x,.366,z,.063,.729,.064,edge);
  const windowSeat=chair(3.76,13.35,false,'windowseat');
  let stowed=null;
  const notebook=group(.038,.773,.072,'book',desk);notebook.rotation.y=.12;
  shadow(notebook,0,.001,0,.765,.477);
  box(notebook,0,.011,0,.457,.019,.293,0x38515a,linen);
  box(notebook,0,.026,0,.447,.024,.282,0xe8dcc4,matte);
  page(notebook,0,.039,0,.443,.279,journal);
  box(notebook,-.016,.039,.147,.01,.002,.05,0x9d472d,linen);
  const pencil=group(.24,.789,.108,'',desk);pencil.rotation.y=-.28;
  cyl(pencil,0,0,0,.0062,.0062,.17,0x425552,matte,8,PI/2);
  cyl(pencil,0,0,-.095,.0064,.001,.02,0xd6bb92,wood,8,PI/2);
  cyl(pencil,0,0,-.107,.001,.001,.005,0x33484a,matte,8,PI/2);
  cyl(pencil,0,0,.078,.0068,.0068,.009,gold,brass,12,PI/2);
  const mug=group(-.319,.773,.121,'',desk);
  shadow(mug,0,.002,0,.268,.226);
  cyl(mug,0,.007,0,.088,.086,.014,0x8e5832,wood,32);
  lathe(mug,0,.014,0,[[.044,.001,.66],[.052,.008,.85],[.061,.098],[.06,.114],[.056,.116],[.054,.112],[.052,.075,.8],[0,.063,.65]],0xeff0d2,clay,42,true);
  cyl(mug,0,.113,0,.054,.053,.002,0x5e2c0c,clay,36);
  ring(mug,0,.128,0,.058,.002,teaGreen,clay);
  ring(mug,0,.043,0,.055,.001,teaGreen,clay);
  ring(mug,0,.046,0,.055,.001,teaGreen,clay);
  rod(mug,[[-.052,.111,0],[-.093,.114,.003],[-.097,.072,.002],[-.063,.041,0],[-.051,.041,0]],.008,0xebe5c9,clay);
  const mugSteam=new T.Mesh(steam.geometry,steamMat.clone());
  mugSteam.position.set(0,.286,0);mugSteam.scale.set(.76,.78,1);mugSteam.raycast=()=>{};mug.add(mugSteam);
  obstacle(3.68,12.395,2.23,.857);
  const lamp=group(.728,.774,-.065,'lamp',desk);
  shadow(lamp,0,.001,0,.573,.481);
  cyl(lamp,0,.02,0,.127,.14,.04,edge,wood,32);
  cyl(lamp,0,.26,0,.011,.014,.45,0xa97941,brass);
  ring(lamp,0,.036,0,.121,.003,pull,brass);
  cyl(lamp,0,.051,0,.028,.042,.029,0x9c713d,brass);
  cyl(lamp,0,.316,0,.024,.018,.084,0xa67b48,brass);
  const pleats=texture(240,176,(c,w,h)=>{
    const data=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const k=.55+.41*Math.sin(PI*(.14+.82*y/h));
      const v=k*(222+12*Math.cos(TAU*x/6)+22*(rand()-.5)+6*sin(y*.8));
      data.data.set([v,v*.965,v*.91,255],(y*w+x)*4);
    }
    c.putImageData(data,0,0);
  });
  const lampShade=material({map:pleats,emissiveMap:pleats,emissive:0xffa044,roughness:1,side:T.DoubleSide});
  cyl(lamp,0,.486,0,.115,.208,.29,cream,lampShade,60);
  ring(lamp,0,.344,0,.208,.006,gold,brass);
  ring(lamp,0,.63,0,.116,.006,gold,brass);
  const lampLight=new T.PointLight(0xffb666,0,5.7,1.85);lampLight.position.set(0,.304,0);lamp.add(lampLight);
  const radio=group(-.707,.774,-.047,'radio',desk);radio.rotation.y=.16;
  shadow(radio,0,.002,0,.824,.415);
  box(radio,0,.145,0,.452,.279,.174,0x905a33);
  box(radio,0,.144,.092,.382,.211,.015,0xf5d7a8,matte);
  for(let i=0;i<13;i++)box(radio,-.16+i*.014,.144,.102,.006,.159,.006,edge,matte);
  box(radio,.094,.186,.105,.136,.038,.008,0x334d44,matte);
  for(let i=0;i<17;i++)box(radio,.035+i*.00725,.194,.111,.0015,i%4?.005:.013,.001,cream,matte);
  for(let x of [.059,.133]){
    cyl(radio,x,.098,.114,.024,.024,.04,gold,brass,22,PI/2);
    cyl(radio,x,.098,.136,.017,.017,.006,edge,wood,22,PI/2);
    box(radio,x,.108,.14,.002,.009,.002,cream,matte);
  }
  for(const s of [-1,1]){
    box(radio,0,.145+s*.124,0,.456,.007,.178,edge);
    cyl(radio,s*.155,.005,.021,.022,.021,.011,edge,wood,12);
  }
  const dial=group(0,0,0,'',radio);
  box(dial,.091,.186,.11,.005,.031,.005,0xff9d44,glow);
  rod(radio,[[-.168,.279,0],[-.225,.422,0],[-.376,.642,0]],.003,0xa99575,brass);
  // Glazed celadon bowls and dwarf coastal azaleas. Each leaf is a cupped
  // pointed blade; flowers and leaves share one double-sided surface batch.
  const foliage=material({side:T.DoubleSide,roughness:.86});
  function blade(round){
    const leaf=new T.PlaneGeometry(1,1,2,6),p=leaf.attributes.position,shade=[];
    for(let i=0;i<p.count;i++){
      const q=p.getY(i)+.5,w=p.getX(i)*2;
      const outline=pow(Math.max(.0001,sin(PI*q)),round?.51:.85)*(round?.63+.82*q:1);
      p.setXYZ(i,w*outline,q,.27*sin(q*PI)-.13*q*q+.11*w*w*outline);
      const v=.45+.55*q-.12*Math.abs(w)+.075*(w===0);
      shade.push(v,v+.018,v);
    }
    leaf.setAttribute('color',new T.Float32BufferAttribute(shade,3));leaf.computeVertexNormals();
    return leaf;
  }
  const petal=blade(true),leaf=blade(false);
  const leafColours=[0x608956,0x426748,0x6e9858,0x78a85c,0x588450];
  function blossom(g,x,y,z,size,pink){
    const tint=pink?one([0xffbdba,0xff9585,0xe78777,0xfbe1d9]):one([0xfffaf1,0xf3e4c2,0xfffdea]);
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      mesh(g,petal,foliage,tint,x,y,z,size*.69,size,size,1.11+rand()*.32,a);
    }
    mesh(g,ball,foliage,0xe5a444,x,y+.009,z,.008,.006,.008);
  }
  function plant(x,y,z,size,pink=false){
    const g=group(x,y,z);g.scale.setScalar(size);
    shadow(g,0,.005,0,.77,.69);
    const glaze=pink?0x55868b:0xd8bb8c;
    lathe(g,0,0,0,[[.136,.004],[.14,.024],[.149,.027],[.214,.103],[.235,.17],[.231,.195],[.206,.191],[.202,.151]],glaze,clay,30,true);
    for(const [h,r] of [[.034,.153],[.124,.223],[.135,.227],[.195,.226]])ring(g,0,h,0,r,.0048,h<.15?0x8d7655:cream,clay);
    cyl(g,0,.167,0,.211,.211,.014,0x493729);
    for(let i=0;i<26;i++){
      const r=.165*Math.sqrt(rand()),a=rand()*TAU;
      oval(g,r*cos(a),.167,r*sin(a),.057,.026+rand()*.014,.051,one([0x83924d,0x819551,0x627642]),matte);
    }
    const bark=0x71543b;
    for(let i=0;i<8;i++){
      const a=i*2.39;
      rod(g,[[.14*cos(a),.181,.13*sin(a)],[.096*cos(a),.205,.075*sin(a)],[.026*cos(a),.29,.023*sin(a)]],.013,bark,wood);
    }
    rod(g,[[0,.199,0],[-.018,.322,.016],[-.12,.428,-.015],[-.087,.525,-.028],[.003,.57,.021]],.039,bark,wood);
    rod(g,[[.003,.57,.021],[.057,.638,.004],[.014,.727,-.06],[-.056,.817,-.018]],.024,bark,wood);
    const tiers=[[-.09,.84,-.027,.19],[.251,.691,.09,.168],[-.268,.573,.018,.157],[.03,.48,.186,.135],[.121,.579,-.21,.14]];
    for(let j=0;j<tiers.length;j++){
      const [cx,cy,cz,r]=tiers[j];
      const origin=j<2?[.02,.619,0]:[-.103,.452,-.022];
      rod(g,[origin,[cx*.76,cy-.109,cz*.72],[cx,cy-.052,cz]],j<2?.013:.017,bark,wood);
      for(let i=0;i<16;i++){
        const a=i*2.4,d=r*Math.sqrt((i+.5)/16),X=cx+d*cos(a),Z=cz+d*sin(a),Y=cy-.067*d/r+rand()*.028;
        rod(g,[[cx,cy-.051,cz],[X*.63+cx*.37,Y-.04,Z*.63+cz*.37],[X,Y,Z]],.0031,bark,wood);
        for(let k=0;k<5;k++){
          const b=TAU*k/5+a;
          mesh(g,leaf,foliage,one(leafColours),X,Y,Z,.015+rand()*.013,.054+rand()*.052,.066,.81+rand()*1.35,b,.21*(rand()-.5));
        }
        if((j+i)%5===0)blossom(g,X,Y+.022,Z,.035+rand()*.011,pink);
      }
    }
  }
  plant(-4.33,2.1,12.55,1.14,true);
  plant(4.73,2.1,16.54,1.34);
  plant(-.62,3.9425,17.01,.48);
  plant(-4.12,2.1,7.31,1.11,true);obstacle(-4.12,7.31,.46,.46);
  plant(4.28,2.1,7.23,.96);obstacle(4.28,7.23,.41,.41);
  // A few freshly cut blossoms on the desk, tucked behind the teacup.
  const vase=group(.391,.772,-.234,'',desk);
  lathe(vase,0,0,0,[[.033,0],[.047,.01],[.063,.042],[.057,.071],[.026,.106],[.021,.136],[.022,.146],[.018,.146],[.016,.126]],0x4f8e91,clay,28,true);
  ring(vase,0,.143,0,.022,.0017,gold,brass);
  shadow(vase,0,.002,0,.22,.21);
  for(let i=0;i<5;i++){
    const a=i*2.4,d=.032*Math.sqrt(i+.6),x=d*cos(a),z=d*sin(a),y=.341-.025*i;
    rod(vase,[[0,.132,0],[x*.46,y*.72,z*.46],[x,y,z]],.0019,0x517247);
    mesh(vase,leaf,foliage,0x548657,x*.46,y*.72,z*.46,.013,.063,.052,1.16,a);
    blossom(vase,x,y,z,.026,i%2===0);
  }
  // Warm pendant and a Japanese timber screen above the sofa.
  const indoorLight=new T.PointLight(0xffc081,0,8.8,1.68);indoorLight.position.set(0,4.17,14.43);root.add(indoorLight);
  const porchLight=new T.PointLight(0xffbc7a,0,5.6,1.85);porchLight.position.set(.37,3.96,8.48);root.add(porchLight);
  cyl(room,0,4.815,14.43,.012,.012,.448,edge);
  oval(room,0,4.47,14.43,.326,.254,.326,0xf0d49b,glow);
  for(let j=-4;j<=4;j++)ring(room,0,4.47+j*.048,14.43,.326*Math.sqrt(1-j*j*.048*.048/(.254*.254)),.004,0x94734c);
  box(room,2.045,3.947,17.273,1.76,.869,.078,dark);
  box(room,2.045,3.947,17.235,1.671,.776,.021,cream,matte);
  for(const s of [-1,1]){
    box(room,2.045+s*.844,3.947,17.218,.021,.801,.03,teak);
    box(room,2.045,3.947+s*.39,17.218,1.682,.022,.031,teak);
    box(room,2.045+s*.769,3.947,17.221,.006,.725,.005,gold,brass);
    box(room,2.045,3.947+s*.361,17.221,1.536,.006,.005,gold,brass);
  }
  const snapshot=texture(960,450,(c,w,h)=>c.drawImage(postcard.image,17,19,422,260,0,0,w,h));
  mesh(room,flat,material({map:snapshot}),0xffffff,2.045,3.947,17.222,1.523,.714,1,0,PI);
  function setPhoto(image){
    const canvas=snapshot.image,context=canvas.getContext('2d');
    const source=image||postcard.image,w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
    if(!w||!h)return;
    const scale=Math.min(w/canvas.width,h/canvas.height);
    const sx=canvas.width*scale,sy=canvas.height*scale;
    if(image)context.drawImage(source,(w-sx)*.5,(h-sy)*.5,sx,sy,0,0,canvas.width,canvas.height);
    else context.drawImage(source,17,19,422,260,0,0,canvas.width,canvas.height);
    snapshot.needsUpdate=true;
  }
  // A single pose sample drives the props and both paw targets. Local coordinates
  // are relative to the table centre. Paw positions are converted to world space.
  const ritual={pot:V(0,0,0),rotation:new T.Euler(),cup:V(0,0,0),tip:V(0,0,0),
    left:V(0,0,0),right:V(0,0,0),grip:0,tilt:0,sip:0,drink:0};
  const ease=(p,a,b)=>T.MathUtils.smoothstep(p,a,b);
  let peerAction=null;
  function ritualPose(action,p,t,remote=false){
    const r=ritual;
    if(remote)peerAction={action,progress:p,t};
    const brew=action==='brew',drink=action==='drink',light=action==='light';
    const lift=ease(p,.22,.42)*(1-ease(p,.69,.86));
    const pour=brew?lift:0;
    const tilt=brew?ease(p,.32,.47)*(1-ease(p,.62,.76)):0;
    r.sip=drink?ease(p,.21,.46)*(1-ease(p,.66,.85)):0;
    r.drink=drink?ease(p,.43,.54)*(1-ease(p,.63,.72)):0;
    r.grip=ease(p,.01,.215)*(1-ease(p,.865,1));
    r.tilt=tilt;
    r.pot.set(.168-.045*pour,.017+.174*pour,.318+.034*pour);
    r.rotation.set(.04*tilt,0,.52*tilt);
    r.cup.set(.15*r.sip,.307*r.sip+.02*r.drink,.102*r.sip);
    if(brew){
      r.right.set(.094,.289,.094).applyEuler(r.rotation).add(r.pot);
      r.left.set(-.235,.047,.505);
    }else if(drink){
      for(const hand of [r.left,r.right]){
        hand.set(hand===r.left?-.118:.118,.049,.018);
        hand.applyAxisAngle(tiltAxis,.43*r.drink).add(r.cup).add(saucer.position);
      }
    }else if(light){
      const q=ease(p,.24,.49)*(1-ease(p,.63,.84));
      r.tip.set(-.41-.041-.145*(1-q),.253+.079*(1-q),-.21+.068*(1-q));
      r.right.copy(r.tip).add(matchOffset);
    }
    r.left.add(table.position);
    r.right.add(table.position);
    return r;
  }
  const tiltAxis=V(1,0,0),matchOffset=V(-.076,-.068,.138),matchAxis=matchOffset.clone().normalize();
  stick.quaternion.setFromUnitVectors(axisUp,matchAxis);
  stick.scale.y=matchOffset.length()*1.24;
  stick.position.copy(matchOffset).multiplyScalar(.62);
  bake();
  function update(t,env,state){
    const d=sat(state.door??1),dt=lastFrame===undefined?0:Math.max(0,Math.min(t-lastFrame,.1));
    lastFrame=t;
    const weather=clear.uniforms;
    weather.uTime.value=t;weather.uNight.value=env.night;
    weather.uRain.value=env.rain;weather.uLamp.value=state.lamp?1:0;
    weather.uLow.value=env.low?1:0;curtainWind.value=t;
    const player=state.player;
    // The centre seat folds into the clear space below the desktop. Its
    // two optional neighbours are independent clones used by occupied seats.
    const occupied=state.deskOccupied??(player&&Math.hypot(player.x-3.76,player.z-13.35)<.12&&player.y<3.48);
    if(stowed===null||occupied)stowed=occupied?0:1;
    else stowed=Math.min(1,stowed+dt*1.37);
    windowSeat.backrest.rotation.x=-1.825*ease(stowed,.23,.74);
    windowSeat.position.z=13.35-.57*ease(stowed,0,.42)-.41*ease(stowed,.72,1);
    sliders[0].position.x=-.525-.89*d;sliders[1].position.x=.525+.89*d;
    for(const bay of windows){
      let goal=bay.goal;
      if(bay.stop&&player&&Math.abs(player.x-bay.x)<.785&&player.z<11.5){
        // A sash cannot sweep through a person standing right at the sill.
        const gap=11.51-player.z-.232;
        goal=Math.min(goal,Math.asin(sat(gap/.58))/1.12);
      }
      bay.angle+=(goal-bay.angle)*(1-Math.exp(-7*dt));
      for(const {leaf,s} of bay.leaves)leaf.rotation.y=s*bay.angle*1.12;
      if(bay.stop)bay.stop[2]=11.418-.58*sin(1.12*bay.angle);
    }
    const wind=env.wind??1;
    const hit=(state.chime??Infinity);
    const impulse=hit<4?Math.exp(-hit*1.6)*sin(hit*12):0;
    chime.rotation.z=.042*sin(1.42*t)*wind+.34*impulse;
    chime.rotation.x=.03*cos(1.7*t)*wind;
    paper.rotation.z=.156*sin(t*2.7+.3)*wind-.52*impulse;
    paper.rotation.y=.35*sin(t*1.87)+.17*cos(1.6*t);
    paper.rotation.x=.12*sin(2.14*t)*wind;
    for(let i=0;i<curtains.length;i++){
      const {m,bay,pull}=curtains[i],k=(.27*d+bay.angle+.08)*wind;
      if(Math.abs(pull.array[0]-k)>.012){pull.array.fill(k);pull.needsUpdate=true}
      m.rotation.x=-.028*k*(1+sin(1.25*t+i));
      m.position.z=.186-.669*m.rotation.x;
      m.rotation.z=.025*cos(t*1.65+i)*k;
    }
    const local=state.ritual;
    const act=local&&['brew','drink','light'].includes(local.action)?local:
      peerAction&&t-peerAction.t<.135?peerAction:null;
    const a=act?.action||'',u=act?.progress||0;
    const r=ritualPose(a,u,t);
    pot.rotation.copy(r.rotation);
    pot.position.copy(r.pot);
    pourRibbon.visible=r.tilt>.39;
    if(pourRibbon.visible){
      jetVector.copy(tip).applyEuler(pot.rotation).add(pot.position).sub(pourRibbon.position);
      jet.position.copy(jetVector).multiplyScalar(.5);
      jet.scale.y=jetVector.length();
      jet.scale.x=jet.scale.z=ease(r.tilt,.39,.83);
      jet.quaternion.setFromUnitVectors(axisUp,jetVector.normalize());
    }
    cup.position.copy(r.cup);
    cup.rotation.x=.43*r.drink;
    const fill=a==='brew'?ease(u,.415,.70):a==='drink'?1-ease(u,.52,.72):state.teaStart?1:0;
    brewed.visible=fill>.02;
    brewed.position.y=.037+.066*fill;
    brewed.scale.setScalar(.68+.32*fill);
    brewed.rotation.x=-cup.rotation.x;
    match.visible=a==='light'&&u>.135&&u<.866;
    if(match.visible){
      match.position.copy(r.tip);
      match.scale.setScalar(ease(u,.135,.25)*(1-ease(u,.772,.866)));
      flame.scale.set(.009,.018+.003*sin(34*t),.009);
      flame.position.y=.013;
    }
    wisp.visible=ember.visible=!!state.incense||(a==='light'&&u>.53);
    wisp.material.uniforms.t.value=t*.61;
    mugSteam.material.uniforms.t.value=t*.72+3.1;
    mugSteam.material.uniforms.strength.value=.29+.36*env.rain;
    steamMat.uniforms.t.value=t;
    steamMat.uniforms.strength.value=fill*(1-.82*r.sip);
    lampShade.emissiveIntensity=state.lamp?1.92:0;
    lampLight.intensity=state.lamp?1.97:0;
    const n=Math.max(env.night||0,.48*(env.dusk||0),.42*(env.rain||0));
    glow.emissiveIntensity=state.lamp?.18+n*1.17:0;
    indoorLight.intensity=state.lamp?.74+n*4.6:0;
    porchLight.intensity=state.lamp ? .54+4.85*n : 0;
    dial.position.x=state.radio?.041*sin(t*.7):0;
  }
  return {root,update,ritualPose,colliders,loungers,doorway,toggleWindow,windowOpenness,windowLevels,setWindows,setPhoto};
}

