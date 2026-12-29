import {memorialGrove} from './grove.js';
// A walk-up counter on the picnic lawn. The server confirms each public fireworks display.
export function beachMarket(T,scene,ocean,avatar,register,hotspots){
 const {sin,cos,PI}=Math,clamp=v=>Math.min(1,Math.max(0,v)),ease=v=>clamp(v)**2*(3-2*clamp(v));
 const X=6.4,Y=1.24,Z=36.7,shop=new T.Group();
 shop.position.set(X,Y,Z);scene.add(shop);register(shop,'shop');
 const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,12,8),can=new T.CylinderGeometry(.5,.42,1,14);
 const teal=0x186862,dark=0x124046,cream=0xffedbc,red=0xe95239,gold=0xf9b44c,oak=0xae6137;
 shop.name='潮汐小铺 · 海棠木亭';
 const temp=new T.Object3D(),batches=new Map();
 const walnut=0x583023,cedar=0xb36436,amber=0xd69554,gilt=0xe2b668,ink=0x143337,jade=0x256060;
 const timber=new T.MeshStandardMaterial({roughness:.71});
 // Keep the grain, the ribs of the roof and the lit paper in separate material batches.
 timber.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 localGrain;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalGrain=position+vec3(float(gl_InstanceID)*.17);');
  shader.fragmentShader='varying vec3 localGrain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float u=localGrain.x*73.+localGrain.z*53.+.79*sin(localGrain.y*9.+localGrain.x);
   diffuseColor.rgb*=.95+.051*sin(u)+.039*sin(u*2.83);
   totalEmissiveRadiance+=diffuseColor.rgb*.14;`)
 };
 const ceramic=new T.MeshStandardMaterial({roughness:.36,metalness:.14});
 ceramic.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.27;')
 };
 const silk=new T.MeshBasicMaterial({toneMapped:false});
 const barrel=new T.CylinderGeometry(.5,.5,1,20);
 const ring=new T.TorusGeometry(1,.037,6,48);
 function form(g,c,x,y,z,w,h,d,roll=0,mat=timber,turn=0){
  const key=g.uuid+mat.uuid;
  if(!batches.has(key))batches.set(key,{g,mat,parts:[]});
  temp.position.set(x,y,z);temp.rotation.set(0,turn,roll);temp.scale.set(w,h,d);temp.updateMatrix();
  batches.get(key).parts.push([temp.matrix.clone(),new T.Color(c)])
 }
 const beam=(...v)=>form(cube,...v),round=(...v)=>form(barrel,...v);
 const lit=(x,y,z,w,h,d,c=0xffda91)=>beam(c,x,y,z,w,h,d,0,silk);
 beam(walnut,0,.065,0,4.29,.17,3.19);
 for(let i=-11;i<=11;i++)beam(i%2?cedar:amber,i*.182,.155,0,.176,.035,3.09);
 beam(ink,0,1.4,1.48,4.17,2.56,.16);
 for(let i=-17;i<=17;i++)beam(i%2?walnut:0x75412c,i*.118,1.38,1.379,.109,2.49,.073);
 // Open gable with a bronze sun and fan of rafters. Eaves rise at the tips.
 for(let i=-20;i<=20;i++){
  const x=i*.102,h=1.01-.43*Math.abs(x);
  beam(i%2?jade:ink,x,2.54+h/2,-1.54,.104,h,.1)
 }
 for(let i=-6;i<=6;i++){
  const a=i*.225,len=.72/(cos(a)+.42*Math.abs(sin(a)));
  beam(amber,len*.5*sin(a),2.77+len*.5*cos(a),-1.617,.024,len,.027,-a)
 }
 form(orb,0xffcb74,0,2.88,-1.66,.267,.267,.05,0,silk);
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const a=[0,1.24,2.12][j],b=[1.24,2.12,2.57][j],level=[3.6,3.06,2.79,2.82];
   const x=s*(a+b)/2,y=(level[j]+level[j+1])/2,len=Math.hypot(b-a,level[j]-level[j+1])+.022;
   const angle=s*Math.atan2(level[j+1]-level[j],b-a);
   beam(ink,x,y,0,len,.125,4.12,angle,ceramic);
   for(let t=-11;t<=11;t++)beam(jade,x,y+.065,t*.181,len,.056,.047,angle,ceramic);
   for(const z of [-2.074,2.074]){
    beam(walnut,x,y-.064,z,len,.174,.108,angle);
    beam(gilt,x,y-.01,z+Math.sign(z)*.061,len,.023,.022,angle,ceramic);
    beam(amber,x,y-.141,z,len,.025,.121,angle)
   }
  }
  for(const z of [-1.46,.22,1.46]){
   beam(walnut,2.02*s,1.39,z,.203,2.73,.205);
   beam(cedar,2.02*s,1.35,z-.11,.116,2.58,.024);
   for(const y of [.24,.42,2.31,2.52])beam(gilt,2.02*s,y,z,.22,.032,.226);
   beam(cedar,1.77*s,2.27,z,.103,.79,.118,-s*.82);
  }
  // Shoji side windows, deep shelving, gilt display lights.
  beam(jade,2.018*s,.57,0,.13,.97,2.9);
  lit(2.02*s,1.71,0,.046,1.44,2.89,0xf8bc75);
  for(let i=-5;i<=5;i++)beam(walnut,s*2.02,1.74,i*.257,.135,1.51,.039);
  for(const y of [1.01,1.43,2.04,2.46])beam(cedar,s*2.02,y,0,.146,.044,2.93);
  for(let k=0;k<3;k++){
   const h=.81+k*.48;
   beam(cedar,s*1.345,h,1.03,1.18,.063,.52);
   lit(s*1.345,h+.374,.97,1.08,.018,.022);
   for(let j=0;j<4;j++){
    const x=s*(.937+.268*j),height=.186+.051*((j+2*k)%3),c=[0x439789,0xffdb97,0xd8714c,0xeab04e][(j+k+(s>0?1:0))%4];
    round(c,x,h+.035+height/2,.94,.163,height,.163,0,ceramic);
    round(cream,x,h+.12,.94,.168,.054,.168);
    round(gilt,x,h+.052+height,.94,.175,.035,.175,0,ceramic)
   }
  }
  // Silk lanterns with lacquer caps and a short knotted fringe.
  const lx=s*1.757,lz=-1.818;
  beam(walnut,lx,2.4,lz,.019,.46,.019);
  form(orb,0xffcb77,lx,1.993,lz,.172,.295,.172,0,silk);
  for(let j=-4;j<=4;j++){
   const r=.347*Math.sqrt(1-(j*.055/.295)**2);
   round(0xda8035,lx,1.993+j*.055,lz,r,.009,r,0,silk)
  }
  for(const y of [1.731,2.252])round(walnut,lx,y,lz,.19,.058,.19);
  round(0xd95a2f,lx,1.648,lz,.033,.133,.033);
  // Flower boxes and two small counter displays.
  beam(cedar,s*1.76,.29,-1.716,.59,.36,.42);
  for(const y of [.153,.414])beam(gilt,s*1.76,y,-1.716,.602,.021,.44);
  for(let j=0;j<21;j++){
   const x=s*1.76+.22*cos(j*2.4),z=-1.73+.123*sin(j*2.4),h=.51+.07*cos(j*3.8);
   form(orb,j%2?0x4e9856:0x80ae58,x,h,z,.076,.159,.062,sin(j)*.87);
   if(j%2)form(orb,j%3?0xff9274:0xffdb81,x,h+.128,z,.066,.054,.064)
  }
  beam(walnut,s*1.2,1.051,-1.265,.65,.055,.427);
  for(let k=-1;k<=1;k++){
   const x=s*(1.2+.204*k);
   if(s<0){
    form(can,0x54a198,x,1.146,-1.298,.185,.154,.185,0,ceramic);
    for(let j=-1;j<=1;j++)form(orb,j?0x6fa951:0x96cb67,x+.049*j,1.277,-1.29,.036,.096,.04,-.57*j)
   }else{
    const h=k?.22:.31;
    round(k?jade:0xb84332,x,1.077+h/2,-1.295,.146,h,.146,0,ceramic);
    round(gilt,x,1.092+h,-1.295,.154,.029,.154,0,ceramic);
    beam(cream,x,1.198,-1.37,.078,.094,.006)
   }
  }
 }
 beam(walnut,0,2.564,-1.51,4.75,.197,.26);
 lit(0,2.445,-1.55,3.83,.031,.043);
 beam(jade,0,3.648,0,.183,.116,4.28);
 // Curved fluted bar with an illuminated kick plate.
 beam(walnut,0,.541,-1.311,3.96,.858,.523);
 for(let i=-24;i<=24;i++){
  const x=i*.078;
  beam([cedar,0xa15937,0xb87242][(i+24)%3],x,.55,-1.596+.021*x*x,.066,.774,.079,0,timber,-x*.042)
 }
 beam(amber,0,.978,-1.322,4.122,.105,.736);
 beam(walnut,0,1.024,-1.327,4.168,.036,.767);
 beam(gilt,0,.976,-1.696,4.12,.017,.018,0,ceramic);
 lit(0,.921,-1.653,3.89,.021,.033);
 lit(0,.157,-1.644,3.84,.023,.021);
 beam(ink,0,2.666,-1.939,2.54,.567,.117);
 beam(gilt,0,2.666,-2.001,2.58,.594,.014,0,ceramic);
 form(ring,gilt,0,1.69,1.215,.684,.684,.68,0,ceramic);
 function flush(parent){
 for(const {g,mat,parts} of batches.values()){
  const m=new T.InstancedMesh(g,mat,parts.length);
  parts.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c)});
  m.castShadow=mat!==silk;m.receiveShadow=mat!==silk;parent.add(m)
 }
 batches.clear()
 }
 flush(shop);
 function sign(parent,title,w,h,x,y,z,front=true){
  const board=document.createElement('canvas');board.width=768;board.height=Math.round(768*h/w);
  const c=board.getContext('2d');c.fillStyle='#123c40';c.fillRect(0,0,768,board.height);
  c.strokeStyle='#f9bd62';c.lineWidth=6;c.strokeRect(8,8,752,board.height-16);
  c.font='bold '+Math.floor(board.height*.55)+'px STKaiti,KaiTi,serif';c.fillStyle='#fff0bf';c.textAlign='center';c.textBaseline='middle';
  c.fillText(title,384,board.height*.53,702);
  const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;
  const a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  a.rotation.y=front?PI:0;a.position.set(x,y,z);parent.add(a);return a
 }
 // Hand-painted moon window and shop seal, facing the picnic approach.
 function panelArt(w,h,y,z,paint){
  const board=document.createElement('canvas');board.width=1024;board.height=Math.round(1024*h/w);
  const c=board.getContext('2d');c.scale(1024/w,board.height/h);paint(c);
  const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;
  const art=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,toneMapped:false}));
  art.rotation.y=PI;art.position.set(0,y,z);shop.add(art)
 }
 panelArt(1.36,1.36,1.69,1.214,c=>{
  c.beginPath();c.arc(.68,.68,.674,0,PI*2);c.clip();
  c.fillStyle='#27676b';c.fillRect(0,0,1.36,1.36);
  c.fillStyle='#ffda86';c.beginPath();c.arc(.84,.427,.235,0,PI*2);c.fill();
  for(let j=0;j<7;j++){
   c.fillStyle=['#589f95','#25606b','#173c48'][j%3];
   c.beginPath();c.moveTo(0,1.37);
   for(let i=0;i<=70;i++)c.lineTo(.02*i,.61+.097*j+.064*sin(i*.12+j*1.7));
   c.lineTo(1.36,1.37);c.fill();
  }
 });
 panelArt(2.52,.546,2.666,-2.014,c=>{
  c.fillStyle='#113939';c.fillRect(0,0,2.52,.546);
  c.strokeStyle='#efc47d';c.lineWidth=.006;c.strokeRect(.037,.033,2.446,.48);
  c.fillStyle='#ffe3a9';c.font='bold .304px STKaiti,KaiTi,serif';c.textBaseline='middle';c.textAlign='center';
  for(const [j,v] of [...'潮汐小铺'].entries())c.fillText(v,.668+j*.395,.282);
  for(const x of [.264,2.256]){
   c.beginPath();c.arc(x,.218,.076,PI,2*PI);c.fill();
   for(let i=0;i<3;i++){
    const y=.25+i*.043;c.beginPath();c.moveTo(x-.121,y);
    c.bezierCurveTo(x-.044,y-.045,x+.044,y+.045,x+.121,y);c.lineWidth=.011;c.stroke()
   }
  }
 });
 sign(shop,'渔获回收　·　花木　·　烟花',2.035,.304,0,.557,-1.657);
 const lamp=new T.PointLight(0xffdea9,5.4,5.2);lamp.position.set(0,1.92,-1.76);shop.add(lamp);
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
  const yaw=memorialGrove.visit(i)[3],dx=sin(yaw),dz=-cos(yaw);
  const size=i<50?.75:.57;
  // A low cushion of flowers remains around each plant. Numbers are inlaid
  // in the path, oriented towards the visitor on the inner promenade.
  brass(orb,0x60934c,x,6.015,z,size,.135,size);
  for(let k=0;k<13;k++){
   const a=k*2.4+i,r=size*(.45+.48*((k*7)%13)/12),u=x+r*sin(a),v=z+r*cos(a);
   const h=.12+.06*sin(k*1.7+i);
   brass(leafGeo,k%3?0x599448:0x91b956,u,6.07,v,.18,h,.18);
   brass(leafGeo,[0xff8276,0xffc451,0xf7b6cf,0xba9af4,0xfff5c5][(i*3+(k%4===0?1:0))%5],u,6.08+h,v,.095,.072,.095);
   brass(leafGeo,0xffdd79,u,6.15+h,v,.034,.021,.034)
  }
  if(i%2===0)uplight(x+.51*dz-.42*dx,z-.51*dx-.42*dz,i<50?2.35:1.65);
  ctx.fillStyle=i<50?'#174c48':'#244264';ctx.fillRect(col*128,row*64,128,64);
  ctx.fillStyle='#ffedbe';ctx.fillText(String(i+1).padStart(2,'0'),col*128+64,row*64+32);
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   const u=(a-.5)*.52,v=(b-.5)*.26-size-.11;
   pos.push(x-u*dz+v*dx,6.046,z+u*dx+v*dz);
   uv.push((col+.01+a*.98)/10,1-(row+.99-b*.98)/10)
  }
  index.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
 const print=new T.CanvasTexture(atlas);print.colorSpace=T.SRGBColorSpace;
 grounds.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:print,toneMapped:false,side:T.DoubleSide})));
 // The entrance frames a two-tier lily fountain and four paths.
 for(const side of [-1,1]){
  for(let j=0;j<4;j++){
   const r=2.45+j*2.4;
   for(const flip of [-1,1]){
    const a=(j%2?.72:.83)*flip+(side<0?PI:0);
    const u=-50+1.55*r*sin(a),v=35.6-r*cos(a);
    brass(can,teal,u,6.33,v,.1,.65,.1);
    brass(orb,cream,u,6.73,v,.136,.155,.136,lights);
    brass(can,gold,u,6.89,v,.215,.05,.215);
    uplight(u,v-.15,1.05)
   }
  }
 }
 // Garden gate. A cambered tiled roof, copper ridge ends and open timber
 // grilles frame a clear central avenue. Keep the first two trees behind the eaves.
 const gate=new T.Group();gate.name='山顶纪念林 · 迎月门';gate.position.set(-50,6.01,22.65);grounds.add(gate);
 const slate=0x263747,cap=0x3d5360,stone=0x93877b,cypress=0x974822;
 const rise=x=>.295*Math.pow(Math.abs(x)/3.42,3);
 const levels=[[0,3.93],[.31,3.695],[.66,3.506],[1.02,3.389],[1.33,3.355]];
 // Each strip shares the same tangent as the ridge directly above it.
 for(const side of [-1,1]){
  for(let j=0;j<levels.length-1;j++){
   const [a,h]=levels[j],[b,k]=levels[j+1],depth=Math.hypot(b-a,h-k),tilt=side*Math.atan2(h-k,b-a);
   for(let i=-18;i<=18;i++){
    const x=i*.186,y=(h+k)/2+rise(x),z=side*(a+b)/2;
    temp.rotation.set(tilt,0,0);
    roofTile(cube,slate,x,y,z,.193,.106,depth+.022);
    temp.rotation.set(tilt+PI/2,0,0);
    roofTile(barrel,i%2?cap:0x344859,x,y+.059,z,.084,depth+.024,.084);
    if(j===3){
     form(orb,0x536672,x,3.403+rise(x),side*1.338,.049,.049,.026,0,ceramic);
     beam(cedar,x,3.27+rise(x),side*1.177,.101,.112,.287)
    }
   }
  }
  for(let j=-9;j<9;j++){
   const a=j*.38,b=a+.38,x=(a+b)/2,up=(rise(a)+rise(b))/2,roll=Math.atan2(rise(b)-rise(a),.38);
   beam(walnut,x,3.228+up,side*1.282,.402,.178,.119,roll);
   beam(gilt,x,3.265+up,side*1.348,.401,.023,.018,roll,ceramic);
   beam(slate,x,3.984+up,side*.064,.405,.163,.131,roll,ceramic);
   beam(gilt,x,4.035+up,side*.139,.401,.022,.016,roll,ceramic);
  }
  // Bracket arms alternate across the head beam, with visible end grain.
  const x=side*1.91;
  beam(stone,x,.162,0,.566,.34,.596);
  beam(0xb8ada0,x,.35,0,.615,.076,.647);
  beam(walnut,x,1.71,0,.353,2.7,.363);
  beam(cypress,x,1.694,-.178,.281,2.64,.033);
  for(const n of [.43,.61,2.485,2.79]){
   beam(ink,x,n,0,.377,.115,.383);
   for(const dy of [-.047,.047])beam(gilt,x,n+dy,0,.383,.014,.388,0,ceramic)
  }
  for(let j=0;j<3;j++){
   const h=2.872+j*.139;
   beam(j%2?cedar:walnut,x,h,0,.59+j*.296,.138,.65+.41*j);
   for(const e of [-1,1])beam(amber,x+e*(.19+.137*j),h,-.341-j*.205,.121,.086,.051)
  }
  beam(cypress,side*1.601,2.36,0,.129,.872,.189,-side*.87);
  form(orb,gilt,side*3.35,4.282,0,.095,.123,.097,0,ceramic);
  // Narrow side screens, cedar slats and a pair of stone garden lanterns.
  beam(stone,side*2.798,.19,0,1.492,.38,.29);
  for(let j=0;j<10;j++)beam(j%2?cedar:cypress,side*(2.157+.141*j),1.091,0,.056,1.508,.102);
  for(const h of [.39,.62,1.631,1.86])beam(walnut,side*2.796,h,0,1.486,.091,.154);
  beam(slate,side*2.8,1.958,0,1.594,.121,.38);
  beam(walnut,side*3.481,1.09,0,.131,1.76,.155);
  const lx=side*1.417;
  beam(walnut,lx,2.63,-.87,.024,.53,.024);
  beam(cedar,lx,2.86,-.48,.079,.09,1.16);
  form(orb,0xffda90,lx,2.127,-.87,.198,.339,.198,0,silk);
  for(let j=-6;j<=6;j++){
   const r=.402*Math.sqrt(1-(j*.046/.339)**2);
   round(0xe6aa61,lx,2.127+j*.046,-.87,r,.009,r,0,silk)
  }
  for(const h of [1.826,2.431])round(ink,lx,h,-.87,.239,.069,.239);
  round(gilt,lx,1.746,-.87,.032,.114,.032,0,ceramic);
  form(orb,0xd3482c,lx,1.677,-.87,.042,.06,.042);
  for(let j=-2;j<=2;j++)beam(0xc8452e,lx+j*.013,1.55,-.87,.01,.17,.012,j*.046);
  const u=side*2.917;
  beam(stone,u,.131,-.653,.518,.278,.517);
  round(0xa99b8b,u,.394,-.653,.235,.392,.235);
  beam(stone,u,.599,-.653,.465,.089,.465);
  lit(u,.79,-.653,.33,.315,.33);
  for(const a of [-1,1])for(const b of [-1,1])beam(slate,u+.157*a,.791,-.653+.157*b,.038,.326,.038);
  for(let j=0;j<4;j++)beam(j?stone:slate,u,.978+j*.049,-.653,.574-j*.116,.063,.574-j*.116);
  form(orb,stone,u,1.188,-.653,.082,.118,.082);
  uplight(-50+x,22.19,3.23);
  uplight(-50+u,21.605,1.29);
  for(let j=0;j<19;j++){
   const a=j*2.4,r=.29+.14*sin(j*.93),v=side*(3.55+.64*cos(a)),z=-.52+r*sin(a);
   form(leafGeo,j%3?0x53794a:0x809449,v,.17,z,.28,.17+.061*sin(j),.251);
   for(let k=0;k<3;k++)form(leafGeo,[0xffbfbb,0xf29299,0xffdfd6][k],v+.09*sin(k*2),.33+.055*sin(j),z+.078*cos(k*2),.076,.063,.068)
  }
 }
 function roofTile(g,c,x,y,z,w,h,d){
  const key=g.uuid+ceramic.uuid;
  if(!batches.has(key))batches.set(key,{g,mat:ceramic,parts:[]});
  temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.updateMatrix();
  batches.get(key).parts.push([temp.matrix.clone(),new T.Color(c)])
 }
 beam(walnut,0,2.84,0,5.35,.287,.389);
 beam(cedar,0,2.668,0,4.67,.088,.268);
 beam(cypress,0,3.113,0,6.019,.198,.409);
 for(let i=-13;i<=13;i++)beam(amber,i*.213,3.014,0,.048,.176,.232);
 beam(walnut,0,2.944,-.296,2.413,.767,.139);
 beam(gilt,0,2.944,-.374,2.316,.681,.035,0,ceramic);
 for(const side of [-1,1])for(let j=0;j<2;j++){
  const x=side*(2.36+.397*j),h=.689-.085*j;
  beam(0x1e4b52,x,2.631-h/2,-.218,.37,h,.039);
  beam(amber,x,2.688-h,-.244,.37,.014,.012);
  for(let k=0;k<5;k++){
   const a=2*k*PI/5;
   form(orb,0xffe6b4,x+.051*sin(a),2.352+.051*cos(a),-.242,.027,.049,.008,-a, silk)
  }
 }
 for(let i=0;i<9;i++){
  const z=-2.07+.526*i,x=i<4?.86*(1-i/4)**2:0;
  for(let s of [-1,1])beam((i+s)%3?0xa69987:0xb2a594,x+s*.441,.011,z,.859,.034,.49,0,ceramic,.014*sin(i))
 }
 flush(gate);
 const welcome=new T.PointLight(0xffce92,0,6.7,2);
 welcome.position.set(0,3.51,-2.58);gate.add(welcome);
 sign(gate,'山 顶 纪 念 林',2.284,.638,0,2.944,-.394);
 sign(gate,'山 顶 纪 念 林',2.284,.638,0,2.944,.249,false);
 sign(gate,'外圈 · 乔木',1.19,.303,2.795,1.424,-.123);
 sign(gate,'内圈 · 盆景',1.19,.303,-2.795,1.424,-.123);
 for(const [y,w] of [[6.16,2.85],[6.94,1.47]]){
  brass(can,0xbaa275,-50,y,35.6,w,.32,w);
  brass(can,0xffdb92,-50,y+.14,35.6,w+.04,.048,w+.04);
  brass(can,0x38bfc3,-50,y+.17,35.6,w-.14,.039,w-.14)
 }
 brass(can,teal,-50,6.7,35.6,.42,.9,.42);
 const jets=new T.Group();grounds.add(jets);jets.position.set(-50,7.12,35.6);
 const spray=new T.InstancedMesh(leafGeo,new T.MeshBasicMaterial({color:0xbafffc}),180);
 jets.add(spray);
 for(let j=0;j<10;j++){
  const a=j*PI/5;
  brass(orb,0xf995ad,-50+.27*sin(a),7.23,35.6+.27*cos(a),.13,.22,.13);
  for(let k=0;k<18;k++){
   const u=k/18,r=.1+1.05*u;
   spray.setMatrixAt(18*j+k,new T.Matrix4().makeScale(.029,.055,.029).setPosition(r*sin(a),.19+3.8*u-4.78*u*u,r*cos(a)))
  }
 }
 brass(orb,gold,-50,7.52,35.6,.165,.165,.165,lights);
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
  tree.position.set(x,ocean.ground(x,z),z);tree.rotation.y=-memorialGrove.visit(i)[3];tree.add(top);scene.add(tree);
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
  lamp.intensity=2.5+4.2*(env.night||0);
  welcome.intensity=(env.night||0)*11.6;
  jets.rotation.y=.33*t;jets.scale.y=1+.06*sin(t*2);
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
 return {update,start,watchFire,available:()=>!active,near:p=>p.z<=Z-1.35&&Math.hypot(p.x-X,p.z-Z+1.63)<4.15,
  counter:[X,Z-5.4,1.59,PI,.086,'stand'],shore:fire=>[center,1.45,1.59,0,fire?.35:-.36,'stand'],
  garden:memorialGrove.visit}
}
