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
 const trees=[],centerX=i=>i<12?-39.05:-24.95,site=i=>[centerX(i)+(i%6-2.5)*2.24,i%12<6?22.48:26.85];
 const gateX=i=>i<12?-34.04:-29.96;
 const borders=new T.Group(),boards=[];scene.add(borders);
 const timbers=[];
 function post(x,y,z,w,h,d,color){
  timbers.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,6.01+y,z),new T.Color(color)])
 }
 for(const i of [0,12]){
  const x=centerX(i);
  for(const side of [-1,1]){
   const u=x+side*6.51;
   for(const z of [21.7,23.2,26.35,27.8,29.25]){
    post(u,.35,z,.113,.7,.113,oak);post(u,.706,z,.145,.086,.145,gold)
   }
   for(const y of [.21,.51]){
    post(u,y,22.45,.082,.07,1.5,oak);post(u,y,27.8,.082,.07,2.9,oak)
   }
   post(gateX(i)+side*1.23,.74,21.4,.1,1.48,.1,oak)
  }
  post(gateX(i),1.12,21.4,2.65,.69,.08,dark);post(gateX(i),1.53,21.4,2.94,.115,.38,teal);
  post(gateX(i),1.596,21.4,2.94,.028,.38,gold);
  boards.push(sign(borders,'待认领',2.55,.61,gateX(i),7.13,21.348))
 }
 const fence=new T.InstancedMesh(cube,foliageForFence(),timbers.length);
 function foliageForFence(){return new T.MeshStandardMaterial({roughness:.84})}
 timbers.forEach(([mat,c],i)=>{fence.setMatrixAt(i,mat);fence.setColorAt(i,c)});borders.add(fence);
 function setBoards(owners){
  owners.forEach((name,i)=>{
   const old=boards[i],label=name?name+' 的庭院':'待认领';
   if(old.name===label)return;
   borders.remove(old);old.material.map.dispose();old.geometry.dispose();old.material.dispose();
   const next=boards[i]=sign(borders,label,2.55,.61,gateX(i*12),7.13,21.348);
   next.name=label;
   const back=next.clone();back.position.set(0,0,-.105);back.rotation.y=Math.PI;next.add(back)
  })
 }
 const landscape=[[-7.5,7.8,0,1.66],[-8.43,13.56,2,1.45],[-6.83,17,0,1.33],[7,7.37,0,1.55],[7.28,12.26,1,1.47],[7.13,16,0,1.62],[-3.86,18.96,2,1.44],[3.45,18.9,0,1.36]];
 const blossoms=[];
 const leafGeo=new T.IcosahedronGeometry(1,0),twigGeo=new T.CylinderGeometry(.58,1,1,8);
 const foliage=new T.MeshStandardMaterial({roughness:.88,side:T.DoubleSide});
 function plant(i,kind,decor){
  const [x,z]=decor||site(i),mini=!decor&&i%12>=6,tree=new T.Group(),top=new T.Group();
  tree.position.set(x,ocean.ground(x,z),z);tree.add(top);scene.add(tree);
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
  const n=decor?25:fir?52:kind===3?22:30;
  for(let j=0;j<n;j++){
   const u=j/n,a=j*2.4+i+.4*rand(),r=(.78+.19*rand())*(fir?(.92-u*.82)*(1-.22*((u*5)%1)):kind===1?.42+.36*sin(PI*u):kind===3?.7-.37*u:.97-.58*u*u);
   const y=tall*((fir?.31:kind===3?.39:.49)+u*(fir?.68:kind===3?.64:.53));
   const spread=decor?1.26+.36*sin(3*a):mini?1.23:1;
   const end=V(r*spread*sin(a),y+.13*rand()+(decor?.18*cos(3*a):0),r*spread*cos(a)),base=V(0,y-(fir?-.075:.41),0),fork=base.clone().lerp(end,.57);
   fork.y-=.07;stem(base,fork,.041*(1-.65*u));stem(fork,end,.024*(1-.54*u));
   for(let k=0;k<3;k++){
    const b=a+(k-1)*.39,p=end.clone().lerp(base,k*.23);p.x+=.145*sin(b-a)*cos(a);p.z-=.145*sin(b-a)*sin(a);p.y+=.08*(k%2);
    const size=(fir?.19:kind===1?.21:.265)*(.86+.37*rand())*(1-.28*u);
    add(leafGeo,colors[u>.6?2:1],p,size,size*(fir?.41:.72),size);
    for(let m=0;m<(decor||mini?10:18);m++){
     const angle=m*2.4,dy=m/(decor||mini?5:9)-1,rad=size*Math.sqrt(1-dy*dy)*(.86+.27*rand());
     const tip=p.clone().add(V(rad*sin(angle),dy*size*(fir?.46:.78),rad*cos(angle)));
     const c=colors[Math.max(0,Math.min(3,Math.floor(1+dy+rand()*1.5+u*.56)))];
     add(leafGeo,c,tip,kind===1?.079:.058,.022,fir?.141:.092);
     if(kind===3&&m===7&&k===0){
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
  if(!mini&&!decor)for(let j=0;j<20;j++){
   const a=j*PI/10;
   add(leafGeo,j%2?0xc7b297:0x99836a,V(.64*sin(a),.052,.64*cos(a)),.15,.135,.12);
   for(let k=0;k<4;k++)add(leafGeo,colors[2],V(.5*sin(a)+rand()*.17,.045,.5*cos(a)+rand()*.15),.052,.013,.032)
  }
  if(!mini&&!decor)stem(V(0,0,.89),V(0,.49,.89),.052,oak);
  for(const [geo,items] of parts){
   const m=new T.InstancedMesh(geo,foliage,items.length);
   items.forEach(([mat,c],j)=>{m.setMatrixAt(j,mat);m.setColorAt(j,c)});
   m.castShadow=m.receiveShadow=true;top.add(m)
  }
  if(decor){
   tree.name='花见 · '+i;tree.scale.set(decor[3]*1.12,decor[3],decor[3]);blossoms.push(tree);return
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
 landscape.forEach((d,i)=>plant(60+i,d[2],d));
 const drifting=new T.InstancedMesh(leafGeo,foliage,152);drifting.frustumCulled=false;scene.add(drifting);
 for(let i=0;i<152;i++)drifting.setColorAt(i,new T.Color(i%2?0xffd9df:0xffaabe));
 function petals(t,player){
  drifting.visible=Math.abs(player.x)<19&&player.z>0;
  if(!drifting.visible)return;
  for(let i=0;i<152;i++){
   const [x,z]=landscape[[0,2,3,5,7][i%5]],a=i*2.4+.36*t,u=(t*.151+i*.618)%1;
   temp.position.set(x+1.36*sin(a)+u*.81,1.27+(1-u)*3.12,z+1.57*cos(a*.74));
   temp.rotation.set(3.2*t+i,a,.8*sin(a));temp.scale.set(.035,.009,.053).multiplyScalar(Math.min(1,8*(1-u),10*u));temp.updateMatrix();
   drifting.setMatrixAt(i,temp.matrix)
  }
  drifting.instanceMatrix.needsUpdate=true
 }
 function plaque(a,info,i){
  const mini=i%12>=6,w=mini?.97:1.29,h=mini?.47:.55;
  const title=info.name||'小树 0'+(info.number||i+1);
  const old=a.userData.plaque;
  if(old){a.remove(old);old.material.map.dispose();old.material.dispose();old.geometry.dispose()}
  const board=sign(a,'',w,h,0,mini?.39:.53,mini?.285:.95,false);
  const map=board.material.map,c=map.image.getContext('2d'),height=map.image.height;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffdb92';c.font='bold 85px Microsoft YaHei,sans-serif';
  c.fillText(title,384,height*.26,693);c.fillStyle='#fffbe3';c.font='bold 59px Microsoft YaHei,sans-serif';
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
  petals(t,player);
  for(let i=0;i<24;i++){
   const entry=owned[i],current=trees[i];
   if(!entry){if(current)current.tree.visible=false;continue}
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
 return {update,start,setBoards,watchFire,available:()=>!active,near:p=>p.z<=2.4&&Math.hypot(p.x-X,p.z-2.2)<3.75,
  counter:[X,-1.28,1.59,PI,.05,'stand'],shore:fire=>[center,1.45,1.59,0,fire?.35:-.36,'stand'],
  garden:i=>[site(i)[0],site(i)[1]+(i%12<6?3.13:2.38),1.59,0,i%12<6?-.085:-.185,'stand']}
}
