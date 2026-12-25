// Shared shore calendar. All choreography uses seconds relative to the advertised start.
export function festival(T,scene,ocean,avatar,register,extra) {
 const {PI,sin,cos,sqrt,exp}=Math,TAU=PI*2;
 const sat=x=>Math.min(1,Math.max(0,x));
 function ease(x){x=sat(x);return x*x*(3-2*x)}
 function random(seed){
  let state=seed>>>0;
  return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
 }
 const group=(name,parent=scene)=>{const o=new T.Group();o.name=name;parent.add(o);return o};
 const board=group('海湾公告 · 北京时间'),approach={x:-4.45,z:-.52};
 const colliders=festival.colliders;
 board.position.set(-4.45,ocean.ground(-4.45,1.6),1.6);
 const cube=new T.BoxGeometry();
 function box(parent,mat,x,y,z,w,h,d) {
  const o=new T.Mesh(cube,mat);
  parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o;
 }
 // These fixtures are static. Keep the two separately readable faces pickable.
 function batchBoxes(parent){
  const groups=new Map();
  for(const o of parent.children){
   if(o.geometry!==cube)continue;
   if(!groups.has(o.material))groups.set(o.material,[]);
   groups.get(o.material).push(o);
  }
  for(const [material,parts] of groups){
   const batch=new T.InstancedMesh(cube,material,parts.length);
   parts.forEach((o,index)=>{
    o.updateMatrix();batch.setMatrixAt(index,o.matrix);parent.remove(o);
   });
   batch.castShadow=parent===board;parent.add(batch);
  }
 }
 function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return [c.getContext('2d'),tex];
 }
 function panel(){
  const [g,grain]=canvas(512,96),r=random(4321);
  g.fillStyle='#a66a43';g.fillRect(0,0,512,96);
  for(let i=0;i<680;i++){
   const x=r()*640-128,y=r()*96;
   g.strokeStyle=r()<.5?'rgba(45,18,7,.20)':'rgba(250,203,144,.16)';
   g.lineWidth=.4+r()*1.8;g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo(x+98,y+r()*5-3,x+12+r()*240,y+r()*3-1.5);g.stroke();
  }
  grain.anisotropy=4;
  const wood=new T.MeshStandardMaterial({map:grain,roughness:.79});
  const trim=new T.MeshStandardMaterial({color:0x43312c,roughness:.82});
  const metal=new T.MeshStandardMaterial({color:0xb99555,metalness:.28,roughness:.42});
  const lamp=new T.MeshStandardMaterial({color:0xffe4ae,emissive:0xffbc70,emissiveIntensity:0});
  for(const s of [-1,1]){
   box(board,wood,1.056*s,.94,0,2.47,.138,.148).rotation.z=PI/2;
   box(board,trim,1.056*s,.095,0,.152,.34,.165);
   box(board,metal,1.056*s,.28,0,.155,.031,.17);
   box(board,metal,1.056*s,2.1,0,.16,.09,.166);
   box(board,lamp,1.056*s,2.21,0,.11,.145,.11);
   box(board,trim,1.056*s,2.298,0,.174,.036,.174);
   for(const j of [-1,1])box(board,metal,1.056*s+j*.056,2.21,0,.012,.15,.12);
  }
  box(board,trim,0,1.34,0,2.13,1.25,.114);
  for(const y of [.689,1.991]) {
   box(board,wood,0,y,0,2.365,.1,.205);
   for(const x of [-1.05,1.05])box(board,metal,x,y,0,.041,.041,.215).rotation.z=PI/4;
  }
  box(board,trim,0,2.055,0,2.39,.033,.236);
  box(board,metal,0,1.93,0,1.982,.013,.124);
  batchBoxes(board);
  const [c,map]=canvas(896,536);
  map.anisotropy=4;
  const ink=new T.MeshBasicMaterial({map,toneMapped:false});
  for(const sign of [-1,1]){
   const face=new T.Mesh(new T.PlaneGeometry(1.976,1.184),ink);
   face.position.set(0,1.34,sign*.06);face.rotation.y=sign<0?PI:0;board.add(face);
  }
  register(board,'board');
  const navy='#123b44',ivory='#fff0d4',aqua='#99deda',gold='#ffc37c';
  function type(value,x,y,size,color,align='left',max=810){
   c.fillStyle=color;c.textAlign=align;
   c.font='bold '+size+'px "Microsoft YaHei","msyh","TideSong",sans-serif';
   c.fillText(value,x,y,max);
  }
  const time=ms=>new Date(ms+28800000).toISOString().slice(11,19);
  const pad=n=>String(n).padStart(2,'0');
  let last;
  return ({current,next},now,night)=>{
   const key=Math.floor(now/1000)+'|'+current?.id+'|'+next?.id;
   if(key===last)return;
   last=key;ink.color.setScalar(1-night*.39);lamp.emissiveIntensity=2.2*night;
   c.fillStyle=navy;c.fillRect(0,0,896,536);
   c.fillStyle=ivory;c.fillRect(0,0,896,108);
   c.fillStyle='#e87946';c.beginPath();c.arc(79,51,26,PI,TAU);c.fill();
   for(let j=0;j<2;j++){
    c.beginPath();c.strokeStyle=navy;c.lineWidth=6;
    for(let i=0;i<=68;i++)c.lineTo(45+i,60+13*j+3*sin(i*.15));
    c.stroke();
   }
   type('海 湾 公 告',140,72,49,navy);
   type('北京时间  '+time(now),847,68,35,navy,'right');
   type(current?'正在进行':'下一场',44,179,38,aqua);
   const item=current||next;
   if(item){
    type(time(item.start).slice(0,5)+'   /   '+(item.place||'海湾'),848,179,34,aqua,'right',525);
    type(item.title,44,306,94,ivory,'left',800);
   }else type('今日活动已结束',44,306,68,ivory);
   c.fillStyle='#4b7273';c.fillRect(44,361,808,2);
   if(next){
    const remain=Math.ceil(Math.max(0,next.start-now)/1000);
    type(current?'下一场   '+next.title:'距开始还有',44,470,41,ivory,'left',443);
    const clock=(remain>=3600?Math.floor(remain/3600)+':':'')+pad(Math.floor(remain/60)%60)+':'+pad(remain%60);
    type(clock,848,476,80,gold,'right',334);
   }else type('欢迎来海边散步',44,470,41,gold);
   map.needsUpdate=true;
  };
 }
 const refresh=panel();
 // Reuse a single additive buffer. Radius is in world units, packed alpha is per point.
 function dust(parent,capacity,streak=false,additive=true){
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(capacity*3),3);
  const rgba=new T.BufferAttribute(new Float32Array(capacity*4),4);
  const size=new T.BufferAttribute(new Float32Array(capacity),1);
  for(const attr of [pos,rgba,size])attr.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);geo.setAttribute('tint',rgba);geo.setAttribute('radius',size);
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,
   uniforms:{height:{value:720}},vertexShader:`
    attribute vec4 tint;
    attribute float radius;
    varying vec4 glow;
    uniform float height;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*p;
     gl_PointSize=clamp(height*projectionMatrix[1][1]*radius/max(.1,-p.z),1.4,160.);
     glow=tint;
    }`,
   fragmentShader:`
    varying vec4 glow;
    void main(){
     vec2 uv=gl_PointCoord*2.-1.;
     uv.y*=${streak?'5.5':'1.0'};
     float r=dot(uv,uv);
     if(r>1.)discard;
     float a=(1.-r)*(1.-r);
     gl_FragColor=vec4(glow.rgb,glow.a*a*(.19+.81*exp(-8.*r)));
    }`
  });
  const mesh=new T.Points(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=streak?5:6;
  mesh.onBeforeRender=renderer=>{mat.uniforms.height.value=renderer.domElement.height||720};
  parent.add(mesh);
  let n=0;
  return {
   dot(x,y,z,rgb,r,a){
    if(a<.001||n>=capacity)return;
    pos.setXYZ(n,x,y,z);rgba.setXYZW(n,rgb[0],rgb[1],rgb[2],a);size.setX(n++,r);
   },
   flush(){
    geo.setDrawRange(0,n);
    for(const attr of [pos,rgba,size]){attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true}
    mesh.visible=n>0;n=0;
   }
  };
 }
 const hot=[1,.66,.29],white=[1,.96,.8],ice=[.47,.85,1];
 function fireworks(root) {
  const actor=avatar.createGuest('otter','烟花师 · 阿潮');
  root.add(actor.root);actor.root.visible=true;
  // A warm lantern bounce on the performer's clothing, without adding a light
  // to every material in the scene when a show starts or ends.
  const glow={value:new T.Color()},costume=new T.MeshStandardMaterial({vertexColors:true,roughness:.84});
  costume.onBeforeCompile=shader=>{
   shader.uniforms.lanternColour=glow;
   shader.fragmentShader='uniform vec3 lanternColour;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*lanternColour*(.62+.38*normal.x);
   `);
  };
  actor.root.traverse(piece=>{if(piece.material?.isMeshStandardMaterial)piece.material=costume});
  const stars=dust(root,18200),reflection=dust(root,1280,true);
  const panel=group('烟花师的灯箱',root);
  panel.position.set(3,ocean.ground(3,-2.89),-2.89);
  const brass=new T.MeshStandardMaterial({color:0xbd9057,metalness:.3});
  const red=new T.MeshStandardMaterial({color:0xbe4321,emissive:0x822a14});
  const pearl=new T.MeshBasicMaterial({color:0xffdc9a});
  box(panel,red,0,.145,0,.39,.236,.275);
  for(const y of [.04,.26])box(panel,brass,0,y,0,.414,.043,.308);
  box(panel,pearl,0,.29,0,.092,.034,.068);
  for(const x of [-.12,0,.12])box(panel,pearl,x,.145,0,.019,.097,.283);
  batchBoxes(panel);
  const stick=new T.Mesh(new T.CylinderGeometry(.044,.04,.18,8),pearl);
  root.add(stick);
  const paw=new T.Vector3(),colours=[
   [[1,.25,.28],[1,.74,.36]],[[.25,.94,.87],[.92,.98,1]],[[.79,.43,1],[1,.52,.78]],
   [[1,.67,.27],[1,.9,.6]],[[.26,.52,1],[.78,.9,1]],[[1,.43,.66],[1,.85,.54]]
  ];
  let shells=[],previous=-1;
  function plan(seed,duration){
   const rng=random(seed);
   shells=[];previous=-1;actor.reset();
   // Precompute initial velocities for willow, peony, ring and two-tone shells.
   function shell(time,x,y,z,pattern,color,power){
    const particles=[],hue=colours[color];
    const n=pattern===0?91:146,phase=rng()*TAU,tilt=rng()*.8-.4;
    for(let i=0;i<n;i++){
     const u=(i+.5)/n,a=2.39996*i+phase;
     let dy=2*u-1,q=sqrt(1-dy*dy),dx=q*cos(a),dz=q*sin(a);
     const inner=i%5===0;
     if(pattern===2){
      dx=cos(a);dy=sin(a)*cos(tilt);dz=sin(a)*sin(tilt);
     }
     const speed=(inner?2.6:4.5)*power*(.91+.18*rng())*(pattern===0?1.13:1);
     const life=(pattern===0?3.16:2.05)*(.78+.52*rng());
     particles.push({vx:dx*speed,vy:dy*speed,vz:dz*speed,life,
      rgb:inner||pattern===3&&dx>0?hue[1]:hue[0],twinkle:rng()*TAU});
    }
    shells.push({time,x,y,z,particles,rgb:hue[0],pattern,power});
   }
   for(let i=0,time=6.65;time<duration-10;i++){
    const side=i%2?1:-1,c=Math.floor(rng()*colours.length);
    shell(time,3+(i?side*(1+rng()*8):0),8+rng()*5,-23-rng()*9,i%4,c,1);
    if(i%4===2)shell(time+.34,3-side*6,8.6,-25,3,(c+1)%6,.82);
    time+=1.86+.78*rng();
   }
   for(let k=-2;k<=2;k++)shell(duration-9.9+.42*(2-Math.abs(k)),3+k*5,14-Math.abs(k)*3,-28,Math.abs(k),Math.abs(k)*2,1.15);
  }
  function operator(t,total,quiet){
   const dt=previous<0?.016:Math.min(.066,Math.max(0,t-previous)),exit=total-5.45;
   const out=ease((t-exit)/5.45),walk=ease(t/5.1)-out;
   const x=5.95-2.95*walk,z=3.75-6.2*walk;
   const dist=Math.abs(walk-ease((t-dt)/5.1)+ease((t-dt-exit)/5.45))*6.86;
   const greeting=sat((t-8.7)/3.4),cheer=sat((t-total+9.17)/2.7);
   const turn=ease((t-8.14)/1.16)-ease((t-11.85)/1.1);
   const yaw=t<4.93?-.442:t>exit?2.70:.19*sin(.27*t)-2.51*turn;
   const p=sat((t-4.96)/2.77);
   actor.update(x,ocean.ground(x,z),z,yaw,'stand',dist,t,dt,
    {yaw,look:yaw+.24*sin(t*.57),action:p>0&&p<1?'lantern':'',progress:p,hideName:quiet,
     gesture:greeting>0&&greeting<1?'wave':cheer>0&&cheer<1?'cheer':'',greetPhase:cheer||greeting});
   actor.hand(paw,1);stick.position.copy(paw);stick.position.y+=.065;
   const a=1+.16*sin(t*22);
   glow.value.setRGB(.54*a,.311*a,.149*a);
   stars.dot(paw.x,paw.y+.16,paw.z,hot,.44,a*.55);
   stars.dot(paw.x,paw.y+.16,paw.z,white,.11,.98);
   const base=panel.position;
   stars.dot(base.x,base.y+.29,base.z,hot,.56,.36*a);
   for(let j=0;j<42;j++){
    const f=(t*1.88+j*.31)%1,ang=j*2.398;
    stars.dot(base.x+.26*f*cos(ang),base.y+.29+.38*f*(2-1.7*f),base.z+.23*f*sin(ang),
     hot,.032,(1-f)*sat((t-6.1)*4)*sat((8.05-t)*2));
   }
   previous=t;
  }
  function gleam(x,z,rgb,power,t,idx,low){
   if(power<.04)return;
   for(let i=0;i<140;i+=low?2:1){
    const f=(i+.5)/140,s=i*35.39+idx*1.71,zz=z+f*(-6-z)+.17*sin(s+t*2);
    const xx=x*(1-f*.73)+(2.4-f*1.7)*sin(s)*cos(s*.42+t*.7);
    const alpha=power*(.72+.28*sin(2*s+t*7))*(1-.73*f);
    reflection.dot(xx,ocean.waterHeight(xx,zz)+.049,zz,rgb,.23+.86*(1-f)*(.6+.4*sin(s+t)),alpha);
   }
  }
  function draw(t,total,env,quiet) {
   operator(t,total,quiet);
   const light=quiet?.62:1,low=!!env.low;
   for(let index=0;index<shells.length;index++){
    const {time,x,y,z,pattern,rgb,power,particles}=shells[index];
    const age=t-time-1.34;
    if(age< -1.34||age>4.2)continue;
    if(age<.38){
     for(let i=0;i<75;i++){
      const p=(age+1.34-i*.0067)/1.34;
      if(p<0||p>1)continue;
      const u=i/75,xx=3+(x-3)*p+.17*sin(p*13)*sin(p*PI),yy=.32+(y-.32)*p*(1.72-.72*p),zz=-20.5+(z+20.5)*p;
      stars.dot(xx+u*.13*sin(i*3.34),yy-u*u*.45,zz,i<8?white:hot,.104+.094*(1-u),light*(1-u));
      if(!i){
       stars.dot(xx,yy,zz,hot,.74,light*.76);
       gleam(xx,zz,hot,light*.82,t,index,low);
      }
     }
    }
    if(age<0)continue;
    const energy=exp(-age*1.3)*light;
    const tint=glow.value;
    tint.r+=rgb[0]*energy*.57;tint.g+=rgb[1]*energy*.57;tint.b+=rgb[2]*energy*.57;
    stars.dot(x,y,z,white,1.75,exp(-age*10)*light);
    stars.dot(x,y,z,rgb,6*power,energy*.74);
    stars.dot(x,y,z,rgb,11*power,energy*.32);
    gleam(x,z,rgb,energy*1.38,t,index,low);
    const willow=pattern===0,count=low?5:willow?17:9;
    for(let i=0;i<particles.length;i+=low?2:1){
     const v=particles[i];
     if(age>v.life+.68)continue;
     const sparkle=.77+.23*sin(31*age+v.twinkle);
     for(let j=0;j<count;j++){
      const tail=j/count,a=age-tail*(willow?.84:.38);
      if(a<0||a>v.life)continue;
      const d=1.58*(1-exp(-a*.78));
      const xx=x+d*v.vx,yy=y+d*v.vy-(willow?1.01:.85)*a*a,zz=z+d*v.vz;
      if(yy<.1)continue;
      const fade=sat((v.life-a)*2.4)*light*(1-tail)*(j?.66:sparkle);
      stars.dot(xx,yy,zz,v.rgb,j?.13+.058*(1-tail):.29,fade);
      if(!j)stars.dot(xx,yy,zz,white,.102,.77*fade);
     }
    }
   }
   stars.flush();reflection.flush();
  }
  return {plan,draw};
 }
 function meteors(root){
  const stars=dust(root,3200);
  let streaks=[];
  function plan(seed,total){
   const r=random(seed);
   streaks=[];
   for(let i=0,t=.21;t<total-2;i++){
    const x=i%3===0?r()*25-10:r()*118-57,z=-60-r()*35;
    const dx=(r()>.22?-1:1)*(15+r()*28);
    streaks.push({x:x-.44*dx,y:22+r()*20,z,dx,dy:-12-r()*8,duration:.9+r()*1.1,t,rgb:i%4?ice:hot});
    t+=.25+r()*1.08;
   }
  }
  function draw(t,total,env,quiet){
   for(const m of streaks){
    const age=(t-m.t)/m.duration;
    if(age<0||age>1.42)continue;
    for(let i=0;i<170;i++){
     const f=i/170,p=age-f*.42;
     if(p<0||p>1)continue;
     const x=m.x+m.dx*p,y=m.y+m.dy*p,z=m.z+5*p;
     const a=sat(7*p)*sat(3.7-3.7*p)*(1-f)*(quiet?.55:1);
     stars.dot(x,y,z,m.rgb,.51*(1-f)+.08,a);
     if(!i){stars.dot(x,y,z,m.rgb,2.45,.68*a);stars.dot(x,y,z,white,.66,a)}
     if(i%4===0)stars.dot(x+.61*f*sin(i),y-.74*f*sin(i*1.34),z,m.rgb,.2,.63*a);
    }
   }
   stars.flush();
  }
  return {plan,draw};
 }
 function flock(root) {
  const source=scene.getObjectByName('Black-tailed gull')?.children[0];
  const count=28;
  const bodies=new T.InstancedMesh(source?.geometry||new T.SphereGeometry(.084,7,7),source?.material||new T.MeshLambertMaterial(),count);
  bodies.frustumCulled=false;root.add(bodies);
  // Dynamic, jointed wings in one mesh. Position rows run from shoulder to primary feathers.
  const ribs=[[.027,.121,-.119],[.16,.115,-.157],[.31,.093,-.114],[.473,.03,-.108],[.59,-.07,-.152],[.684,-.205,-.236]];
  const vertices=count*4*ribs.length,triangles=[];
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(vertices*3),3);
  const colour=new T.BufferAttribute(new Float32Array(vertices*3),3);
  pos.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<count*2;i++){
   for(let j=0;j<ribs.length;j++){
    const n=(i*ribs.length+j)*2;
    if(j<ribs.length-1)triangles.push(n,n+2,n+1,n+2,n+3,n+1);
    const c=j>3?.082:j===3?.44:.84;
    colour.setXYZ(n,c,c*1.046,c*1.085);colour.setXYZ(n+1,c*.86,c*.93,c*.98);
   }
  }
  geo.setAttribute('position',pos);geo.setAttribute('color',colour);geo.setIndex(triangles);
  const wings=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  wings.frustumCulled=false;root.add(wings);
  const o=new T.Object3D(),v=new T.Vector3(),birds=[];
  let dir;
  function plan(seed){
   const rng=random(seed);
   dir=rng()<.5?-1:1;birds.length=0;
   for(let i=0;i<count;i++){
    const wave=Math.floor(i/10),side=i%2?1:-1,row=Math.floor((i%10+1)/2);
    birds.push({dx:wave*10+row*1.66+rng()*.62,dz:row*side*1.68+wave*6+rng()*.64,
     dy:2.25*wave+rng()*.76,phase:rng()*TAU,size:.94+rng()*.32});
   }
  }
  function draw(t,total){
   const lead=t/total*108-39;
   let vertex=0;
   for(let i=0;i<count;i++){
    const b=birds[i],k=(lead-b.dx)*.086,phase=b.phase;
    const flap=sat(1.52*sin(t*.91+phase)+.08),beat=(14.2+phase*.55)*t+phase;
    const bank=.27*sin(k)+.12*cos(.63*t+phase);
    o.position.set((lead-b.dx)*dir,5.85+b.dy+1.41*cos(k*1.41)+.34*sin(.73*t+phase)-.052*flap*sin(beat),-30+b.dz+6.36*sin(k)+.4*cos(.58*t+phase));
    o.rotation.set(.16*sin(k*1.41),Math.atan2(dir,.55*cos(k)),bank,'YXZ');
    o.scale.setScalar(b.size);o.updateMatrix();
    bodies.setMatrixAt(i,o.matrix);
    for(const s of [-1,1]){
     const a=.21+.75*flap*sin(beat)+.13*s*bank,b=-.27+.88*flap*sin(beat-.91);
     const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
     for(const rib of ribs){
      const w=Math.min(.31,rib[0]),tip=rib[0]-w;
      for(let edge=1;edge<=2;edge++){
       v.set(s*(ca*w+cb*tip),.015+sa*w+sb*tip,rib[edge]).applyMatrix4(o.matrix);
       pos.setXYZ(vertex++,v.x,v.y,v.z);
      }
     }
    }
   }
   bodies.instanceMatrix.needsUpdate=true;pos.needsUpdate=true;geo.computeVertexNormals();
  }
  return {plan,draw};
 }
 function dolphins(root) {
  // Section radii of a bottlenose dolphin, from flukes to rostrum.
  const sections=[[-1.54,.013,.022,.05],[-1.34,.066,.051,.06],[-1.07,.113,.076,.049],
   [-.79,.161,.116,.041],[-.42,.222,.188,.03],[-.1,.292,.243,.021],[.28,.316,.253,.025],
   [.61,.28,.222,.04],[.86,.229,.196,.054],[.98,.175,.17,.049],[1.055,.089,.112,.011],
   [1.185,.061,.10,-.024],[1.33,.044,.074,-.018],[1.38,.023,.023,-.012]];
  const geometry=new T.BufferGeometry(),positions=[],indices=[],colors=[];
  function vertex(x,y,z,shade){
   positions.push(x,y,z);colors.push(...shade);return positions.length/3-1;
  }
  for(let i=0;i<sections.length;i++){
   const [x,h,w,dy]=sections[i];
   for(let j=0;j<16;j++){
    const a=TAU*j/16,s=sin(a),k=ease((-s-.12)*1.92),f=.5-.48*s;
    vertex(x,dy+h*s,w*cos(a),[.037+.098*f+.48*k,.111+.16*f+.39*k,.169+.17*f+.37*k]);
    const n=16*i+j,m=i*16+(j+1)%16;
    if(i>0)indices.push(n-16,n,m,m,m-16,n-16);
   }
  }
  const blue=[.045,.121,.187];
  function fin(points){
   const start=positions.length/3;
   for(const p of points)vertex(...p,blue);
   for(let j=2;j<points.length;j++)indices.push(start,start+j-1,start+j);
  }
  fin([[.035,.265,0],[-.146,.505,0],[-.39,.655,0],[-.328,.51,0],[-.324,.332,0],[-.49,.222,0]]);
  for(const s of [-1,1]){
   fin([[.41,-.067,.18*s],[.235,-.209,.405*s],[-.24,-.367,.606*s],[-.087,-.244,.404*s],[.021,-.09,.18*s]]);
   fin([[-1.505,.051,0],[-1.73,.037,.45*s],[-1.796,.023,.554*s],[-1.426,.08,.29*s],[-1.196,.064,0]]);
   fin([[.927,.046,.178*s],[.883,.015,.193*s],[.841,.055,.2*s],[.893,.08,.191*s]]);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.24});
  const spray=dust(root,1800,false,false),foam=[.88,.97,1],pod=[];
  for(let i=0;i<4;i++){
   const body=new T.Mesh(geometry.clone(),mat);
   body.geometry.attributes.position.setUsage(T.DynamicDrawUsage);root.add(body);pod.push(body);
  }
  let leaps=[];
  function plan(seed,total){
   const r=random(seed);
   leaps=[];
   for(let i=0;i<pod.length;i++){
    const seq=[];
    for(let t=.1+i*.67+r()*.29;t<total-2.34;t+=4.25+r()*1.36){
     const a=(t/total)*TAU;
     seq.push({start:t,x:10.5+8.75*sin(a)-i*1.07,z:-24.7-i*1.42+2.23*cos(a),
      sign:cos(a)<0?-1:1,dt:1.39+r()*.49,height:(1.52+r()*.66)*(i===3?.72:1),scale:i===3?.68:.95+.15*r()});
    }
    leaps.push(seq);
   }
  }
  function draw(t,total,env) {
   for(let i=0;i<pod.length;i++){
    const body=pod[i];body.visible=false;
    for(const j of leaps[i]){
     const u=(t-j.start)/j.dt;
     if(u<-.28||u>1.97)continue;
     const x=j.x+5.92*j.sign*(u-.5),z=j.z+u*.24;
     if(u<1.31){
      body.visible=true;
      body.position.set(x,ocean.waterHeight(x,z)+4*j.height*u*(1-u),z);
      body.rotation.set(.15*sin(u*TAU),j.sign>0?0:PI,Math.atan2(4*j.height*(1-2*u),5.92),'YXZ');
      body.scale.setScalar(j.scale);
      const attr=body.geometry.attributes.position;
      for(let n=0;n<attr.count;n++){
       const x0=positions[3*n],flex=sat(-.86*x0);
       attr.setY(n,positions[3*n+1]+flex*flex*.302*sin(11*u+1.34*x0));
      }
      attr.needsUpdate=true;
     }
     for(let side=0;side<=1;side++){
      const age=(u-side)*j.dt;
      if(age<0||age>1.35)continue;
      const xc=j.x+5.92*j.sign*(side-.5),zc=j.z+side*.24;
      for(let k=0;k<176;k+=env.low?2:1){
       const a=2.39996*k,q=(k*37%179)/179,ballistic=k<114;
       const d=ballistic?age*(1.7*q+.27):age*1.65+.19*q;
       const xx=xc+cos(a)*d+j.sign*.41*age,zz=zc+sin(a)*d*.78;
       const h=ballistic?age*(q*3.8+.65-4.89*age):0;
       if(h<0)continue;
       spray.dot(xx,ocean.waterHeight(xx,zz)+.046+h,zz,foam,ballistic?.056+.068*q:.17,.88*sat(1-age/1.35));
      }
     }
    }
   }
   spray.flush();
  }
  return {plan,draw};
 }
 const makers={flock,dolphins,fireworks,meteors,...extra?.(T,ocean,{dust,random})},shows=new Map();
 let active=null,last=null;
 function update(event,nowMs,env,player,quiet){
  refresh(event,nowMs,env.night||0);
  const current=event.current;
  if(active&&(!current||current.id!==last)){
   active.root.visible=false;active=null;last=null;
  }
  if(!current||!Object.hasOwn(makers,current.type))return;
  const total=(current.end-current.start)/1000,t=(nowMs-current.start)/1000;
  if(!active){
   if(!shows.has(current.type)){
    const root=group('海湾活动 · '+current.type);
    shows.set(current.type,{root,...makers[current.type](root)});
   }
   active=shows.get(current.type);last=current.id;
   active.plan(current.seed,total);active.root.visible=true;
  }
  active.draw(t,total,env,quiet,player);
 }
 return {board,approach,colliders,update};
}
festival.colliders=[[-5.64,-3.26,1.41,1.79]];
