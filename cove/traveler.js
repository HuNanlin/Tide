import {islanders} from './islanders.js';
import {bayCrew} from './crew.js';
// Original beach companions. One geometry per joint, shared by everyone
// wearing the same outfit. Local -Z is forward and +X is the right paw.
export function traveler(T,scene,path,house,nature,env){
 const V=T.Vector3,{sin,cos,PI}=Math,clamp=T.MathUtils.clamp;
 const rot=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
 const lerp=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,v)=>{const q=clamp((v-a)/(b-a),0,1);return q*q*(3-2*q)};
 const palettes={
  ...bayCrew.colors,...islanders.colors,
  otter: [0x995d42,0xfce1ae,0x5a382f,0x236b89,0xff795b,0x294960],
  bunny: [0xfde9dc,0xfff6e6,0xdb967d,0xb48cd4,0xeb7790,0x9465a2],
  panda: [0xc9512c,0xffeac9,0x422e2e,0x468571,0xfab24c,0x34444c],
  cat:   [0xf8ad4f,0xffedd0,0xa44427,0x3876ad,0xf4ba40,0x234668],
  fox:   [0xdf5e27,0xffecce,0x492a28,0x407771,0xf9be60,0x244f51],
  shiba: [0xd98b3b,0xfff0d1,0x61332c,0xc9433d,0xffdda4,0x58313e],
  koala: [0x8c9baa,0xf4eddb,0x413744,0x80aa81,0xffd572,0x3a5268],
  polar: [0xfff8df,0xfffdf1,0x403641,0x668bc3,0xd3edf4,0x3d597e],
  deer:  [0xc98048,0xffe7c6,0x643923,0x8d4841,0xffc980,0x503825],
  penguin:[0x233b55,0xfff8e4,0x102033,0x27828d,0xffbf43,0x183751],
  calico:[0xfff2d3,0xfffbf2,0x51333b,0xe59285,0xedead3,0x81536c],
  seal:  [0xb5cecc,0xfffbef,0x536a78,0x47597e,0xf3ad64,0x313e55],
  mouse: [0x9e8e8c,0xfce5cc,0x644147,0xb392cb,0xffbfd1,0x514268],
  lion:  [0xfcb353,0xffdf9c,0xab4b26,0xcf6844,0xffd374,0x713d2b]
 };
 const iv=0xfff5d9,gold=0xffbb44,ink=0x311d20,rose=0xeb8a82,leather=0x8a472e;
 const led=new T.MeshStandardMaterial({vertexColors:true,emissive:0x11c9cd,emissiveIntensity:.68});
 const paints=new Map();
 const accessories={},shapes=new Map(),spheres=new Map(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
 // A soft camera-facing fill keeps expressions legible away from lamps.
 // Reuse the scene clock, with no extra light, shadow map or draw pass.
 if(env)mat.onBeforeCompile=shader=>{
  shader.uniforms.bayNight={get value(){return env.night||0}};
  shader.fragmentShader='uniform float bayNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   float wrapLight = 0.058 + 0.097 * max(0., dot(normal, vec3(-0.32,0.44,0.84)));
   totalEmissiveRadiance += diffuseColor.rgb * vec3(0.82,0.90,1.) * bayNight * wrapLight;
  `);
 };
 function group(parent,x=0,y=0,z=0){
  const p=new T.Group();parent.add(p);p.position.set(x,y,z);return p;
 }
 // Bake rigid details in joint space. This keeps a hundred trim, fur, and
 // face pieces from becoming a hundred additional draws per network peer.
 function outfit(kind){
  if(shapes.has(kind))return shapes.get(kind);
  const [fur,cream,dark,coat,trim,jeans]=palettes[kind];
  const ot=kind==='otter',cat=kind==='cat',bunny=kind==='bunny',panda=kind==='panda';
  const fox=kind==='fox',dog=kind==='shiba',koala=kind==='koala',polar=kind==='polar',deer=kind==='deer',bird=kind==='penguin',tri=kind==='calico',seal=kind==='seal',mouse=kind==='mouse',lion=kind==='lion';
  const canine=fox||dog,modern=!ot&&!cat&&!panda&&!bunny;
  const result={},m=new T.Matrix4(),nm=new T.Matrix3(),tmp=new V(),q=new T.Quaternion(),col=new T.Color();
  let pos,nrm,colors,idx;
  function bake(name,draw){
   pos=[];nrm=[];colors=[];idx=[];draw();
   const g=new T.BufferGeometry();
   for(const [key,data] of [['position',pos],['normal',nrm],['color',colors]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
   g.setIndex(idx);g.computeBoundingSphere();result[name]=g;
  }
  function append(g,c,x=0,y=0,z=0,w=1,h=1,d=1,rz=0,rx=0,ry=0){
   const off=pos.length/3,A=g.attributes.position,N=g.attributes.normal;
   q.setFromEuler(new T.Euler(rx,ry,rz,'ZXY'));m.compose(new V(x,y,z),q,new V(w,h,d));nm.getNormalMatrix(m);
   col.set(c);
   for(let i=0;i<A.count;i++){
    tmp.fromBufferAttribute(A,i).applyMatrix4(m);pos.push(tmp.x,tmp.y,tmp.z);
    tmp.fromBufferAttribute(N,i).applyNormalMatrix(nm);nrm.push(tmp.x,tmp.y,tmp.z);
    const light=.94+.11*tmp.y;
    colors.push(col.r*light,col.g*light,col.b*light);
   }
   for(const i of g.index.array)idx.push(off+i);
  }
  function oval(c,x,y,z,w,h,d,rz=0,rx=0,ry=0,n=12){
   if(!spheres.has(n))spheres.set(n,new T.SphereGeometry(1,n,Math.max(6,Math.floor(n*.72))));
   append(spheres.get(n),c,x,y,z,w,h,d,rz,rx,ry);
  }
  function tube(c,r,points,n=10){
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),n,r,6,false);append(g,c);
  }
  function form(c,levels,n=24){
   const g=new T.LatheGeometry(levels.map(([y,w])=>new T.Vector2(w,y)),n),P=g.attributes.position;
   for(let i=0;i<P.count;i++){
    const [,w,d,z=0,x=0,b=0]=levels[i%levels.length],a=PI*2*Math.floor(i/levels.length)/n;
    P.setXYZ(i,x+w*sin(a),P.getY(i)+b*cos(3*a),z+d*cos(a));
   }
   g.computeVertexNormals();
   const N=g.attributes.normal;
   for(let i=0;i<levels.length;i++){
    const j=i+n*levels.length;
    tmp.fromBufferAttribute(N,i).add(new V().fromBufferAttribute(N,j)).normalize();
    N.setXYZ(i,tmp.x,tmp.y,tmp.z);N.setXYZ(j,tmp.x,tmp.y,tmp.z);
   }
   append(g,c);
  }
  function flower(x,y,z,s){
   for(let i=0;i<6;i++){
    const a=i*PI/3;oval(iv,x+s*.54*cos(a),y+s*.54*sin(a),z,s*.53,s*.28,s*.24,a);
   }
   oval(gold,x,y,z+Math.sign(z)*s*.21,s*.37,s*.37,s*.22);
  }
  // Elliptic markings conform to the skull, including patches on the back.
  const faceZ=(x,y,d=.003)=>-d-.279*Math.sqrt(Math.max(.002,1-(x/.331)**2-(y/.282)**2));
  function spot(c,x,y,w,h,tilt=0,depth=.004,side=-1){
   col.set(c);
   const base=pos.length/3,n=w>.095?44:20,rings=w>.095?9:3;
   for(let j=0;j<=rings;j++)for(let k=0;k<n;k++){
    const a=k*2*PI/n,u=w*j/rings*cos(a),v=h*j/rings*sin(a);
    const X=x+u*cos(tilt)-v*sin(tilt),Y=y+u*sin(tilt)+v*cos(tilt),Z=-side*faceZ(X,Y,0);
    tmp.set(X/.331**2,Y/.282**2,Z/.279**2).normalize();
    pos.push(X+depth*tmp.x,Y+depth*tmp.y,Z+depth*tmp.z);
    nrm.push(tmp.x,tmp.y,tmp.z);colors.push(col.r,col.g,col.b);
    if(j){
     const i=base+n*j+k,r=base+n*j+(k+1)%n;
     if(side<0)idx.push(i-n,r,i,i-n,r-n,r);else idx.push(i-n,i,r,i-n,r,r-n);
    }
   }
  }
  if(Object.hasOwn(islanders.colors,kind)){
   if(!paints.has(kind))paints.set(kind,islanders.material(T,env,kind));
   Object.assign(result,islanders.model(T,kind));
  }else if(Object.hasOwn(bayCrew.colors,kind)){
   bayCrew.model(kind,{T,append,bake,oval,tube,form,flower,spot,faceZ});
  }else{
  bake('head',()=>{
   oval(fur,0,0,0,.331,.282,.279,0,0,0,40);
   if(lion){
    for(let i=0;i<16;i++){
     const a=i*PI/8,b=i%2?.096:.11;
     oval(i%2?dark:0xcf642c,.29*cos(a),.25*sin(a),.04,b+.027,b,.119,a);
    }
    oval(dark,0,.01,.15,.331,.292,.16)
   }
   if(tri){
    spot(dark,.17,.115,.112,.116,-.53,.005);spot(0xe8882d,-.158,.123,.126,.104,.35,.005);
    spot(dark,-.108,.079,.148,.149,.25,.006,1);spot(0xea852b,.163,.081,.097,.126,-.39,.006,1)
   }
   if(bird){
    spot(cream,-.094,-.036,.15,.191,-.35,.006);spot(cream,.094,-.036,.15,.191,.35,.006);
    oval(gold,0,-.071,-.285,.074,.032,.065);oval(0xee7b26,0,-.093,-.28,.06,.024,.052);
   }
   if(canine||deer){
    for(const s of [-1,1]){
     spot(cream,s*.105,.082,.041,.023,-s*.22,.008);
     spot(cream,s*.151,-.105,.122,.051,s*.28,.008)
    }
    spot(cream,0,-.026,.069,.078,.01,.007)
   }
   if(koala)oval(0x473441,0,-.032,-.29,.064,.084,.037,0,0,0,18);
   if(deer)for(const s of [-1,1])for(let j=0;j<4;j++){
    const x=s*(j%2?.182:.135),y=.129+.04*(j>>1);
    spot(cream,x,y,.014,.014,0,.007);spot(cream,x,y,.014,.014,0,.007,1)
   }
   // Milk-coloured chin, brows, blushing cheeks, curved smile and muzzle.
   spot(cream,0,-.135,ot?.253:.224,.117,0,ot?.010:.004);
   if(bunny||cat)spot(cream,0,-.054,.085,.139,.01,.006);
   if(panda)spot(cream,0,-.056,.056,.114,0,.006);
   for(const s of [-1,1]){
    if(panda){
     spot(cream,s*.174,.012,.108,.153,-s*.55);
     spot(dark,s*.137,-.027,.104,.077,-s*.52,.009);
     spot(cream,s*.115,.089,.064,.025,s*.42,.010);
     for(let i=0;i<2;i++)oval(cream,s*(.269-.016*i),-.058-.047*i,-.064,.081,.039,.065,-s*(.39+i*.24));
    }else{
     if(ot)spot(0xc68559,s*.119,-.012,.089,.098);
     if(cat)for(let i=0;i<2;i++)spot(dark,s*.266,.072-.049*i,.047,.013,s*.24);
     spot(ot?cream:dark,s*.129,.066,.035,.009,-s*.19,.009);
    }
    spot(panda?0xd98b66:rose,s*.189,-.081,.046,.022,s*.055,.014);
    for(let i=0;i<2;i++)spot(iv,s*(.174+.017*i),-.080+.005*i,.004,.006,s*.29,.018);
    if(!bunny&&!bird)oval(cream,s*.041,-.081,-.251,.069,.05,.05);
    if(ot||cat||tri||mouse||seal)for(let i=0;i<2;i++)tube(dark,.0026,[[s*.181,-.107-.015*i,-.21],[s*.246,-.102-.022*i,-.184],[s*.311,-.104-.032*i,-.164]],6);
    if(ot)for(let i=0;i<3;i++)oval(dark,s*(.058+.019*(i%2)),-.076-.008*i,-.299+.004*i,.005,.005,.004);
    const z=bunny?-.273:-.302;
    if(!bird)tube(ink,.004,[[0,-.072,z],[s*.019,-.093,z],[s*.038,-.095,z+.003],[s*.049,-.086,z+.006]],9);
    if(cat)for(let i=0;i<2;i++)spot(dark,s*(.09+i*.088),.095,.032,.086,-s*.23,.004,1);
   }
   if(cat)spot(dark,0,.097,.032,.084,0,.004,1);
   if(!bird)oval(bunny||cat||tri||mouse?0xad4d4a:ink,0,-.059,bunny?-.276:-.302,bunny?.024:.034,.019,.016);
   if(!bird)oval(0xffe9d6,-.009,koala?.004:-.051,bunny?-.291:koala?-.33:-.317,.007,.004,.003);
  });
  bake('headwear',()=>{
   if(modern){
    if(deer){
     for(const s of [-1,1]){
      tube(dark,.019,[[s*.115,.193,0],[s*.16,.314,.039],[s*.189,.422,.049],[s*.25,.46,.046]]);
      tube(dark,.014,[[s*.194,.42,.048],[s*.164,.445,.057],[s*.136,.471,.053]]);
      tube(dark,.014,[[s*.17,.34,.041],[s*.24,.361,.038],[s*.275,.401,.038]])
     }
    }else if(fox||tri||koala){flower(-.201,.168,-.16,.067);flower(-.255,.152,-.122,.044)}
    else if(polar||dog||seal){
     oval(coat,.05,.253,0,.196,.048,.14,-.13);oval(trim,.063,.308,.01,.031,.031,.031)
    }else for(let j=-1;j<=1;j++)oval(fur,.039*j,.26,-.023,.047,.062+j*.014,.075,-.37);
   }else if(ot){
    // Deckhand's cap with folded, twin-striped band.
    form(0xf9f5dc,[[.183,.193,.189],[.19,.217,.211],[.253,.226,.217],[.284,.244,.226],[.313,.23,.20],[.34,.171,.171],[.357,.001,.001]],36);
    for(const y of [.20,.237])form(coat,[[y,.226,.219],[y+.012,.229,.22]],36);
    oval(trim,0,.359,0,.049,.04,.048);
    for(const s of [-1,1]){
     oval(coat,0,.246,s*.218,.053,.052,.014);
     oval(gold,0,.246,s*.231,.028,.028,.008);
    }
   }else if(bunny){
    oval(trim,-.08,.20,-.146,.212,.025,.071,-.28,.29);
    flower(-.198,.158,-.165,.073);
    oval(trim,-.187,.134,.155,.054,.096,.041,.4);
    oval(trim,-.086,.136,.213,.069,.085,.045,-.6);
    oval(0xd15471,-.135,.131,.211,.037,.04,.026);
    for(let i=0;i<3;i++)oval(cream,(i-1)*.034,.201+.008*i,-.119,.042,.082,.067,.47-i*.34);
   }else if(cat){
    form(coat,[[.167,.245,.231],[.218,.243,.229],[.277,.203,.197],[.308,.145,.153],[.325,.001,.001]],32);
    oval(0x23588c,0,.177,-.184,.215,.019,.151,0,-.124);
    oval(trim,0,.326,0,.031,.017,.032);
    oval(trim,0,.234,-.224,.031,.031,.009);
    oval(iv,0,.19,.227,.089,.019,.013);
    for(let i=-2;i<=2;i++)oval(jeans,i*.021,.19,.239,.005,.005,.003);
   }else{
    for(let i=0;i<3;i++)oval(fur,(i-1)*.049,.24,-.022,.049,.068-.009*i,.094,.52);
    for(const s of [-1,1]){
     oval(ink,.111*s,.187,-.171,.095,.075,.044,-s*.24,-.67,-s*.22);
     oval(0x207c82,.112*s,.194,-.19,.082,.069,.042,-s*.24,-.67,-s*.22);
     oval(iv,.128*s,.219,-.215,.024,.011,.009,.51);
     tube(leather,.022,[[s*.169,.19,-.148],[s*.258,.12,-.089],[s*.305,.089,.06],[s*.225,.041,.202],[0,.045,.278]]);
    }
    tube(leather,.012,[[-.041,.184,-.206],[0,.196,-.202],[.041,.184,-.206]]);
   }
  });
  bake('eyes',()=>{
   for(const s of [-1,1]){
    const x=s*.119,z=faceZ(x,-.008,.009);
    oval(0x2b191a,x,0,z,.034,.047,.022,0,0,-s*.35,18);
    oval(0x673a2a,x,-.017,z-.011,.025,.026,.011,0,0,-s*.35);
    oval(0x1e141b,x,.003,z-.014,.029,.034,.012,0,0,-s*.35);
    oval(0xfffcf4,x-.009,.016,z-.029,.011,.012,.006);
    oval(iv,x+.015,-.008,z-.026,.005,.005,.004);
   }
  });
  for(const s of [-1,1])bake('ear'+s,()=>{
   if(mouse||koala||polar||lion){
    const size=mouse?.158:koala?.134:polar?.083:.081;
    oval(fur,0,0,0,size,size,.059);
    oval(mouse?rose:koala?cream:0xe4a88f,0,0,-.031,size*.68,size*.67,.038);
    if(koala)for(let n=-2;n<3;n++)oval(fur,s*.117,n*.034,.007,.048,.041,.046,-s*n*.41);
   }else if(deer){
    oval(fur,.028*s,.018,0,.096,.052,.048,s*.41);
    oval(cream,.03*s,.022,-.027,.076,.031,.034,s*.41)
   }else if(bird||seal){
    oval(fur,0,0,0,.018,.017,.018)
   }else if(ot){
    oval(fur,0,0,0,.076,.082,.055);oval(dark,0,0,-.034,.048,.054,.029);
   }else if(bunny){
    oval(fur,0,-.151,0,.10,.243,.106,-s*.126,0,0,20);
    oval(0xeeadaa,0,-.174,-.05,.076,.184,.067,-s*.126,0,0,18);
    oval(fur,-s*.047,.012,.006,.119,.104,.079,-s*.58);
   }else{
    const rim=panda?cream:tri?s>0?dark:0xe8882d:fur;
    form(rim,[[-.08,.109,.074],[.037,.116,.083],[.141,.064,.05],[.185,.036,.024],[.195,.001,.001]],24);
    form(panda||fox?dark:rose,[[-.024,.083,.024,-.063],[.036,.088,.023,-.062],[.123,.047,.019,-.042],[.151,.008,.009,-.029]],18);
    oval(cream,0,-.008,-.092,.064,.03,.012,s*.24);
   }
  });
  bake('hip',()=>oval(jeans,0,.022,0,.188,.126,.147));
  bake('body',()=>{
   const cloth=ot?iv:coat;
   form(cloth,[[-.029,.185,.141],[.006,.212,.159],[.102,.205,.163],[.252,.191,.151],[.309,.179,.136],[.378,.121,.109],[.383,.002,.002]]);
   form(ot?coat:jeans,[[.008,.216,.161],[.043,.214,.168]]);
   if(ot){
    for(let i=0;i<3;i++)form(coat,[[.071+i*.065,.211-i*.006,.166-i*.002],[.103+i*.065,.21-i*.006,.167-i*.002]]);
    form(coat,[[.253,.201,.168],[.348,.184,.155],[.381,.128,.131]]);
    for(const s of [-1,1])oval(trim,s*.033,.24,-.171,.029,.081,.026,.48*s);
    oval(0xd94735,0,.308,-.167,.038,.033,.031);
   }else if(bunny){
    form(coat,[[-.103,.002,.002],[-.102,.248,.191,0,0,.009],[-.072,.25,.196,0,0,.009],[.117,.203,.159],[.136,.195,.159]]);
    form(iv,[[-.084,.252,.197,0,0,.009],[-.063,.25,.197,0,0,.009]]);
    form(iv,[[.289,.192,.153],[.312,.188,.155],[.367,.121,.139]]);
    flower(0,.246,-.164,.044);
   }else if(cat){
    for(const s of [-1,1]){
     tube(iv,.025,[[s*.09,.182,-.137],[s*.143,.326,-.111],[s*.122,.371,-.007],[s*.119,.312,.131],[s*.087,.148,.156]]);
     oval(gold,s*.09,.188,-.164,.017,.017,.01);
    }
    oval(jeans,0,.144,-.148,.118,.069,.023);
    oval(trim,0,.145,-.164,.021,.019,.012);
    form(trim,[[.297,.195,.167],[.351,.161,.153],[.378,.137,.136]]);
    for(const s of [-1,1])oval(trim,.04*s,.234,.16,.026,.086,.024,-s*.47);
   }else{
    oval(panda?0x396957:coat,0,.312,.088,.222,.105,.145);
    form(trim,[[.292,.184,.164],[.35,.186,.173],[.37,.16,.13]]);
    for(const s of [-1,1]){
     tube(iv,.006,[[s*.047,.294,-.16],[s*.037,.252,-.162],[s*.045,.194,-.166]]);
     oval(gold,s*.045,.194,-.166,.008,.012,.007);
    }
    oval(panda?0x346757:jeans,0,.095,-.151,.144,.058,.023);
    if(modern){
     if(polar||bird||seal)for(const h of [.065,.129,.193])form(trim,[[h,.216-h*.066,.17],[h+.025,.215-h*.066,.171]]);
     else if(mouse||koala||deer)flower(.082,.219,-.161,.044);
     else oval(trim,0,.129,-.175,.036,.036,.018)
    }
   }
  });
  bake('pack',()=>{
   if(panda){
    for(const s of [-1,1])tube(leather,.021,[[s*.13,.065,.191],[s*.193,.218,.085],[s*.153,.316,-.082],[s*.167,.115,-.074]]);
    oval(leather,0,.156,.184,.149,.151,.067);
    oval(0xeb944a,0,.195,.212,.146,.099,.046);
    oval(0xf5ca74,0,.106,.246,.105,.047,.019);
    oval(leather,0,.151,.265,.026,.044,.009);
    oval(gold,0,.164,.276,.012,.012,.007);
   }else{
    const belt=bunny?0x944267:leather;
    tube(belt,.017,[[.132,.282,-.13],[.163,.348,.012],[.137,.289,.126],[.032,.201,.172],[-.137,.101,.149],[-.182,.079,.044],[-.158,.091,-.115],[-.086,.16,-.157],[0,.196,-.169],[.132,.282,-.13]],24);
    oval(belt,-.124,.113,.161,.113,.09,.055,-.18);
    oval(bunny?trim:ot?0xdf5643:0x4c9488,-.124,.133,.177,.109,.062,.052,-.18);
    if(bunny)flower(-.119,.129,.234,.032);
    else oval(gold,-.119,.108,.225,.018,.018,.007);
   }
  });
  bake('tail',()=>{
   if(mouse){
    tube(0xecaa91,.014,[[0,0,0],[.054,-.155,.144],[.205,-.228,.262],[.347,-.134,.269],[.324,-.09,.259]],22);
   }else if(dog){
    tube(fur,.069,[[0,0,0],[.037,-.059,.159],[.166,.042,.214],[.058,.105,.256],[-.028,.077,.232]],22);
    oval(cream,-.028,.077,.232,.068,.068,.068)
   }else if(lion){
    tube(fur,.032,[[0,0,0],[.043,-.193,.102],[.26,-.154,.242],[.285,.03,.227]],20);
    oval(dark,.285,.03,.227,.057,.079,.061)
   }else if(seal){
    for(const s of [-1,1])oval(fur,.068*s,-.084,.098,.084,.045,.149,0,.55,s*.43)
   }else if(koala||deer||polar||bird)oval(bird?fur:cream,0,.014,.06,.093,.086,.081);
   else if(bunny)oval(iv,0,.015,.049,.089,.085,.094);
   else if(ot)oval(dark,0,-.097,.138,.078,.083,.196,0,.547);
   else{
    const length=cat?.476:.417;
    const path=new T.CatmullRomCurve3([new V(),new V(.071,-.083,.142),new V(.185,-.099,.258),new V(.263,cat?.061:-.051,.343),new V(.238,cat?.198:.057,length)]);
    for(let i=0;i<8;i++){
     const c=fox?(i>=6?cream:fur):tri?(i<3?dark:i<6?0xe59543:fur):i===7?(cat?cream:dark):i%2?(cat?fur:0xdf6132):dark;
     const S=new T.CatmullRomCurve3([0,.5,1].map(a=>path.getPointAt((i+a)/8)));
     const radius=cat?.042:.072+.023*sin(i*.41);
     append(new T.TubeGeometry(S,4,radius,12,false),c);
     const p=S.getPoint(1);oval(c,p.x,p.y,p.z,radius,radius,radius);
    }
   }
  });
  bake('thigh',()=>{
   oval(jeans,0,-.086,0,.098,.178,.094);
   oval(jeans,0,-.191,0,.093,.063,.09);
   oval(panda?dark:fur,0,-.222,0,.073,.075,.072);
  });
  bake('shin',()=>{
   oval(panda?dark:fur,0,-.092,0,.074,.152,.072);
   oval(iv,0,-.192,-.003,.075,.096,.076);
   form(trim,[[-.187,.076,.076],[-.166,.077,.078]],16);
  });
  bake('shoe',()=>{
   oval(bunny?trim:coat,0,-.018,-.035,.092,.072,.129);
   oval(iv,0,-.053,-.053,.095,.046,.144);
   oval(iv,0,-.008,-.127,.076,.053,.06);
   oval(trim,0,.002,.062,.053,.025,.03);
   for(let i=0;i<2;i++)oval(iv,0,.044-.006*i,-.042-.027*i,.052,.012,.014);
  });
  bake('arm',()=>{
   oval(bunny?iv:coat,0,-.052,0,.088,.127,.098);
   form(bunny?trim:ot?iv:trim,[[-.161,.076,.081],[-.124,.082,.086]],16);
   oval(panda?dark:fur,0,-.177,0,.066,.084,.07);
  });
  for(const s of [-1,1])bake('fore'+s,()=>{
   oval(panda?dark:fur,0,-.071,0,.061,.119,.062);
   oval(panda?dark:cream,0,-.175,-.012,.07,.082,.079);
   oval(panda?dark:cream,-s*.043,-.139,-.06,.034,.046,.034);
   if(s<0){
    form(jeans,[[-.126,.066,.07],[-.09,.067,.068]],16);
    oval(trim,-.061,-.11,0,.014,.031,.031);
    oval(iv,-.072,-.11,0,.006,.022,.022);
   }
  });
  }
  // Accessories are built once for all characters. Each slot replaces one rigid mesh.
  if(!accessories.straw){
   function make(id,draw){bake(id,draw);accessories[id]=result[id];delete result[id]}
   make('straw',()=>{
    const straw=0xe6af51;
    form(straw,[[.165,.001,.001],[.157,.39,.354],[.169,.396,.353],[.192,.267,.249],[.209,.247,.239],[.337,.196,.179],[.358,.153,.139],[.36,.001,.001]],40);
    form(0x318674,[[.194,.258,.245],[.24,.242,.23]],36);flower(-.131,.227,-.211,.063);
    for(const y of [.271,.294,.314])form(0xd99e42,[[y,.231-(y-.27)*.4,.219-(y-.27)*.4],[y+.006,.228-(y-.27)*.4,.217-(y-.27)*.4]])
   });
   make('beret',()=>{
    form(0x9f304f,[[.167,.257,.234],[.231,.256,.244]],36);
    oval(0xe04b64,.029,.258,0,.297,.117,.261,-.099,0,0,28);
    oval(0x9f304f,.051,.374,.012,.029,.034,.03);flower(.128,.213,.235,.051)
   });
   make('beanie',()=>{
    form(0x3174a4,[[.17,.273,.248],[.269,.249,.233],[.33,.188,.178],[.377,.099,.093],[.4,.001,.001]],36);
    form(0x88c1d8,[[.162,.268,.244],[.173,.291,.251],[.234,.275,.249],[.243,.248,.241]],36);
    form(iv,[[.193,.29,.253],[.21,.286,.251]],36);
    oval(iv,0,.417,0,.076,.076,.075)
   });
   for(const [id,c] of [['coral',0xd54847],['mint',0x24ab8c],['lemon',0xf3ac26]]){
    make(id,()=>{
     form(c,[[.232,.157,.181],[.261,.23,.207],[.315,.232,.209],[.352,.2,.19],[.35,.075,.08]],30);
     form(iv,[[.266,.234,.212],[.286,.235,.214]],30);
     for(const s of [-1,1]){
      const x=s*.085,z=s*.201;
      oval(c,x,.173,z,.046,.139,.021,s*.253);
      for(let j=0;j<3;j++)oval(iv,x+s*.027,.063+j*.017,z+s*.011,.032,.005,.008,s*.253)
     }
    })
   }
   for(const [id,c] of [['satchel',0xb96132],['hiker',0x356e56],['shellbag',0xe5a0b3]]){
    make(id,()=>{
     for(const s of [-1,1])tube(c,.023,[[s*.124,.06,.187],[s*.19,.211,.113],[s*.157,.326,-.107],[s*.161,.132,-.105]]);
     oval(c,0,.147,.222,.174,.171,.094);
     if(id==='shellbag'){
      for(let j=-3;j<=3;j++){
       const b=j*.31;
       oval(j%2?0xffdbce:0xf7b5bf,.116*sin(b),.057+.13*cos(b),.291,.042,.136,.026,-b)
      }
      oval(iv,0,.064,.327,.041,.041,.035);
     }else{
      const side=id==='hiker';
      oval(side?0x568e65:0xd9824b,0,.185,.279,.151,.117,.047);
      oval(side?0xdb9a47:0xffbf64,0,.108,.302,.136,.074,.042);
      oval(leather,0,.19,.327,.026,.062,.016);oval(gold,0,.158,.346,.012,.013,.007);
      tube(c,.014,[[-.045,.309,.228],[0,.346,.228],[.045,.309,.228]]);
      if(side)for(const s of [-1,1])oval(0x305240,.16*s,.115,.23,.05,.082,.051)
     }
    })
   }
  }
  shapes.set(kind,result);return result;
 }
 // A camera-facing nameplate remains legible at the other end of the beach.
 // The depth test prevents reading through the cabin and the parasols.
 const tagPlane=new T.PlaneGeometry(1,1),shadowPlane=new T.PlaneGeometry(1.13,.83);
 const shadowMat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p; void main(){gl_FragColor=vec4(.046,.033,.017,.44*exp(-4.7*dot(p,p)));}'
 });
 function nameplate(root){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const shader=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{badge:{value:map},aspect:{value:1}},
   vertexShader:`
    uniform float aspect;
    varying vec2 p;
    varying float alpha;
    void main(){
     vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
     float depth=-center.z;
     alpha=smoothstep(.42,.92,depth)*(1.-smoothstep(22.,37.,depth));
     float h=clamp(.068*depth/projectionMatrix[1][1],.105,.52);
     center.xy+=vec2(position.x*aspect,position.y+.5)*h;
     gl_Position=projectionMatrix*center;
     p=uv;
    }`,
   fragmentShader:`
    varying vec2 p;
    varying float alpha;
    uniform sampler2D badge;
    void main(){
     gl_FragColor=texture2D(badge,p);
     gl_FragColor.a*=alpha;
     #include <colorspace_fragment>
    }`
  });
  const label=new T.Mesh(tagPlane,shader);root.add(label);label.name='海湾名牌';label.renderOrder=18;
  const font='600 44px "Microsoft YaHei","PingFang SC","TideSong",sans-serif';
  function paint(text,color){
   // Render only glyphs, never parse a nickname as markup.
   map.dispose();ctx.font=font;
   const clean=Array.from(String(text||'海湾旅人')).slice(0,20).join('');
   canvas.width=Math.ceil(Math.min(731,ctx.measureText(clean).width))+88;canvas.height=80;
   const w=canvas.width,h=canvas.height;
   ctx.beginPath();ctx.arc(40,40,37,PI*.5,1.5*PI);ctx.arc(w-40,40,37,1.5*PI,2.5*PI);ctx.closePath();
   ctx.fillStyle='rgba(18,44,46,.79)';ctx.fill();ctx.strokeStyle='rgba(255,250,235,.77)';ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.beginPath();ctx.arc(31,40,9,0,2*PI);ctx.fill();
   ctx.font=font;ctx.textBaseline='middle';ctx.fillStyle='#fff9ed';ctx.fillText(clean,51,42,w-74);
   shader.uniforms.aspect.value=w/h;map.needsUpdate=true;
  }
  return {label,paint,dispose(){map.dispose();shader.dispose()}};
 }
 // The heart silhouette works with CJK fonts that lack symbol glyphs.
 const heartPath=new T.Shape();heartPath.moveTo(0,-.105);
 heartPath.bezierCurveTo(-.255,.068,-.064,.171,0,.065);
 heartPath.bezierCurveTo(.064,.171,.255,.068,0,-.105);
 const heartMesh=new T.ExtrudeGeometry(heartPath,{depth:.018,bevelThickness:.01,bevelSize:.01,bevelSegments:2,curveSegments:12});
 const heartPaint=new T.MeshStandardMaterial({color:0xff6366,roughness:.44,emissive:0xad2529,emissiveIntensity:.74});
 function airmail(){
  const letter=new T.Group();scene.add(letter);letter.visible=false;
  {
   const paper=(g,c,x,y,z,r=0)=>{
    const o=new T.Mesh(g,new T.MeshStandardMaterial({color:c,side:T.DoubleSide,roughness:.65}));
    o.rotation.z=r;o.position.set(x,y,z);letter.add(o);return o;
   };
   const box=(w,h,d,x,y,z,c,r)=>paper(new T.BoxGeometry(w,h,d),c,x,y,z,r);
   box(.142,.092,.004,0,0,0,0xffeace);
   for(const s of [-1,1]){
    box(.090,.0015,.001,s*.035,.018,.0024,0xbe8852,s*.637);
    for(let i=-4;i<=4;i++)box(.009,.0035,.001,i*.015,s*.043,.0023,i%2?0xb33d2c:0x355572,.28);
    for(let i=-2;i<=2;i++)box(.003,.009,.001,s*.068,i*.014,.0023,i%2?0x304a6b:0xc34330,.28);
   }
   paper(new T.CylinderGeometry(.011,.012,.004,30),0xb33324,0,-.007,.006).rotation.x=Math.PI/2;
   paper(new T.TorusGeometry(.008,.0011,6,25),0xd57940,0,-.007,.009);
  }
  return letter;
 }
 function createGuest(initial='otter',nickname='海湾旅人',local=false){
  const root=group(scene),tag=nameplate(root),pieces=[],hip=group(root),torso=group(hip),head=group(torso,0,.617,-.018);
  root.name=local?'旅人':'海湾伙伴';root.visible=!local;
  const token=new T.Mesh(heartMesh,heartPaint);
  token.visible=false;root.add(token);
  const shade=new T.Mesh(shadowPlane,shadowMat);root.add(shade);
  const contacts=[];
  function piece(parent,key,x=0,y=0,z=0){
   const p=group(parent,x,y,z);p.name=key;pieces.push([p,key]);return p;
  }
  const beltPivot=piece(hip,'hip');piece(torso,'body');const cheeks=piece(head,'head');
  const hat=piece(head,'headwear'),scarf=group(torso);scarf.name='scarf';
  const eyes=piece(head,'eyes',0,-.008),pack=piece(torso,'pack'),tail=piece(hip,'tail',0,.024,.12);
  const limbs=[-1,1].map(s=>{
   const thigh=piece(hip,'thigh',s*.091),shin=piece(thigh,'shin',0,-.25),shoe=piece(shin,'shoe',0,-.25);
   const arm=piece(torso,'arm',s*.215,.268),fore=piece(arm,'fore'+s,0,-.19);
   const palm=group(fore,0,-.175,-.019),ear=piece(head,'ear'+s);
   return {s,thigh,shin,shoe,arm,fore,palm,ear};
  });
  let paint,gear={},rig=null,shoulder=.215,upper=.19,grip=.175,leg=.25,tibia=.25;
  const skirt=group(hip);skirt.name='drape';
  function costume(joint,custom){
   joint.userData.shape.material=rig&&!custom?paint:mat;
  }
  function setWear(items={}){
   const pick=(slot,allowed)=>allowed.includes(items?.[slot])?items[slot]:'';
   const next={hat:pick('hat',['straw','beret','beanie']),scarf:pick('scarf',['coral','mint','lemon']),bag:pick('bag',['satchel','hiker','shellbag'])};
   const model=outfit(kind);
   hat.userData.shape.geometry=accessories[next.hat]||model.headwear;
   const fit=next.hat&&kind==='diver'?1.13:next.hat&&kind==='courier'?(next.hat==='straw'?1.16:1.09):1;
   hat.scale.set(fit,1,fit);
   hat.position.y=next.hat?({diver:.048,courier:next.hat==='straw'?.062:.039,newt:-.038,lion:.09}[kind]||0):0;
   pack.userData.shape.geometry=accessories[next.bag]||model.pack;
   if(next.scarf&&!scarf.userData.shape){
    const m=new T.Mesh(accessories[next.scarf],mat);m.castShadow=m.receiveShadow=true;scarf.add(m);scarf.userData.shape=m
   }
   if(next.scarf)scarf.userData.shape.geometry=accessories[next.scarf];
   scarf.visible=!!next.scarf;gear=next;
   costume(hat,next.hat);costume(pack,next.bag);
   pack.scale.setScalar(1);pack.position.set(0,0,0);
   scarf.position.set(0,0,0);scarf.scale.setScalar(1);
   if(rig){
    const broad=kind==='reef';
    if(next.hat){
     const fit=broad?.452:.384;
     hat.scale.set(fit,fit,fit*1.08);
     hat.position.y=next.hat==='beanie'?-.011:next.hat==='straw'?-.008:-.012;
    }
    if(next.bag){
     pack.scale.set(broad?1.09:.92,1.23,broad?1.08:.86);
     pack.position.set(0,.045,kind==='sylph'?.047:0);
    }
    scarf.scale.set(broad?.55:.418,.48,broad?.60:.49);
    scarf.position.set(0,.308,-.002);
   }
  }
  let kind='',name='',offset=0,bubble='';
  const words={wave:'你好呀',cheer:'加油',bow:'谢谢',heart:'比心',clap:'好棒',nod:'好呀'};
  function setIdentity(k,n){
   if(!Object.hasOwn(palettes,k))k='otter';
   const change=kind!==k;
   if(change){
    kind=k;
    rig=islanders.spec[k]||null;
    const model=outfit(kind);
    paint=paints.get(k);
    for(const limb of limbs){limb.fingers?.bones[0].removeFromParent();limb.fingers?.twists.forEach(b=>b.removeFromParent());limb.fingers=null}
    shoulder=rig?rig.shoulder*.01:.215;upper=rig?rig.upper*.01:.19;
    grip=rig?(rig.wrist+3.3)*.01:.175;leg=rig?rig.leg*.01:.25;tibia=rig?rig.tibia*.01:.25;
    hip.scale.setScalar(rig?.size||1);
    head.position.y=rig?rig.neck*.01:.617;
    eyes.position.y=rig?(k==='reef'?-.0176:-.023):-.008;
    for(const {s,thigh,shin,shoe,fore,palm} of limbs){
     thigh.position.x=s*(rig?rig.pelvis*.01:.091);
     shin.position.y=-leg;shoe.position.y=-tibia;
     fore.position.y=-upper;palm.position.set(0,-grip,rig?-.006:-.019);
    }
    skirt.rotation.set(0,0,0);skirt.scale.setScalar(1);skirt.visible=!!model.drape;
    if(skirt.visible&&skirt.children.length){
     const cloth=skirt.children[0];cloth.material=paint;cloth.geometry=model.drape;cloth.name=k==='sylph'?'铃兰裙':'水手裙裤';cloth.updateMorphTargets();
    }else if(skirt.visible){
     const cloth=new T.Mesh(model.drape,paint);cloth.name=k==='sylph'?'铃兰裙':'水手裙裤';cloth.castShadow=cloth.receiveShadow=true;skirt.add(cloth);
    }
    (rig?torso:hip).add(tail);
    head.scale.setScalar(1);
    torso.scale.x=rig&&k!=='reef'?.956:1;
    tail.position.set(0,rig?rig.neck*.01:.024,rig?.018:.12);tail.scale.setScalar(1);
    tail.rotation.order='XYZ';
    for(const [pivot,key] of pieces){
     const geo=key==='arm'&&pivot===limbs[0].arm&&model.armBare?model.armBare:key==='shin'&&pivot===limbs[0].shin&&model.shinLeft?model.shinLeft:model[key],skin=!!geo.attributes.skinWeight;
     let part=pivot.userData.shape;
     if(!part||!!part.isSkinnedMesh!==skin){
      if(part){pivot.remove(part);part.skeleton?.dispose()}
      part=skin?new T.SkinnedMesh(geo,paint):new T.Mesh(geo,mat);
      part.name=key;part.castShadow=part.receiveShadow=true;
      pivot.add(part);pivot.userData.shape=part;
     }
     part.geometry=geo;
     if(key==='shoe')part.scale.x=rig&&pivot===limbs[0].shoe?-1:1;
     if(key==='head'||key==='eyes'||key==='tail'){part.morphTargetInfluences=undefined;part.morphTargetDictionary=undefined;part.updateMorphTargets()}
     if(skin){
      const A=key==='arm'||key.startsWith('fore');
      const first=key==='arm'||key==='thigh',joint=first?pivot:pivot.parent;
      const distal=joint.children.find(m=>m.isGroup&&(A?m.name.startsWith('fore'):m.name==='shin'));
      const length=A?upper:leg;
      const inverses=[0,1].map(i=>new T.Matrix4().makeTranslation(0,(i-(first?0:1))*length,0));
      part.skeleton?.dispose();
      const bones=[joint,distal];
      if(key.startsWith('fore')){
       const limb=limbs.find(l=>l.fore===pivot);
       limb.fingers=islanders.bindFingers(T,pivot,kind,limb.s);
       bones.push(...limb.fingers.bones);inverses.push(...limb.fingers.inverses);
       limb.fingers.twists=[1,2,3].map(()=>{
        const twist=new T.Group();pivot.add(twist);bones.push(twist);inverses.push(new T.Matrix4());return twist;
       });
      }
      part.bind(new T.Skeleton(bones,inverses),new T.Matrix4());
      part.frustumCulled=false;part.boundingSphere=null;
     }
     part.material=rig?paint:mat;
    }
    eyes.userData.shape.material=k==='beacon'?led:rig?paint:mat;
    for(const {s,ear} of limbs){
     if(rig){ear.position.set(s*(k==='reef'?.078:.072),k==='reef'?-.016:-.021,k==='reef'?-.038:-.006);continue}
     if(bayCrew.anchor[k]){
      const [x,y,z]=bayCrew.anchor[k];ear.position.set(s*x,y,z);continue;
     }
     const rabbit=k==='bunny',ot=k==='otter';
     const side=k==='deer'||k==='koala',small=k==='penguin'||k==='seal';
     ear.position.set(s*(small?.11:k==='mouse'?.249:rabbit?.264:ot||side?.286:.216),small?.054:k==='mouse'?.182:side?.102:rabbit?.134:ot?.117:.164,rabbit?.026:-.022);
    }
   }
   if(change)setWear(gear);
   if(change||n!==name){
    name=String(n||'海湾旅人');
    offset=Array.from(name).reduce((a,c)=>(a*13+c.codePointAt(0))%817,0)/59;
    bubble='';tag.paint(name,palettes[kind][4]);
   }
  }
  setIdentity(initial,nickname);
  let perch=0,stride=0,weight=0,heading=0,first=true,rest=0,h=.58,recline=0,previous='stand',lastPose='stand';
  const normal=new V(),up=new V(0,1,0),front=new V(0,0,1),d=new V();
  const axis=new V(),outer=new V(),elbowPoint=new V(),point=new V(),qa=new T.Quaternion(),qb=new T.Quaternion();
  const upperAxis=new V(0,-1,0),wristAxis=new V(0,-.175,-.019).normalize();
  // Solve the two elbows separately. Both hands follow the binoculars
  // when the neck tilts, rather than intersecting the muzzle.
  function observePose(arm,fore,s,w){
   point.set(s*(rig?.09:.122),-.042,rig?-.216:-.367).applyQuaternion(head.quaternion).add(head.position).sub(arm.position);
   solveElbow(arm,fore,s,w);
  }
  function solveElbow(arm,fore,s,w,crook=false){
   const dz=rig?.006:.019;
   wristAxis.set(0,-grip,-dz).normalize();
   const length=clamp(point.length(),.05,upper+grip);
   axis.copy(point).normalize();
   if(crook)outer.set(-.136,0,-1);else outer.set(s*.7,-1,0);outer.addScaledVector(axis,-axis.dot(outer)).normalize();
   const proj=(length*length+upper**2-grip**2-dz**2)/(2*length);
   elbowPoint.copy(axis).multiplyScalar(proj).addScaledVector(outer,Math.sqrt(Math.max(0,upper**2-proj**2)));
   qa.setFromUnitVectors(upperAxis,elbowPoint.normalize());
   qb.setFromUnitVectors(wristAxis,point.addScaledVector(elbowPoint,-upper).normalize());
   arm.quaternion.slerp(qa,w);fore.quaternion.slerp(qa.invert().multiply(qb),w);
  }
  function update(x,floor,z,yaw,posture,moved,t,dt,detail={}){
   const airborne=posture==='stand'?detail.jump||0:0;
   root.position.set(x,floor+airborne,z);
   const p=clamp(detail.progress||0,0,1),action=detail.action;
   const rate=first?1:1-Math.exp(-dt*12),phase=t+offset;
   const walk=moved>1e-5&&posture==='stand';
   if(posture!==lastPose){previous=lastPose;lastPose=posture}
   const stand=posture==='stand',bed=posture==='bed',deck=posture==='lounger',sun=posture==='sun';
   const chair=posture==='angler'||posture==='seat'||posture==='chair',sit=posture==='sit',lie=bed||deck||sun;
   const goal=Number.isFinite(detail.yaw)?detail.yaw:bed||deck||chair||sun?0:yaw;
   heading+=rot(heading,goal)*(first?1:1-Math.exp(-dt*14));
   weight+=((walk?1:0)-weight)*(first?1:1-Math.exp(-dt*15));
   const dist=clamp(moved,0,.24);
   stride=(stride+dist/1.04)%1;
   const gait=cos(2*PI*stride)*weight,side=sin(2*PI*stride)*weight;
   root.rotation.y=-heading;
   const e=(a,b)=>smooth(a,b,p);
   const stone=action==='stone',release=action==='lantern',castle=action==='castle',observe=action==='observe';
   const ritual=action==='brew'||action==='drink'||action==='light'
    ?house.ritualPose(action,p,t,!local):null;
   const service=ritual?ritual.grip:0,sip=ritual?ritual.sip:0;
   const cast=action==='cast',waiting=action==='fish',reel=action==='reel';
   const curl=stone?e(0,.32)*(1-e(.32,.56)):0;
   const toss=stone?e(.33,.54)*(1-e(.60,1)):0;
   const backswing=cast?e(0,.31)*(1-e(.31,.56)):0;
   const castOut=cast?e(.33,.56):0;
   const haul=reel?e(0,.37)*(1-e(.72,1)):0;
   const lean=observe?e(0,.23)*(1-e(.78,1)):0;
   const writing=detail.draw&&stand&&weight<.1;
   const dip=writing?.88:castle||release?e(0,.28)*(1-e(.72,1)):0;
   const build=castle?sin(6*PI*p)*dip:0;
   const reach=release?e(.18,.59)*(1-e(.65,.88)):0;
   const crouch=stand?dip+.74*lean+.19*curl:0;
   const bob=.056*Math.abs(sin(2*PI*stride))*weight;
   const sign=detail.gesture,u=detail.greetPhase||0;
   const w=sign?smooth(0,.20,u)*(1-smooth(.75,1,u)):0;
   const pulse=.5+.5*cos(PI*8*u),beat=sin(PI*6*u);
   const word=sign&&w>.08?words[sign]||'':'';
   token.visible=sign==='heart'&&w>.04;
   if(token.visible){
    token.position.set(.40*w,(lie?.85:stand?1.18:1.02)+u*.36,-.24);
    token.rotation.set(0,.46*beat,.21*beat);token.scale.setScalar((.84+.29*pulse)*w);
   }
   if(word!==bubble){
    bubble=word;tag.paint(word?name+' '+word:name,word?0xffc881:palettes[kind][4]);
   }
   const idle=.005*sin(2.3*phase)+(stand&&sign==='cheer'?.09*w*pulse:0);
   const swim=!!rig&&posture==='swim';
   const base=rig?(swim?-.117+.016*sin(t*3.62):stand?(leg+tibia+.079-.069*weight+.543*bob-.388*crouch)*rig.size:
    chair?(detail.seatY??.442)+.111:sit?(kind==='reef'?.1521:kind==='postie'?.1438:.1404):bed?.762:deck?.531:(detail.seatY??.37)+.134):stand?.577-.064*weight+bob-.328*crouch:chair?(detail.seatY??.442)+.122:sit?.158:bed?.812:deck?.57:(detail.seatY??.37)+.169;
   h+=((base+idle)-h)*rate;
   rest+=((stand?0:1)-rest)*rate;
   const back=swim?-.996:bed?PI/2:deck?.75:sun?PI/2-(detail.recline??.56):0;
   recline+=(back-recline)*rate;
   const unwind=stand&&rest>.01;
   const folded=sit||(unwind&&previous==='sit');
   perch+=((chair?.135:0)-perch)*rate;
   hip.position.set((bed?-.43:0)+side*.023+.037*curl,h,(bed?-.34:deck?-.076:0)+.093*crouch-perch);
   hip.rotation.y=.096*gait;
   const breath=.023*sin(phase*2.32);
   const bend=-.17*service+.14*sip-.063*weight-.21*curl-.17*toss-.64*dip-.26*lean-.11*build-.1*castOut+.18*haul;
   const twist=-.135*gait-.77*curl+.59*toss-.31*backswing+.24*castOut+.24*build+.032*sin(phase*1.31);
   torso.rotation.set(recline+bend+breath+rest*(folded?.105:.009),twist,.034*side+.074*curl-.069*toss-.065*lean,'YXZ');
   const turn=clamp(-rot(heading,detail.look??goal),-.58,.58);
   head.position.z=rig?-.006-.039*sin(recline):-.018-.147*sin(recline);
   head.rotation.set(-.14*recline+.163*dip+.13*lean-.105*twist+.034*sin(phase*1.8)-.21*(detail.draw?1:0),
     -.53*twist+(turn+.086*sin(.92*phase))*(1-lean),.052*cos(phase*.9)-.071*side-.056*lean,'YXZ');
   if(service){
    head.rotation.x+=-.26*service+.275*sip;
    head.rotation.y*=1-service;head.rotation.z*=1-service;
   }
   if(w){
    if(sign==='bow'){
     torso.rotation.x-=w*(lie?.09:.51)*(.8+.2*sin(u*PI));head.rotation.x-=.27*w;
    }else if(sign==='nod'){
     head.rotation.x-=w*(.22+.24*cos(PI*5*u));torso.rotation.x-=.085*w;
    }else if(sign==='wave'){
     head.rotation.z+=w*.123;torso.rotation.z+=w*.048*beat;
    }else if(sign==='heart'){
     head.rotation.z-=w*.184;head.rotation.x-=.128*w;
    }else if(sign==='cheer')head.rotation.x+=.16*w*pulse;
    else if(sign==='clap')head.rotation.x-=.10*w*pulse;
   }
   // The knees already track the slope. Lift cloth and hands by the same
   // angle so a flat-ground sitting pose also clears the knees on wet sand.
   beltPivot.rotation.x=rig&&lie?Math.min(1.12,recline):0;
   const rise=rig&&folded?clamp(path.surface(x+sin(heading)*.65,z-cos(heading)*.65)-floor,-.1,.1):0;
   const portrait=rig&&detail.portrait&&stand&&!action?(1-weight)*(1-w):0;
   const downslope=portrait&&kind==='reef'?clamp(floor-path.surface(x-.14*sin(heading),z+.14*cos(heading)),0,.035):0;
   const pelvicDrop=(kind==='postie'?.0479:kind==='sylph'?.0192:.02837+downslope)*portrait;
   hip.position.y-=pelvicDrop;
   if(rig)torso.position.x=kind==='sylph'?.01564*portrait:0;
   if(portrait){
    const angle=kind==='sylph'?-.13:kind==='reef'?.18:-.082;
    torso.rotation.y+=angle*portrait;
    torso.rotation.z+=portrait*(kind==='postie'?-.037:kind==='sylph'?.061:.041);
    const [tilt,turn,roll]=kind==='sylph'?[-.019,.151,.071]:kind==='postie'?[.079,.204,-.098]:[.018,-.193,-.015];
    const view=new T.Quaternion().setFromEuler(new T.Euler(tilt+.013*sin(phase*1.7),turn+.026*sin(phase*.95),roll+.01*cos(phase*1.1),'ZYX'));
    head.quaternion.slerp(qa.copy(torso.quaternion).invert().multiply(qb.setFromAxisAngle(up,detail.artYaw||0)).multiply(view),portrait);
   }
   if(rig&&detail.discovery){
    if(kind==='postie'){
     head.rotation.set(.074,-.291,-.161);torso.rotation.y=.033;
    }else if(kind==='sylph'){
     head.rotation.y=-.235;head.rotation.z=.084;
    }else{
     head.rotation.set(-.081,.142,.074);
    }
   }
   const blink=clamp((Math.abs(((phase+2.4)%3.95)-1.95)-.016)/.078,.074,1);
   const lid=lie?.075:blink*(1-.94*(ritual?.drink||0));
   eyes.scale.y=rig?1:lid;
   if(rig){
    const joy=detail.reference||lie?0:Math.min(1,.12+.1*sin(phase*1.67)+portrait*.38+w*.76);
    cheeks.userData.shape.morphTargetInfluences[0]=joy;
    eyes.userData.shape.morphTargetInfluences[0]=detail.reference?0:1-lid*(1-.067*joy);
   }
   pack.visible=!lie&&!chair;
   tail.visible=pack.visible&&kind!=='courier'&&kind!=='diver'&&kind!=='beacon';
   tail.rotation.set(.088*sin(phase*3.1)-.17*side-(sit?.61:0),.31*sin(phase*2.3)+.26*gait,.081*sin(phase));
   if(rig){
    pack.visible=!lie&&!swim&&!(folded&&kind==='sylph'&&!gear.bag)&&(!chair||kind==='postie'&&!gear.bag);
    if(kind==='sylph'&&!gear.bag){
     pack.visible=!!portrait;pack.position.set(-.033,.041,-.101);pack.rotation.set(.173,0,.196);pack.scale.set(1.12,1.09,.61); 
    }else pack.rotation.set(0,0,0);
    if(kind==='sylph'||kind==='postie'){
     const mode=folded?0:lie||unwind&&['sun','bed','lounger'].includes(previous)?2:1;
     for(let i=0;i<3;i++)skirt.children[0].morphTargetInfluences[i]=i===mode&&!swim?rest:0;
     skirt.rotation.x=.03*weight+.53*crouch+Math.max(0,rise)*1.11*rest;
     // Give the silk the same forward clearance as the bent knee in the standing pose.
     if(kind==='sylph')skirt.rotation.x+=.108*portrait;
     skirt.scale.set(1,1,1+(kind==='sylph'?.56:.76)*weight+(kind==='sylph'?.154:0)*portrait);
     skirt.position.set(0,0,0);
    }
    if(kind==='postie'&&!gear.bag){
     pack.position.set(.026,0,.009);
    }
    if(swim)head.rotation.x=1.02+.06*sin(phase*3.24);
    tail.visible=true;
    if(kind==='sylph')tail.userData.shape.morphTargetInfluences[0]=detail.discovery&&!gear.bag?1:0;
    tail.position.z=head.position.z-(kind==='postie'&&detail.discovery?.039:0);tail.position.y=head.position.y+(kind==='postie'&&detail.discovery?.027:0);
    tail.rotation.set(-.045*weight+.024*sin(phase*1.8)+.26*crouch-.019*(lie?1:0)+.93*(swim?1:0),.28*head.rotation.y,.05*side+.014*sin(phase*2.41));
    tail.scale.set(1,lie?.81:kind==='sylph'&&gear.bag?.61:1,lie?.53:1);
   }
   for(const {s,thigh,shin,shoe,arm,fore,ear} of limbs){
    const left=s<0;
    if(rig){
     ear.scale.y=1;ear.rotation.set(.021*gait,0,.027*s*sin(phase*2.7+s));
    }else if(bayCrew.anchor[kind]){
     const sway=kind==='newt'?.115:kind==='bud'?.077:.034;
     ear.scale.y=1;
     ear.rotation.set(sway*gait,0,s*sway*(.56*sin(phase*2.7+s)+side));
     }else{
     const flop=kind==='bunny';
     const underCap=gear.hat&&!flop&&kind!=='otter'&&kind!=='polar'&&kind!=='deer'&&kind!=='koala';
     ear.scale.y=underCap?(kind==='mouse'?.42:.24):1;
     ear.rotation.set((flop?.19:.045)*gait+.045*sin(phase*2.7+s),s*.29,s*((flop?.061:kind==='otter'?.26:-.255)+breath+(flop?.093:.037)*side));
    }
    // The support foot advances backward at walking speed in model space.
    // The returning foot clears the ground with a bent-knee swing.
    const k=(stride+(left?.5:0))%1;
    const lift=k>.5?sin((k-.5)*2*PI):0;
    const reachZ=portrait*(kind==='postie'?(left?-.204:.058):kind==='sylph'?(left?-.115:.139):left?.137:-.084)+weight*(k<=.5?(.26-1.04*k):.26*cos(k*2*PI))+.086*crouch;
    const stepY=stand?clamp(path.surface(x+cos(heading)*s*.091+sin(heading)*reachZ,z+sin(heading)*s*.091-cos(heading)*reachZ)-floor,-.07,.07):0;
    const cant=portrait*(kind==='postie'?(s===1?.276:-.153):kind==='sylph'?(s===1?-.073:-.142):left?-.041:.193);
    const drop=clamp(((h-stepY-pelvicDrop)/(rig?.size||1)-(rig?.081:.092)-.111*lift*weight-airborne*(left?.145:.085))/(portrait?cos(.036+cant):1),.106,leg+tibia);
    // Cancel the hip's yaw at the planted ankle before solving in model space.
    const localZ=rig?(reachZ/rig.size-(thigh.position.x+s*.036*drop)*sin(hip.rotation.y))/cos(hip.rotation.y):reachZ;
    const knee=-Math.acos(clamp((localZ*localZ+drop*drop-leg*leg-tibia*tibia)/(2*leg*tibia),-1,1));
    const a=Math.atan2(localZ,drop)-Math.atan2(tibia*sin(knee),leg+tibia*cos(knee));
    const isChair=chair||unwind&&(previous==='seat'||previous==='chair'||previous==='angler');
    const footFloor=rise;
    const slope=clamp(-footFloor*1.38,-.138,.138)-(kind==='reef'?.011:kind==='sylph'?.009:.004);
    const hipX=lerp(a,rig?(folded?(left?2.034:1.938)-slope:isChair?1.52:1.657):folded?left?2.26:1.95:isChair?1.61:1.74,rest);
    const shinX=lerp(knee,rig?(folded?left?-1.058:-.866:isChair?-1.5:-.18):folded?left?-1.75:-1.18:isChair?-1.48:-.31,rest);
    thigh.rotation.set(hipX,s*(rest*.06+.09*crouch),s*(.036+(folded?(rig?.033:.19):.048)*rest+.146*crouch),'ZXY');
    // Flex the calf to preserve seated heel contact after the knee landmark moves.
    const foldFix=rig&&folded?rest*(kind==='reef'?.023:kind==='postie'?.037:.029):0;
    shin.rotation.x=shinX-foldFix;
    shoe.rotation.x=lerp(-(a+knee)+.18*lift*weight,folded?-.18:isChair?-.22:-.46,rest)+foldFix;
    let swing=lerp(-.53*s*gait-.081+.078*sin(phase*1.32+s),folded?.52:lie?.33:.54,rest);
    let elbow=lerp(.25+.24*weight+.4*lift,folded?.97:lie?.19:.66,rest);
    let spread=s*(.157+.062*weight+.03*sin(phase*1.7+s)),toward=0;
    if(writing){
     swing=left?.47:.75+.16*sin(t*4);elbow=left?.94:.27;
     spread=left?-.23:.17*sin(t*3.2);
    }else if(detail.rigging){
     const lift=.5+.5*sin(t*3.8+s*1.65);
     swing=1.12+.85*lift;elbow=.63-.39*lift;toward=.15*s;spread=.06*s;
    }else if(stone){
     swing+=left?.81*curl-.48*toss:-.64*curl+1.67*toss;
     elbow+=left?.09*curl:.6*curl-.23*toss;
     spread+=s*(left?.12*curl+.48*toss:1.22*curl+.54*toss);
     toward+=left?-.39*curl:.48*toss;
    }else if(release||castle){
     swing+=(1.24*dip+.44*reach+s*.23*build);
     elbow+=.15*dip-.22*reach+.38*s*build;
     toward=s*(.36*dip+.19*reach);spread*=1-dip;
    }else if(observe){
     swing+=(left?.39:1.05)*lean;elbow+=(left?.47:1.12)*lean;
     spread+=s*(left?.03:.34)*lean;toward=s*.16*lean;
    }else if(cast||waiting||reel){
     const on=cast?e(0,.23):waiting?1:1-e(.78,1),wind=reel?sin(p*PI*8)*haul:0;
     swing=lerp(swing,(left?.74:1.06)+.034*sin(phase*1.64)+(left?.61:1.35)*backswing+.54*haul+.21*s*wind,on);
     elbow=lerp(elbow,(left?.96:.54)+.34*backswing-.32*castOut*(1-e(.58,1))+.38*haul-.28*s*wind,on);
     spread+=s*.071*backswing;toward=s*on*(left?.52:.19);
    }
    arm.position.set(s*shoulder,(rig?(kind==='reef'?.431:.45):.268)+(rig?.057:.139)*lean,-.119*lean);
    if(rig){
     spread+=s*(kind==='reef'?.088:kind==='postie'?.072:.046);
     swing-=.035;elbow-=.075;
     if(folded&&!action){swing=lerp(swing,.524+1.16*Math.max(0,rise),rest);elbow=lerp(elbow,1.049,rest);spread=lerp(spread,s*.275,rest);toward=lerp(toward,s*.286,rest)}
     if(isChair&&!action){
      swing=lerp(swing,.23,rest);elbow=lerp(elbow,.97,rest);
      spread=lerp(spread,s*.139,rest);toward=lerp(toward,s*.16,rest);
     }
     if(lie){swing=.375;elbow=.265;spread=s*.138;toward=0}
     if(swim){
      const cycle=t*3.62+s*PI/2;
      thigh.rotation.x=-1.08+.21*sin(cycle);
      shin.rotation.x=-.073-.156*cos(cycle);
      shoe.rotation.x=-.65;
      swing=1.63+1.28*sin(cycle);elbow=.49+.35*cos(cycle);spread=s*(.97+.43*cos(cycle));
     }
    }
    arm.rotation.set(swing,toward,spread,'YXZ');fore.rotation.set(elbow,0,0);
    // The rod stays in the right paw. The free paw can still reply.
    if(w&&(!waiting||left)&&sign!=='bow'&&sign!=='nod'){
     if(sign==='clap'||sign==='heart'){
      const heart=sign==='heart',gap=heart?.064:.057+.127*pulse;
      point.set(s*(gap-shoulder),(heart?.027:-.052)+.022*beat,rig?-.37:-.274); 
      solveElbow(arm,fore,s,w);
     }else{
      const wave=sign==='wave',lift=wave?(waiting?left:!left):true;
      if(lift){
       qa.setFromEuler(new T.Euler(.34,0,s*(wave?1.76+.16*beat:2.18+.26*pulse),'YXZ'));
       qb.setFromEuler(new T.Euler(.28,0,s*(wave?1.02+.55*beat:.43),'YXZ'));
       arm.quaternion.slerp(qa,w);fore.quaternion.slerp(qb,w);
      }
     }
    }
    if(portrait){
     if(kind==='sylph'&&left){
      arm.rotation.x+=.106*portrait;arm.rotation.z-=.134*portrait;fore.rotation.x+=.157*portrait;
     }else if(kind==='sylph'&&!left){
      point.set(.105,-.394,-.223);solveElbow(arm,fore,s,portrait,true);
     }else if(kind==='postie'&&!left){
      point.set(-.053,-.226,-.154);solveElbow(arm,fore,s,portrait);
     }else if((kind==='reef'&&!left)||(kind==='postie'&&left)){
      if(kind==='postie'&&!detail.discovery)point.set(-.087,-.008,-.214);
      else if(kind==='reef')point.set(-s*.041,-.267,-.172);
      else point.set(-s*.026,-.274,-.172);
      solveElbow(arm,fore,s,portrait);
     }else arm.rotation.x+=.095*portrait;
    }
    if(portrait&&!swim&&stand){
     thigh.rotation.z+=s*cant;
     const toe=-s*portrait*(kind==='postie'?(left?.426:.091):kind==='sylph'?(left?.501:.106):left?.62:.079);
     shoe.quaternion.copy(qa.copy(thigh.quaternion).multiply(shin.quaternion).invert()).multiply(qb.setFromAxisAngle(up,toe));
     if(kind==='reef'){
      // Sample along each turned shoe, from the calcaneus to the ball of the foot.
      shoe.updateWorldMatrix(true,false);
      const m=shoe.matrixWorld.elements;
      const at=d=>path.surface(m[12]-m[8]*d,m[14]-m[10]*d);
      const incline=clamp((at(.154)-at(-.043))/(.197*rig.size),-.21,.21);
      shoe.rotateX(Math.atan(incline)*portrait);
     }
    }else shoe.rotation.z=shoe.rotation.y=0;
    if(rig&&detail.discovery){
     if(kind==='postie'){
      if(left)point.set(.117,-.223,-.161);
      else point.set(.188,.099+.014*sin(phase*2.42),-.234);
      solveElbow(arm,fore,s,1);
     }else if(kind==='sylph'){
      point.set(s*(s>0?.145:.128),-.442,s>0?.124:.099);solveElbow(arm,fore,s,1);
     }else if(kind==='reef'){
      point.set(-s*.016,-.313,-.155);solveElbow(arm,fore,s,1);
     }
    }
    if(lean>0)observePose(arm,fore,s,lean);
    if(service&&(!left||action!=='light')){
     // Transform each grip point into torso space. Let the shoulder travel
     // forward as the arm straightens, then solve the elbow to the handle.
     point.copy(left?ritual.left:ritual.right).sub(root.position).applyAxisAngle(up,heading)
       .sub(hip.position).applyQuaternion(qa.copy(hip.quaternion).invert()).divide(hip.scale)
       .applyQuaternion(qa.copy(torso.quaternion).invert()).divide(torso.scale).sub(arm.position);
     const extension=clamp(point.length()-(upper+grip-.03),0,rig?.285:.217);
     axis.copy(point).normalize();arm.position.addScaledVector(axis,extension*service);
     point.addScaledVector(axis,-extension*service);
     solveElbow(arm,fore,s,service);
    }
   }
   if(rig)for(const {s,arm,fore,fingers} of limbs){
    const find=!!(detail.discovery&&kind==='postie'&&s===1);
    const hold=detail.reference?0:Math.min(1,Math.max(find?1:0,service,lean,cast||waiting||reel?.82:0,
     portrait&&s===1?(kind==='sylph'?.196:.71):detail.discovery&&s<0?.66:portrait&&kind==='postie'?.284:0,weight*.16,stand&&sign==='cheer'?w:0));
    islanders.poseFingers(fingers,s,hold,sign==='wave'&&s===1?w:swim?.64:0,detail.reference?.76:1,find);
    if(find){
     const wrist=fingers.bones[0],axisY=new V(-.071,-.484,-.873).normalize(),axisZ=new V(-.21,-.95,.25).normalize();
     const axisX=new V().crossVectors(axisY,axisZ).normalize();axisY.crossVectors(axisZ,axisX);
     qa.setFromRotationMatrix(new T.Matrix4().makeBasis(axisX,axisY,axisZ));
     wrist.quaternion.copy(wrist.parent.getWorldQuaternion(qb).invert()).multiply(qa);
    }else if(portrait||detail.discovery){
     if(kind==='postie'&&s>0||kind==='reef'||detail.discovery&&kind==='postie'){
      const [wrist,...dgt]=fingers.bones;
      wrist.rotation.y=s*(kind==='reef'?1.29:1.18);
      if(s<0&&kind==='reef'&&!detail.discovery){
       wrist.rotation.set(-.071,-.419,.036);
       for(let j=0;j<4;j++){
        dgt[j*3].rotation.set(-.058*(j-1.3),0,.1+.081*j);
        dgt[j*3+1].rotation.z=.247+.097*j;dgt[j*3+2].rotation.z=.193+.071*j;
       }
       dgt[12].rotation.set(.21,-.28,-.19);
      }
      if(!detail.discovery&&s>0){
       const reef=kind==='reef',X=new V(reef?.658:.345,.039,-1).normalize();
       const Z=new V().crossVectors(X,new V(.96,reef?.247:.355,.21)).normalize(),Y=new V().crossVectors(Z,X);
       qa.copy(arm.quaternion).multiply(fore.quaternion).invert();
       wrist.quaternion.copy(qa.multiply(qb.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z))));
       for(let j=0;j<4;j++){
        dgt[j*3].rotation.set(reef?[-.165,-.042,.046,.171][j]:.028*(j-1.52),.018*j,reef?[-.188,-.401,-.557,-.639][j]:[-.373,-.411,-.437,-.427][j]);
        dgt[j*3+1].rotation.z=reef?[-.854,-1.204,-1.362,-1.28][j]:[-1.101,-1.014,-1.062,-1.09][j];
        dgt[j*3+2].rotation.z=reef?[-.596,-.758,-.922,-.805][j]:[-.814,-.714,-.642,-.741][j];
       }
       dgt[12].rotation.set(reef?.066:.047,reef?.054:.406,reef?.335:-.325);
       dgt[13].rotation.set(reef?-.583:-.153,.13,reef?.05:-.048);
       dgt[14].rotation.set(.08,.19,reef?-.784:-.324);
      }
      }else if(kind==='sylph'&&s>0&&!gear.bag){
      // The spine sits between the thumb pad and the four fingers on the stamped cover.
      const [wrist,...digits]=fingers.bones;
      qa.copy(arm.quaternion).multiply(fore.quaternion);
      qb.setFromRotationMatrix(new T.Matrix4().makeBasis(new V(-.243,.033,-.969),new V(.131,.991,0),new V(.96,-.127,-.245)));
      const pos=point.copy(wrist.position).applyQuaternion(qa);
      pos.add(outer.copy(fore.position).applyQuaternion(arm.quaternion)).add(arm.position);
      pack.position.copy(pos).add(new V(-.012,.124,.048)).sub(outer.set(.2245*1.12,.073*1.09,-.126*.61).applyQuaternion(pack.quaternion));
      wrist.quaternion.copy(qa.invert().multiply(qb));
      for(let i=0;i<4;i++){
       const f=i*3;
       digits[f].rotation.set([-.054,-.021,.006,.018][i],.018*i,[-.015,.028,.081,.127][i]);
       digits[f+1].rotation.z=[-.351,-.435,-.409,-.371][i];digits[f+2].rotation.z=[-.765,-.945,-.835,-.717][i];
      }
      digits[12].rotation.set(.216,-.124,.344);digits[13].rotation.set(.154,.043,-.204);digits[14].rotation.set(.093,.19,-.526);
     }else if(kind==='postie'&&s<0){
      const [, ...digits]=fingers.bones;
      for(let i=0;i<4;i++){
       const f=3*i;
       digits[f].rotation.set([-.051,-.017,.048,.132][i],-.021*i,[.113,.078,.164,.134][i]);
       digits[f+1].rotation.z=[.413,.522,.571,.53][i];digits[f+2].rotation.z=[.284,.304,.409,.499][i];
      }
     }
    }
   }
   if(rig)for(const {fingers} of limbs){
    const q=fingers.bones[0].quaternion;
    const twist=2*Math.atan2(q.w<0?-q.y:q.y,Math.abs(q.w));
    fingers.twists.forEach((bone,i)=>bone.rotation.y=twist*(i+1)/3);
   }
   if(rig&&detail.reference){
    // No idle tilt or blink while inspecting front, profile and back.
    hip.rotation.set(0,0,0);torso.rotation.set(0,0,0);head.rotation.set(0,0,0);
    head.position.z=-.006;eyes.scale.y=1;tail.rotation.set(0,0,0);
    for(const {s,arm,fore,thigh,shin,shoe} of limbs){
     arm.rotation.set(0,0,s*(kind==='reef'?.259:.324),'YXZ');
     fore.rotation.set(.061,0,.023*s);thigh.rotation.set(.045,0,s*(kind==='reef'?.066:.007));
     if(detail.reach){
      arm.rotation.z=s*[0,PI/4,PI/2,2.74][detail.reach];
      fore.rotation.x=detail.reach===2?PI/2:.095;
     }
     shin.rotation.x=-.045*(leg+tibia)/tibia;
     shoe.quaternion.copy(qa.copy(thigh.quaternion).multiply(shin.quaternion).invert()).multiply(qb.setFromAxisAngle(up,-s*(kind==='reef'?.18:.113)));
    }
   }
   shade.visible=!lie&&!swim;
   if(shade.visible){
    const u=(path.surface(x+.08,z)-path.surface(x-.08,z))/.16;
    const v=(path.surface(x,z+.08)-path.surface(x,z-.08))/.16;
    normal.set(-u,1,-v).normalize().applyAxisAngle(up,heading);
    shade.quaternion.setFromUnitVectors(front,normal);shade.position.y=.014-airborne;
    shade.scale.setScalar(sit?1.23:.91-.25*airborne);
   }
   // A pass rendered before the main camera can cache a skeleton with the
   // previous frame's world transforms. Publish all eight palettes together
   // after IK, including for a first-person arm sharing its mesh's skeleton.
   if(rig){
    root.updateMatrixWorld(true);
    for(const [p] of pieces)p.userData.shape?.skeleton?.update();
   }
   // Short contact shadows follow the planted shoes independently over the
   // slope, including the staggered feet in the standing poses.
   for(let i=0;i<2;i++){
    let pad=contacts[i];
    if(!rig||!stand||airborne>.09){
     if(pad)pad.visible=false;
     continue;
    }
    if(!pad){
     pad=contacts[i]=new T.Mesh(shadowPlane,shadowMat);root.add(pad);
     pad.renderOrder=1;
    }
    d.set(0,-.073,-.046).applyMatrix4(limbs[i].shoe.matrixWorld);
    const ground=path.surface(d.x,d.z);
    pad.visible=d.y<ground+.078;
    if(!pad.visible)continue;
    d.y=ground+.009;pad.position.copy(root.worldToLocal(d));
    pad.quaternion.copy(shade.quaternion);
    const size=kind==='reef'?1.26:1;
    pad.scale.set(.228*size,.486*size,1);
   }
   head.getWorldPosition(d);root.worldToLocal(d);
   tag.label.position.set(d.x,d.y+(lie?.428:rig?(gear.hat||kind==='reef'?.423:.356):bayCrew.anchor[kind] ? .59:gear.hat==='beanie'||kind==='deer'?.558:.461),d.z);
   tag.label.visible=!detail.draw&&!detail.hideName;
   first=false;
  }
  // In first person draw only the articulated forearms. Reuse the same
  // meshes and transforms as the full character so cups stay in the paws.
  let sleeves;
  function handsOnly(show){
   if(!show){if(sleeves)sleeves.visible=false;return}
   if(sleeves&&!!sleeves.children[0].isSkinnedMesh!==!!rig){sleeves.removeFromParent();sleeves=null}
   if(!sleeves){
    sleeves=group(scene);sleeves.name='手边动作';
    for(const {arm,fore,s} of limbs)for(const joint of [arm,fore]){
     const m=rig?new T.SkinnedMesh(joint.userData.shape.geometry,paint):new T.Mesh(joint.userData.shape.geometry,mat);
     m.userData.joint=joint;m.userData.side=s;
     m.matrixAutoUpdate=false;m.receiveShadow=true;sleeves.add(m);
    }
   }
   sleeves.visible=true;
   for(const m of sleeves.children){
    const joint=m.userData.joint;
    joint.updateWorldMatrix(true,false);
    m.geometry=joint.userData.shape.geometry;m.material=joint.userData.shape.material;
    if(rig){
     m.skeleton=joint.userData.shape.skeleton;m.frustumCulled=false;
     m.matrix.copy(joint.matrixWorld);m.matrixWorldNeedsUpdate=true;
     continue;
    }
    if(joint.name==='arm'){
     // Keep the shoulder end of each sleeve below the frame while preserving
     // the actual elbow and wrist. The first-person eye is higher than the model.
     point.set(.24*m.userData.side,.78,.205).applyQuaternion(root.quaternion).add(root.position);
     axis.set(0,-upper,0).applyMatrix4(joint.matrixWorld).sub(point);
     const extension=axis.length()/upper;
     qa.setFromUnitVectors(upperAxis,axis.normalize());
     m.matrix.compose(point,qa,outer.set(1,extension,1));
    }else m.matrix.copy(joint.matrixWorld);
    m.matrixWorldNeedsUpdate=true;
   }
  }
  function hand(out=new V(),side=1){return limbs[side<0?0:1].palm.getWorldPosition(out)}
  function dispose(){for(const [p] of pieces)p.userData.shape?.skeleton?.dispose();root.removeFromParent();if(sleeves)scene.remove(sleeves);tag.dispose()}
  function reset(){first=true;weight=0}
  function propAnchor(out,x,y,z){
   const wrist=limbs[1].fingers.bones[0];
   return wrist.localToWorld(out.set(x,y,z));
  }
  return {root,update,hand,propAnchor,handsOnly,setIdentity,setWear,dispose,reset,get heading(){return heading}};
 }
 const self=createGuest('otter','海湾旅人',true),{root}=self;
 let reset=true,dist=0,faceYaw=0,focus=0,armLen=0,orbit=0,lift=0,shoulder=0,avoid=0,sideGoal=0,ritualWeight=0,postSide=0;
 const base=new V(),target=new V(),delta=new V(),dest=new V(),rodEye=new V();
 // Avoid testing every stem, boulder and post at every ray sample.
 const sectors=new Map();
 for(const b of nature.colliders){
  for(let x=Math.floor((b[0]-.1)*.5);x<=Math.floor((b[1]+.1)*.5);x++)
   for(let z=Math.floor((b[2]-.1)*.5);z<=Math.floor((b[3]+.1)*.5);z++){
    const cell=x+z*128;
    if(!sectors.has(cell))sectors.set(cell,[]);
    sectors.get(cell).push(b);
   }
 }
 const clubFloor=path.clubFloor??1.30;
 const fixtures=house.colliders.filter(a=>a[3]-a[2]<.36||a[1]-a[0]<.36||a[2]>16.63);
 function obstruction(x,y,z,door){
  if(y<path.surface(x,z)+.16)return true;
  if(x>36.44&&x<40.96&&z>2.28&&z<5.53&&y<5.25)return true;
  // Keep the shoulder boom below the club's lintels and out of its eaves.
  if(x>25.28&&x<55.72&&z>21.79&&z<39.21&&y>clubFloor+3.05)return true;
  if(x>25.8&&x<55.2&&(Math.abs(z-28.26)<.18||Math.abs(z-32.74)<.18)&&y>clubFloor+2.25)return true;
  if(y>17.9&&y<19.26&&(x+41)**2+(z+3)**2<2.23**2)return true;
  if(z>6.27&&z<17.9&&x> -5.26&&x<5.77&&y>4.28)return true;
  if(z>6.16&&y>1.77&&y<5.3){
   if(Math.abs(z-11.42)<.25&&x> -5&&x<5.55&&Math.abs(x)>.89*door-.119)return true;
   for(const b of fixtures){
    if(y>3.07&&b[2]===7.25&&b[3]===11.45)continue;
    if(x>b[0]-.12&&x<b[1]+.12&&z>b[2]-.12&&z<b[3]+.12)return true;
   }
  }
  const local=sectors.get(Math.floor(x*.5)+128*Math.floor(z*.5));
  if(local)for(const b of local)if(x>b[0]-.1&&x<b[1]+.1&&z>b[2]-.1&&z<b[3]+.1)return true;
  return false;
 }
 function follow(camera,player,yaw,pitch,posture,moved,dir,t,dt,mode,enabled,door=1,detail={}){
  const x=player.x,z=player.z,floor=path.surface(x,z),bed=posture==='bed',draw=mode==='draw';
  if(reset||!enabled)faceYaw=yaw;
  if(moved>.00001)faceYaw=dir;
  if(Number.isFinite(detail?.yaw))faceYaw=detail.yaw;
  self.update(x,floor,z,faceYaw,posture,moved,t,dt,{...detail,look:detail.group||detail.gesture?faceYaw:yaw,draw});
  const service=['brew','drink','light'].includes(detail.action)&&!detail.freeLook
   ?smooth(.015,.24,detail.progress)*(1-smooth(.79,1,detail.progress)):0;
  ritualWeight+=((service-ritualWeight)*(1-Math.exp(-dt*16)));
  self.handsOnly(!enabled&&['brew','drink','light','cast','reel','fish','lantern','stone','castle'].includes(detail.action));
  if(enabled)rodEye.set(0,0,0);
  if(!enabled){
   // A small shoulder shift keeps the reel inside a portrait view. Limit
   // world-space speed even when a drag or cancellation interrupts the cast.
   const lean=camera.aspect<.85&&!detail.freeLook&&(detail.action==='cast'||detail.action==='reel')
    ?(detail.action==='reel'?.087:.06)*(1-smooth(.51,.85,camera.aspect))*
     smooth(0,.21,detail.progress)*(1-smooth(.62,.96,detail.progress)):0;
   if(lean||rodEye.lengthSq()>1e-9){
    delta.set(lean*(cos(yaw)-.42*sin(yaw)),0,lean*(sin(yaw)+.42*cos(yaw))).sub(rodEye);
    rodEye.addScaledVector(delta,Math.min(1-Math.exp(-dt*17),.34*dt/Math.max(.001,delta.length())));
   }else rodEye.set(0,0,0);
   root.visible=false;camera.position.copy(player).add(rodEye);camera.position.y+=detail.jump||0;
   camera.position.y-=ritualWeight*.175;
   camera.rotation.set(pitch-.135*ritualWeight,-yaw,0,'YXZ');reset=true;return;
  }
  const sun=posture==='sun',lounge=posture==='lounger'||sun,indoors=path.deck(x,z),clubbed=x>25.7&&x<55.3&&z>21.9&&z<39.1;
  const bench=posture==='chair'&&detail.seatY===.39;
  const a=reset?1:1-Math.exp(-dt*8);
  const settle=lounge||bed||bench?Math.min(a,dt*3.66):a;
  const desired=(bench?Math.sign((z-36.7)*x)*1.34:bed?-1.77:sun&&indoors&&x<0?-1.64:lounge?1.64:0)+ritualWeight*(detail.action==='light'?-2.21:1.88);
  // Blend the combined orbit, not two competing yaw changes on standing up.
  const turn=rot(orbit,yaw+desired);
  const byBench=(1-smooth(.87,1.5,Math.abs(z-36.7))) * (1-smooth(1.8,2.55,Math.abs(x)));
  const speed=lerp(lounge||bed||bench?2.17:2.46,1.37,byBench);
  orbit+=reset?turn:clamp(turn,-dt*speed,dt*speed);
  const face=sin(orbit),forward=-cos(orbit),phone=camera.aspect<.85;
  const arm=lerp(bench?3.06:bed?2.22:lounge?phone?3.04:2.24:indoors?2.58:clubbed?1.95:3.66,phone?1.89:1.68,ritualWeight);
  const want=draw?clamp(1.405-.34*(pitch+1.18),1.16,1.52):clamp((bench?.334:bed?.72:lounge?.73:posture==='seat'?.252:.082)-.86*pitch,-.23,1.42);
  const goal=lerp(want,detail.action==='light'?.31:.41,ritualWeight);
  // Re-enter third person at the requested elevation, independent of the previous orbit.
  lift=reset?goal:lift+clamp(goal-lift,-dt*1.65,dt*1.65);
  const eye=lerp(detail.group?detail.focus:posture==='stand'?1.23:posture==='sit'?.70:bed?.86:sun?(detail?.seatY??.37)+.31:lounge?.86:1.04,.90,ritualWeight);
  focus+=(eye-focus)*(reset?1:settle);
  const side=detail.group?0:clubbed&&(z<28.32||z>32.68)?(phone?.36:.59):(bench?-.35*Math.sign((z-36.7)*x):bed?.39:lounge?.08:posture==='seat'?.61:indoors?.25:.43)*(phone?.48:1);
  shoulder+=(lerp(side,detail.action==='light'?.23:-.29,ritualWeight)-shoulder)*(reset?1:Math.min(settle,dt*lerp(16,3.6,byBench)));
  base.set(x,floor+focus+(detail.jump||0),z);
  target.copy(base);target.x+=draw?face*1.13:-forward*shoulder;target.z+=draw?forward*1.13:face*shoulder;
  if(draw)target.y=floor+.07;
  armLen+=((draw?2.31:arm)-armLen)*(reset?1:settle);
  dest.copy(target).addScaledVector(delta.set(-face*cos(lift),sin(lift),-forward*cos(lift)),armLen);
  if(indoors){
   if(sun){
    // Clear the low rail on outward turns and stay inside the line of posts.
    dest.z=clamp(dest.z,7.73,11.08);
    const edge=dest.x<0?x+4.70:5.2-x;
    const outward=Math.max(0,Math.abs(dest.x-x)-edge+.25);
    dest.y=Math.max(dest.y,base.y+.36*outward/Math.max(.42,edge)+.33);
    dest.x=clamp(dest.x,-6.05,6.54);
   }
   dest.y=Math.min(4.16,dest.y);
   // Lead the boom into the open doorway before the walker touches the jamb.
   // This avoids a one-frame switch to first-person when crossing diagonally.
   const along=(z-11.42)*(forward<0?1:-1);
   const aperture=(1-smooth(.58,2.35,Math.abs(x)))*(1-smooth(.32,1.36,along))*
    smooth(-3.74,-2.24,along)*smooth(.33,.82,door)*smooth(.04,.83,Math.abs(forward));
   if(aperture>0){
    dest.x=lerp(dest.x,.25*x,aperture);
    dest.z=lerp(dest.z,z+(forward<0?1:-1)*Math.max(.96,armLen*cos(lift)),aperture);
    target.x=lerp(target.x,base.x,aperture);
   }
  }
  if(clubbed)dest.y=Math.min(clubFloor+2.74,dest.y);
  // Hold a gentle downhill view when the ground rises behind the player.
  // Sampling the complete sightline handles the convex shoulder of the hill.
  if(x< -23&&x> -35.8){
   for(let i=1;i<=19;i++){
    const k=i/19;
    const px=lerp(x,dest.x,k);if(px< -37.3)break;
    const ground=path.surface(px,lerp(z,dest.z,k));
    dest.y=Math.max(dest.y,base.y+Math.min(2.72,(ground+.34-base.y)/k));
   }
  }
  if(z>2.2&&z<7.4&&dest.z>5.91&&x>-4.1&&x<.96&&dest.z>z){
   // Keep the boom on one side of the post until it clears the staircase.
   // Re-selecting the side every frame gives a sharp jump on diagonal exits.
   const plane=lerp(x,dest.x,Math.min(1,(7.4-z)/(dest.z-z)));
   if(reset||!postSide)postSide=plane< -1.88?-1:1;
   const k=smooth(5.91,7.08,dest.z)*(1-smooth(2.32,3.45,Math.abs(x+.65)))*(1-smooth(5.8,7.38,z));
   dest.x=lerp(dest.x,postSide<0?Math.min(-2.48,dest.x):Math.max(-1.2,dest.x),k);
  }else postSide=0;
  // Keep the camera outside the long side wall as the path rounds the cabin.
  if(!indoors&&z>2.25&&z<20.3&&(x< -2.72||x>3.22)){
   const entry=lerp(smooth(3.5,6.2,z),smooth(2.25,4.6,z),smooth(.4,.86,-forward));
   const k=entry*(1-smooth(17.72,20.3,z))*smooth(2.72,5.06,x<0?-x:x-.5);
   dest.x=lerp(dest.x,x<0?Math.min(-5.75,dest.x):Math.max(6.25,dest.x),k);
  }
  delta.subVectors(dest,base);const total=delta.length();
  delta.normalize();
  // Try the nearest clear view around a narrow tree or boulder. Preserve
  // the point of interest and ease back behind the walker as it clears.
  const dx=delta.x,dz=delta.z;
  function sweep(angle){
   const a=cos(angle),b=sin(angle);
   delta.x=dx*a+dz*b;delta.z=dz*a-dx*b;
   for(let k=.12;k<=total+.09;k+=.09){
    if(obstruction(x+k*delta.x,base.y+k*delta.y,z+k*delta.z,door))return Math.max(.04,k-.11);
   }
   return total;
  }
  let limit=sweep(0);
  const outside=!indoors&&!draw&&!lounge&&!bed;
  if(outside&&byBench<.5&&limit<(sideGoal?2.46:1.96)){
   let best=limit,goal=0;
   const bias=sideGoal<0?-1:1;
   for(const turn of [.20,-.20,.39,-.39,.62,-.62]){
    const candidate=sweep(turn*bias);
    if(candidate>best+.21){best=candidate;goal=turn*bias}
    if(best>2.75)break;
   }
   sideGoal=goal;
  }else sideGoal=0;
  avoid+=((sideGoal-avoid)*(reset||!outside?1:1-Math.exp(-dt*9)));
  if(Math.abs(avoid)<.001)avoid=0;
  if(avoid||sideGoal)limit=sweep(avoid);
  else delta.set(dx,delta.y,dz);
  // Advance the boom before its ray reaches a picnic light pole. A hard
  // collision would pull it forward over a metre in a single frame.
  if(byBench){
   const h=Math.hypot(delta.x,delta.z);
   if(h>.15)for(const pz of [22.73,26.83]){
    const u=(x<0?-2.93:2.93)-x,v=pz-z,proj=(u*delta.x+v*delta.z)/h;
    if(proj<=0)continue;
    const lateral=Math.abs(u*delta.z-v*delta.x)/h;
    const soft=lerp(total,Math.max(1.40,(proj-.57)/h),byBench*(1-smooth(.32,1.48,lateral)));
    limit=Math.min(limit,soft);
   }
  }
  // Feather the near edge of the board on the path from pier to grove.
  if(x> -8&&x< -2&&z>2.4&&z<6&&delta.z<-.08){
   const depth=(1.91-z)/delta.z;
   const cross=Math.abs(x+depth*delta.x+4.45);
   const k=(1-smooth(1.4,2.38,cross))*smooth(2.4,3.18,z);
   limit=Math.min(limit,lerp(total,Math.max(1.44,depth-.17),k));
  }
  dist=reset||limit<dist?limit:dist+Math.min(dt*4.7,(limit-dist)*(1-Math.exp(-dt*6.6)));
  reset=false;root.visible=dist>(outside?1.32:.76);
  camera.position.copy(base).addScaledVector(delta,dist);
  if(!root.visible){
   camera.position.copy(player);camera.rotation.set(pitch,-yaw,0,'YXZ');
  }else camera.lookAt(target.lerpVectors(base,target,Math.min(1,dist/total)));
 }
 return {follow,airmail,root,hand:self.hand,setWear:self.setWear,setIdentity:self.setIdentity,createGuest,get heading(){return self.heading},
  reset(){reset=true;self.reset()}};
}

