// East garden card house. The meadow, the roof rain mask and
// the furniture all use the same world axes. Only y is local to the floor.
export function villa(T,scene,ocean,register,cape){
 const {Batch,v,box,rod,sphere,rgb}=cape.atelier;
 const {PI,abs,max,min,sin,cos,hypot,atan2}=Math;
 const root=new T.Group(),shell=new Batch(),details=new Batch(),lights=new Batch(),windows=new Batch();
 root.name='听潮棋社 · 花田别墅';root.position.set(14,0,10);root.position.y=cape.clubFloor=ocean.ground(38,22.3)+.06;scene.add(root);
 const bone=0xf6e4c0,chalk=0xe8dcc6,honey=0xcb8650,cedar=0x9f562e,walnut=0x5d3021,
       ink=0x162f33,patina=0x246059,brass=0xe4ae5b,gold=0xf7d28a,rose=0xb6492c;
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,emissive:0xffdf9b});
 // Simulated bounced light keeps cards and joinery readable at night.
 // One program, no per-chair lights or extra shadow maps.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 roomPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   roomPosition=position;`);
  shader.fragmentShader='varying vec3 roomPosition;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec3 nW=normalize(normal*mat3(viewMatrix));
   float key=.66+.34*max(0.,dot(nW,normalize(vec3(-.22,1.,-.36))));
   totalEmissiveRadiance*=diffuseColor.rgb*key;
   // Baked light pools, material grain and contact shadows remain legible
   // even when the sun's shadow cascade is centred on the beach.
   vec3 p=roomPosition;
   vec2 q=abs(vec2(mod(p.x-(p.x<24.?12.:26.),5.)-2.5,abs(p.z-20.5)-5.15));
   float hall=1.-smoothstep(1.85,2.14,min(abs(p.x-24.),abs(p.z-20.5)));
   vec2 lane=vec2(abs(mod(p.x-12.375,3.03)-1.515),abs(p.z-20.5));
   float spill=mix(exp(-.26*dot(q,q)),exp(-.39*dot(lane,lane)),hall);
   float corners=mix(min(2.5-q.x,2.91-q.y),min(2.24-lane.y,1.86-abs(p.x-24.))+1.3,hall);
   float zone=step(12.47,p.z)*step(p.z,28.53)*step(11.98,p.x)*step(p.x,41.02);
   float factor=.63+.53*spill+.09*smoothstep(.0,.68,corners);
   if(p.y<.043&&zone>.5){
    float d=length(q);
    float aisle=min(abs(p.x-24.),abs(p.z-20.5));
    float shade=1.-smoothstep(.8,1.37,d);
    vec2 pads=vec2(max(q.x,q.y)-1.15,min(q.x,q.y));
    shade=max(shade,.91*exp(-6.1*dot(pads,pads)));
    float seam=abs(fract((p.x+1.1)*2.5)-.5);
    float wood=sin(p.x*115.+sin(p.z*3.2)*.69+cos(9.*p.x+p.z)*.72);
    factor*=1.-.39*(1.-hall)*shade;
    factor*=.96+.04*wood+.06*seam;
    factor*=.76+.24*smoothstep(.04,.82,abs(corners));
    factor+=.055*sin(p.x*22.+p.z*5.)*(1.-smoothstep(.96,1.21,aisle));
   }
   float lintel=.85+.15*smoothstep(.0,.29,abs(p.y-3.26));
   factor*=lintel*(.78+.22*smoothstep(.0,.52,abs(p.y-.19)));
   diffuseColor.rgb*=mix(1.,factor,zone*.73);
   totalEmissiveRadiance*=mix(1.,factor,zone);

  `);
 };
 const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const pane=new T.MeshBasicMaterial({vertexColors:true,opacity:.16,transparent:true,depthWrite:false});
 const slab=(x,y,z,a,b,c,col,to=shell)=>to.add(box,col,x,y,z,a,b,c);
 function limit(x,z,w,d,list=cape.colliders){
  x+=14;z+=10;list.push([x-w*.5,x+w*.5,z-d*.5,z+d*.5]);
 }
 function wall(x,z,w,d,c=bone){
  slab(x,1.695,z,w,3.39,d,c);limit(x,z,w+.024,d+.024);
  slab(x,.124,z,w+.046,.248,d+.046,walnut);
  slab(x,2.98,z,w+.044,.106,d+.044,honey);
 }
 const titles=['北辰','银沙','月湾','星桥','珊瑚','初晴','南风','云帆','金戈','松涛'];
 const lobby={x:38,z:30.5,yaw:PI/2,pitch:-.065,title:'棋牌大厅'};
 const rooms=[],Xs=[14.5,19.5,28.5,33.5,38.5];
 // All text, signage, ocean linocuts and room numbers share one atlas.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d'),atlas=new T.CanvasTexture(canvas);
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
 const print=new T.MeshBasicMaterial({map:atlas,toneMapped:false});
 const panels=[];
 function center(t,x,y,w,size,c,font='serif'){
  ctx.fillStyle=c;ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.font='600 '+size+'px "Microsoft YaHei",'+font;ctx.fillText(t,x,y,w);
 }
 function plaque(i,title,subtitle){
  const w=i<10?512:1024,h=96,x=i<10?(i%2)*512:0,y=i<10?Math.floor(i/2)*96:480+(i-10)*96;
  panels[i]=[x,y,w,h];
  ctx.fillStyle=i<5||i===10?'#11403d':'#71301f';ctx.fillRect(x,y,w,h);
  ctx.strokeStyle='#d4a359';ctx.lineWidth=2;ctx.strokeRect(x+7,y+7,w-14,h-14);
  if(i<10){
   center(String(i+1).padStart(2,'0'),x+88,y+49,119,66,'#ffce72');
   ctx.fillStyle='#e6ae60';ctx.fillRect(x+161,y+19,2,58);
   center(title[0]+'  '+title[1],x+317,y+49,272,54,'#ffeecc');
   for(let j=0;j<3;j++){
    ctx.beginPath();ctx.arc(x+459+j*7,y+49,5-j,0,2*PI);ctx.fill();
   }
  }else{
   center(title,341,y+50,527,54,'#fff0ce');
   center(subtitle,787,y+50,365,31,'#f7ca7c','sans-serif');
  }
 }
 titles.forEach((n,i)=>plaque(i,n));
 plaque(10,'听 潮 棋 社','T I D E   C L U B');
 plaque(11,'01  —  05    ·    06  —  10','海  湾  棋  牌  室');
 panels[12]=[0,672,1024,352];
 const sky=ctx.createLinearGradient(0,672,0,1024);
 sky.addColorStop(0,'#478487');sky.addColorStop(.56,'#f6c093');sky.addColorStop(.57,'#146266');sky.addColorStop(1,'#0e4145');
 ctx.fillStyle=sky;ctx.fillRect(0,672,1024,352);
 ctx.fillStyle='#ffe294';ctx.beginPath();ctx.arc(574,802,71,0,PI*2);ctx.fill();
 for(let i=0;i<3;i++){
  ctx.fillStyle=['#688180','#3b6462','#153e43'][i];ctx.beginPath();
  for(let x=0;x<=1024;x+=4){
   const h=(sin(.016*x+3*i)+sin(.031*x+i)*.24+sin(.45*x)*.019)*43+119;
   const y=876+36*i-h*min(1,Math.abs(x-558)/368);
   if(!x)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.lineTo(1024,889+i*39);ctx.lineTo(0,896+i*39);ctx.fill();
 }
 ctx.fillStyle='#edc193';
 for(let i=0;i<115;i++){
  const y=876+i*1.27,x=564+sin(i*73)*(109-.67*i);
  ctx.fillRect(x,y,4+24*(1+sin(i*1.32)),1.77);
 }
 function label(i,x,y,z,w,h,yaw=0,id=null){
  const [u,t,a,b]=panels[i],g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let j=0;j<4;j++)uv.setXY(j,(u+2+uv.getX(j)*(a-4))/1024,1-(t+b-2-uv.getY(j)*(b-4))/1024);
  const img=new T.Mesh(g,print);img.position.set(x,y,z);img.rotation.y=yaw;
  root.add(img);
  if(id!==null){img.userData.room=id;register(img,'club')}
  return img;
 }
 // Narrow seams in the parquet and a woven blue-green runner.
 slab(26.5,-.082,20.5,29.4,.156,16.4,walnut);
 for(let j=0;j<73;j++){
  const x=12.1+.4*j;
  for(let k=0;k<4;k++){
   const z=14.35+k*4.1;
   const grain=.92+.045*cos(j*13+k*22)+.064*sin(j*5+k*7);
   slab(x,-.042,z,.396,.084,4.095,rgb(honey,grain));
  }
 }
 function runner(x,z,w,d,y){
  slab(x,y,z,w,.012,d,patina);
  for(const s of [-1,1])for(const lip of [.064,.101]){
   if(w>=d)slab(x,y+.007,z+s*(d/2-lip),w,.002,lip*.36,brass);
   else slab(x+s*(w/2-lip),y+.007,z,lip*.36,.002,d,brass);
  }
 }
 runner(24,20.5,2.27,15.68,.007);runner(26.5,20.5,28.7,2.13,.021);
 for(let i=0;i<17;i++){
  const x=13.2+1.66*i;
  shell.add(box,0x4a8273,x,.029,20.5,.334,.002,.334,PI*.25);
  shell.add(box,brass,x,.031,20.5,.128,.002,.128,PI*.25);
 }
 // Low, sea-green pitched roofs, copper fascias and a higher tiled gable.
 slab(26.5,3.426,20.5,30.19,.156,17.13,bone);
 for(let j=0;j<3;j++){
  const z=14.8+5.7*j,a=Math.atan2(1.22,2.855),span=hypot(2.86,1.22);
  for(const s of [-1,1]){
   const q=new T.Quaternion().setFromAxisAngle(v(1,0,0),s*a);
   shell.add(box,0x326461,26.5,4.077,z+s*1.428,30.36,.132,span,q);
   for(let i=0;i<50;i++)shell.add(box,0x396967,11.52+.61*i,4.153,z+s*1.428,.038,.039,span,q);
  }
  slab(26.5,4.733,z,30.53,.108,.174,ink);
  for(const x of [11.94,41.06]){
   const tri=new T.CylinderGeometry(1,1,.211,3);
   shell.add(tri,patina,x,3.874,z,1,.87,3.24,new T.Quaternion().setFromAxisAngle(v(0,0,1),-PI*.5));
  }
 }
 for(const z of [11.946,29.054]){
  slab(26.5,3.406,z,30.42,.178,.143,ink);
  slab(26.5,3.426,z,30.46,.036,.154,brass);
 }
 for(const side of [-1,1]){
  const x=side<0?12:41;
  wall(x,20.5,.192,16.1);
  // Repeat the corridor's brass medallions on the exposed garden gables.
  const outer=x+.122*side,badge=new T.CylinderGeometry(1,1,1,32),turn=new T.Quaternion().setFromAxisAngle(v(0,0,1),PI*.5);
  for(const z of [12.55,17.98,23.02,28.45]){
   slab(outer,1.67,z,.098,3.34,.153,cedar);
   slab(outer,.373,z,.133,.746,.203,patina);
   slab(outer,.735,z,.143,.072,.217,brass);
  }
  for(const z of [15.3,20.5,25.7]){
   const radius=z===20.5?.886:.645;
   shell.add(badge,brass,outer,1.72,z,radius,.064,radius,turn);
   shell.add(badge,patina,outer+.046*side,1.72,z,radius-.049,.042,radius-.049,turn);
   shell.add(badge,brass,outer+.083*side,1.72,z,radius*.328,.048,radius*.328,turn);
   for(let j=0;j<12;j++){
    const a=j*PI/6,d=(r)=>v(outer+.076*side,1.72+sin(a)*r*radius,z+cos(a)*r*radius);
    shell.line(d(.49),d(.79),j%3===0?.032:.017,brass);
   }
   for(const k of [-1,1])for(let j=0;j<4;j++){
    slab(outer,1.677,z+k*(1.37+j*.213),.088,2.338,.068,cedar);
   }
   slab(outer,2.88,z,.233,.138,4.62,patina);
   slab(outer,.492,z,.181,.113,4.62,cedar);
  }
  for(let i=0;i<21;i++)slab(x-side*.113,1.574,18.4+i*.21,.066,2.79,.113,cedar);
  slab(x-side*.152,1.666,20.5,.071,1.44,3.512,brass);
  label(12,x-side*.196,1.666,20.5,3.423,1.35,-side*PI/2);
 }
 wall(24,28.5,4.04,.16);slab(24,1.72,28.35,3.4,1.36,.134,brass);
 label(12,24,1.72,28.27,3.29,1.25,PI);
 for(const sign of [-1,1]){
  const x=24+sign*1.87;
  for(const z of [12.53,17.96,22.88,28.35]){
   slab(x,1.672,z,.278,3.371,.286,cedar);
   slab(x,.27,z,.326,.54,.343,patina);
   slab(x,2.92,z,.324,.091,.33,brass);limit(x,z,.326,.35);
  }
  const q=new T.Quaternion().setFromAxisAngle(v(0,0,1),-sign*.55);
  shell.add(box,patina,24+1.301*sign,4.46,12.45,3.24,.183,3.65,q);
  shell.add(box,brass,24+1.301*sign,4.46,10.607,3.27,.124,.096,q);
  for(let k=0;k<13;k++)slab(24+sign*(.05+.17*k),3.975-k*.047,10.744,.171,2.031-k*.098,.116,cedar);
 }
 slab(24,3.675,10.712,4.71,.772,.14,walnut);
 label(10,24,3.675,10.632,4.53,.715,PI,0);
 slab(24,3.041,12.53,4.012,.57,.37,walnut);
 for(let j=-6;j<=6;j++){
  const r=j===0?.267:.156;
  shell.add(box,brass,24+j*.257,3.04,12.331,r,r,.03,new T.Quaternion().setFromAxisAngle(v(0,0,1),PI*.25));
  shell.add(box,patina,24+j*.257,3.04,12.309,r*.77,r*.77,.025,new T.Quaternion().setFromAxisAngle(v(0,0,1),PI*.25));
 }
 label(11,24,3.041,12.724,3.743,.52,0,0);
 for(const x of [22.62,25.38])wall(x,12.5,1.06,.152,patina);
 for(let i=0;i<14;i++)slab(24,3.248,12.75+i*.38,4.013,.127,.095,cedar);
 const lampBody=new T.SphereGeometry(1,12,8);
 function light(x,z,r,y=2.77){
  shell.add(rod,ink,x,(y+3.36)*.5,z,.012,3.36-y,.012);
  lights.add(lampBody,0xffda93,x,y,z,r,r*.84,r);
  for(let j=-1;j<=1;j++){
   const band=new T.TorusGeometry(r*(j?.843:1.01),.012,4,16);
   shell.add(band,cedar,x,y+r*.45*j,z,1,1,1,new T.Quaternion().setFromAxisAngle(v(1,0,0),PI/2));
  }
  shell.add(rod,brass,x,y-r*.84,z,.038,.063,.038);
 }
 for(let j=0;j<9;j++)light(13.89+j*3.03,20.5,.233,2.857);
 for(const z of [13.71,16.61,24,26.54])light(24,z,.24);
 for(const x of [22.62,25.38])light(x,11.75,.278,2.46);
 // Portico, hanging pots and a pair of potted olive trees.
 for(const sign of [-1,1]){
  const x=24+2.195*sign;
  if(sign===1)for(let j=0;j<5;j++){
   const z=10.967+j*.358;
   slab(24,3.261,z,4.53,.107,.132,cedar);
   slab(24,3.326,z,4.41,.066,.359,honey);
  }
  shell.line(v(x,2.635,12.396),v(x,3.28,10.88),.075,cedar);
  const px=24+2.69*sign,pz=11.88;
  limit(px,pz,.64,.64,cape.furniture);
  shell.add(new T.CylinderGeometry(.348,.249,.44,16),rose,px,.162,pz);
  shell.add(rod,honey,px,.381,pz,.369,.087,.369);
  shell.add(rod,walnut,px,.429,pz,.321,.031,.321);
  shell.add(rod,cedar,px,.814,pz,.047,.835,.047);
  const leaf=new T.SphereGeometry(1,5,4);
  for(let j=0;j<9;j++){
   const a=j*2.399,h=1.062+j*.074,r=.42-.027*j;
   const tip=v(px+r*sin(a),h,pz+.24*cos(a));
   shell.line(v(px,h-.33,pz),tip,.02,walnut);
   for(let k=0;k<19;k++){
    const u=k*2.398,offset=.239*sin(5.719*k+.55*j);
    shell.add(leaf,k%3===0?0x829f37:k%2?0x305840:0x51874c,
      tip.x+.193*sin(u),h+.107+offset,tip.z+.143*cos(u),.047,.034,.136,
      new T.Quaternion().setFromEuler(new T.Euler(.36+.52*cos(k),u,.41)));
   }
  }
 }
 // A softly lit approach directly from the last line of beach parasols.
 for(const side of [-1,1])for(let j=0;j<5;j++){
  const x=24+side*(1.65-.16*j),z=11.49-j*1.125,y=ocean.ground(x+14,z+10)-cape.clubFloor;
  shell.add(rod,ink,x,y+.22,z,.057,.785,.057);
  lights.add(rod,0xffdfac,x,y+.685,z,.091,.182,.091);
  shell.add(rod,patina,x,y+.79,z,.123,.052,.123);
  limit(x,z,.194,.194,cape.furniture);
 }
 // Complete suites, with a large opening to the central gallery and
 // mullioned windows to the sea or the wooded bank.
 for(let i=0;i<10;i++){
  const x=Xs[i%5],s=i<5?-1:1,z=20.5+5.15*s,out=20.5+8*s,door=20.5+2.24*s;
  const tint=[0x23685a,0x27565e,0x2c6355,0x38576e,0x486c44,0x864732,0x26695e,0x306266,0x734e3a,0x36705c][i];
  const spot=(a,b)=>({x:x+a+14,z:z+b+10,yaw:atan2(-a,b),pitch:-.425});
  const spots=[spot(-1.04,-s*1.07),spot(1.04,s*1.07),spot(1.04,-s*1.07),spot(-1.04,s*1.07),spot(1.53,1.52),spot(1.53,-1.52),spot(-1.53,-1.52),spot(-1.53,1.52)];
  rooms.push({...spot(0,-s*2.02),title:titles[i],spots,chairs:[[0,1.14],[1.14,0],[0,-1.14],[-1.14,0],[1.045,1.045],[1.045,-1.045],[-1.045,-1.045],[-1.045,1.045]].map(([a,b],j)=>({...spot(a,b),pitch:-.56,seatY:.54,kind:"club",approach:spots[[0,2,1,3,4,5,6,7][j]]}))});
  if(i%5!==0)wall(x-2.5,z,.147,5.72,chalk);
  if(i%5===1)wall(x+2.5,z,.147,5.72,chalk);
  for(const k of [-1,1]){
   const cx=x+1.81*k;
   wall(cx,door,1.38,.167,tint);
   slab(x+1.129*k,1.338,door,.111,2.675,.257,cedar);
   for(let j=0;j<8;j++)slab(x+k*(1.247+j*.152),1.584,door,.051,2.645,.198,cedar);
   slab(cx,1.51,door-s*.136,.7,.946,.066,brass);
   slab(cx,1.51,door-s*.178,.647,.883,.039,patina);
   details.add(rod,brass,cx,1.51,door-s*.211,.203,.031,.203,new T.Quaternion().setFromAxisAngle(v(1,0,0),PI/2));
   details.add(rod,tint,cx,1.51,door-s*.235,.153,.019,.153,new T.Quaternion().setFromAxisAngle(v(1,0,0),PI/2));
   slab(x+k*2.123,1.675,out,.756,3.351,.177,bone);
   slab(x+k*1.753,1.675,out,.083,3.351,.257,cedar);
  }
  // Inset panelling and a circular brass relief over the low wainscot.
  for(const edge of [-1,1]){
   const wx=x+edge*2.366;
   slab(wx,.478,z,.085,.961,5.558,cedar);
   for(let j=-7;j<=7;j++)slab(wx-edge*.048,.474,z+j*.36,.016,.807,.313,honey);
   slab(wx,.96,z,.116,.084,5.588,walnut);
   const turn=new T.Quaternion().setFromAxisAngle(v(0,0,1),PI*.5);
   const iris=new T.CylinderGeometry(1,1,.033,36);
   details.add(iris,brass,wx,1.96,z,.576,1,.576,turn);
   details.add(iris,tint,wx-edge*.024,1.96,z,.532,1,.532,turn);
   for(let j=0;j<12;j++){
    const a=j*PI/6,sy=sin(a),sz=cos(a);
    details.line(v(wx-edge*.05,1.96+.288*sy,z+.288*sz),v(wx-edge*.05,1.96+.432*sy,z+.432*sz),.018,brass);
   }
   details.add(iris,brass,wx-edge*.059,1.96,z,.206,1,.206,turn);
  }
  // Broad header identifies each room from the lobby.
  slab(x,2.99,door,2.349,.792,.246,tint);
  slab(x,2.628,door,2.393,.11,.284,cedar);
  slab(x,2.986,door,2.265,.494,.292,brass);
  label(i,x,2.987,door-s*.154,2.168,.411,s<0?0:PI,i+1);
  label(i,x,2.987,door+s*.154,2.168,.411,s<0?PI:0,i+1);
  slab(x,.366,out,3.5,.732,.149,bone);
  slab(x,.733,out,3.598,.081,.375,honey);
  slab(x,3.09,out,3.5,.629,.149,bone);
  slab(x,1.774,out,3.453,1.994,.034,0x8ec6cd,windows);
  for(let j=-2;j<=2;j++)slab(x+j*.58,1.775,out,.047,2.019,.095,walnut);
  for(const y of [2.224,2.685])slab(x,y,out,3.484,.064,.089,walnut);
  slab(x,2.885,out+s*.162,4.69,.143,.528,patina);
  for(let j=-2;j<=2;j++)slab(x+j*.914,3.23,z,.062,.203,5.55,cedar);
  limit(x,out,5,.222);light(x,z,.354,2.499);
  let detail=new Batch();
  const add=(a,y,b,w,h,d,c)=>slab(x+a,y,z+b,w,h,d,c,detail);
  add(0,.009,0,3.863,.018,4.166,tint);add(0,.019,0,3.507,.003,3.81,gold);
  add(0,.021,0,3.486,.003,3.783,rgb(tint,.82));
  for(const a of [-.53,.53])for(const b of [-.53,.53]){
   add(a,.342,b,.111,.654,.111,cedar);add(a,.067,b,.134,.094,.134,brass);
  }
  add(0,.674,0,1.472,.153,1.472,walnut);
  add(0,.733,0,1.489,.029,1.489,brass);
  add(0,.77,0,1.52,.058,1.52,honey);
  add(0,.803,0,1.352,.014,1.352,tint);
  limit(x,z,1.544,1.544,cape.furniture);
  for(const side of [-1,1]){
   for(const top of [false,true]){
    const at=(a,y,b,w,h,d,c)=>top?add(a,y,b*side,w,h,d,c):add(b*side,y,a,d,h,w,c);
    for(const a of [-.197,.197])for(const b of [.930,1.347])at(a,.229,b,.054,.412,.059,walnut);
    at(0,.441,1.165,.53,.083,.566,cedar);at(0,.508,1.142,.455,.066,.492,bone);
    for(const a of [-.2,.2])at(a,.719,1.38,.049,.637,.056,cedar);
    at(0,.843,1.38,.416,.217,.049,tint);at(0,.994,1.38,.521,.082,.085,walnut);
    at(0,.914,1.38,.423,.012,.054,brass);
    limit(x+(top?0:1.165*side),z+(top?1.165*side:0),top?.564:.571,top?.571:.564,cape.furniture);
   }
  }
  const table=detail.mesh(root,'棋室 '+String(i+1).padStart(2,'0')+' · '+titles[i],material,false);
  table.userData.room=i+1;register(table,'club');rooms[i].table=table;
  detail=new Batch();
  const game=i%4;
  if(game===0){
   for(let j=-4;j<=4;j++)for(const k of [-1,1]){
    add(j*.083,.846,k*.475,.076,.068,.099,bone);
    add(k*.475,.846,j*.083,.099,.068,.076,bone);
    add(j*.083,.873,k*.475,.078,.021,.101,patina);
    add(k*.475,.873,j*.083,.101,.021,.078,patina);
   }
   for(const k of [-1,1])add(k*.054,.85,0,.071,.08,.071,bone);
  }else if(game===1){
   for(let j=0;j<7;j++){
    const a=(j-3)*.13;
    detail.add(box,bone,x+.276*sin(a),.825+.002*j,z-.276*cos(a),.134,.009,.178,-a);
    detail.add(box,j%2===0?rose:ink,x+.276*sin(a),.83+.002*j,z-.276*cos(a),.028,.004,.029,PI*.25);
   }
   add(0,.855,.184,.176,.084,.234,bone);add(0,.9,.184,.154,.009,.21,rose);
  }else if(game===2){
   add(0,.828,0,.821,.038,.918,gold);
   for(let j=-4;j<=4;j++)add(j*.09,.853,0,.004,.005,.81,cedar);
   for(let j=0;j<10;j++)add(0,.854,(j-4.5)*.09,.72,.005,.004,cedar);
   for(let j=-4;j<=4;j++)for(const k of [-1,1]){
    detail.add(rod,bone,x+j*.09,.871,z+k*.405,.04,.032,.04);
    detail.add(rod,k===1?ink:rose,x+j*.09,.889,z+k*.405,.027,.007,.027);
   }
  }else{
   detail.add(new T.CylinderGeometry(1,1,1,6),bone,x,.84,z,.544,.047,.544);
   for(let a=0;a<6;a++)for(let j=0;j<3;j++)for(let k=0;k<=j;k++){
    const phi=a*PI/3,d=.472-j*.065,w=.077*(k-j*.5);
    detail.add(sphere,[rose,patina,brass,0x245d84,0xb84271,0x88ac38][a],x+sin(phi)*d+cos(phi)*w,.89,z+cos(phi)*d-sin(phi)*w,.035,.036,.035);
   }
  }
  const decor=detail.mesh(root,'桌面摆设 '+titles[i],material,false);
  decor.userData.room=i+1;register(decor,'club');rooms[i].decor=decor;
 }
 // A double-sided hanging sign across the central gallery, above head height.
 const boardCanvas=document.createElement('canvas');
 boardCanvas.width=768;boardCanvas.height=244;
 const boardInk=boardCanvas.getContext('2d');
 boardInk.fillStyle='#501f20';boardInk.fillRect(0,0,768,244);
 boardInk.strokeStyle='#eac380';boardInk.lineWidth=6;boardInk.strokeRect(12,12,744,220);
 boardInk.lineWidth=2;boardInk.strokeRect(23,23,722,198);
 boardInk.textAlign='center';boardInk.fillStyle='#fff2c7';boardInk.font='bold 92px "SimSun",serif';
 boardInk.fillText('战国争锋',384,124);
 boardInk.fillStyle='#fdcc80';boardInk.font='38px "Microsoft YaHei",sans-serif';
 boardInk.fillText('5–8 人  ·  身份对抗  ·  点击入局',384,190);
 const portalInk=new T.CanvasTexture(boardCanvas);portalInk.colorSpace=T.SRGBColorSpace;portalInk.anisotropy=4;
 const portalFace=new T.MeshBasicMaterial({map:portalInk,toneMapped:false});
 const signX=26.9;
 slab(signX,2.52,20.5,.09,.71,2.18,walnut);
 for(const side of [-1,1]){
  slab(signX,3.12,20.5+side*.78,.03,.56,.032,brass);
  const plate=new T.Mesh(new T.PlaneGeometry(2.1,.667),portalFace);
  plate.name='战国争锋 · 5–8 人  ·  三阵营';plate.position.set(signX+.047*side,2.52,20.5);
  plate.rotation.y=side*PI/2;plate.userData.beacon=true;
  root.add(plate);register(plate,'club')
 }
 const house=shell.mesh(root,'青瓦木作与拱廊',material,true);
 house.receiveShadow=true;
 details.mesh(root,'铜环与松绿门扇',material,false);
 windows.mesh(root,'面海格窗',pane,false);
 lights.mesh(root,'手作吊灯与花径灯',glow,false);
 function near(x,z){
  x-=14;z-=10;
  if(!Number.isFinite(x+z))return -1;
  if(abs(x-24)<1.84&&z>10.34&&z<=12.5)return 0;
  if(x<12||x>41||z<12.5||z>28.5)return -1;
  if(abs(z-20.5)<=2.24)return 0;
  const i=Xs.findIndex(cx=>abs(x-cx)<2.5);
  return i<0?0:i+1+(z<20.5?0:5);
 }
 function update(t,env,player){
  const dusk=min(1,max(0,(env.night-.032)*1.34+.19*(env.dusk||0)));
  material.emissiveIntensity=.132+.59*dusk;
  glow.color.setRGB(.88+dusk*1.49,.85+dusk*.39,.78-dusk*.24);
  print.color.setRGB(.94-.09*dusk,.91-.16*dusk,.85-.29*dusk);
  for(const room of rooms)room.table.visible=room!==harbourRoom&&hypot(player.x-room.x,player.z-room.z)<(env.low?14:22);
 }
 // Extra stools and a public battle board are present only for the current identity game.
 let harbour,harbourMap,harbourRoom;
 function showHarbour(r){
  const story=['echo','ferry'].includes(r?.kind);
  const room=(story||r?.kind==='beacon')&&r.round&&r.game?rooms[r.room-1]:null;
  if(harbourRoom&&room!==harbourRoom){harbourRoom.chairs=harbourRoom.baseChairs;harbourRoom.table.visible=true;harbourRoom.decor.visible=true;harbour.visible=false}
  harbourRoom=room;if(!room)return;
  if(!harbour){
   harbour=new T.Group();harbour.name='战国争锋 · 点将台';root.add(harbour);
   const dial=document.createElement('canvas');dial.width=dial.height=512;
   harbourMap=new T.CanvasTexture(dial);harbourMap.colorSpace=T.SRGBColorSpace;harbourMap.anisotropy=4;
   const felt=new T.Mesh(new T.CircleGeometry(.948,64),new T.MeshBasicMaterial({map:harbourMap}));
   felt.rotation.x=-PI/2;felt.position.y=.824;harbour.add(felt);
   const stoolShape=new T.CylinderGeometry(1,1,1,20);
   const fabrics=[walnut,brass,patina].map(color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.23}));
   for(const [radius,y,h,mat] of [[.38,.37,.74,0],[1.02,.758,.10,0],[.987,.808,.028,1]]){
    const part=new T.Mesh(stoolShape,fabrics[mat]);part.position.y=y;part.scale.set(radius,h,radius);harbour.add(part)
   }
   for(let j=0;j<8;j++){
    const stool=new T.Group();stool.name='战席 '+(j+1);harbour.add(stool);
    for(const [y,radius,h,mat] of [[.214,.116,.428,0],[.413,.255,.054,1],[.491,.245,.102,2]]){
     const part=new T.Mesh(stoolShape,fabrics[mat]);part.position.y=y;part.scale.set(radius,h,radius);stool.add(part)
    }
   }
  }
  const {game:g,members}=r,c=harbourMap.image.getContext('2d');
  room.table.visible=room.decor.visible=false;harbour.visible=true;
  const original=room.baseChairs??=room.chairs;
  const x=original[0].x,z=original[1].z;
  if(room.chairs===original||room.chairs.length!==members.length){
   room.chairs=members.map((_,j)=>{
    const a=2*PI*j/members.length;
    return {...original[j],x:x-1.39*sin(a),z:z+1.39*cos(a),yaw:atan2(sin(a),cos(a))}
   })
  }
  harbour.position.set(x-14,0,z-10);
  for(let j=0;j<8;j++){
   const stool=harbour.children[j+4],p=room.chairs[j];
   stool.visible=!!p;if(p)stool.position.set(p.x-x,0,p.z-z)
  }
  c.fillStyle='#402021';c.fillRect(0,0,512,512);
  c.strokeStyle='#cd9e5b';c.lineWidth=3;
  c.save();c.translate(256,256);c.rotate(room.chairs[members[r.mine].spot].yaw);
  c.textBaseline='middle';c.textAlign='center';
  for(const radius of [118,128,245]){c.beginPath();c.arc(0,0,radius,0,PI*2);c.stroke()}
  c.fillStyle='#ffdf9a';c.font='bold 35px serif';c.fillText(story?(r.kind==='echo'?'零点重播':'雾港末班船'):'战国争锋',0,-36);
  c.font='26px sans-serif';c.fillText(story?g.chapter:'主公 '+g.hp[g.first]+' / '+g.maxHP[g.first],0,10);
  c.font='21px sans-serif';c.fillText(story?'第 '+(g.turn+1)+' 位': '第 '+g.cycle+' 轮',0,52);c.restore();
  members.forEach((m,j)=>{
   const a=-room.chairs[m.spot].yaw;
   c.save();c.translate(256,256);c.rotate(-a);
   c.fillStyle=j===g.turn?'#ffdc8c':'#dcead9';c.fillRect(-40,158,80,65);
   c.fillStyle='#11323a';c.font='bold 21px sans-serif';c.textAlign='center';c.fillText((j+1)+'号'+(!story&&g.first===j?'主':'') ,0,184);
   c.font='17px sans-serif';c.fillText(story?g.names[j]:g.hp[j]+'血 '+g.counts[j]+'牌',0,209);c.restore()
  });
  harbourMap.needsUpdate=true
 }
 // One shared set of instanced pieces, one batched face atlas. No private hands from remote seats.
 let current,board,body,backs,faces,cloth;
 function showGame(r,artwork){
  showHarbour(r);
  const target=r?.kind==='mahjong'&&r.round&&r.game?rooms[r.room-1]:null;
  if(current&&target!==current){current.decor.visible=true;board.visible=false}
  current=target;if(!current)return;
  const texture=canvas=>{const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  if(!board){
   board=new T.Group();board.name='牌局 · 实景';root.add(board);
   const clothCanvas=document.createElement('canvas');clothCanvas.width=clothCanvas.height=512;
   cloth=texture(clothCanvas);
   const felt=new T.Mesh(new T.PlaneGeometry(1.35,1.35),new T.MeshBasicMaterial({map:cloth}));
   felt.rotation.x=-PI/2;board.add(felt);
   const atlas=document.createElement('canvas');atlas.width=9*112;atlas.height=3*156;
   const ctx=atlas.getContext('2d');ctx.fillStyle='#fffced';ctx.fillRect(0,0,atlas.width,atlas.height);
   for(let i=0;i<27;i++)ctx.drawImage(artwork(i),i%9*112+2,Math.floor(i/9)*156+3,108,150);
   const boxes=(height,color)=>new T.InstancedMesh(new T.BoxGeometry(.047,height,.065),new T.MeshStandardMaterial({color,roughness:.48,emissive:color,emissiveIntensity:.27}),144);
   body=boxes(.024,0xfff5dc);backs=boxes(.011,0x1ea388);
   const geo=new T.BufferGeometry(),indices=[];
   for(let i=0;i<144*4;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3);
   geo.setIndex(indices);
   for(const [name,n] of [['position',3],['uv',2]])geo.setAttribute(name,new T.BufferAttribute(new Float32Array(144*4*n),n));
   faces=new T.Mesh(geo,new T.MeshBasicMaterial({map:texture(atlas),toneMapped:false}));
   for(const mesh of [body,backs,faces]){mesh.frustumCulled=false;board.add(mesh)}
  }
  const g=r.game,c=cloth.image.getContext('2d'),dummy=new T.Object3D(),vtx=new T.Vector3();
  const geo=faces.geometry,{position,uv}=geo.attributes;
  target.decor.visible=false;board.visible=true;board.position.set(target.chairs[0].x-14,.812,target.chairs[1].z-10);
  c.fillStyle='#106354';c.fillRect(0,0,512,512);
  c.strokeStyle='#cdb375';c.lineWidth=2;c.strokeRect(5,5,502,502);
  let count=0,drawn=0;
  const ivory=new T.Color(0xffffff),amber=new T.Color(0xffbe43);
  r.members.forEach((m,j)=>{
   const theta=m.spot*PI/2,own=j===r.mine;
   c.save();c.translate(256,256);c.rotate(-theta);
   if(own){c.fillStyle='#fff1c8';c.font='bold 23px sans-serif';c.textAlign='center';c.fillText(g.wall+' 张',0,7)}
   c.fillStyle=g.winners.includes(j)?'#ed986b':j===g.turn?'#ffe37c':'#71b9a0';c.fillRect(-35,40,70,5);
   function piece(a,b,value,tilt=0,height=.018,latest=false){
    dummy.rotation.set(tilt,theta,0,'YXZ');
    const place=(mesh,y)=>{
     dummy.position.set(a*cos(theta)+b*sin(theta),height,b*cos(theta)-a*sin(theta));
     dummy.translateY(y);dummy.updateMatrix();mesh.setMatrixAt(count,dummy.matrix)
    };
    place(backs,-.012);place(body,.0055);body.setColorAt(count++,latest?amber:ivory);
    if(value==null)return;
    const col=value%9,row=Math.floor(value/9);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
     vtx.set((u-.5)*.044,.0127,(.5-v)*.062).applyMatrix4(dummy.matrix);
     position.setXYZ(drawn,vtx.x,vtx.y,vtx.z);
     uv.setXY(drawn++,(col+.025+.95*u)/9,1-(row+.02+.96*(1-v))/3)
    }
   }
   const river=g.river.filter(q=>q.by===j),last=g.events?.at(-1);
   river.forEach(({tile},i)=>piece((i%7-3)*.05,.216+Math.floor(i/7)*.068,tile,0,.018,i===river.length-1&&last?.seat===j&&last.action==='打出'));
   g.melds[j].flat().forEach((v,i)=>piece(-.398+i*.051,.552,v));
   const wall=Math.max(0,Math.ceil((g.wall-j)/4));
   for(let k=0;k<wall;k++)piece((Math.floor(k/2)-3)*.051,.465,null,PI,.018+(k%2)*.036);
   const n=g.counts[j];
   for(let k=0;k<n;k++)piece((k-(n-1)/2)*.053,.638,own?g.hand[k]:null,1.39,.036);
   c.restore()
  });
  for(const mesh of [body,backs]){mesh.count=count;mesh.instanceMatrix.needsUpdate=true}
  body.instanceColor.needsUpdate=true;geo.setDrawRange(0,drawn*1.5);
  position.needsUpdate=uv.needsUpdate=cloth.needsUpdate=true
 }
 return {rooms,lobby,near,update,showGame};
}
