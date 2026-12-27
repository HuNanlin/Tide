export function keepsakes({T,scene,hotspot,path,ocean,cape,player}){
 const {sin,cos,PI,hypot}=Math,tau=2*PI;
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=v(0,1,0);
 const color=c=>new T.Color(c),white=0xffedd1,gold=0xfab95b,teal=0x175357,oak=0x914f25;
 const box=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,9),disc=new T.CylinderGeometry(1,1,1,24);
 const sphere=new T.SphereGeometry(1,12,8),lathe=pts=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),36);
 const pictures=new T.PlaneGeometry(1,1);
 const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,side:T.DoubleSide});
 const shine=new T.MeshStandardMaterial({vertexColors:true,roughness:.23,metalness:.22,side:T.DoubleSide});
 const rot=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
 function at(parent,x,y,z,a=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.rotation.y=a;return g;
 }
 function add(parent,geo,material,x=0,y=0,z=0){
  const m=new T.Mesh(geo,material);
  m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;
 }
 // Merge tiny painted parts into one mesh per surface finish.
 const dummy=new T.Object3D(),p=v(),n=new T.Matrix3();
 function batch(){
  const verts=[],indices=[],colors=[],norms=[];
  function piece(geo,col,x=0,y=0,z=0,w=1,h=1,d=1,q){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
   if(q)dummy.quaternion.copy(q);else dummy.quaternion.identity();
   dummy.updateMatrix();n.getNormalMatrix(dummy.matrix);
   const start=verts.length/3,c=color(col);
   const {position,normal}=geo.attributes;
   for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(dummy.matrix);verts.push(p.x,p.y,p.z);
    p.fromBufferAttribute(normal,i).applyNormalMatrix(n);norms.push(p.x,p.y,p.z);
    colors.push(c.r,c.g,c.b);
   }
   for(const i of geo.index.array)indices.push(i+start);
  }
  function stem(a,b,r,c){
   const axis=b.clone().sub(a),mid=a.clone().lerp(b,.5),h=axis.length();
   piece(rod,c,mid.x,mid.y,mid.z,r,h,r,new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
  }
  function ring(y,r,th,c,x=0,z=0){
   piece(new T.TorusGeometry(r,th,6,32),c,x,y,z,1,1,1,rot(PI/2));
  }
  function bake(){
   const g=new T.BufferGeometry();
   for(const [k,arr] of [['position',verts],['normal',norms],['color',colors]])g.setAttribute(k,new T.Float32BufferAttribute(arr,3));
   g.setIndex(indices);return g;
  }
  return {piece,ring,stem,bake};
 }
 // View-dependent rim with a soft window reflection. No refraction pass.
 function glass(root,profile,tint,tag){
  const m=new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.13,opacity:.19,color:tint});
  m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),1.8);
    float stripe=pow(max(0.,1.-abs(normal.x+.53)*18.),2.)+pow(max(0.,1.-abs(normal.x-.39)*5.),5.)*.36;
    float sheen=stripe*smoothstep(-.94,-.22,normal.y);
    diffuseColor.a=clamp(opacity+.59*rim+.52*sheen,.0,.93);
    outgoingLight+=vec3(.47,.78,.82)*rim*.47+vec3(.91,.95,1.)*sheen*.68;
    #include <opaque_fragment>`);
  };
  const vessel=add(root,lathe(profile),m);vessel.renderOrder=6;hotspot(vessel,tag);
 }
 function ribbon(b,y,r){
  for(let j=-1;j<=1;j++)b.ring(y+.005*j,r,.0037,j?0xbc7640:gold);
  for(const side of [-1,1]){
   b.piece(new T.TorusGeometry(.016,.0025,5,14),gold,.016*side,y+.006,r+.003,1.12,.55,1,rot(0,0,.56*side));
   b.stem(v(0,y,r),v(.024*side,y-.04,r+.006),.0026,0xc86c3a);
  }
 }
 const jar=at(scene,3.535,2.873,12.129,.18);
 jar.name='贝壳赞助罐';
 {
  const b=batch();
  b.piece(disc,oak,0,.005,0,.125,.01,.125);
  b.ring(.009,.111,.003,gold);
  glass(jar,[[0,.011],[.091,.011],[.102,.018],[.102,.182],[.098,.193],[.076,.21],[.073,.227],[.08,.232],[.08,.244],[.076,.248],[.065,.248],[.065,.23]],0x51babc,'jar');
  b.ring(.021,.099,.0034,0x78bfbd);b.ring(.24,.079,.0046,0xa3e1d8);
  b.piece(disc,0xc0844e,0,.251,0,.074,.012,.074);
  b.piece(disc,teal,0,.258,0,.076,.012,.076);
  b.piece(box,0x302722,0,.2644,0,.084,.001,.01);
  b.ring(.26,.076,.002,gold);
  ribbon(b,.219,.078);
  for(let i=0;i<30;i++){
   const a=2.4*i,r=.06*Math.sqrt((i%7+.5)/7),x=r*cos(a),z=r*sin(a),y=.035+i*.0021;
   b.piece(disc,i%4?gold:0xfce1af,x,y,z,.029,.005,.029,rot(.33*cos(i),a,.28*sin(i)));
  }
  // Fluted scallop nestled against the front of the glass.
  for(let i=-5;i<=5;i++){
   const a=i*.172;
   b.piece(sphere,i%2?0xffba90:white,.034*sin(a),.09+.034*cos(a),.08-.014*Math.abs(i*.2),.007,.037,.009,rot(0,0,-a));
  }
  b.piece(sphere,gold,0,.09,.086,.012,.011,.006);
  add(jar,b.bake(),shine);
 }
 const bottle=at(scene,2.3,0,-4.32,-.27);
 bottle.name='缚着信笺的漂流瓶';
 // Soft contact under the glass, fitted to the local beach slope.
 const shade=document.createElement('canvas');shade.width=shade.height=64;
 const pen=shade.getContext('2d'),falloff=pen.createRadialGradient(32,32,0,32,32,32);
 falloff.addColorStop(0,'#fff');falloff.addColorStop(.43,'rgba(255,255,255,.79)');
 falloff.addColorStop(1,'rgba(255,255,255,0)');pen.fillStyle=falloff;pen.fillRect(0,0,64,64);
 const shadow=add(scene,pictures,new T.MeshBasicMaterial({color:0x432515,map:new T.CanvasTexture(shade),
  transparent:true,depthWrite:false,toneMapped:false}));
 shadow.scale.set(.565,.243,1);
 {
  const b=batch(),g=at(bottle,0,0,0);
  g.rotation.z=-1.33;g.position.x=-.178;g.position.y=-.042;
  glass(g,[[0,0],[.079,.001],[.09,.018],[.09,.267],[.086,.282],[.074,.302],[.04,.329],[.033,.353],[.033,.445],[.043,.448],[.043,.472],[.031,.474],[.025,.461]],0x00867e,'bottle');
  b.piece(disc,white,0,.157,0,.053,.262,.053);
  b.ring(.289,.043,.003,0xd5b07c);
  b.piece(disc,0x845336,0,.29,0,.032,.002,.032);
  for(let j=0;j<6;j++)b.piece(box,0x936035,0,.071+j*.014,.053,.046-.005*(j%2),.002,.001);
  b.piece(disc,0xd1522c,0,.17,0,.056,.013,.056);
  b.piece(sphere,0xac1e0b,0,.17,.054,.022,.022,.007);
  b.piece(sphere,gold,0,.17,.062,.009,.009,.002);
  b.ring(.017,.089,.004,0x2c9183);b.ring(.456,.043,.005,0x84d2b7);
  b.piece(disc,0xa56033,0,.483,0,.031,.076,.031);b.ring(.51,.03,.002,0xe3a977);
  ribbon(b,.391,.034);
  b.piece(disc,0xbe3b20,0,.366,0,.035,.026,.035);
  add(g,b.bake(),body);
 }
 const spots={jar:{x:2.20,z:13.56,yaw:.75,pitch:-.34},bottle:{x:1.38,z:-2.4,yaw:.45,pitch:-.68}};
 const dist=o=>hypot(player.x-o.x,player.z-o.z);
 function near(tag){
  if(tag==='jar')return path.deck(player.x,player.z)&&player.z>11.58&&dist(jar.position)<2.05;
  return tag==='bottle'&&dist(bottle.position)<2.72
 }
 function update(t,env){
  jar.visible=dist(jar.position)<13;
  const x=2.3+.093*sin(t*.54),z=-4.29+.18*sin(t*.97);
  const ground=path.surface(x,z),sea=ocean.waterHeight(x,z,t),wet=T.MathUtils.smoothstep(sea-ground,-.016,.086);
  bottle.position.set(x,Math.max(ground+.096,sea+.054),z);
  bottle.rotation.x=.14+wet*.183*cos(1.22*t);
  bottle.rotation.z=-.196+wet*(.181+.13*sin(t*1.71));
  bottle.rotation.y=-.23+.135*sin(.74*t);bottle.visible=dist(bottle.position)<24;
  shadow.visible=bottle.visible&&wet<.995;
  if(shadow.visible){
   const a=bottle.rotation.y,cx=x-.036*cos(a),cz=z+.036*sin(a);
   shadow.position.set(cx,path.surface(cx,cz)+.005,cz);
   shadow.rotation.set(-PI/2-Math.atan((path.surface(cx,cz+.1)-path.surface(cx,cz-.1))*5),0,a);
   shadow.material.opacity=.56*(1-wet);
  }
 }
 return {near,update,apply(){},spots,spotFor:tag=>spots[tag]};
}
