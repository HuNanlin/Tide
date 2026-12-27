// Fixed world units are in metres. Weather and the float share the ocean clock.
export function buildPier(T,scene,ocean,register){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=2*Math.PI,ground=ocean.ground;
 let seed=250717;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const group=(x=0,y=0,z=0,p=scene)=>{const a=new T.Group();a.position.set(x,y,z);p.add(a);return a};
 const mat=(color,opts)=>new T.MeshStandardMaterial({color,roughness:.86,...opts});
 const box=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,14),sph=new T.SphereGeometry(1,16,12);
 const add=(par,geo,m,x,y,z,sx=1,sy=1,sz=1)=>{let a=new T.Mesh(geo,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.castShadow=a.receiveShadow=true;par.add(a);return a};
 const beam=(par,m,a,b,r)=>{const d=b.clone().sub(a),p=a.clone().lerp(b,.5);const obj=add(par,round,m,p.x,p.y,p.z,r,d.length(),r);obj.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return obj};
 const strand=(par,m,points,r)=>add(par,new T.TubeGeometry(new T.CatmullRomCurve3(points),12,r,5,false),m,0,0,0);
 const planks=[],stumps=[],nails=[],cords=[],brass=mat(0x79736a,{metalness:.26,roughness:.57}),rope=mat(0x948b77);
 const cv=document.createElement('canvas');cv.width=512;cv.height=128;const ctx=cv.getContext('2d');
 ctx.fillStyle='#ebdcc2';ctx.fillRect(0,0,512,128);
 for(let i=0;i<1500;i++){const y=rand()*128;ctx.strokeStyle='rgba(56,34,11,'+(rand()*.21)+')';ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(rand()*220,y+rand()*9,235+rand()*230,y-rand()*7,512,y);ctx.lineWidth=rand()*1.4;ctx.stroke()}
 const pixels=ctx.getImageData(0,0,512,128),texels=pixels.data;
 let saltSeed=4611;
 const rng=()=>((saltSeed=(Math.imul(saltSeed,1664525)+1013904223)>>>0)/4294967296);
 for(let y=0;y<128;y++){
  const groove=rng()*32-12;
  for(let x=0;x<512;x++){
   const q=(y*512+x)*4;
   const flecks=(rng()-.46)*39+groove+8*Math.cos(x*.046+y*.075)+7*Math.cos(y*.33+.66*Math.sin(x*.057));
   const grade=Math.min(1,.46+.23*Math.min(y,127-y));
   const grey=texels[q+1]*1.19;
   for(let k=0;k<3;k++)texels[q+k]=(.72*grey+.28*texels[q+k]+flecks)*grade;
  }
 }
 ctx.putImageData(pixels,0,0);
 const grain=new T.CanvasTexture(cv);grain.colorSpace=T.SRGBColorSpace;grain.anisotropy=5;
 grain.wrapS=grain.wrapT=T.RepeatWrapping;
 const poleMap=grain.clone();poleMap.rotation=Math.PI/2;poleMap.needsUpdate=true;
 const wood=mat(0xffffff,{map:grain,bumpMap:grain,bumpScale:.003,roughness:.78});
 const scrub=mat(0xbdb9a9,{map:poleMap,bumpMap:poleMap,bumpScale:.005});
 // Weathering follows the world-space waterline instead of the individual logs' UVs.
 scrub.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vTimber;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec4 polePos=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    polePos=instanceMatrix*polePos;
   #endif
   vTimber=(modelMatrix*polePos).xyz;`);
  shader.fragmentShader='varying vec3 vTimber;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float porous=texture2D(map,vTimber.xz*2.3+vec2(vTimber.y*.35,vTimber.y*.81)).g;
    float moss=1.-smoothstep(.12,.52,vTimber.y+.165*porous);
    diffuseColor.rgb*=mix(vec3(.23,.34,.245),vec3(.82+.54*porous),1.-moss);
    diffuseColor.rgb+=vec3(.215,.221,.192)*smoothstep(.74,.91,porous)*moss;
  `);
 };
 // Three connected platforms share a single footprint for walking, picking and lights.
 const spots=[],colliders=[],spineEnd=-14.08,tip=-19.36,wingBack=-14.56,wingTip=-18.64;
 function contains(x,z,pad=0){
  const dx=Math.abs(x+2);
  // At the flush sand landing let a diagonal step enter before narrowing the lane.
  return z<=.8&&z>=tip+pad&&(dx<=1.025-pad*T.MathUtils.clamp((.68-z)/.24,0,1) ||
   z<=spineEnd-pad&&dx<=3.2-pad || z<=wingBack-pad&&z>=wingTip+pad&&dx<=9.8-pad);
 }
 // Leave a clear stance between the fishing chairs before lowering a lantern.
 const openings=[{x:-2,z:tip+.44}];
 for(const side of [-1,1]){
  for(const dx of [2.18,4.13,5.86,6.92,8.91])openings.push({x:-2+side*dx,z:(dx<3?tip:wingTip)+.44});
  openings.push({x:-2+side*9.3,z:-15.95,side});
 }
 function launch(x,z){
  if(z>spineEnd+.6)return {x:-2+(x< -2?-1:1)*1.67,z};
  const dist=p=>Math.hypot(x-p.x,z-p.z),a=openings.reduce((best,p)=>dist(p)<dist(best)?p:best);
  return {x:a.x+(a.side||0)*1.13,z:a.z-(a.side?0:1.07),approach:dist(a)>.36?a:null};
 }
 // Static timber, hardware and fabric are batched by material, not by seat.
 const batch=(geo,material,arr)=>{
  const o=new T.InstancedMesh(geo,material,arr.length),d=new T.Object3D();
  arr.forEach(([x,y,z,sx,sy,sz,color,rot=0],i)=>{
   d.position.set(x,y,z);d.scale.set(sx,sy,sz);
   if(rot.isQuaternion)d.quaternion.copy(rot);else d.rotation.set(0,rot,0);
   d.updateMatrix();o.setMatrixAt(i,d.matrix);o.setColorAt(i,new T.Color(color));
  });
  o.castShadow=o.receiveShadow=true;scene.add(o);return o;
 };
 const frame=[],canvas=[],lens=[],shades=[],rings=[],up=V(0,1,0),gold=0xe6bc7c,teak=0xbd8d61;
 const tie=(arr,a,b,r,tint)=>{
  const d=b.clone().sub(a),mid=a.clone().lerp(b,.5);
  arr.push([mid.x,mid.y,mid.z,r,d.length(),r,tint,new T.Quaternion().setFromUnitVectors(up,d.normalize())]);
 };
 const cable=(x,z,X,Z)=>{
  let a=V(x,1.31,z);
  for(let i=1;i<=8;i++){
   const t=i/8,b=V(x+t*(X-x),1.31-.88*t*(1-t),z+t*(Z-z));
   tie(cords,a,b,.019,0xf5e5c8);a=b;
  }
 };
 function post(x,z,lit=false){
  const cap=lit?1.49:1.37+rand()*.1;
  stumps.push([x,(cap-1.8)/2,z,.1,cap+1.8,.1,0xbba68e,rand()]);
  for(let j=0;j<3;j++)cords.push([x,1.25+j*.026,z,.108,.024,.108,0xe9ddcc]);
  colliders.push([x-.104,x+.104,z-.104,z+.104]);
  if(!lit)return;
  frame.push([x,cap+.016,z,.121,.043,.121,0x657776],[x,cap+.037,z,.101,.009,.101,gold],
   [x,cap+.289,z,.041,.028,.041,gold]);
  lens.push([x,cap+.131,z,.074,.184,.074,0xfff4cd]);
  for(let i=0;i<4;i++){
   const a=i*TAU/4+.7854;
   frame.push([x+.075*Math.cos(a),cap+.131,z+.075*Math.sin(a),.007,.185,.007,0x557176]);
  }
  shades.push([x,cap+.245,z,.12,.066,.12,0x537578]);
 }
 const plank=(x,z,width)=>{
  const shade=[0xb49c85,0xc5ae96,0xb9a08a,0xa38e7e,0xc5b097][Math.floor(rand()*5)];
  planks.push([x,.847+rand()*.006,z,width-.007,.102,.225,shade,(rand()-.5)*.002]);
  for(const side of [-1,1])nails.push([x+side*(width*.5-.115),.905,z,.013,.004,.013,0xe7dfce]);
 };
 for(let i=0;i<62;i++)plank(-2,.8-(i+.5)*.24,2.05);
 for(let i=0;i<22;i++){
  const z=spineEnd-(i+.5)*.24;
  for(const side of [-1,1]){
   plank(-2+side*1.6,z,3.2);
   if(i>=2&&i<19){
    const joint=i%2===0?3.64:2.96;
    plank(-2+side*(3.2+.5*joint),z,joint);
    plank(-2+side*(6.5+.5*joint),z,6.6-joint);
   }
  }
 }
 for(const side of [-1,1]){
  planks.push([-2+.81*side,.72,-9.28,.15,.2,20.2,0x947b64],
   [-2+side*9.7,.722,-16.6,.19,.215,4.07,teak],[-2+side*3.1,.72,-16.72,.2,.23,5.26,teak]);
  for(let i=0;i<=5;i++){
   const x=-2+side*.91,z=.4-2.4*i;
   post(x,z,i===(side<0?2:4));
   if(i!==3&&i!==5)cable(x,z,x,z-2.4);
  }
  // Short ropes line the shoreward edge only. The water-facing edge stays open.
  post(-2+side*.91,-14,true);
  const rail=[[.91,-14],[3.06,-14.21],[5.26,-14.7],[7.45,-14.7],[9.63,-14.7]];
  rail.forEach(([offset,z],i)=>{
   if(!i)return;
   const x=-2+side*offset,px=-2+side*rail[i-1][0],pz=rail[i-1][1];
   post(x,z,i===2||i===4);cable(px,pz,x,z);
   colliders.push([Math.min(px,x),Math.max(px,x),z-.04,pz+.04]);
  });
  for(const offset of [3.78,5.5,7.27,9.63])post(-2+side*offset,-18.49,offset===9.63);
  post(-2+side*.78,-19.21,true);post(-2+side*3.03,-19.21);
  for(const z of [-14.73,-16.49,-18.48])planks.push([-2+side*6.5,.7,z,6.57,.24,.19,0x9e7e60]);
  // Each life buoy hangs from a short bracket, outside the circulation lane.
  const bx=-2+side*5.26;
  for(let j=0;j<16;j++){
   const point=a=>V(bx+.243*Math.cos(a),1.162+.243*Math.sin(a),-14.52);
   tie(rings,point(j*TAU/16),point((j+1.08)*TAU/16),.064,j%4?0xe66035:0xfff0d1);
  }
 }
 for(const z of [-14.27,-16.6,-19.21])planks.push([-2,.694,z,6.34,.25,.18,0x9e7e60]);
 // The stencilled numbers on all 14 sling backs use a single small texture.
 const labels=document.createElement('canvas');labels.width=1024;labels.height=128;
 const paint=labels.getContext('2d'),verts=[],uvs=[];
 paint.font='bold 46px sans-serif';paint.textAlign='center';paint.textBaseline='middle';
 const pick= new T.MeshBasicMaterial({visible:false});
 function seat(side,offset,z,index){
  const x=-2+side*offset,lateral=index>=5,yaw=lateral?side*Math.PI/2:0;
  const num=String(spots.length+1).padStart(2,'0'),id=18+spots.length;
  const axis=new T.Quaternion().setFromAxisAngle(up,-yaw),lean=.27;
  const local=(a,b,c)=>V(a,b,c).applyQuaternion(axis).add(V(x,.903,z));
  const spot={id,x,z,yaw,seatY:.4,kind:'fishing',name:(side<0?'西翼 ':'东翼 ')+num,
   approach:lateral?{x:x+side*.11,z:z-.66}:{x:x-side*.75,z:z-.11},
   aim:{x:x+6.8*Math.sin(yaw),z:z-6.8*Math.cos(yaw)}};
  spots.push(spot);colliders.push([x-.33,x+.33,z-.33,z+.33]);
  const hit=new T.Mesh(box,pick);hit.scale.set(.8,1.035,.85);
  hit.position.copy(local(0,.518,.04));hit.quaternion.copy(axis);scene.add(hit);
  hit.userData.spot=spot;register(hit,'fishseat');
  const slat=(arr,a,b,c,w,h,d,color,tilt=0)=>{
   const p=local(a,b,c),q=axis.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),tilt));
   arr.push([p.x,p.y,p.z,w,h,d,color,q]);
  };
  for(const sign of [-1,1]){
   const a=.313*sign;
   tie(frame,local(a,.018,-.322),local(a,.604,.263),.026,0x506e72);
   tie(frame,local(a,.018,.329),local(a,.61,-.299),.026,0x476061);
   tie(frame,local(a,.366,.176),local(a,1.036,.361),.027,0x486366);
   for(const c of [-.321,.329])slat(canvas,a,.026,c,.07,.047,.075,0x344749);
   slat(planks,a,.61,-.014,.089,.048,.59,teak);
   tie(frame,local(a,.32,-.029),local(a+sign*.042,.32,-.029),.041,gold);
   tie(frame,local(a,.59,-.294),local(a,.635,-.294),.011,gold);
  }
  const tint=[0x2e7b7f,0xd56e50,0x406181,0x2a8988,0xd9744e,0x48708a,0x2c7879][index];
  for(let i=-4;i<=4;i++){
   const color=i%2?0xf6e8c9:tint;
   slat(canvas,i*.067,.378,-.063,.0672,.046,.483,color);
   slat(canvas,i*.067,.704,.268,.0672,.643,.032,color,lean);
  }
  slat(canvas,0,.989,.347,.606,.052,.049,tint,lean);
  slat(canvas,0,.39,-.294,.606,.048,.046,tint);
  const u=((id-18)%8)*128,v=Math.floor((id-18)/8)*64;
  paint.fillStyle='#233f48';paint.fillRect(u,v,128,64);
  paint.strokeStyle='#d9ba85';paint.lineWidth=2;paint.strokeRect(u+4,v+4,120,56);
  paint.fillStyle='#fff2d3';paint.fillText(num,u+64,v+34);
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const h=.064+b*.15,p=local((a-.5)*.3,.704+h*Math.cos(lean)-.008,.268+h*Math.sin(lean)+.026);
   verts.push(p.x,p.y,p.z);uvs.push((u+1+126*a)/1024,1-(v+63-62*b)/128);
  }
 }
 for(const side of [-1,1]){
  [1.45,2.91,4.65,6.36,8.1].forEach((offset,i)=>seat(side,offset,i<2?-18.43:i<4?-17.86:-17.61,i));
  seat(side,8.94,-16.6,5);seat(side,8.94,-15.3,6);
 }
 const labelGeo=new T.BufferGeometry(),labelMap=new T.CanvasTexture(labels);
 labelMap.colorSpace=T.SRGBColorSpace;labelMap.anisotropy=4;
 labelGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 labelGeo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));labelGeo.computeVertexNormals();
 add(scene,labelGeo,mat(0xffffff,{map:labelMap}),0,0,0);
 planks.push([-2,.742,-16.72,.17,.14,5.27,0x7c614d]);
 // Warm hanging lanterns run along both rails, above the first-person eye.
 // A single shadowless source lights the timber and all ten residents.
 const fairLight=new T.PointLight(0xffd59b,0,10.8,1.22);
 fairLight.position.set(-2,4.42,-8.74);scene.add(fairLight);
 const festoons=[];
 for(const side of [-1,1]){
  const x=-2+side*1.08;
  for(let i=0;i<4;i++){
   const z=.4-i*4.8;
   frame.push([x,2.22,z,.036,2.53,.036,0x95775c],[x,3.48,z,.06,.062,.06,gold]);
   if(i===3)break;
   let a=V(x,3.43,z);
   for(let j=1;j<=12;j++){
    const u=j/12,b=V(x,3.43-1.64*u*(1-u),z-4.8*u);
    tie(cords,a,b,.009,0x775247);a=b;
    if(j%2||j===12)continue;
    const large=j===6,r=large?.139:.055;
    frame.push([x,a.y-.032,a.z,.022,.081,.022,0x8f5f3e]);
    festoons.push([x,a.y-.07-r,a.z,r,r*1.13,r,large?0xff7738:j===2||j===10?0xffd688:0xffaaa1]);
    if(large){
     for(const h of [-.074,-.364])frame.push([x,a.y+h,a.z,.075,.021,.075,gold]);
     frame.push([x,a.y-.437,a.z,.016,.126,.016,0xd13b31]);
    }
   }
  }
 }
 const festivalBulbs=new T.MeshBasicMaterial({color:0xffffff});
 const hanging=batch(new T.SphereGeometry(1,10,8),festivalBulbs,festoons);
 hanging.castShadow=hanging.receiveShadow=false;
 batch(box,wood,planks);batch(round,brass,nails);batch(round,scrub,stumps);batch(new T.CylinderGeometry(1,1,1,7),rope,cords);
 batch(new T.CylinderGeometry(1,1,1,9),mat(0xffffff,{metalness:.26,roughness:.52}),frame);
 batch(box,mat(0xffffff),canvas);batch(round,mat(0xffffff),rings);
 const glow=mat(0xffe4bc,{emissive:0xffb66b,roughness:.27}),pierLights=[glow];
 batch(round,glow,lens);batch(new T.CylinderGeometry(.33,1,1,12),brass,shades);
 // Local occlusion stays visible when mobile quality disables shadow maps.
 const shade=document.createElement('canvas');shade.width=shade.height=64;
 const ink=shade.getContext('2d'),washout=ink.createRadialGradient(32,32,2,32,32,32);
 washout.addColorStop(0,'#30190359');washout.addColorStop(.58,'#30190339');washout.addColorStop(1,'#30190300');
 ink.fillStyle=washout;ink.fillRect(0,0,64,64);
 const contact=batch(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({
  map:new T.CanvasTexture(shade),transparent:true,depthWrite:false
 }),spots.map(s=>[s.x,.907,s.z,1.28,1,1.27,0xffffff]));
 contact.castShadow=contact.receiveShadow=false;
 const bucket=group(1.65,.907,-15.02),iron=mat(0x788886,{roughness:.44,metalness:.37});
 add(bucket,new T.CylinderGeometry(.18,.135,.315,20,1,true),iron,0,.16,0);iron.side=T.DoubleSide;
 add(bucket,round,mat(0x39565c),0,.21,0,.161,.01,.161);
 strand(bucket,iron,[V(-.18,.26,0),V(0,.453,.015),V(.18,.26,0)],.009);register(bucket,'fish');
 colliders.push([1.46,1.84,-15.21,-14.83]);
 const rod=group(1.96,1.05,-14.89);rod.rotation.y=Math.PI;
 const stick=new T.CylinderGeometry(.007,.023,2.74,9),rodMat=mat(0x4e392b);
 const body=add(rod,stick,rodMat,0,.71,-1.17);body.rotation.x=-1.025;
 beam(rod,scrub,V(0,0,0),V(0,.27,-.44),.035);add(rod,round,brass,.045,.18,-.21,.083,.065,.083).rotation.z=Math.PI/2;
 register(rod,'fish');
 // Keep saved shell indices at their original fifth-edition locations.
 seed=3337881493;
 const shells=[],shellGeo=new T.SphereGeometry(1,50,17,0,TAU,0,1.51);
 const p=shellGeo.attributes.position;
 const shellPigment=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),a=Math.atan2(x,z+1),rho=Math.hypot(x,z+1);
  const ray=Math.cos(42*a),crest=Math.cos(56*rho+.6*ray);
  const ivory=.74+.139*ray+.070*crest+.11*rng(),center=.48+.52*Math.min(1,rho);
  p.setY(i,p.getY(i)*(.86+.11*ray+.025*crest));p.setX(i,x*(.81+.31*z)*(.99+.018*ray));
  shellPigment.push(ivory,ivory*center,ivory*center*.91);
 }
 shellGeo.setAttribute('color',new T.Float32BufferAttribute(shellPigment,3));
 shellGeo.computeVertexNormals();
 for(let i=0;i<30;i++){
  const x=rand()*22-11,z=rand()*6.8-3.5;if(Math.abs(x+2)<1.3||x>1&&x<6&&z<.1)continue;
  const s=.052+.036*rng(),y=ground(x,z);
  const a=add(scene,shellGeo,mat([0xf3d5bf,0xf9f2e2,0xd5aa92][i%3],{vertexColors:true}),x,y-.001,z,s,.38*s,1.04*s);
  a.rotation.set(-Math.atan((ground(x,z+.05)-ground(x,z-.05))*10),rand()*6,Math.atan((ground(x+.05,z)-ground(x-.05,z))*10),'XZY');register(a,'shell');shells.push(a);
 }
 function sandFort(){
  const fort=group(),clay=mat(0xd3ac80),shell=mat(0xfde2ac);
  const grain=new Uint8Array(128*128*4);
  for(let i=0;i<grain.length;i+=4){
   const u=168+Math.floor(rng()*87);grain.set([u,u,u,255],i);
  }
  const grit=new T.DataTexture(grain,128,128);
  grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.repeat.set(3,2);grit.needsUpdate=true;
  clay.map=grit;clay.bumpMap=grit;clay.bumpScale=.003;
  const mound=group(0,0,0,fort);
  add(mound,sph,clay,0,.04,0,.81,.235,.73);
  add(mound,new T.CylinderGeometry(.43,.58,.32,24),clay,0,.227,0);
  for(let i=0;i<15;i++){
   const a=i*2.4;
   add(mound,sph,i%4===0?shell:clay,.60*Math.cos(a),.12+.036*rng(),.57*Math.sin(a),.024+rng()*.042,.026,.054);
  }
  for(const x of [-.315,.315])for(const z of [-.32,.32]){
   const turret=group(x,0,z,fort);
   add(turret,new T.CylinderGeometry(.147,.224,.52,20),clay,0,.31,0);
   add(turret,new T.CylinderGeometry(.18,.158,.074,20),clay,0,.552,0);
   for(let j=0;j<6;j++){let u=j*Math.PI/3;add(turret,box,clay,Math.sin(u)*.135,.613,Math.cos(u)*.135,.075,.077,.069).rotation.y=u}
  }
  const keep=group(0,0,0,fort);
  add(keep,new T.CylinderGeometry(.14,.226,.43,18),clay,0,.567,0);
  add(keep,new T.ConeGeometry(.197,.24,18),clay,0,.884,0);
  beam(keep,scrub,V(0,.82,0),V(0,1.195,0),.009);
  const pennant=add(keep,new T.PlaneGeometry(.24,.13,9,3),mat(0xc54e30,{side:T.DoubleSide}),.115,1.13,0);
  function update(x,z,progress,wash,t){
    fort.visible=true;fort.position.set(x,ground(x,z)-.05,z);
    fort.scale.y=wash;
    fort.children.forEach((a,i)=>{
      const f=T.MathUtils.smoothstep(progress,i*.128,i*.128+.28);
      a.visible=f>.002;a.scale.y=f;a.scale.x=a.scale.z=.78+.22*f;
    });
    const v=pennant.geometry.attributes.position;
    for(let j=0;j<v.count;j++)v.setZ(j,.036*Math.sin(7*t-v.getX(j)*27)*(v.getX(j)+.12)*4);
    v.needsUpdate=true;
  }
  return {fort,update};
 }
 const built=sandFort(),castle=built.fort;register(castle,'castle');
 const lanterns=[];
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=96;
 const g=glowCanvas.getContext('2d'),grad=g.createRadialGradient(48,48,3,48,48,48);
 grad.addColorStop(0,'#ffca73');grad.addColorStop(.35,'#ff9b3a66');grad.addColorStop(1,'#ff822000');g.fillStyle=grad;g.fillRect(0,0,96,96);
 const haloMat=new T.SpriteMaterial({map:new T.CanvasTexture(glowCanvas),depthWrite:false,blending:T.AdditiveBlending,opacity:.55});
 // Two offset whorls of cupped silk petals, a gilt rim and a teardrop wick.
 // Vertex colours carry the glow even at midnight, without adding real lights.
 function blossom(){
  const positions=[],colors=[],triangles=[];
  function sheet(rows,cols,sample){
   for(let r=0;r<=rows;r++)for(let j=0;j<=cols;j++){
    const [x,y,z,c]=sample(r/rows,j/cols),i=positions.length/3;
    positions.push(x,y,z);colors.push(c.r,c.g,c.b);
    if(r&&j)triangles.push(i-cols-2,i-1,i,i-cols-2,i,i-cols-1);
   }
  }
  for(let layer=0;layer<2;layer++)for(let k=0;k<8;k++){
   sheet(4,4,(u,v)=>{
    const a=(k+layer*.5)*TAU/8+(v-.5)*1.14*(1-u**3);
    const radius=.042+(.255-layer*.105)*u+.033*Math.sin(u*Math.PI);
    const y=.044+(.10+layer*.087)*u**2+.05*u*(2*v-1)**2;
    const color=new T.Color(0xffdf84).multiplyScalar(2.5).lerp(new T.Color(layer?0xff805c:0xda3154),Math.sqrt(u));
    if(u===1||!v||v===1)color.lerp(new T.Color(0xffb37a),.48);
    return [radius*Math.cos(a),y,radius*Math.sin(a),color];
   });
  }
  const profile=[[0,.01,0x226665],[.137,.013,0x347c67],[.16,.045,0xf6a834],[.08,.069,0xff9624],[.055,.135,0xffd163],[.04,.14,0xfc9133],[.02,.161,0xffed88],[.034,.204,0xfffaaf],[0,.293,0xffbe4f]];
  sheet(profile.length-1,16,(u,v)=>{
   const [r,y,c]=profile[Math.round(u*(profile.length-1))];
   return [r*Math.cos(v*TAU)+.018*u**9,y,r*Math.sin(v*TAU),new T.Color(c).multiplyScalar(u>.45?3:1)];
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(triangles);
  return geo;
 }
 const silk=blossom(),lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const gleam=new T.MeshBasicMaterial({map:haloMat.map,side:T.DoubleSide,transparent:true,opacity:.69,depthWrite:false,blending:T.AdditiveBlending});
 const streak=new T.PlaneGeometry(.91,1.75).rotateX(-Math.PI/2);
 function lantern(x,z,t,held=false){
  let l;
  if(lanterns.length>=12){
   const i=lanterns.findIndex(a=>!a.held);
   if(i>=0)l=lanterns.splice(i,1)[0];
  }
  if(!l){
   const o=group(),reflection=new T.Mesh(streak,gleam),halo=new T.Sprite(haloMat);
   o.name='海棠莲灯';o.add(new T.Mesh(silk,lit),reflection,halo);
   reflection.position.set(0,.014,.24);halo.position.y=.18;halo.renderOrder=4;
   l={o,reflection,halo};
  }
  Object.assign(l,{x,z,t,held});l.o.visible=true;lanterns.push(l);if(!held)ocean.ripple(x,z,t);return l;
 }
 // The procession does not use up the player lamp pool. Submit all the
 // flowers, reflected light and crossed glows in three instanced batches.
 let parade;
 function floatLotuses(poses){
  if(!parade&&!poses.length)return;
  if(!parade){
   const petals=new T.InstancedMesh(silk,lit,64),wake=new T.InstancedMesh(streak,gleam,64);
   const glow=new T.InstancedMesh(new T.PlaneGeometry(1.07,1.07),gleam,128);
   parade=[petals,wake,glow];scene.add(...parade);
   for(const m of parade){m.frustumCulled=false;m.name='灯会 · 莲灯';m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
  }
  const [petals,wake,glow]=parade;
  for(const m of parade)m.count=0;
  const q=petals.userData.pose??=new T.Object3D();
  for(const {x,y,z,yaw,tilt,size,held} of poses){
   q.position.set(x,y,z);q.rotation.set(tilt,yaw,tilt*.5);q.scale.setScalar(size);q.updateMatrix();
   petals.setMatrixAt(petals.count++,q.matrix);
   if(!held){
    q.position.set(x,y+.012,z+.12);q.rotation.set(0,0,0);q.updateMatrix();wake.setMatrixAt(wake.count++,q.matrix);
   }
   q.position.set(x,y+.16*size,z);q.scale.setScalar(size*(.87+tilt));q.rotation.set(0,0,0);
   for(const a of [0,Math.PI/2]){q.rotation.y=a;q.updateMatrix();glow.setMatrixAt(glow.count++,q.matrix)}
  }
  for(const m of parade){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true}
 }
 // Each touched block shares the exact vertices and diagonals of the sand.
 // A stroke crossing a boundary is rasterised on both sides with padded UVs.
 const marks=new Map(),patchCells=19,px=512,pad=5,inner=px-2*pad;
 const sand=ocean.beach.geometry,source=sand.attributes.position;
 const cols=sand.parameters.widthSegments,rows=sand.parameters.heightSegments;
 const xs=[],zs=[];
 for(let i=0;i<=cols;i+=patchCells)xs.push(source.getX(i));
 for(let j=0;j<=rows;j+=patchCells)zs.push(source.getZ(j*(cols+1)));
 if(cols%patchCells)xs.push(source.getX(cols));
 if(rows%patchCells)zs.push(source.getZ(rows*(cols+1)));
 let lastStroke=null,sweep=0;
 function patch(i,j){
  const key=i+'_'+j;
  if(marks.has(key))return marks.get(key);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=px;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const x0=xs[i],z0=zs[j],sx=inner/(xs[i+1]-x0),sz=inner/(zs[j+1]-z0);
  const w=Math.min(cols-i*patchCells,patchCells),h=Math.min(rows-j*patchCells,patchCells);
  const geo=new T.PlaneGeometry(1,1,w,h);
  for(let b=0;b<=h;b++)for(let a=0;a<=w;a++){
   const k=(j*patchCells+b)*(cols+1)+i*patchCells+a,m=b*(w+1)+a;
   const x=source.getX(k),z=source.getZ(k);
   geo.attributes.position.setXYZ(m,x,source.getY(k)+.002,z);
   geo.attributes.uv.setXY(m,(pad+(x-x0)*sx)/px,1-(pad+(z-z0)*sz)/px);
  }
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1}));
  mesh.name='Tide marks '+key;mesh.receiveShadow=true;mesh.renderOrder=1;scene.add(mesh);
  const part={ctx,map,x0,z0,sx,sz,rim:new Float32Array(65),first:px};
  marks.set(key,part);return part;
 }
 function draw(v,from=undefined){
  if(!v){lastStroke=null;return}
  const a=from||lastStroke||v;if(!from)lastStroke=v;
  const left=Math.min(a.x,v.x)-.048,right=Math.max(a.x,v.x)+.048;
  const back=Math.min(a.z,v.z)-.048,front=Math.max(a.z,v.z)+.048;
  for(let j=0;j<zs.length-1;j++)if(back<zs[j+1]&&front>zs[j]){
   for(let i=0;i<xs.length-1;i++)if(left<xs[i+1]&&right>xs[i]){
    const tile=patch(i,j),{ctx,map,x0,z0,sx,sz,rim}=tile;
    const X=pad+(a.x-x0)*sx,Y=pad+(a.z-z0)*sz,x=pad+(v.x-x0)*sx,y=pad+(v.z-z0)*sz;
    ctx.globalCompositeOperation='source-over';ctx.lineCap='round';
    for(const [dy,w,color] of [[.009,.066,'#6b513333'],[.014,.048,'#ffedd1ad'],[0,.043,'#835832cf'],[-.006,.023,'#3f2b18bf']]){
     ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,w*sx);ctx.beginPath();
     ctx.moveTo(X,Y+dy*sz);ctx.lineTo(x+.01,y+dy*sz);ctx.stroke();
    }
    tile.first=Math.min(tile.first,Y-6,y-6);
    rim.fill(0,Math.max(0,Math.floor((Math.min(X,x)-8)/8)),Math.max(0,Math.ceil((Math.max(X,x)+8)/8)+1));
    map.needsUpdate=true;
   }
  }
 }
 function wash(t){
  if(t<sweep||!marks.size)return;
  sweep=t+.16;
  for(const {ctx,map,x0,z0,sx,sz,rim,first} of marks.values()){
   if(z0> -3)continue;
   let fresh=false;ctx.beginPath();ctx.moveTo(0,0);
   for(let i=0;i<rim.length;i++){
    const x=x0+(i*8-pad)/sx,y=pad+(ocean.shore(x,t)-z0)*sz;
    if(y>=first&&y>rim[i]+.25){rim[i]=y;fresh=true}
    ctx.lineTo(i*8,y);
   }
   if(fresh){ctx.lineTo(px,0);ctx.closePath();ctx.globalCompositeOperation='destination-out';ctx.fill();map.needsUpdate=true}
  }
 }
 const prints=[],footGeo=new T.CircleGeometry(1,14);footGeo.rotateX(-Math.PI/2);
 function foot(x,z,yaw,t,side){
  x+=.1*Math.cos(yaw)*side;z+=.1*Math.sin(yaw)*side;
  const f=prints.length<36?add(scene,footGeo,new T.MeshBasicMaterial({color:0x593e27,transparent:true,depthWrite:false}),0,0,0,.042,1,.123):prints.shift();
  f.castShadow=false;f.position.set(x,ground(x,z)+.013,z);f.rotation.set(-Math.atan((ground(x,z+.05)-ground(x,z-.05))*10),-yaw+side*.08,Math.atan((ground(x+.05,z)-ground(x-.05,z))*10),'XZY');f.userData.at=t;f.visible=true;prints.push(f);
 }
 function update(t,env,state){
  rod.visible=!state.holdingRod;
  for(const f of prints){const age=t-f.userData.at;if(age>60||ocean.shore(f.position.x,t)>f.position.z)f.visible=false;f.material.opacity=.29*Math.max(0,1-age/60)}
  wash(t);
  fairLight.intensity=env.dusk*4.6+env.night*16.5;
  festivalBulbs.color.setScalar(.64+env.dusk*.53+env.night*1.24);
  for(const m of pierLights)m.emissiveIntensity=.005+env.dusk*.64+env.night*2.7;
  for(const l of lanterns){
   l.reflection.visible=!l.held;
   l.halo.scale.setScalar(1.12+.083*Math.sin(t*12+l.x));
   if(l.held)continue;
   const age=t-l.t;l.o.visible=age<230;if(!l.o.visible)continue;
   // On the landward side, a lateral current carries lamps around the two wings.
   const inside=l.z>spineEnd,side=l.x< -2?-1:1;
   const x=l.x+side*(age*(inside?.083:.028)+.12*Math.sin(age*.52));
   let z=l.z-age*.108;
   if(inside)z=Math.max(z,spineEnd+.57-Math.max(0,Math.abs(x+2)-10.43)*1.3);
   l.o.position.set(x,ocean.waterHeight(x,z,t)+.025,z);l.o.rotation.set(Math.sin(t*1.37+x)*.072,t*.12+l.x,Math.cos(t*.97+z)*.07);
  }
  const task=state.tasks.castle;castle.visible=!!task&&task.end>Date.now();
  if(castle.visible){
   const x=Number.isFinite(task.x)?task.x:2.65,z=Number.isFinite(task.z)?task.z:-2.35;
   const age=Date.now()-task.start;
   const wash=1-.32*Math.min(1,Math.max(0,ocean.shore(x,t)-z+.45));
   built.update(x,z,Math.min(1,age/3170),wash*Math.min(1,(task.end-Date.now())/2700000),t);
  }
 }
 return {update,draw,lantern,floatLotuses,foot,shells,sandFort,spots,colliders,contains,launch};
}
