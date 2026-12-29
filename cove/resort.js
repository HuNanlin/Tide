// East beach. All seat ids are stable across clients. Positions are measured at
// the pelvis, and each landing point is on the same side as its open aisle.
export function resort(T,scene,ocean,register){
 const group=new T.Group();group.name='East beach · striped parasols';scene.add(group);
 const seats=[],colliders=[],canopies=[];
 const {ground}=ocean,{sin,cos,PI}=Math;
 const cream=0xfff3d8,teak=0xc29363,oak=0x815439,bronze=0x897152,brass=0xd9ac6e;
 const schemes=[[0x238c8c,0x12565b],[0xe17955,0x9e4b36],[0x5586ab,0x284c71],[0xe4ad48,0xac7035]];
 const V=(...a)=>new T.Vector3(...a),C=(c,k=1)=>new T.Color(c).multiplyScalar(k);
 const cube=new T.BoxGeometry(1,1,1),post=new T.CylinderGeometry(1,1,1,8),pin=new T.CylinderGeometry(1,1,1,5,1,true);
 const sphere=new T.SphereGeometry(1,10,7),disc=new T.CylinderGeometry(1,1,1,22);
 const m=new T.Matrix4(),n=new T.Matrix3(),p=V(),q=V(),axis=V(0,1,0),rotation=new T.Quaternion();
 const timber=new T.MeshLambertMaterial({vertexColors:true});
 const cotton=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 // A small woven texture can be shared by the cushions, pads and canvas gores.
 const size=64,pixels=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=4*(y*size+x),v=230+8*sin(x*PI/2)+6*cos(y*PI/2)+8*cos(x*PI/4)*cos(y*PI/4)+3*sin(17*x+13*y);
  pixels[i]=pixels[i+1]=pixels[i+2]=v;pixels[i+3]=255;
 }
 const cloth=new T.DataTexture(pixels,size,size);
 cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.magFilter=T.LinearFilter;
 cloth.minFilter=T.LinearMipmapLinearFilter;cloth.generateMipmaps=true;cloth.needsUpdate=true;cotton.map=cloth;
 // Long, finely split fibres parallel the wood slats rather than the world axes.
 const grainPixels=new Uint8Array(128*128*4);
 for(let row=0;row<128;row++)for(let col=0;col<128;col++){
  const u=col*PI/64,v=row*PI/64,i=4*(row*128+col),k=u+.038*sin(3*u+v)+.024*sin(7*u-2*v);
  const streak=221+13*sin(17*k+sin(v))+9*sin(31*k+v)+8*cos(7*k)+4*cos(11*u+23*v);
  grainPixels.set([streak,streak-3,streak-5,255],i);
 }
 const grain=new T.DataTexture(grainPixels,128,128);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.LinearFilter;
 grain.minFilter=T.LinearMipmapLinearFilter;grain.generateMipmaps=true;grain.needsUpdate=true;timber.map=grain;
 class Batch{
  constructor(){this.pos=[];this.col=[];this.idx=[];this.nor=[];this.uv=[]}
  add(pt,color,normal){
   this.pos.push(pt.x,pt.y,pt.z);
   this.col.push(color.r,color.g,color.b);
   if(normal)this.nor.push(normal.x,normal.y,normal.z);
   if(!normal)this.uv.push((pt.x+.52*pt.y)*6,(pt.z+.77*pt.y)*6);
   return this.pos.length/3-1;
  }
  shape(g,tint,x,y,z,w,h,d,r=0){
   const first=this.pos.length/3,c=C(tint);
   if(typeof r==='number')rotation.setFromAxisAngle(V(1,0,0),r);
   else rotation.copy(r);
   m.compose(V(x,y,z),rotation,V(w,h,d));n.getNormalMatrix(m);
   const a=g.attributes;
   for(let i=0;i<a.position.count;i++){
    p.fromBufferAttribute(a.position,i);
    const X=p.x*w,Y=p.y*h,Z=p.z*d;
    if(h>=w&&h>=d)this.uv.push((X+Z)*6,Y*1.3);
    else if(d>=w)this.uv.push((X+Y)*6,Z*1.3);
    else this.uv.push((Y+Z)*6,X*1.3);
    p.applyMatrix4(m);
    q.fromBufferAttribute(a.normal,i).applyNormalMatrix(n);
    this.add(p,c,q);
   }
   for(const i of g.index.array)this.idx.push(first+i);
  }
  bar(a,b,r,c,g=pin){
   const dir=b.clone().sub(a),len=dir.length();
   this.shape(g,c,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,len,r,
    new T.Quaternion().setFromUnitVectors(axis,dir.divideScalar(len)));
  }
  patch(a,b,c,d,tint,k=1){
   const tintA=C(tint,k),i=this.add(a,tintA);
   this.add(b,tintA);this.add(c,tintA);this.add(d,tintA);
   this.idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  mesh(name,material,parent=group){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
   g.setAttribute('color',new T.Float32BufferAttribute(this.col,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
   g.setIndex(this.idx);
   if(this.nor.length)g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3));
   else g.computeVertexNormals();
   const o=new T.Mesh(g,material);o.name=name;o.receiveShadow=o.castShadow=true;parent.add(o);return o;
  }
 }
 const wood=new Batch(),shadePos=[],shadeCol=[],shadeIdx=[];
 // Soft contact under each foot and canopy remains visible with shadows disabled.
 function shade(x,z,rx,rz,alpha){
  const count=16,base=shadePos.length/3;
  for(const r of [0,.56,1])for(let i=0;i<count;i++){
   const a=2*PI*i/count,u=x+r*rx*cos(a),v=z+r*rz*sin(a);
   shadePos.push(u,ground(u,v)+.013,v);shadeCol.push(.034,.021,.011,alpha*(1-r*r));
   if(r===1)continue;
   const j=base+(r===0?0:count),lo=j+i,hi=j+(i+1)%count;
   shadeIdx.push(lo,hi,lo+count,hi,hi+count,lo+count);
  }
 }
 function parasol(x,z,ink,edge,style){
  const y=ground(x,z),cap=y+2.76+.058*sin(style*3),canopy=new Batch();
  const struts=new Batch();
  const radius=1.64,panels=12;
  const point=(i,u,r,h=0)=>{
   const a=(i+u)*2*PI/panels+.17*style,fold=sin(PI*u);
   const width=radius*r*(1-.021*fold);
   return V(width*cos(a),-.23*r-.39*r*r-.057*fold*r+h,width*sin(a));
  };
  for(let i=0;i<panels;i++){
   const clothColor=(i%2===0)?cream:ink;
   for(let j=0;j<6;j++){
    const u=j/6,v=(j+1)/6;
    for(const [a,b,c] of [[.02,.25,clothColor],[.25,.48,clothColor],[.48,.71,clothColor],[.71,.91,clothColor],[.91,.94,cream],[.94,.956,edge],[.956,1,clothColor]]){
     canopy.patch(point(i,u,a),point(i,v,a),point(i,v,b),point(i,u,b),c,1-.085*sin((u+v)*PI/2));
    }
    const hem=t=>-.085-.09*sin(t*PI);
    const flap=(t,h)=>point(i,t,1,h*hem(t));
    canopy.patch(flap(u,0),flap(v,0),flap(v,.89),flap(u,.89),clothColor,.87);
    canopy.patch(flap(u,.89),flap(v,.89),flap(v,1),flap(u,1),cream,.86);
   }
   const rib=r=>point(i,0,r,-.018).add(V(x,cap,z));
   struts.bar(V(x,cap-.66,z),rib(.56),.011,bronze);
   for(let j=0;j<4;j++)struts.bar(rib(.04+j*.24),rib(.28+j*.24),.013,teak);
   const tip=rib(1);
   struts.shape(post,brass,tip.x,tip.y-.044,tip.z,.015,.115,.015);
  }
  const top=canopy.mesh('Scalloped canvas',cotton);top.position.set(x,cap,z);
  canopies.push(top);
  struts.shape(post,teak,x,(y+cap)/2-.04,z,.039,cap-y+.23,.039);
  for(const h of [.3,1.45,cap-y-.69,cap-y])struts.shape(post,bronze,x,y+h,z,.052,.076,.052);
  struts.shape(sphere,brass,x,cap+.083,z,.062,.09,.062);
  top.userData.frame=struts.mesh('Removable parasol frame',timber);
  // A table on the central pole keeps the landing side of each chair clear.
  wood.shape(disc,oak,x,y+.47,z,.307,.061,.307);
  wood.shape(disc,teak,x,y+.503,z,.305,.018,.305);
  const side=style%2===0?1:-1;
  wood.shape(disc,cream,x+.18*side,y+.608,z-.07,.052,.19,.052);
  wood.shape(disc,ink,x+.18*side,y+.589,z-.07,.0525,.061,.0525);
  wood.shape(disc,0x8b512a,x+.18*side,y+.707,z-.07,.043,.008,.043);
  wood.bar(V(x+.18*side,y+.707,z-.07),V(x+.23*side,y+.813,z-.07),.005,ink);
  wood.shape(cube,edge,x-.16*side,y+.53,z-.023,.146,.035,.218);
  wood.shape(cube,cream,x-.16*side,y+.533,z-.023,.148,.02,.221);
  wood.shape(cube,brass,x-.16*side,y+.549,z-.052,.101,.003,.038);
  wood.shape(cube,cream,x-.16*side,y+.549,z+.036,.083,.003,.007);
  colliders.push([x-.32,x+.32,z-.32,z+.32]);shade(x,z,1.93,1.89,.24);
  shade(x,z,.4,.46,.44);
 }
 function chairFrame(x,z,y,seatY,tilt){
  const top=y+seatY;
  for(const s of [-1,1]){
   const u=x+.393*s;
   wood.shape(cube,teak,u,top-.094,z-.12,.055,.079,1.87);
   wood.shape(cube,oak,u,top-.126,z-.12,.058,.016,1.86);
   for(const k of [-.85,.58]){
    const base=ground(u,z+k)-.04,len=top-.09-base;
    wood.shape(cube,oak,u,base+len*.5,z+k,.058,len,.061);
    wood.shape(post,brass,u,base+.077,z+k,.045,.042,.045);
    shade(u,z+k,.15,.13,.42);
   }
   wood.shape(cube,teak,u,top-.094+.60*sin(tilt),z+.60*cos(tilt),.06,.066,1.23,-tilt);
   wood.bar(V(u,top-.088,z+.67),V(u,top+.2,z+.45),.025,bronze);
   for(const h of [-.36,.19])wood.shape(cube,oak,u,top+.051,z+h,.036,.31,.04);
   wood.shape(cube,teak,u,top+.211,z-.08,.071,.044,.693);
   wood.shape(cube,0xd5a575,u,top+.235,z-.08,.069,.008,.692);
   for(const h of [-.36,.19])wood.shape(post,bronze,u,top+.24,z+h,.009,.003,.009);
   wood.bar(V(u-.038,top-.082,z),V(u+.038,top-.082,z),.029,bronze,post);
   wood.bar(V(u-.041,top-.082,z),V(u+.041,top-.082,z),.014,brass,post);
  }
  for(let j=0;j<18;j++){
   const h=(j-8.55)*.116;
   wood.shape(cube,j%3===1?oak:teak,x,top-.089+Math.max(0,h)*sin(tilt),z+h*(h>0?cos(tilt):1),.755,.037,.091,h>0?-tilt:0);
  }
  shade(x,z,.75,1.56,.52);
 }
 function restingPlace(x,z,mat,side,scheme){
  const [ink,edge]=scheme,seatY=mat?.035:.37,recline=mat?.07:.56;
  const y=ground(x,z),bed=new Batch();
  const seat={id:seats.length<18?seats.length:seats.length+26,kind:mat?'mat':'chair',x,z,seatY,height:seatY,recline,
   approach:{x:x+side*(mat?.94:.86),z:z-.09}};
  seats.push(seat);
  const half=mat?.478:.37;
  colliders.push([x-half-.04,x+half+.04,z-1.09,z+(mat?1.21:1.08)]);
  if(mat)shade(x,z,.67,1.42,.24);
  else chairFrame(x,z,y,seatY,recline);
  // Local u runs across the weave, d along the stretcher. The back is
  // hinged at the hip. Towels instead follow the actual contour of the sand.
  function point(u,d,lift=0){
   const pz=mat?d:d>0?d*cos(recline):d;
   const base=mat?ground(x+u,z+pz):y+Math.max(d,0)*sin(recline);
   const dome=.005*(1-u*u/(half*half))+.004*cos(d*11+u*.7);
   return V(u,base-y+seatY+dome+lift,pz);
  }
  const widths=mat?9:11,from=-1.06,to=1.17,depth=mat?.034:.071;
  const rows=mat?[from,-1.014,-.994,-.95,-.91,-.88,-.61,-.3,0,.31,.62,.94,.98,1.01,1.052,1.09,to]:
   [from,-1.018,-.88,-.52,-.12,0,.15,.42,.75,.92,1.13,to];
  const raised=(u,d)=>-.013*((Math.abs(u)>=half-.001?1:0)+(d===from||d===to?1:0));
  for(let j=0;j<widths;j++){
   const u=half*(2*j/widths-1),v=half*(2*(j+1)/widths-1);
   const stripe=j%2===0?ink:cream;
   for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    const top=(x,z)=>point(x,z,raised(x,z));
    const c=mat?(i<6||i>11?i%2?edge:cream:j===0||j===widths-1?ink:cream):stripe;
    bed.patch(top(u,a),top(u,b),top(v,b),top(v,a),c,.971+.026*sin(j*13+i));
    if(!j||j===widths-1){
     const h=j===0?u:v;
     bed.patch(top(h,a),point(h,a,-depth),point(h,b,-depth),top(h,b),edge,.88);
    }
   }
   for(const d of [from,to]){
    bed.patch(point(u,d,raised(u,d)),point(v,d,raised(v,d)),point(v,d,-depth),point(u,d,-depth),stripe,.88);
    if(mat)for(let h=0;h<4;h++){
     const a=u+(v-u)*h/4,w=.009,k=d+Math.sign(d)*(.056+.015*cos(j*3.1+h*2.12));
     bed.patch(point(a,d,-.012),point(a,k,-.023),point(a+w,k,-.023),point(a+w,d,-.012),cream);
    }
   }
  }
  // The soft headrest has a closed seam around each side.
  const band=[0,.021,.061,.105,.177,.235,.267];
  for(let j=1;j<band.length;j++){
   const a=.85+band[j-1],b=.85+band[j],l=mat?.05:.068;
   const pillow=(u,d)=>point(u,d,.011+l*Math.pow(Math.max(0,sin((d-.85)*PI/.267)),.59)*(1-.46*(u/.32)**2));
   for(let i=0;i<8;i++){
    const u=(i-4)*.079,v=(i-3)*.079;
    bed.patch(pillow(u,a),pillow(u,b),pillow(v,b),pillow(v,a),i===1||i===6?ink:cream);
    if(j===1)bed.patch(point(u,a),pillow(u,a),pillow(v,a),point(v,a),ink);
    if(j===band.length-1)bed.patch(point(u,b),pillow(u,b),pillow(v,b),point(v,b),ink);
    if(i===0||i===7){
     const h=i===0?u:v;
     bed.patch(point(h,a),pillow(h,a),pillow(h,b),point(h,b),cream,.82);
    }
   }
  }
  const mesh=bed.mesh(mat?'Woven beach mat':'Striped teak lounger',cotton);
  mesh.position.set(x,y,z);mesh.userData.seat=seat;register(mesh,'sunbed');
 }
 for(let row=0;row<2;row++)for(let column=0;column<3;column++){
  const x=11.78+6.64*column+.46*row,z=.75+row*3.9,k=(column+row*2)%4;
  restingPlace(x,z,false,-1,schemes[k]);
  restingPlace(x+1.90,z,false,1,schemes[k]);
  restingPlace(x+3.88,z,true,1,schemes[(k+1)%4]);
  parasol(x+.95,z+.39,...schemes[k],row*3+column);
 }
 // 18–43 belong to the pier, cottage and headland. Keep those ids stable.
 for(let row=0;row<2;row++){
  const x=31.7+row*.46,z=.75+row*3.9,k=row?0:3;
  restingPlace(x,z,false,-1,schemes[k]);
  restingPlace(x+1.90,z,false,1,schemes[k]);
  parasol(x+.95,z+.39,...schemes[k],6+row);
 }
 // Screen sightlines stay clear of parasols. Leave a central aisle to the water.
 for(let row=0;row<2;row++)for(const side of [-1,1])for(let j=0;j<5;j++){
  const x=49+side*(2+j*1.92+row*.42);
  restingPlace(x,.75+row*3.9,false,side,schemes[(row+(j>>1))%4]);
 }
 colliders.push([4.25,8.55,35.2,38.32]);

 // Sea glass lanterns. Cables stop short of the projection cone and the
 // shop entrance. The lower lamps cast coloured light along the sand.
 const glass=new Batch(),spill=new Batch(),centres=[],hues=[];
 const palette=[0xff446c,0xffb756,0xffe8a8,0x2ef6c1,0x44b9ff,0xbc82ff,0xff6492,0xffca74];
 const enamel=0x16444a,globe=new T.SphereGeometry(1,8,5);
 function lantern(x,y,z,c,r){
  const h=r*1.22,tint=C(c);
  glass.shape(globe,tint,x,y,z,r,h,r);
  for(const side of [-1,1])wood.shape(post,brass,x,y+side*h*.91,z,r*.48,r*.29,r*.48);
  centres.push(x,y,z);hues.push(tint.r,tint.g,tint.b);
 }
 function wash(x,z,c,r){
  let last;
  for(const f of [0,.25,.53,.8,1]){
   const start=spill.pos.length/3,tint=C(c,(1-f*f)**3);
   for(let j=0;j<18;j++){
    const a=PI*j/9,u=x+r*f*cos(a),w=z+r*f*sin(a);
    spill.add(V(u,ground(u,w)+.019,w),tint);
    if(!f)continue;
    const k=(j+1)%18;
    spill.idx.push(start+j,last+j,start+k,last+j,last+k,start+k);
   }
   last=start;
  }
 }
 let index=0;
 function pole(x,z){
  const y=ground(x,z),tip=4.72;
  colliders.push([x-.059,x+.059,z-.059,z+.059]);
  wood.shape(post,oak,x,(tip+y)/2,z,.049,tip-y+.1,.049);
  wood.shape(post,enamel,x,y+.34,z,.083,.75,.083);
  for(const h of [y+.076,y+.66,tip-.11,tip+.072])wood.shape(post,brass,x,h,z,.089,.053,.089);
  const c=palette[(3*index++)%palette.length];
  glass.shape(post,c,x,y+.49,z,.086,.27,.086);
  lantern(x,tip+.218,z,0xffd794,.111);
  wash(x,z,c,1.71);
  return V(x,tip,z);
 }
 function cord(a,b){
  const count=Math.ceil(a.distanceTo(b)/.445),dip=.36;
  let prev=a;
  for(let j=1;j<=count;j++){
   const t=j/count,pt=a.clone().lerp(b,t);
   pt.y-=4*dip*t*(1-t);
   wood.bar(prev,pt,.01,enamel);prev=pt;
   if(j===count)break;
   const {x,y,z}=pt,middle=j===Math.ceil(count/2);
   const drop=middle?.23:.094,r=middle?.119:.057;
   wood.shape(pin,enamel,x,y-drop/2,z,.011,drop,.011);
   lantern(x,y-drop-r,z,palette[index++%palette.length],r);
  }
 }
 const rear=[10.41,15.74,21.11,26.96,31.24,35.57].map(x=>pole(x,6.23));
 for(let j=1;j<rear.length;j++)cord(rear[j-1],rear[j]);
 const left=pole(10.41,-.87),mid=pole(15.74,-.87),right=pole(35.57,-.87);
 cord(left,rear[0]);cord(left,mid);cord(mid,pole(18.58,-.87));
 cord(right,rear.at(-1));
 // Flush lights at the back of each pair keep the screen free of glare.
 for(const side of [-1,1])for(const row of [0,1])for(const j of [0,2,4]){
  const x=49+side*(2+j*1.92+row*.42),z=2.03+row*3.9;
  const y=ground(x,z),c=palette[(row+j/2)%palette.length];
  wood.shape(post,bronze,x,y+.05,z,.12,.11,.12);
  lantern(x,y+.12,z,c,.055);wash(x,z,c,1.52)
 }
 // A small night light sits beside each pair, visible from a reclined seat.
 for(let i=0;i<canopies.length;i++){
  const {x,z}=canopies[i].position,y=ground(x,z);
  const c=palette[(i*3+1)%palette.length];
  wood.shape(post,enamel,x,y+.544,z+.173,.076,.062,.076);
  lantern(x,y+.65,z+.173,c,.076);
  wash(x,z,c,2.44);
  // The removable parasols face the screen and have no pendants.
  if([2,5,6,7].includes(i))continue;
  for(let j=0;j<6;j++){
   const a=j*PI/3+.17*i,u=x+1.605*cos(a),w=z+1.605*sin(a),h=canopies[i].position.y-.62;
   wood.shape(pin,bronze,u,h-.096,w,.012,.201,.012);
   lantern(u,h-.219,w,palette[(i*2+j+2)%palette.length],.039);
  }
 }
 const jewels=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const spillMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 const reflections=spill.mesh('Lantern light on sand',spillMat);
 reflections.castShadow=reflections.receiveShadow=false;
 glass.mesh('Sea glass lanterns',jewels).castShadow=false;
 const glowGeo=new T.BufferGeometry();
 glowGeo.setAttribute('position',new T.Float32BufferAttribute(centres,3));
 glowGeo.setAttribute('color',new T.Float32BufferAttribute(hues,3));
 const halo=new T.Points(glowGeo,new T.ShaderMaterial({
  uniforms:{dim:{value:0}},transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 tint; void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*p;
   gl_PointSize=clamp(470./max(-p.z,.01),5.,150.);
   tint=color;
  }`,
  fragmentShader:`uniform float dim; varying vec3 tint; void main(){
   vec2 q=gl_PointCoord-.5; float d=dot(q,q);
   gl_FragColor=vec4(tint,dim*(.57*exp(-67.*d)+.24*exp(-18.*d)));
  }`
 }));
 halo.name='Lantern glow';group.add(halo);
 wood.mesh('Teak frames, brass hardware and beach tables',timber);
 const shadeGeo=new T.BufferGeometry();
 shadeGeo.setAttribute('position',new T.Float32BufferAttribute(shadePos,3));
 shadeGeo.setAttribute('color',new T.Float32BufferAttribute(shadeCol,4));
 shadeGeo.setIndex(shadeIdx);
 const shadows=new T.Mesh(shadeGeo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide}));
 shadows.name='Contact shadows on sand';group.add(shadows);
 function nearest(x,z,dist=2.4){
  let match=null;
  for(const s of seats){
   const d=Math.hypot(x-s.x,z-s.z);
   if(d<=dist){dist=d;match=s}
  }
  return match;
 }
 function update(t,screening=false,env={}){
  const night=Math.min(1,(env.night||0)*1.5+(env.dusk||0)*.28);
  halo.visible=reflections.visible=night>.025;
  halo.material.uniforms.dim.value=night;
  spillMat.opacity=night*.29;
  jewels.color.setScalar(.38+night*1.13);
  cotton.emissive.setRGB(night*.033,night*.019,night*.011);
  timber.emissive.setRGB(night*.017,night*.007,night*.002);
  for(let i=0;i<canopies.length;i++){
   const o=canopies[i];o.visible=o.userData.frame.visible=!(screening&&[2,5,6,7].includes(i));o.rotation.z=.006*sin(.93*t+i)+.002*cos(t*1.63);
  }
 }
 return {seats,colliders,nearest,update};
}
