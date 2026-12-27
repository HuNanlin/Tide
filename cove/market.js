import {memorialGrove} from './grove.js';
// A walk-up counter on the east terrace. The server confirms each public fireworks display.
export function beachMarket(T,scene,ocean,avatar,register,hotspots){
 const {sin,cos,PI}=Math,clamp=v=>Math.min(1,Math.max(0,v)),ease=v=>clamp(v)**2*(3-2*clamp(v));
 const X=38.7,Y=1.15,Z=3.83,shop=new T.Group();
 shop.position.set(X,Y,Z);scene.add(shop);register(shop,'shop');
 const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,12,8),can=new T.CylinderGeometry(.5,.42,1,14);
 const teal=0x186862,dark=0x124046,cream=0xffedbc,red=0xe95239,gold=0xf9b44c,oak=0xae6137;
 const materials=new Map(),batches=new Map(),temp=new T.Object3D();
 function prop(g,c,x,y,z,w,h,d,a=0,b=0){
  const key=g.uuid+c;
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.77,emissive:c,emissiveIntensity:.075}));
  if(!batches.has(key))batches.set(key,{g,c,ms:[]});
  temp.position.set(x,y,z);temp.rotation.set(a,0,b);temp.scale.set(w,h,d);temp.updateMatrix();
  batches.get(key).ms.push(temp.matrix.clone())
 }
 const box=(...args)=>prop(cube,...args);
 box(oak,0,.03,0,4.32,.15,3.22);
 box(teal,0,1.34,1.54,4.3,2.7,.14);
 for(let i=-10;i<=10;i++)box(i%2?0x278279:teal,i*.198,1.3,1.63,.19,2.51,.054);
 for(const h of [.3,2.17])box(cream,0,h,1.67,4.24,.087,.062);
 for(const s of [-1,1]){
  box(teal,2.07*s,1.28,.03,.13,2.55,3.05);
  for(const z of [-1.45,1.47])box(cream,2.05*s,1.3,z,.14,2.6,.14);
  box(dark,0,2.84,s*.93,4.95,.14,2.1,-s*-.32);
  for(let i=-11;i<=11;i++)box(teal,i*.21,2.923,s*.93,.04,.046,2.1,s*.32);
  box(cream,0,2.5,s*1.94,4.94,.12,.13);
  box(cream,1.13*s,1.12,.97,1.6,.06,.52);
  box(cream,1.13*s,1.66,.97,1.6,.06,.52);
  for(let i=0;i<6;i++){
   const x=s*(.51+i*.24);
   for(let r=0;r<2;r++){
    const h=.23+.06*sin(i*3.3+r);
    prop(can,[gold,red,teal,cream][(i+r)%4],x,1.16+.54*r+h/2,.93,.175,h,.175);
    prop(can,cream,x,1.17+.54*r+h,.93,.15,.04,.15)
   }
  }
 }
 box(dark,0,3.19,0,4.98,.12,.18);
 box(teal,0,.54,-1.33,4.17,.87,.45);
 for(let i=-10;i<=10;i++)box(i%2?teal:0x278279,i*.192,.52,-1.57,.18,.78,.05);
 box(cream,0,.97,-1.3,4.42,.11,.8);
 box(gold,0,.16,-1.61,4.16,.054,.06);
 for(let i=-8;i<=8;i++){
  const color=i%2?cream:red;
  box(color,i*.28,2.35,-1.8,.281,.057,.91,-.28);
  prop(orb,color,i*.28,2.225,-2.23,.143,.15,.042)
 }
 for(let j=0;j<3;j++){
  const x=1.1+j*.29;
  prop(can,[red,gold,dark][j],x,1.19,-1.34,.19,.34,.19);
  prop(new T.ConeGeometry(.14,.21,12),red,x,1.46,-1.34,1,1,1);
  box(cream,x,1.2,-1.44,.13,.09,.01);
  prop(can,oak,-x,1.15,-1.29,.26,.27,.26);
  for(let k=-1;k<=1;k++)prop(orb,k?0x74ac4b:0x3e8659,-x+k*.068,1.37,-1.29,.062,.17,.07,0,-k*.63)
 }
 for(const {g,c,ms} of batches.values()){
  const m=new T.InstancedMesh(g,materials.get(c),ms.length);ms.forEach((a,i)=>m.setMatrixAt(i,a));m.castShadow=m.receiveShadow=true;shop.add(m)
 }
 function sign(parent,title,w,h,x,y,z,front=true){
  const board=document.createElement('canvas');board.width=768;board.height=Math.round(768*h/w);
  const c=board.getContext('2d');c.fillStyle='#123c40';c.fillRect(0,0,768,board.height);
  c.strokeStyle='#f9bd62';c.lineWidth=6;c.strokeRect(8,8,752,board.height-16);
  c.font='bold '+Math.floor(board.height*.55)+'px Microsoft YaHei, sans-serif';c.fillStyle='#fff0bf';c.textAlign='center';c.textBaseline='middle';
  c.fillText(title,384,board.height*.53,702);
  const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;
  const a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  a.rotation.y=front?PI:0;a.position.set(x,y,z);parent.add(a);return a
 }
 sign(shop,'✦  潮 汐 小 铺  ✦',3.02,.58,0,2.82,-2.04);
 sign(shop,'渔获回收  ·  口粮  ·  树苗  ·  烟花',2.8,.38,0,.55,-1.64);
 const lamp=new T.PointLight(0xffd698,6,5);lamp.position.set(0,1.83,-1.88);shop.add(lamp);
 const keeper=avatar.createGuest('otter','店主 · 小满');register(keeper.root,'shop');
 // Each slot lives on the upper terrace, beyond the brass dedication boards.
 const leafGeo=new T.IcosahedronGeometry(1,0),twigGeo=new T.CylinderGeometry(.58,1,1,8);
 const foliage=new T.MeshStandardMaterial({roughness:.88,side:T.DoubleSide});
 // Colour-preserving indirect bounce around the recessed lamps.
 const bounce={value:0};
 foliage.onBeforeCompile=shader=>{
  shader.uniforms.gardenBounce=bounce;
  shader.fragmentShader='uniform float gardenBounce;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec3 lampNormal=normalize(normal*mat3(viewMatrix));
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.51)*gardenBounce*(.18+.37*max(0.,dot(lampNormal,normalize(vec3(1.,-1.,-.58)))));
  `)
 };
 const trees=[],site=memorialGrove.site;
 const grounds=new T.Group(),fixtures=new Map(),lights=new T.MeshBasicMaterial({color:0xffedac});
 scene.add(grounds);
 const brass=(geo,c,x,y,z,w,h,d,mat=foliage)=>{
  if(!fixtures.has(mat))fixtures.set(mat,new Map());
  const set=fixtures.get(mat);
  if(!set.has(geo))set.set(geo,[]);
  set.get(geo).push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),new T.Color(c)])
 };
 const floorGlow=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{night:{value:0}},
  vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 q;uniform float night;void main(){float d=dot(q,q);gl_FragColor=vec4(1.,.55,.16,night*(.58*exp(-6.*d)+.42*exp(-55.*d)));}`
 });
 const upward=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:floorGlow.uniforms,
  vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 q;uniform float night;void main(){gl_FragColor=vec4(1.,.69,.29,night*.145*pow(1.-q.y,3.));}`
 });
 const pool=new T.PlaneGeometry(1,1).rotateX(-PI/2);
 const shaft=new T.CylinderGeometry(.56,.08,1,16,1,true).translate(0,.5,0);
 function uplight(x,z,h){
  brass(can,dark,x,6.035,z,.23,.07,.23);brass(can,0xffebc2,x,6.077,z,.175,.026,.175,lights);
  brass(pool,cream,x,6.037,z,3.4,1,3.4,floorGlow);
  brass(shaft,cream,x,6.076,z,1,h,1,upward)
 }
 // Batch all 100 enamel numbers into one atlas, even with a full grove.
 const atlas=document.createElement('canvas');atlas.width=1280;atlas.height=640;
 const ctx=atlas.getContext('2d'),pos=[],uv=[],index=[];
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 44px Georgia';
 for(let i=0;i<100;i++){
  const [x,z]=site(i),row=Math.floor(i/10),col=i%10;
  brass(can,i<50?0xb98f61:0xc8b492,x,6.032,z,1.57,.063,1.43);
  brass(can,i<50?0x667b44:0x7f9586,x,6.066,z,1.44,.036,1.29);
  brass(cube,oak,x,6.097,z-.70,.054,.17,.05);
  brass(cube,0xe8b65a,x,6.28,z-.736,.52,.28,.045);
  uplight(x+.55,z-.53,i<50?2.35:1.65);
  ctx.fillStyle=i<50?'#174c48':'#244264';ctx.fillRect(col*128,row*64,128,64);
  ctx.fillStyle='#ffedbe';ctx.fillText(String(i+1).padStart(2,'0'),col*128+64,row*64+32);
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   pos.push(x+(.5-a)*.48,6.28+(b-.5)*.24,z-.76);
   uv.push((col+.01+a*.98)/10,1-(row+.99-b*.98)/10)
  }
  index.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
 const print=new T.CanvasTexture(atlas);print.colorSpace=T.SRGBColorSpace;
 grounds.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:print,toneMapped:false})));
 for(const s of [-1,1]){
  const x=-50+2*s;
  brass(cube,oak,x,7.49,26,.21,3,.23);brass(cube,dark,x,6.25,26,.34,.48,.35);
  for(const y of [6.51,8.32,8.74])brass(cube,gold,x,y,26,.26,.078,.29);
  uplight(x,25.57,3.4);
  for(let j=0;j<=5;j++){
   const z=26.4+j*3.65,u=-50+s*1.37;
   brass(cube,dark,u,6.31,z,.18,.58,.18);
   brass(cube,cream,u,6.72,z,.26,.29,.26,lights);
   brass(cube,oak,u,6.89,z,.34,.075,.34);
   uplight(u, z-.21,1.22)
  }
 }
 brass(cube,oak,-50,8.62,26,4.98,.18,.31);brass(cube,dark,-50,8.98,26,5.34,.16,.51);
 brass(cube,gold,-50,8.875,26,5.27,.045,.48);
 sign(grounds,'山 顶 纪 念 林',2.56,.55,-50,8.52,25.826);
 sign(grounds,'乔木  01 — 50',1.97,.36,-52.96,8.33,26);
 sign(grounds,'盆景  51 — 100',1.97,.36,-47.04,8.33,26);
 for(const [mat,set] of fixtures)for(const [g,list] of set){
  const m=new T.InstancedMesh(g,mat,list.length);
  list.forEach(([a,c],j)=>{m.setMatrixAt(j,a);if(mat===foliage)m.setColorAt(j,c)});
  grounds.add(m)
 }
 fixtures.clear();
 // Four draws preserve the outline and occupancy of distant seats on mobile.
 const farBase=new T.InstancedMesh(cube,foliage,50),farBowls=new T.InstancedMesh(can,foliage,50);
 const farStems=new T.InstancedMesh(twigGeo,foliage,100);
 const farCrowns=new T.InstancedMesh(leafGeo,foliage,300);
 for(const m of [farStems,farCrowns,farBase,farBowls]){m.frustumCulled=false;m.count=0;grounds.add(m)}
 function distant(i,x,z,kind){
  const mini=i>=50,j=farStems.count++,size=mini?.52:1,h=[2.13,2.68,2.17,1.82,2.48,2.94][kind]*size;
  const base=6.01+(mini?1:0);
  if(mini){
   const n=farBase.count++;farBowls.count++;
   farBase.setMatrixAt(n,temp.matrix.makeScale(.98,.78,.63).setPosition(x,6.4,z));
   farBase.setColorAt(n,new T.Color(oak));
   farBowls.setMatrixAt(n,temp.matrix.makeScale(1.04,.26,.69).setPosition(x,6.93,z));
   farBowls.setColorAt(n,new T.Color(teal))
  }
  farStems.setMatrixAt(j,temp.matrix.makeScale(mini?.058:.14,h*.69,mini?.058:.14).setPosition(x,base+h*.345,z));
  farStems.setColorAt(j,new T.Color(0x81553c));
  for(let k=0;k<3;k++){
   const p=farCrowns.count++,w=size*(kind===5?.53:.73)*(1-.14*k);
   farCrowns.setMatrixAt(p,temp.matrix.makeScale(w,.265*h,w).setPosition(x+w*.37*sin(k*2.37+i),base+h*(.54+k*.17),z+.15*cos(k)));
   farCrowns.setColorAt(p,new T.Color([0xffabc2,0xf9c141,0xe34626,0x589045,0x9281dc,0x246853][kind]).multiplyScalar(.7+.18*k))
  }
 }
 function plant(i,kind){
  const [x,z]=site(i),mini=i>=50,tree=new T.Group(),top=new T.Group();
  tree.position.set(x,ocean.ground(x,z),z);tree.rotation.y=PI;tree.add(top);scene.add(tree);
  const palettes=[[0xbd5271,0xf899b2,0xffc9d5,0xffefe7],[0x938221,0xf4b732,0xffda44,0xffed79],
   [0x762637,0xc43624,0xef5331,0xff963c],[0x135447,0x338049,0x73a543,0xb9cd52],
   [0x504491,0x7966cc,0xa694ef,0xe5cdfc],[0x134440,0x216652,0x418771,0x76a880]];
  const colors=palettes[kind],parts=new Map(),up=new T.Vector3(0,1,0),V=(...a)=>new T.Vector3(...a);
  let seed=7521+173*i;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function add(geo,col,p,w,h,d,rot){
   if(!parts.has(geo))parts.set(geo,[]);
   temp.position.copy(p);temp.scale.set(w,h,d);
   if(rot)temp.quaternion.copy(rot);else temp.rotation.set(rand()*2,rand()*6,rand()*3);
   temp.updateMatrix();parts.get(geo).push([temp.matrix.clone(),new T.Color(col).multiplyScalar(.84+.32*rand())])
  }
  function stem(a,b,r,color=0x79422e){
   const delta=b.clone().sub(a);
   add(twigGeo,color,a.clone().lerp(b,.5),r,delta.length()+.022,r,new T.Quaternion().setFromUnitVectors(up,delta.normalize()))
  }
  const tall=[2.13,2.68,2.17,1.82,2.48,2.94][kind],fir=kind===5;
  let prev=V(0,0,0);
  for(let k=1;k<=7;k++){
   const end=V((fir?.018:.086)*sin(k*.91),tall*k/7,.036*cos(k));
   stem(prev,end,.116-.013*k);prev=end
  }
  const n=fir?29:kind===3?18:22;
  for(let j=0;j<n;j++){
   const u=j/n,a=j*2.4+i+.4*rand(),r=(.78+.19*rand())*(fir?(.92-u*.82)*(1-.22*((u*5)%1)):kind===1?.42+.36*sin(PI*u):kind===3?.7-.37*u:.97-.58*u*u);
   const y=tall*((fir?.31:kind===3?.39:.49)+u*(fir?.68:kind===3?.64:.53));
   const spread=mini?1.23:.87;
   const end=V(r*spread*sin(a),y+.13*rand(),r*spread*cos(a)),base=V(0,y-(fir?-.075:.41),0),fork=base.clone().lerp(end,.57);
   fork.y-=.07;stem(base,fork,.041*(1-.65*u));stem(fork,end,.024*(1-.54*u));
   for(let k=0;k<3;k++){
    const b=a+(k-1)*.39,p=end.clone().lerp(base,k*.23);p.x+=.145*sin(b-a)*cos(a);p.z-=.145*sin(b-a)*sin(a);p.y+=.08*(k%2);
    const size=(fir?.19:kind===1?.21:.265)*(.86+.37*rand())*(1-.28*u);
    add(leafGeo,colors[u>.6?2:1],p,size,size*(fir?.41:.72),size);
    for(let m=0;m<(mini?6:8);m++){
     const angle=m*2.4,dy=m/(mini?3:4)-1,rad=size*Math.sqrt(1-dy*dy)*(.86+.27*rand());
     const tip=p.clone().add(V(rad*sin(angle),dy*size*(fir?.46:.78),rad*cos(angle)));
     const c=colors[Math.max(0,Math.min(3,Math.floor(1+dy+rand()*1.5+u*.56)))];
     add(leafGeo,c,tip,kind===1?.079:.058,.022,fir?.141:.092);
     if(kind===3&&m===(mini?5:7)&&k===0){
      const fruit=tip.clone().add(V(.075*sin(a),-.085,.075*cos(a)));
      stem(p,fruit,.014,0x50622a);
      add(orb,0xff901b,fruit,.084,.088,.084)
     }
     if((kind===0||kind===4)&&m%8===2){
      for(let l=0;l<5;l++)add(leafGeo,colors[3],tip.clone().add(V(.032*sin(1.257*l),.032*cos(1.257*l),.012)),.025,.018,.025);
      add(leafGeo,0xffbb4a,tip,.019,.019,.026)
     }
    }
   }
  }
  if(!mini)for(let j=0;j<20;j++){
   const a=j*PI/10;
   add(leafGeo,j%2?0xc7b297:0x99836a,V(.64*sin(a),.052,.64*cos(a)),.15,.135,.12);
   for(let k=0;k<4;k++)add(leafGeo,colors[2],V(.5*sin(a)+rand()*.17,.045,.5*cos(a)+rand()*.15),.052,.013,.032)
  }
  if(!mini)stem(V(0,0,.89),V(0,.49,.89),.052,oak);
  for(const [geo,items] of parts){
   const m=new T.InstancedMesh(geo,foliage,items.length);
   items.forEach(([mat,c],j)=>{m.setMatrixAt(j,mat);m.setColorAt(j,c)});
   m.castShadow=m.receiveShadow=true;top.add(m)
  }

  if(mini){
   top.scale.set(.47,.395,.44);top.position.y=1.03;top.rotation.y=.52*i;
   const pieces=[[cube,oak,0,.37,0,.91,.74,.53],[cube,dark,0,.045,0,1.17,.09,.7],
    [cube,oak,0,.76,0,1.27,.095,.78],[cube,gold,0,.705,0,1.2,.026,.72],
    [can,teal,0,.92,0,1.02,.235,.67],[can,gold,0,1.02,0,1.04,.035,.69],
    [orb,0x698533,0,1.036,0,.491,.05,.295]];
   const byGeometry=new Map();
   for(const [g,color,x,y,z,w,h,d] of pieces){
    if(!byGeometry.has(g))byGeometry.set(g,[]);
    byGeometry.get(g).push([color,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)])
   }
   for(const [g,parts] of byGeometry){
    const m=new T.InstancedMesh(g,foliage,parts.length);
    parts.forEach(([c,matrix],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,new T.Color(c))});
    m.castShadow=m.receiveShadow=true;tree.add(m)
   }
  }
  trees[i]={tree,top,kind}
 }
 function plaque(a,info,i){
  const mini=i>=50,w=mini?.97:1.29,h=mini?.47:.55;
  const title=info.name||'小树 0'+(info.number||i+1);
  const old=a.userData.plaque;
  if(old){a.remove(old);old.material.map.dispose();old.material.dispose();old.geometry.dispose()}
  const board=sign(a,'',w,h,0,mini?.39:.53,mini?.285:.95,false);
  const map=board.material.map,c=map.image.getContext('2d'),height=map.image.height;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffdb92';c.font='bold 85px Microsoft YaHei,sans-serif';
  c.fillText((i+1)+' · '+title,384,height*.26,693);c.fillStyle='#fffbe3';c.font='bold 59px Microsoft YaHei,sans-serif';
  c.fillText('认领人 · '+(info.nickname||'岛上旅人'),384,height*.57,690);
  c.font='50px Microsoft YaHei,sans-serif';c.fillStyle='#b8e1d5';
  c.fillText(new Date(info.at+28800000).toISOString().slice(0,10),384,height*.81);
  map.needsUpdate=true;a.userData.plaque=board
 }
 const flock=hotspots.filter(o=>o.userData.hotspot==='bird'&&o.name==='Black-tailed gull').slice(0,3).map(src=>{
  const a=new T.Group();for(const c of src.children)a.add(c.clone());a.visible=false;scene.add(a);return a
 });
 const walker=hotspots.find(o=>o.name==='Tide-line gull');
 const landed=flock.map(()=>{
  const root=new T.Group();scene.add(root);root.visible=false;
  for(const child of walker.children)if(['Scapula','Webbed foot'].includes(child.name))root.add(child.clone());
  const breast=root.getObjectByName('Scapula'),head=root.getObjectByName('Head');
  const feet=root.children.filter(m=>m.name==='Webbed foot'),wings=breast.children.filter(m=>m.name==='Layered coverts');
  root.scale.setScalar(1.24);
  return {root,breast,head,feet,wings}
 });
 const crumbMat=new T.MeshBasicMaterial({color:0xffdb84}),crumbs=new T.InstancedMesh(orb,crumbMat,24);
 crumbs.frustumCulled=false;crumbs.visible=false;scene.add(crumbs);
 const center=7.5,targetZ=-1.36;
 function feed(t){
  crumbs.visible=t<8;
  for(let i=0;i<24;i++){
   const f=clamp((t-i*.024)/.75),x=center+.17*(1-f)+f*1.13*sin(i*2.4),z=.95+(targetZ-.95+.47*cos(i*1.37))*f;
   const y=(1-f)*(ocean.ground(center,1.45)+1.27)+f*(ocean.ground(x,z)+.044)+2.8*f*(1-f);
   temp.position.set(x,y,z);temp.rotation.set(0,i,i);temp.scale.setScalar(f>0&&t<4+i*.16?.037:0);
   temp.updateMatrix();crumbs.setMatrixAt(i,temp.matrix)
  }
  crumbs.instanceMatrix.needsUpdate=true;
  flock.forEach((a,i)=>{
   const u=t-i*.46,approach=1-ease(u/3.65),leave=ease((u-7)/3.55),k=approach+leave,side=i-1;
   const x=center+side*1.05+side*6*k+.18*sin(u*2),z=targetZ-.33*cos(i*2)-k*10;
   const peck=(1-k)*Math.max(0,sin(u*5+i))**3;
   const {root,breast,head,feet,wings}=landed[i],onSand=u>=3.25&&u<7.42;
   root.visible=onSand;
   if(onSand){
    const stretch=clamp(k*22),step=.5+.5*sin(u*8),turn=PI*ease((u-6.46)/.91);
    root.position.set(x,ocean.ground(x,z)+.008,z);root.rotation.y=turn-side*.86+.28*sin(u*3+i);
    breast.position.y=.177-.046*peck+.006*step;breast.rotation.x=peck*.72;
    head.rotation.set(.64*peck,.25*cos(u*4),0,'YXZ');
    for(let j=0;j<2;j++){
     const dir=j?1:-1;
     feet[j].position.set(dir*.038,.017*(j?step:1-step),.027+dir*.032*sin(u*8));
     wings[j].position.set(dir*(.068+.071*stretch),.018+.033*stretch,0);
     wings[j].rotation.set(.03,dir*(.11+stretch),dir*stretch*.44,'ZXY')
    }
   }
   a.visible=!onSand&&u>=0&&leave<1;a.rotation.set(.48*peck-.15*leave,PI*ease((u-6.45)/1.25)-side*.4,.27*k*sin(u),'YXZ');
   a.position.set(x,Math.max(.09,ocean.ground(x,z))+.27+3.4*k+.12*sin(u*5)**2-.095*peck,z)
  })
 }
 const flare=document.createElement('canvas');flare.width=flare.height=64;
 const paint=flare.getContext('2d'),shine=paint.createRadialGradient(32,32,0,32,32,32);
 for(const [r,a] of [[0,1],[.18,1],[.38,.38],[1,0]])shine.addColorStop(r,'rgba(255,255,255,'+a+')');
 paint.fillStyle=shine;paint.fillRect(0,0,64,64);
 const sparkMap=new T.CanvasTexture(flare);
 const makeSparks=()=>[0xff6851,0x5cffe3,0xffcc54].map(color=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(150*3*5),3));
  const p=new T.Points(g,new T.PointsMaterial({color,map:sparkMap,size:.27,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  p.frustumCulled=false;p.visible=false;scene.add(p);return p
 });
 const sparks=makeSparks(),audience=[];
 function watchFire(at){
  if(audience.some(a=>a.at===at))return;
  const slot=audience.find(a=>!a.at);
  if(slot)slot.at=at;
  else if(audience.length<6)audience.push({at,points:makeSparks()});
  else audience.reduce((a,b)=>a.at<b.at?a:b).at=at
 }
 function fireworks(t,sparksLocal=sparks,offset=0){
  sparksLocal.forEach((p,i)=>{
   const u=t-i*1.21,b=u-1.3;p.visible=u>0&&b<2.5;if(!p.visible)return;
   const pos=p.geometry.attributes.position;
   for(let j=0;j<150;j++){
    const a=j*2.39996,v=j/75-1,h=Math.sqrt(1-v*v);
    for(let l=0;l<5;l++){
     const lag=b-l*.033,r=(1-Math.exp(-Math.max(0,lag)*1.55))*(3.3+.76*sin(j));
     pos.setXYZ(j*5+l,center+offset+(i-1)*4+r*h*cos(a),lag<0?.7+(7+i)*clamp((u-j*.001)/1.3):7.7+i+r*v-1.15*lag*lag,-12+r*h*sin(a))
    }
   }
   pos.needsUpdate=true;p.material.opacity=1-ease((b-1.1)/1.3)
  })
 }
 let active='',since=0;
 function start(kind,t){
  if(active||kind==='food'&&!flock.length)return false;
  active=kind;since=t;return true
 }
 function update(t,dt,env,player,owned,now){
  const distance=Math.hypot(player.x-X,player.z-Z);
  keeper.root.visible=distance<33;
  if(keeper.root.visible)keeper.update(X,Y+.16,Z-.37,0,'stand',0,t,dt,{yaw:distance<6?Math.atan2(player.x-X,Math.max(1,Z-player.z)):0,gesture:'wave',greetPhase:(t%7)/1.75,hideName:true});
  lamp.intensity=2.7+7*(env.night||0);
  grounds.visible=Math.hypot(player.x+50,player.z-36)<58;
  bounce.value=floorGlow.uniforms.night.value=env.night||0;
  lights.color.setRGB(1,.79,.46);
  foliage.emissive.setRGB(.016,.009,.004).multiplyScalar(env.night||0);
  farBase.count=farBowls.count=farStems.count=farCrowns.count=0;
  for(let i=0;i<100;i++){
   const entry=owned[i],current=trees[i];
   const [gx,gz]=site(i);
   if(!entry||Math.hypot(gx-player.x,gz-player.z)>(env.low?8:13)){
    if(current)current.tree.visible=false;
    if(entry&&grounds.visible)distant(i,gx,gz,entry.species??i%6);
    continue
   }
   const kind=entry.species??i%6;
   if(current?.kind!==kind){
    if(current){
     scene.remove(current.tree);
     current.tree.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
     const old=current.tree.userData.plaque;
     if(old){old.material.map.dispose();old.material.dispose();old.geometry.dispose()}
    }
    plant(i,kind)
   }
   const {tree:a,top}=trees[i];
   a.visible=true;
   if(a.userData.entry!==entry){
    a.name='0'+(i+1)+' · '+(entry.name||['春樱','银杏','红枫','金橘','蓝花楹','雪松'][kind]);
    a.userData.entry=entry;plaque(a,entry,i)
   }
   top.rotation.z=.012*sin(t*1.3+i);
   a.scale.setScalar(.15+.85*ease((now-entry.at)/1400))
  }
  for(const m of [farStems,farCrowns,farBase,farBowls])if(m.count){
   m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
  }
  for(const a of audience)if(a.at){
   const elapsed=(now-a.at)/1000;
   fireworks(elapsed,a.points);
   if(elapsed>=6.3)a.at=0
  }
  if(active){
   const u=t-since,food=active==='food';if(food)feed(u);else fireworks(u);
   if(u>(food?11.6:6.3))active=''
  }
 }
 return {update,start,watchFire,available:()=>!active,near:p=>p.z<=2.4&&Math.hypot(p.x-X,p.z-2.2)<3.75,
  counter:[X,-1.28,1.59,PI,.05,'stand'],shore:fire=>[center,1.45,1.59,0,fire?.35:-.36,'stand'],
  garden:i=>[site(i)[0],site(i)[1]-2.83,1.59,PI,i<50?-.08:-.205,'stand']}
}
