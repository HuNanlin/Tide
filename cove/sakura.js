// Hanami at the cottage. All petals, leaf fans and veins are drawn here.
// Each crown is a network of curved limbs with open gaps between sprays.
// The walk planner shares the foot of each tree, even on low detail.
export function sakura(T,scene,ocean){
 const {sin,cos,PI,sqrt}=Math,TAU=PI*2,v=(...args)=>new T.Vector3(...args);
 let seed=11943;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const between=(a,b)=>a+(b-a)*rnd();
 const dir=(a,r,h)=>v(r*cos(a),h,r*sin(a));
 const layout=[
  // x, z, leaf style, spread, height, lean direction, shade, highlight
  [-7.5,7.8,0,2.42,4.94,3.46,0xee8ca1,0xffe7e3],
  [-8.43,13.56,1,2.02,4.26,2.10,0x346b46,0xbadc58],
  [-6.83,17,0,2.43,5.75,4.1,0xe26c92,0xffdadb],
  [7,7.37,0,2.26,4.53,-.36,0xe97890,0xffdfde],
  [7.28,12.26,2,1.91,5.7,.2,0x6f8523,0xf2dd49],
  [7.13,16,0,2.56,5.53,.76,0xde6990,0xffe3ec],
  [-3.86,18.96,1,2.53,4.3,1.94,0x992f3c,0xed7740],
  [3.45,18.9,1,2.48,4.82,.98,0x286854,0x93c54e]
 ];
 const colliders=layout.map(([x,z])=>[x-.26,x+.26,z-.26,z+.26]);
 function texture(kind){
  const c=document.createElement('canvas');c.width=c.height=256;
  const b=c.getContext('2d');
  b.translate(128,128);
  for(let j=0;j<29;j++){
   const a=j*2.399,r=95*sqrt(1-j/29)*between(.63,1);
   b.save();b.translate(cos(a)*r,sin(a)*r);b.rotate(a+between(-.2,.2));
   const light=between(.68,1),q=between(13,31);
   b.scale(q,q);b.fillStyle='rgb('+[light*255,light*248,light*239].map(Math.round).join(',')+')';
   if(kind===0){
    // The small notch on each of the five petals is visible at eye level.
    for(let i=0;i<5;i++){
     b.beginPath();b.moveTo(0,0);b.bezierCurveTo(.49,-.52,1.18,-.49,.98,-.11);
     b.lineTo(.84,0);b.lineTo(.98,.11);
     b.bezierCurveTo(1.18,.49,.49,.52,0,0);b.fill();
     b.rotate(TAU/5);
    }
    b.beginPath();b.arc(0,0,.24,0,TAU);b.fillStyle='#edacb1';b.fill();
    for(let i=0;i<6;i++){
     b.beginPath();b.arc(.18,0,.043,0,TAU);b.fillStyle='#fff5ba';b.fill();b.rotate(TAU/6);
    }
   }else{
    b.rotate(PI/2);b.beginPath();b.moveTo(0,.61);
    if(kind===1){
     for(const [x,y] of [[-1,.33],[-.47,.12],[-.94,-.47],[-.31,-.12],[-.64,-1],[-.13,-.36],[0,-1.27],[.16,-.32],[.63,-.95],[.35,-.08],[1,-.46],[.51,.17],[1,.34]])b.lineTo(x,y);
    }else{
     b.quadraticCurveTo(-.35,.05,-1,-.52);
     b.quadraticCurveTo(-.64,-1.09,-.11,-.9);b.lineTo(.03,-.43);b.lineTo(.06,-.88);
     b.quadraticCurveTo(.57,-1.08,.92,-.52);
    }
    b.closePath();b.fill();b.beginPath();b.moveTo(0,.88);b.lineTo(0,-.4);
    b.lineWidth=.045;b.strokeStyle='rgba(255,242,176,.56)';b.stroke();
   }
   b.restore();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  return map;
 }
 const time={value:0},wind={value:0};
 const leaves=[0,1,2].map(kind=>{
  const m=new T.MeshStandardMaterial({map:texture(kind),alphaTest:.44,alphaToCoverage:true,roughness:.88,side:T.DoubleSide,vertexColors:true});
  // Give opposite sides of one spray the same soft light. Using the plane's
  // geometric normal would turn half the canopy black when viewed from below.
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{branchTime:time,branchWind:wind});
   shader.vertexShader='uniform float branchTime,branchWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float sweep=branchTime*1.23+position.x*.72+position.z*.26;
    transformed.xz+=branchWind*vec2(.062,.021)*(sin(sweep)+.21*cos(sweep*3.8+position.y*3.1))*(.58+uv.y*.42);
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    normal *= faceDirection;
   `);
  };
  return m;
 });
 const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
 const driftingFrom=[];
 function batch(){
  const xyz=[],norm=[],rgb=[],uv=[],index=[];
  function put(p,n,c,u,w){
   xyz.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);rgb.push(c.r,c.g,c.b);
   if(u!=null)uv.push(u,w);
  }
  function finish(group,mat,name){
   const geo=new T.BufferGeometry();
   for(const [field,a,n] of [['position',xyz,3],['normal',norm,3],['color',rgb,3],['uv',uv,2]])
    if(a.length)geo.setAttribute(field,new T.Float32BufferAttribute(a,n));
   geo.setIndex(index);
   const mesh=new T.Mesh(geo,mat);mesh.name=name;
   mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
  return {index,put,finish,get count(){return xyz.length/3}};
 }
 const stand=new T.Group();stand.name='花见 · 木屋春庭';scene.add(stand);
 for(const [x,z,kind,width,H,lean,dark,pale] of layout){
  const base=ocean.ground(x,z),group=new T.Group();
  stand.add(group);group.position.set(x,base,z);
  const trunk=batch(),crown=batch(),bark=new T.Color(kind?0x664d43:0x67423f);
  function limb(points,r0,r1,steps,sides){
   const curve=new T.CatmullRomCurve3(points);
   const axis=curve.computeFrenetFrames(steps,false);
   let i=trunk.count;
   for(let j=0;j<=steps;j++){
    const u=j/steps,p=curve.getPointAt(u);
    const radius=r1+(r0-r1)*Math.pow(1-u,1.16);
    for(let k=0;k<sides;k++,i++){
     const a=TAU*k/sides,n=axis.normals[j].clone().multiplyScalar(cos(a)).addScaledVector(axis.binormals[j],sin(a));
     const l=.84+.14*cos(a*3)+.12*sin(a*7+.46*j)+.2*n.y;
     trunk.put(p.clone().addScaledVector(n,radius*(1+.076*cos(a*5+.3*j))),n,bark.clone().multiplyScalar(l));
     if(j<steps){
      const next=k===sides-1?i-sides+1:i+1;
      trunk.index.push(i,next,i+sides,next,next+sides,i+sides);
     }
    }
   }
  }
  function spray(tip,size,tint){
   // Each flower spray has shared ellipsoidal normals and a dark, dense interior.
   const count=kind===1?11:14;
   for(let j=0;j<count;j++){
    const a=2.4*j+lean,dy=2*(j+.5)/count-1,r=sqrt(1-dy*dy)*between(.12,.52)*size;
    const h=dy*size*.29,p=tip.clone().add(dir(a,r,h));
    const yaw=a+between(-.61,.61),pitch=between(-1.12,1.12),len=size*between(.63,1.04);
    const right=dir(yaw+PI/2,len*.5,0),top=dir(yaw,sin(pitch)*len*.5,cos(pitch)*len*.5);
    const c=new T.Color(dark).lerp(new T.Color(pale),T.MathUtils.clamp(tint+.36*dy+between(-.16,.16),0,1));
    // A curved, tapered spray keeps its depth when seen edge-on from below.
    const normal=dir(yaw,cos(pitch),-sin(pitch)),lift=between(.067,.134)*size;
    for(let l=-1;l<=1;l++)for(let k=-1;k<=1;k++){
     const q=p.clone().addScaledVector(right,k*(.92-.14*l)).addScaledVector(top,l)
              .addScaledVector(normal,lift*(1-k*k-.68*l*l));
     const n=q.clone().sub(tip);n.y=n.y*.74+.44*size;n.normalize();
     const i=crown.count;
     crown.put(q,n,c.clone().multiplyScalar(.96+.15*l),(k+1)/2,(l+1)/2);
     if(k<1&&l<1)crown.index.push(i,i+1,i+4,i,i+4,i+3);
    }
   }
  }
  const foot=v(0,-.13,0),elbow=dir(lean,.22,H*.23),fork=dir(lean+.41,.54,H*.40);
  const heart=dir(lean-.52,.29,H*.61),peak=dir(lean+.8,.44,H*.86);
  limb([foot,v(.006,.34,0),elbow,fork,heart,peak],.234,.033,20,12);
  for(let i=0;i<7;i++){
   const a=i*TAU/7+lean,r=between(.57,.84),end=dir(a,r,0);
   end.y=ocean.ground(x+end.x,z+end.z)-base-.064;
   limb([v(.013,.41,0),dir(a+.12,.22,.11),end],.119,.032,4,6);
  }
  for(let i=0;i<10;i++){
   const u=i/9,a=lean+i*2.4+between(-.24,.24),rad=width*between(.78,1.11)*(1-u*u*.84);
   const stem=i<3?fork:i<8?heart:peak;
   const end=dir(a,rad,H*(.53+u*.45+between(-.079,.075)));
   const middle=stem.clone().lerp(end,.47).add(dir(a+.82,.26,-.088));
   const shoulder=middle.clone().lerp(end,.55).add(dir(a-.94,.18,.16));
   limb([stem,middle,shoulder,end],.082-.046*u,.017,7,7);
   for(let j=0;j<4;j++){
    const side=j%2?1:-1,az=a+(j===3?0:side*between(.72,1.74));
    const q=j===0?middle:j===3?end:shoulder;
    const tip=q.clone().add(dir(az,between(.38,.66),between(.03,.5)-(j===3?.16:0)));
    const bend=q.clone().lerp(tip,.52).add(dir(az+.82,.074,.081));
    limb([q,bend,tip],.026,.005,4,5);
    spray(tip,between(.71,1.11)*(kind===2?.9:1),.28+.44*u);
    if(!kind&&j===3)driftingFrom.push(tip.clone().add(group.position));
   }
  }
  trunk.finish(group,wood,'根和枝');
  crown.finish(group,leaves[kind],['染井樱','鸡爪槭','银杏'][kind]);
 }
 const petal=new T.Shape();
 petal.moveTo(0,0);petal.bezierCurveTo(.05,.04,.022,.09,0,.064);petal.bezierCurveTo(-.022,.09,-.05,.04,0,0);
 const petals=new T.InstancedMesh(new T.ShapeGeometry(petal,4),new T.MeshStandardMaterial({color:0xffbbc9,side:T.DoubleSide}),136);
 petals.name='落樱';petals.frustumCulled=false;stand.add(petals);
 const model=new T.Object3D();
 function update(t,player,env){
  const d=Math.hypot(player.x,player.z-13);
  stand.visible=d<(env.low?44:65);
  if(!stand.visible)return;
  time.value=t;wind.value=env.wind??.7;
  petals.visible=d<20;
  if(!petals.visible)return;
  petals.count=env.low?50:136;
  for(let i=0;i<petals.count;i++){
   const q=driftingFrom[i%driftingFrom.length],u=(t*(.125+.022*cos(i))+i*.618)%1,a=i*2.4+1.2*t;
   const X=q.x+(.72+wind.value)*u+.42*sin(a),Z=q.z+.54*cos(a*.73);
   model.position.set(X,q.y+(ocean.ground(X,Z)-q.y)*u,Z);
   model.rotation.set(2.6*t+i,a,sin(a*.65));
   model.scale.setScalar(Math.min(1,8*(1-u),11*u)*(.75+.25*cos(i)));
   model.updateMatrix();petals.setMatrixAt(i,model.matrix);
  }
  petals.instanceMatrix.needsUpdate=true;
 }
 return {update,colliders};
}

