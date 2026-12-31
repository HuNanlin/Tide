import {atelier} from './atelier.js';
const colors={
 sylph:[0xffdcc4,0xf8d1bd,0x695858,0xa1af99,0xd5bf78,0x465044],
 postie:[0xffceb4,0xffbc99,0x27202b,0x36374d,0xc95140,0x343449],
 reef:[0x879780,0x7e8c73,0x342831,0x373950,0xe1aa56,0x343344]
};
const spec={
 sylph:{size:1.076,shoulder:13.86,pelvis:6.23,leg:38,upper:26,wrist:22,neck:63.48},
 postie:{size:1.059,shoulder:13.68,pelvis:6.24,leg:38,upper:26,wrist:22,neck:63.48},
 reef:{size:1.099,shoulder:18.53,pelvis:8.27,leg:37,upper:27,wrist:24,neck:62.52}
};

// Meshes are cut from the Blender exports in the character's local centimetre frame.
// Decode on first use. Data is inline so offline editions never need fetch or a server.
function unpack(type,s){
 if(s instanceof ArrayBuffer)return new type(s);
 const b=atob(s),bytes=new Uint8Array(b.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=b.charCodeAt(i);
 return new type(bytes.buffer)
}
function model(T,id){
 const result={},asset=atelier.characters[id];
 for(const [key,p] of Object.entries(asset.parts)){
  const geo=new T.BufferGeometry();
  const pos=Float32Array.from(unpack(Int16Array,p.x),x=>x/40000);
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.BufferAttribute(Float32Array.from(unpack(Int8Array,p.n),x=>x/127),3));
  geo.setAttribute('uv',new T.BufferAttribute(Float32Array.from(unpack(Uint16Array,p.u),x=>x/65535),2));
  geo.setAttribute('color',new T.BufferAttribute(Float32Array.from(unpack(Uint8Array,p.c),x=>(x/255)**2),3));
  geo.setIndex(new T.BufferAttribute(unpack(pos.length/3<65536?Uint16Array:Uint32Array,p.i),1));
  if(p.m)geo.morphAttributes.position=p.m.map(encoded=>{
   const delta=unpack(Int16Array,encoded);
   return new T.BufferAttribute(pos.map((x,i)=>x+delta[i]/20000),3);
  });
  if(p.j){
   geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(unpack(Uint8Array,p.j),4));
   const sw=Float32Array.from(unpack(Uint16Array,p.w));
   for(let i=0;i<sw.length;i+=4){
    const total=sw[i]+sw[i+1]+sw[i+2]+sw[i+3];
    for(let j=0;j<4;j++)sw[i+j]/=total;
   }
   geo.setAttribute('skinWeight',new T.BufferAttribute(sw,4));
  }
  geo.computeBoundingSphere();result[key]=geo;
 }
 return result;
}
const shared=new Map();
function atlas(T,data,key,srgb=false){
 if(shared.has(key))return shared.get(key);
 const tex=new T.Texture();tex.flipY=true;tex.name=key;
 if(srgb)tex.colorSpace=T.SRGBColorSpace;
 if(typeof Image!=='undefined'){
  const img=new Image();img.onload=()=>{tex.image=img;tex.needsUpdate=true};img.src='data:image/png;base64,'+data;
  tex.image=img;
 }else tex.image={width:2048,height:2048};
 shared.set(key,tex);return tex;
}
function material(T,env,kind){
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
  map:atlas(T,atelier.characters[kind].picture,kind,true),
  normalMap:atlas(T,atelier.normal,'Braid · weave'),normalScale:new T.Vector2(.42,.42),
  roughnessMap:atlas(T,atelier.orm,'Satin · roughness'),roughness:1});
 m.name='海风 · '+kind;
 m.onBeforeCompile=shader=>{
  shader.uniforms.tideNight={get value(){return env?.night||0}};
  shader.fragmentShader='uniform float tideNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   // Use a soft transmission tint for offline WebGL. Cycles uses the gauze's alpha directly.
   if(diffuseColor.a<.997){
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.928,.834,.687),.47*(1.-diffuseColor.a));
   }
   vec3 n=normalize(normal);
   vec3 V=normalize(vViewPosition);
   vec3 key=normalize(vec3(-.54,.68,.49));
   float fall=smoothstep(-.47,.941,dot(key,n));
   float rim=pow(max(0.,1.-max(0.,dot(n,V))),3.5);
   float hi=pow(max(dot(n,normalize(key+V)),0.),31.);
   float hair=step(.5,vMapUv.y)*(1.-step(.5,vMapUv.x));
   float face=(1.-step(.5,vMapUv.y))*(1.-step(.5,vMapUv.x));
   vec3 dusk=mix(vec3(1.),vec3(.31,.45,.78),tideNight);
   vec3 fill=diffuseColor.rgb*mix(vec3(.34,.273,.319),vec3(1.16,1.095,1.03),fall);
   fill+=diffuseColor.rgb*.155*max(0.,-n.y)*vec3(1.,.69,.45);
   float bounce=dot(n,normalize(vec3(.57,.7,-.52)));
   fill+=vec3(1.,.87,.75)*((.012+.032*hair)*hi+(.076+.189*hair)*pow(max(bounce,0.),4.)+.10*rim*max(n.y+.23,0.));
   float fres=pow(1.-max(0.,dot(n,V)),2.1);
   fill+=vec3(1.,.854,.689)*(.122*hair+.057)*max(0.,n.y+.176)*fres;
   fill+=vec3(1.,.786,.54)*hair*.033*pow(max(0.,1.-abs(n.y-.46)),14.);
   outgoingLight=mix(fill*dusk,outgoingLight,.243+.112*hair);
   outgoingLight=mix(outgoingLight,diffuseColor.rgb*dusk*(.81+.23*fall),face*.359);
   // Warm indirect light across the face and a cool grazing light on night hair.
   float moon=max(0.,dot(n,normalize(vec3(.71,.58,-.31))));
   outgoingLight+=tideNight*(diffuseColor.rgb*vec3(.164,.087,.046)*(.15+.85*face)*(.57+.43*fall)
     +vec3(.20,.34,.54)*(.019+.14*hair+.037*face)*(.78*rim+.54*pow(moon,4.)));
   #include <opaque_fragment>`);
 };
 return m;
}

function bindFingers(T,fore,id,side){
 const blueprint=atelier.characters[id].bones['fore'+side];
 const bones=[],inverses=[];
 for(const f of blueprint){
  const joint=new T.Group();joint.name=f.name+(side<0?'.L':'.R');
  const base=f.parent===1?[0,0,0]:blueprint[f.parent-2].p;
  joint.position.fromArray(f.p.map((v,j)=>(v-base[j])*.01));
  (f.parent===1?fore:bones[f.parent-2]).add(joint);
  bones.push(joint);inverses.push(new T.Matrix4().makeTranslation(...f.p.map(v=>-v*.01)));
 }
 return {bones,inverses};
}
function poseFingers(hand,s,grip,open,relax,find){
 const [wrist,...joints]=hand.bones;
 wrist.rotation.set(.057*relax,-s*(.075*relax+.32*open),-.068*s*relax);
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){
  const thumb=i===4,spread=thumb?-.11:(i-1.4)*.053;
  const natural=thumb?[.014,.067,.097][j]:[.044+.021*i,.098+.047*i,.066+.016*i][j];
  const close=thumb?[.68,.24,.31][j]:[.61+.035*i,1.089,.63][j];
  const curl=natural*relax*(1-open)*(1-grip)+grip*close;
  joints[3*i+j].rotation.set(thumb?(j===0?-.67*grip:.13*grip):j===0?-spread*open:0,
   thumb?s*(.84*grip-.04*open)*(j===0?1:.23):0,-s*curl);
 }
 if(find){
  joints[12].rotation.set(-.66,.66,-.296);
  joints[13].rotation.set(-.018,.43,-.239);joints[14].rotation.set(.29,.24,-.39);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)joints[3*i+j].rotation.z=-[.351+.027*i,.626,.541][j];
 }
}
export const islanders={colors,spec,model,material,bindFingers,poseFingers,source:atelier};
