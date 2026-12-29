// West headland. The stair mesh and the navigation surface share polar coordinates.
export function headland(T,scene,ocean,register){
 const {PI,sin,cos,max,min,atan2,hypot,abs}=Math,tau=2*PI;
 const x0=-41,z0=-3,y0=8.35,n=44,rise=.18,topY=n*rise;
 const run=4.55,finish=5.75,tread=run/n,lookout=5.29;
 const ease=q=>(q=min(1,max(0,q)),q*q*(3-2*q));
 // Flare the gallery out toward the bay. Mesh, nav and guardrails share this lip.
 const lip=a=>3.53+.89*ease((a-run)/.75);
 const grove={x:0,z:33.55},benches=[],furniture=[];
 const point=(angle,r)=>({x:x0+cos(angle)*r,z:z0+sin(angle)*r});
 const garden={x:-15,z:3.1+1.25*sin(-7*.32)},base={x:-37.94,z:-3.83},top=point(lookout,3.88);
 const angle=(x,z)=>(atan2(z-z0,x-x0)+tau)%tau;
 function zone(x,z){
  if(z>31.9&&z<41.6&&abs(x)<4.26)return 'grove';
  if(x< -7.5&&x> -29.8&&z> -2.1&&z<11.8)return 'garden';
  const r=hypot(x-x0,z-z0),a=angle(x,z);
  if(r>5.35)return '';
  if(a>finish||r>lip(a)+.03)return 'base';
  return a<run?'stairs':'top';
 }
 const trail=[];
 for(let i=0;i<=16;i++){
  const x=-8-i*1.76,a=max(0,min(1,(-x-23)/14)),z=3.1+1.25*sin((x+8)*.32);
  trail.push({x,z:z+(-3-z)*a*a*(3-2*a)});
 }
 const spiral=Array.from({length:19},(_,i)=>point(lookout*i/19,2.86+1.02*ease((lookout*i/19-run)/.74)));
 const around=[{x:-5.96,z:4.45},{x:-6.54,z:8.4},{x:-6.16,z:13.8},{x:-6.3,z:17.84},{x:-5.02,z:19.45},{x:-2.55,z:20.18}];
 const near=(p,q)=>hypot(p.x-q.x,p.z-q.z)<.25;
 function waypoints(from,to){
  const a=zone(from.x,from.z),b=zone(to.x,to.z);
  // Trace the curved garden path and the centre of the treads while
  // auto-walking. Cancelling leaves the character exactly on the route.
  if(near(to,grove)&&a!=='grove'){
   if(a==='stairs'||a==='top')return [...waypoints(from,base),base,...trail.slice().reverse(),...around];
   if(from.z<17.5){
    const inHouse=from.x>=-5&&from.z>=6.6&&from.x<=5.5;
    const approach=around.filter(p=>p.z>(inHouse?3.5:from.z)+.25);
    return !inHouse&&from.x>3.7?approach.map(p=>({x:-p.x+.36,z:p.z})):approach;
   }
  }
  if(near(to,top)&&a!=='top'){
   if(a==='stairs')return spiral.filter(p=>angle(p.x,p.z)>angle(from.x,from.z)+.10);
   const flowers=a==='grove'?[...around.slice().reverse(),...trail]:abs(from.z)<17?trail.filter(p=>p.x<from.x-.66):[];
   return [...flowers,base,...spiral];
  }
  if((a==='top'||a==='stairs')&&b!=='top'&&b!=='stairs'){
   const down=spiral.filter(p=>angle(p.x,p.z)<angle(from.x,from.z)-.10).reverse();
   if(near(to,base))return down;
   return [...down,base,...(to.x>-24&&abs(to.z)<17?trail.filter(p=>p.x<to.x-.66).reverse():[])];
  }
  return [];
 }
 function pass(x,z){
  const r=hypot(x-x0,z-z0),a=angle(x,z);
  if(r<2.435)return false;
  // A traversable annulus with a single entrance. Keep away from the rail
  // at the end of the gallery, and the tall outside of the stairs.
  if(a>finish)return r>4.78||a>finish+.12;
  return r>lip(a)+.336||r<lip(a)-.398&&a<finish-.111;
 }
 function height(x,z){
  const a=angle(x,z);
  if(a>finish||hypot(x-x0,z-z0)>lip(a)+.03)return ocean.ground(x,z);
  return y0+min(1,(a+.5*tread)/run)*topY;
 }
 // Small broad-phase boxes let the camera slide past a round tower.
 const colliders=[[-42.12,-39.88,-4.12,-1.88]];
 for(let i=0;i<16;i++){
  const p=point(i*tau/16,1.48);
  colliders.push([p.x-.36,p.x+.36,p.z-.36,p.z+.36]);
 }
 let seed=436951;
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rgb=(value,strength=1)=>new T.Color(value).multiplyScalar(strength);
 const world=new T.Group();world.name='郁金香海岬';scene.add(world);
 const origin=new T.Group();origin.position.set(x0,y0,z0);origin.name='西岬灯塔';world.add(origin);
 const shape=new T.Object3D(),loc=v(),unit=v(0,1,0),norm=new T.Matrix3();
 class Batch{
  constructor(){this.pos=[];this.nor=[];this.col=[];this.idx=[]}
  add(geo,c,x=0,y=0,z=0,sx=1,sy=1,sz=1,rot=0){
   shape.position.set(x,y,z);shape.scale.set(sx,sy,sz);
   if(rot?.isQuaternion)shape.quaternion.copy(rot);else shape.rotation.set(0,rot,0);
   shape.updateMatrix();norm.getNormalMatrix(shape.matrix);
   const p=geo.attributes.position,g=geo.attributes.normal,offset=this.pos.length/3;
   if(!c.isColor)c=rgb(c);
   for(let i=0;i<p.count;i++){
    loc.fromBufferAttribute(p,i).applyMatrix4(shape.matrix);this.pos.push(loc.x,loc.y,loc.z);
    loc.fromBufferAttribute(g,i).applyNormalMatrix(norm);this.nor.push(loc.x,loc.y,loc.z);
    this.col.push(c.r,c.g,c.b);
   }
   if(geo.index)for(const i of geo.index.array)this.idx.push(i+offset);
   else for(let i=0;i<p.count;i++)this.idx.push(i+offset);
  }
  line(a,b,r,c){
   const center=a.clone().lerp(b,.5),side=b.clone().sub(a),length=side.length();
   this.add(rod,c,center.x,center.y,center.z,r,length,r,new T.Quaternion().setFromUnitVectors(unit,side.normalize()));
  }
  geometry(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3));
   g.setAttribute('color',new T.Float32BufferAttribute(this.col,3));g.setIndex(this.idx);
   return g;
  }
  mesh(parent,name,material,shadow=true){
   const obj=new T.Mesh(this.geometry(),material||new T.MeshStandardMaterial({vertexColors:true,roughness:.76}));
   obj.castShadow=obj.receiveShadow=shadow;obj.name=name;parent.add(obj);return obj;
  }
 }
 const rod=new T.CylinderGeometry(1,1,1,7),box=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,10,7);
 const tower=new Batch(),stairs=new Batch(),lamps=new Batch();
 const cream=0xfff8de,red=0xd84936,teal=0x1b3d44,iron=0x13313d,brass=0xd4a361,slate=0x455767;
 const polar=(a,r,y)=>v(r*cos(a),y,r*sin(a));
 function band(y,h,r,R,c,segments=52){
  tower.add(new T.CylinderGeometry(R,r,h,segments),c,0,y+h*.5,0);
 }
 function strip(y,r,h,c,extra=.05){
  band(y,h,r+extra,r+extra,c);
 }
 function wall(a,r,y,w,h,d,c,b=tower){
  b.add(box,c,cos(a)*r,y,sin(a)*r,d,h,w,-a);
 }
 // Nautical paint, battered masonry plinth, and a tapered whitewashed shaft.
 band(-.19,.44,2.22,2.18,slate);band(.25,.67,2.14,2.03,iron);
 strip(.34,2.12,.052,brass);strip(.8,2.03,.107,0x416269);
 band(.9,8.48,2.01,1.43,cream);
 const radius=y=>2.01-(y-.90)*.0684;
 for(const y of [2.72,6.38]){
  band(y,1.51,radius(y)+.014,radius(y+1.51)+.014,red);
  for(const d of [0,1.48])strip(y+d,radius(y+d),.038,0xb73426,.028);
 }
 for(const y of [1.01,4.33,6.17,8.91])strip(y,radius(y),.079,0xe6d8b8);
 for(let k=0;k<4;k++){
  const y=1.83+k*1.73;
  for(let j=0;j<4;j++){
   const a=j*PI/2-.43+(k%2)*.56,r=radius(y);
   wall(a,r+.016,y,.505,.865,.124,0xe3d2ad);
   wall(a,r+.086,y,.366,.723,.038,teal);
   wall(a,r+.111,y,.289,.647,.018,0x304654,lamps);
   wall(a,r+.124,y,.32,.041,.03,iron);
   wall(a,r+.126,y,.028,.66,.025,iron);
   wall(a,r+.10,y-.445,.6,.073,.193,0xf9efd7);
  }
 }
 // Arched gallery entry, recessed timber panels, brass lintel and portlight.
 const gate=5.065;
 wall(gate,1.53,8.64,1.03,1.52,.145,cream);
 wall(gate,1.61,8.62,.829,1.416,.046,iron);
 for(let k=-3;k<=3;k++)wall(gate+k*.069,1.648,8.63,.102,1.34,.034,k%2?0x29665e:0x285c59);
 const face=new T.Quaternion().setFromUnitVectors(v(0,0,1),polar(gate,1,0));
 tower.add(new T.TorusGeometry(.156,.027,6,22),brass,1.68*cos(gate),8.92,1.68*sin(gate),1,1,1,face);
 tower.add(new T.CircleGeometry(.15,22),iron,1.677*cos(gate),8.92,1.677*sin(gate),1,1,1,face);
 tower.add(sphere,brass,1.685*cos(gate+.157),8.46,1.685*sin(gate+.157),.041,.041,.041);
 // Steel stair wraps the tower once, ending on a broad sea-facing balcony.
 // Wedge treads have independent risers and pale nosings.
 const count=n+12;
 function polarStep(i){
  return i<=n?i*tread:run+(finish-run)*(i-n)/12;
 }
 const edge=i=>min(n,i+1)*rise;
 function wedge(b,a,A,low,high,r,R,c,endR=R){
  const verts=[],ind=[];
  for(const y of [low,high])for(const f of [a,A])for(const s of [r,f===a?R:endR])verts.push(s*cos(f),y,s*sin(f));
  for(const [i,j,k,l] of [[4,6,7,5],[0,1,3,2],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])ind.push(i,j,k,i,k,l);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(ind);
  const flat=geo.toNonIndexed();flat.computeVertexNormals();b.add(flat,c);geo.dispose();flat.dispose();
 }
 for(let i=0;i<count;i++){
  const h=edge(i),a=polarStep(i),A=polarStep(i+1);
  const rim=lip(a),endRim=lip(A),high=i>=n;
  wedge(stairs,a,A,h-.21,h-.055,1.51,rim-.02,teal,endRim-.02);
  wedge(stairs,a+.001,A-.001,h-.054,h,1.55,rim,rgb(high?0x9a673c:0xb98958,.89+rand()*.16),endRim);
  wedge(stairs,a,a+.008,h-.031,h+.002,1.94,rim,high?0xc69668:0xe7bb7b,rim+.08*(endRim-rim));
  if(i%4===0||high&&i%2===0){
   const b=polar(a,rim-.15,h-.216);
   stairs.line(polar(a,1.76,h-.225),b,.066,iron);
   stairs.line(polar(a,1.78,max(0,h-1.51)),b,.065,iron);
  }
  if(high){
   wedge(stairs,a,A,h-.16,h-.14,rim-.03,rim+.002,brass,endRim+.002);
   wedge(stairs,a,A,h-.036,h+.005,rim-.13,rim+.004,0xc4905d,endRim+.004);
  }
  for(const outer of [false,true]){
   const r=outer?rim-.09:2.085,R=outer?endRim-.09:2.085;
   if(outer&&i%2===0||i%4===0){
    const y=edge(i);
    stairs.line(polar(a,r,y-.24),polar(a,r,y+.925),outer?.039:.03,iron);
    if(i%8===0&&outer){
     const p=polar(a,r,y+.968);
     stairs.add(rod,brass,p.x,p.y,p.z,.094,.109,.094);
     lamps.add(sphere,0xffc27b,p.x,p.y+.118,p.z,.081,.095,.081);
    }
   }
   for(const j of (outer?[.43,.918]:[.918])){
    stairs.line(polar(a,r,h+j),polar(A,R,edge(i+1)+j),j<.5?.015:high?.033:.044,j<.5?0x365559:brass);
   }
  }
 }
 for(const y of [topY+.43,topY+.918])stairs.line(polar(finish,2.08,y),polar(finish,lip(finish)-.09,y),y<topY+.5?.013:.032,brass);
 for(const r of [2.085,lip(finish)-.09])stairs.line(polar(finish,r,topY-.03),polar(finish,r,topY+.92),.039,iron);
 // Compass rose inlaid flush with the teak deck.
 const rose=polar(5.011,3.06,topY);
 const disk=(r,h,y,c)=>stairs.add(new T.CylinderGeometry(r,r,h,36),c,rose.x,rose.y+y,rose.z);
 disk(.527,.014,.003,brass);disk(.489,.014,.005,teal);disk(.437,.014,.007,cream);
 for(let j=0;j<16;j++){
  const a=PI*.125*j,len=j%4===0?.425:j%2===0?.324:.239;
  const tri=new T.BufferGeometry();
  tri.setAttribute('position',new T.Float32BufferAttribute([0,0,.072,0,0,-.072,len,0,0],3));
  tri.setIndex([0,2,1]);tri.computeVertexNormals();
  stairs.add(tri,j===12?red:j%2?0xbd7c40:teal,rose.x,rose.y+.016+(j%2?0:.001),rose.z,1,1,1,-a);
 }
 disk(.069,.022,.014,brass);
 // Cap, catwalk, prismatic glazing, enamel roof and weather vane.
 band(9.35,.46,1.45,2.06,cream);
 band(9.81,.138,2.08,2.08,iron);strip(9.944,2.047,.062,brass,.046);
 band(10,.45,1.48,1.39,teal);band(10.45,.11,1.53,1.53,iron);
 for(let i=0;i<20;i++){
  const a=i*tau/20,b=(i+1)*tau/20;
  tower.line(polar(a,1.98,10),polar(a,1.98,10.81),.031,iron);
  for(const y of [10.42,10.8])tower.line(polar(a,1.98,y),polar(b,1.98,y),.033,iron);
  if(i%2===0)tower.line(polar(a,1.32,10.55),polar(a,1.32,12.12),.061,teal);
 }
 band(12.1,.24,1.57,1.6,teal);strip(12.32,1.57,.089,brass);
 band(12.41,.755,1.82,.58,red,32);band(13.165,.075,.59,.54,iron);
 band(13.24,.248,.46,.12,red);band(13.488,.82,.052,.03,brass,9);
 tower.add(sphere,brass,0,13.53,0,.15,.15,.15);
 tower.line(v(-.65,14,0),v(.63,14,0),.032,brass);
 tower.add(box,red,-.48,14,0,.33,.27,.036);
 tower.add(new T.ConeGeometry(.15,.34,5),brass,.61,14,0,1,1,1,new T.Quaternion().setFromUnitVectors(unit,v(1,0,0)));
 // Mineral speckle and painted wood grain stay in local coordinates while orbiting.
 const plaster=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
 plaster.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vCape;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vCape=position;');
  shader.fragmentShader='varying vec3 vCape;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 speckle=fract(floor(vCape*95.)*vec3(.1031,.11369,.13787));
   speckle+=dot(speckle,speckle.yxz+19.);
   float grain=fract((speckle.x+speckle.y)*speckle.z);
   float woodBand=smoothstep(2.,2.21,length(vCape.xz));
   float pattern=sin(124.*atan(vCape.x,vCape.z)+1.1*sin(dot(vCape,vec3(2.2,1.6,3.4))));
   float closeRange=1.-smoothstep(4.,24.,distance(vViewPosition,vec3(0.)));
   diffuseColor.rgb*=1.+closeRange*(.086*(grain-.5)+.054*woodBand*pattern);
  `);
 };
 // Weathered copper seams follow the roof pitch. Cut-glass ribs refract the lamp at dusk.
 for(let j=0;j<16;j++){
  const a=tau*j/16;tower.line(polar(a,1.83,12.43),polar(a,.58,13.18),.022,0x793734);
 }
 for(const y of [10.63,10.81,11.01,11.98,11.78,11.57]){
  const ring=new T.TorusGeometry(1.319,.03,5,40);
  tower.add(ring,y>11.96||y<10.65?brass:0x5c8584,0,y,0,1,1,1,new T.Quaternion().setFromAxisAngle(v(1,0,0),PI*.5));
 }
 const m=tower.mesh(origin,'Cape light · whitewashed masonry',plaster);
 stairs.mesh(origin,'Cliff stair · 44 risers',plaster);
 register(m,'tower');
 const windowMaterial=new T.MeshBasicMaterial({vertexColors:true,color:0x759ba2,toneMapped:false});
 lamps.mesh(origin,'Gallery sidelights',windowMaterial,false);
 const glass=new T.MeshStandardMaterial({roughness:.22,metalness:.34,color:0x6c999e,emissive:0xffb85d});
 const lens=new T.Mesh(new T.CylinderGeometry(1.32,1.32,1.56,10),glass);
 lens.position.y=11.33;origin.add(lens);
 const beam=new T.Mesh(new T.CylinderGeometry(.69,3.5,52,27,1,true),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{brightness:{value:0}},vertexShader:`varying vec2 p;varying vec3 beamN,beamV;void main(){
   p=uv;vec4 eye=modelViewMatrix*vec4(position,1.);
   beamN=normalMatrix*normal;beamV=-eye.xyz;gl_Position=projectionMatrix*eye;
  }`,fragmentShader:`varying vec2 p;varying vec3 beamN,beamV;uniform float brightness;void main(){
   float haze=smoothstep(0.,.38,abs(dot(normalize(beamN),normalize(beamV))));
   gl_FragColor=vec4(1.,.79,.42,.096*p.y*p.y*haze*brightness);
  }`
 }));
 const beacon=new T.Group();origin.add(beacon);beacon.position.y=11.34;
 beam.rotation.z=PI*.5;beam.position.x=26;beam.rotation.x=.052;beacon.add(beam);
 // Behind the cottage, two benches and four reservable places face a common
 // table. Low furniture blocks walking, without pinning cameras to chair backs.
 const clearing=new T.Group();clearing.name='林间野餐地';world.add(clearing);
 clearing.position.set(0,1.24,36.7);
 const picnicMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,emissive:0xffaf52});
 // Analytic local light avoids adding global shader variants for each bulb.
 picnicMat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec3 wn=normalize(normal*mat3(viewMatrix));
   float facing=.33+.72*max(dot(wn,normalize(vec3(.31,1.,.27))),0.);
   totalEmissiveRadiance*=diffuseColor.rgb*(.87+1.88*facing);
  `);
 };
 const picnic=new Batch(),lanterns=new Batch(),bark=0x835036,oak=0xc0824b,
       cloth=0xfff1cf,tabletop=.72;
 const leg=(b,x,z,h)=>b.add(box,teal,x,h*.5-.024,z,.092,h+.048,.092);
 const bolt=(b,x,y,z)=>b.add(rod,brass,x,y,z,.012,.009,.012);
 for(const side of [-1,1]){
  const x=side*1.65;
  for(const z of [-.55,.55]){
   const half=new Batch(),id=40+benches.length;
   const seat={id,kind:'bench',x,z:36.7+z,yaw:-side*PI/2,seatY:.39,approach:{x:side*.97,z:36.7+z}};
   benches.push(seat);
   for(const k of [-1,1]){
    leg(half,x+side*k*.185,z+Math.sign(z)*.31,.346);
    half.add(box,teal,x+side*k*.185,.22,z,.061,.061,1.1);
    half.add(box,teal,x,.314,z+k*.367,.594,.053,.055);
   }
   for(let i=-2;i<=2;i++){
    half.add(box,i%2?oak:0xb46c3d,x+i*.119,.362,z,.112,.043,1.097);
    for(const k of [-1,1])bolt(half,x+i*.119,.384,z+k*.367);
   }
   const support=x+side*.264;
   half.add(box,teal,support,.645,z+Math.sign(z)*.4,.057,.635,.062);
   for(let j=0;j<3;j++){
    const h=.556+j*.142;
    half.add(box,j===1?0xe3a566:0xc7894e,support-side*.053,h,z,.066,.13,1.097);
    half.add(sphere,brass,support-side*.089,h,z+Math.sign(z)*.4,.011,.013,.013);
   }
   // Woven seat pads. Leave the slats and fasteners visible at both ends.
   const pad=id%2?0xce6f48:0x3f8581;
   half.add(box,pad,x-.027*side,.397,z,.471,.037,.766);
   for(const edge of [-1,1]){
    half.add(box,cloth,x-.027*side,.417,z+.304*edge,.473,.005,.021);
    half.add(box,cloth,x-.027*side,.417,z+.268*edge,.473,.005,.008);
   }
   const mesh=half.mesh(clearing,'林间长凳 · '+(id-39),picnicMat);
   mesh.userData.spot=seat;register(mesh,'bench');
  }
  furniture.push([x-.423,x+.423,35.48,37.92]);
  for(const z of [-.84,.84])leg(picnic,.337*side,z,.661);
  picnic.add(box,bark,.337*side,.6,0,.085,.148,2.27);
 }
 furniture.push([-.595,.595,35.31,38.09]);
 for(let i=-3;i<=3;i++){
  picnic.add(box,i%2?0xc2844f:0xca925b,.14*i,tabletop-.027,0,.136,.054,2.484);
  for(const z of [-.84,.84])bolt(picnic,.14*i,tabletop+.003,z);
 }
 // A gingham runner drapes over the ends. Baked checks share one draw.
 const redCheck=[0xffefd2,0xe8a189,0xbe5843];
 for(let i=-3;i<=3;i++)for(let j=-17;j<=17;j++){
  const stripe=redCheck[abs(i%2)+abs(j%2)],hang=abs(j)>15;
  picnic.add(box,stripe,.08*i,hang?.721-.08*(abs(j)-15.5):.726,hang?Math.sign(j)*1.244:.08*j,.08,hang?.08:.012,hang?.014:.08);
 }
 // Bread basket, citrus, two enamel cups and a wildflower jar.
 const lathe=(profile,c,x,z,n=14)=>picnic.add(new T.LatheGeometry(profile.map(([w,h])=>new T.Vector2(w,h)),n),c,x,.732,z);
 const sideRing=new T.Quaternion().setFromAxisAngle(v(0,1,0),PI*.5);
 for(let j=0;j<8;j++)lathe([[.145+.006*j,.018*j],[.151+.006*j,.018*(j+1)]],j%2?0xcb9558:0x996037,.031,-.72,18);
 for(let j=0;j<2;j++)picnic.add(sphere,j?0xe6ae5c:0xc68338,j?.093:-.038,.895,-.73+j*.08,.076,.084,.175,j?.21:-.15);
 for(let j=-1;j<=1;j++)picnic.add(sphere,0xffdfad,-.045+j*.009,.974,-.719+j*.069,.043,.005,.01,.25);
 for(const k of [-1,1]){
  const x=.313*k,z=.51*k;
  picnic.add(rod,cloth,x,.738,z,.119,.019,.119);
  lathe([[.051,.017],[.061,.125],[.056,.131],[.049,.126],[.048,.017]],k>0?0x488891:0xebe3b6,x,z);
  picnic.add(rod,0x78411f,x,.833,z,.054,.005,.054);
  picnic.add(new T.TorusGeometry(.032,.009,5,13),cloth,x,.806,z-k*.065,1,1,1,sideRing);
 }
 for(let j=0;j<4;j++)picnic.add(sphere,j===3?0xdf5628:0xffab26,.084*cos(j*2),j===3?.862:.785,.012+.089*sin(j*2),.056,.056,.058);
 lathe([[.064,0],[.08,.09],[.033,.153],[.032,.213],[.039,.224],[.026,.224],[.025,.2]],0x2e7d73,.08,.855);
 for(let j=0;j<7;j++){
  const tip=v(.08+.14*cos(j*2.4),1.116+.085*sin(j*2.73),.855+.137*sin(j*2.4));
  picnic.line(v(.08,.894,.855),tip,.004,0x396732);
  picnic.add(sphere,0xffb838,tip.x,tip.y,tip.z,.019,.021,.019);
  for(let q=0;q<6;q++){
   const a=q*PI/3;
   picnic.add(sphere,j%3?cloth:0xf19e80,tip.x+.026*cos(a),tip.y+.012*sin(a),tip.z+.024*sin(a),.024,.009,.015,-a);
  }
 }
 // Strings of warm paper lanterns on either side of a pine clearing.
 const uprights=[],bulbs=[];
 for(const z of [-1.97,2.13]){
  for(const x of [-2.93,2.93]){
   const h=z<0?3.08:3.54;
   picnic.add(rod,bark,x,h*.5-.2,z,.063,h+.4,.063);
   picnic.add(rod,brass,x,h,z,.079,.084,.079);
   colliders.push([x-.145,x+.145,36.7+z-.145,36.7+z+.145]);
   for(const level of [.46,h-.23])picnic.add(rod,teal,x,level,z,.069,.173,.069);
   uprights.push(v(x,h-.13,z));
  }
 }
 const shell=new T.SphereGeometry(1,10,8),cable=0x453127;
 for(const [start,end,sag] of [[0,1,.42],[0,2,.28],[1,3,.28],[2,3,.54]]){
  let prev=uprights[start];
  const count=end-start===1?22:14;
  for(let j=1;j<=count;j++){
   const u=j/count,p=uprights[start].clone().lerp(uprights[end],u);p.y-=4*sag*u*(1-u);
   picnic.line(prev,p,.009,cable);prev=p;
   if(j%2===0)continue;
   const big=j%4===1;
   picnic.add(rod,iron,p.x,p.y-.047,p.z,.021,.088,.021);
   bulbs.push(p.x,p.y-.157,p.z);
   lanterns.add(shell,big?0xffc880:0xffefd4,p.x,p.y-.157,p.z,big?.091:.052,big?.121:.076,big?.091:.052);
   if(big)picnic.add(rod,bark,p.x,p.y-.269,p.z,.036,.027,.036);
  }
 }
 // Follow the two paths around the house, bending back to the picnic
 // clearing. All luminaires share one opaque batch and one glow pass.
 const pearl=new T.SphereGeometry(1,7,5);
 const toLocal=(x,z,height)=>v(x,ocean.ground(x,z)+height-1.24,z-36.7);
 function mast(x,z,height,r=.046){
  const foot=toLocal(x,z,-.12),tip=toLocal(x,z,height);
  const base=foot.y;
  picnic.line(foot,tip,r,bark);
  picnic.add(rod,teal,x,base+.37,tip.z,r*1.21,.58,r*1.21);
  for(const y of [base+.67,tip.y-.063])picnic.add(rod,brass,x,y,tip.z,r*1.42,.055,r*1.42);
  picnic.add(sphere,brass,x,tip.y+.04,tip.z,r*1.33,r*.96,r*1.33);
  colliders.push([x-r-.075,x+r+.075,z-r-.075,z+r+.075]);
  return tip;
 }
 function jewel(p,r,c,drop=.07){
  const h=p.y-drop;
  if(drop>.033)picnic.add(rod,iron,p.x,p.y-drop*.5,p.z,.008,drop,.008);
  lanterns.add(pearl,c,p.x,h,p.z,r,r*1.32,r);
  bulbs.push(p.x,h,p.z);
  if(r>.082){
   for(const side of [-1,1])picnic.add(rod,teal,p.x,h+r*1.22*side,p.z,r*.52,.036,r*.52);
   for(const side of [-1,0,1])picnic.add(rod,brass,p.x,h+side*r*.67,p.z,r*(side?.89:1.01),.008,r*(side?.89:1.01));
   picnic.add(rod,0xce4d31,p.x,h-r*1.77,p.z,.012,r*.87,.012);
  }
 }
 function strand(a,b,sag,spacing,style=0){
  let prev=a;
  const count=Math.max(3,Math.ceil(a.distanceTo(b)/spacing));
  for(let j=1;j<=count;j++){
   const f=j/count,p=a.clone().lerp(b,f);p.y-=4*f*(1-f)*sag;
   picnic.line(prev,p,.006,cable);prev=p;
   if(j===count)continue;
   if(style===1&&j%5===2)jewel(p,.099,0xff9760,.183);
   else if(style===2&&j%3===1){
    const n=3+(j%4);
    for(let k=0;k<n;k++){
     const u=p.clone();u.y-=k*.147;
     jewel(u,k===n-1?.043:.029,k%2?0xffd381:0xffefd9,.147);
    }
   }else jewel(p,j%3?.032:.051,j%3?0xffcc71:0xfff2d0,j%3?.028:.053);
  }
 }
 // A loose canopy over the long table, with a lower veil of lights
 // across the dark pine trunks. No cables cross below head height.
 const high=v(0,3.91,.084);
 for(const p of uprights)strand(p,high,.211,.34);
 jewel(high,.164,0xffad6f,.72);
 for(const side of [-1,1]){
  const a=mast(side*4.16,33.28,3.36),b=mast(side*4.16,40.18,3.63);
  strand(a,b,.42,.338,1);
  strand(a,uprights[side<0?0:1],.136,.27);
  strand(b,uprights[side<0?2:3],.11,.26);
  const shift=side<0?0:.34;
  let prev;
  for(const [i,z] of [5.05,8.49,11.93,15.37,18.63].entries()){
   const x=side*(7.22+.089*cos(z))+shift;
   const top=mast(x,z,3.12+.12*sin(i));
   if(prev)strand(prev,top,.245,.33,1);
   const hook=v(side*5.345+shift,top.y+.38,top.z-.18);
   if(i===0||i===4){
    if(!i)hook.set(side*3.12,2.13,-30.18);
    else hook.set(4.7*side,2.33,17.95-36.7);
   }
   strand(top,hook,.19,.358,1);
   jewel(top,.102,0xffbc72,.116);
   prev=top;
  }
  for(const z of [22.2,25.9,29.6]){const next=mast(side>0&&z===29.6?3.16:side*4.16,z,3.32);strand(prev,next,.25,.38,1);prev=next}
  strand(prev,a,.256,.32,1);
  for(const [i,z] of [6.57,10.13,13.64,17.21,19.74,22.43,25.05,27.38,30.68,33.7,36.8,39.2].entries()){
   const x=i<4?side*7.055+shift:i===4?side*4.39:side*3.81;
   const b=mast(x,z,.58,.051);
   lanterns.add(rod,0xffd681,x,b.y+.12,b.z,.078,.182,.078);
   picnic.add(rod,teal,x,b.y+.23,b.z,.119,.037,.119);
   picnic.add(sphere,brass,x,b.y+.262,b.z,.049,.027,.049);
   bulbs.push(x,b.y+.13,b.z);
  }
 }
 strand(toLocal(-4.16,40.18,3.6),toLocal(4.16,40.18,3.6),.318,.297,2);
 strand(toLocal(-4.16,33.28,3.3),toLocal(4.16,33.28,3.3),.46,.401,1);
 // Cross the apron with suspended strings, leaving the central approach open.
 // Side posts belong to the obstacle map for both walkers and cameras.
 function festive(points){
  let previous=null;
  for(const [x,z,h] of points){
   const tip=mast(x,z,h,.039);
   furniture.push([x-.08,x+.08,z-.08,z+.08]);
   if(previous)strand(previous,tip,.31,.322,1);
   jewel(tip,.068,0xffcf87,.13);
   previous=tip;
  }
 }
 const apronPosts=[10.4,13.75,17.51,20.24,27.83,31.25,35.1,38.57,41.12];
 const line=apronPosts.map(n=>n+14).map(x=>[x,ocean.gardenPaths.walks[3][2](x)[1]+1.05,2.37+.12*sin(x)]);
 festive(line.slice(0,4));festive(line.slice(4));
 festive([[-10.76,12.77,2.5],[-10.6,16.46,2.65],[-10.08,18.08,2.6]]);
 festive([[8.45,11.51,2.7],[8.48,14.81,2.78],[8.22,17.61,2.59]]);
 const glowGeo=new T.BufferGeometry();
 glowGeo.setAttribute('position',new T.Float32BufferAttribute(bulbs,3));
 const halo=new T.Points(glowGeo,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{dim:{value:0}},
  vertexShader:`void main(){
   vec4 pos=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*pos;
   gl_PointSize=clamp(395./max(.01,-pos.z),5.,134.);
  }`,
  fragmentShader:`uniform float dim;void main(){
   vec2 d=gl_PointCoord-.5;
   gl_FragColor=vec4(1.,.61,.21,dim*(.42*exp(-38.*dot(d,d))+.165*exp(-16.*dot(d,d))));
  }`
 }));
 clearing.add(halo);
 const lanternMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 lanterns.mesh(clearing,'林间灯笼',lanternMat,false);

 picnic.mesh(clearing,'林间长桌与灯架',picnicMat);
 // A pair of climbing roses and a carved maritime roundel on the previously
 // blank rear wall. Folded leaves and blossoms are batched in two meshes.
 const lattice=new Batch(),ivy=new Batch(),oldSeed=seed;
 seed=273619;
 const panel=(x,y,z,w,h,d,c)=>lattice.add(box,c,x,y,z,w,h,d);
 const wallZ=17.584;
 for(const x of [-4.87,-1.31,1.81,5.36])panel(x,3.36,wallZ,.114,2.61,.097,bark);
 for(const y of [2.16,4.6])panel(.25,y,wallZ,10.4,.133,.105,bark);
 // The crest repeats the low sun and rolling sea seen from the porch.
 const coin=(r,z,c)=>lattice.add(new T.CylinderGeometry(r,r,.052,48),c,.25,3.42,z,1,1,1,new T.Quaternion().setFromAxisAngle(v(1,0,0),PI*.5));
 coin(.923,17.583,teal);coin(.882,17.615,brass);coin(.846,17.638,0x23585e);
 const sunArc=new T.TorusGeometry(.347,.043,6,26,PI);
 lattice.add(sunArc,0xffbe59,.25,3.438,17.688);
 for(let i=0;i<7;i++){
  const a=i*PI/6,u=cos(a),w=sin(a);
  lattice.line(v(.25+.46*u,3.44+.46*w,17.683),v(.25+.61*u,3.44+.61*w,17.683),.021,brass);
 }
 for(let i=0;i<3;i++){
  const half=.65-.099*i;
  let last;
  for(let j=0;j<23;j++){
   const x=-half+(j/22)*half*2;
   const p=v(.25+x,3.314-.174*i+.052*sin(10*x+.67*i),17.696);
   if(last)lattice.line(last,p,.026,i===1?0x87c9bb:cream);
   last=p;
  }
 }
 const vineLeaf=new T.BufferGeometry();
 vineLeaf.setAttribute('position',new T.Float32BufferAttribute([0,-.6,0,-.363,.084,0,0,.544,-.12,.36,.078,0,0,.02,.239],3));
 vineLeaf.setIndex([0,4,1,1,4,2,2,4,3,3,4,0]);vineLeaf.computeVertexNormals();
 const blossom=new T.IcosahedronGeometry(1,0);
 const q=new T.Quaternion(),euler=new T.Euler();
 function twig(x,y,z,n,progress,petal){
  let a=v(x,y,z);
  for(let j=0;j<n;j++){
   const u=(j+1)/n,b=progress(u),size=(.123+.124*rand())*(1.14-.53*u);
   ivy.line(a,b,.012*(1-.65*u),0x625427);
   for(const side of [-1,1]){
    const tint=rgb(side===1?0x547f37:0x426e41,.67+rand()*.85);
    q.setFromEuler(euler.set(rand()*.71-.31,rand()*.82-.36,side*(.72+.79*rand())));
    ivy.add(vineLeaf,tint,b.x-side*.31*size,b.y+.15*size,b.z+.016,size,size,size,q);
   }
   if(rand()<.218){
    const shade=rgb(petal,.83+rand()*.52);
    for(let k=0;k<5;k++){
     const ang=tau*k/5;
     ivy.add(blossom,shade,b.x+.032*cos(ang),b.y+.032*sin(ang),b.z+.071,.036,.036,.024);
    }
    ivy.add(blossom,0xfac454,b.x,b.y,b.z+.088,.023,.022,.018);
   }
   a=b;
  }
 }
 for(const sx of [-1,1]){
  const anchor=.25+sx*3.34;
  for(let i=-4;i<=4;i++)panel(anchor+i*.337,3.357,17.605,.041,2.29,.042,0x805636);
  for(let j=0;j<7;j++)panel(anchor,2.298+.358*j,17.634,2.826,.041,.028,0x986440);
  for(let k=-4;k<=4;k++){
   const x=anchor+k*.294,shade=rand()<.55?0xef8192:0xffcc99;
   const reach=1.47+.78*rand();
   twig(x,2.153,17.67,18,u=>v(x+.143*sin(u*8+k),2.153+reach*u,17.686+.03*sin(k+u*12)),shade);
  }
  for(const offset of [-.88,.91]){
   const x=anchor+offset,z=17.975;
   for(const a of [0,tau/3,2*tau/3])lattice.line(v(x,4.83,17.79),v(x+.177*cos(a),3.84,z+.171*sin(a)),.009,0x573928);
   lattice.add(new T.CylinderGeometry(.19,.133,.244,14),0xa95c40,x,3.721,z);
   lattice.add(new T.CylinderGeometry(.199,.199,.045,14),0xe8a781,x,3.832,z);
   for(let i=0;i<9;i++){
    const a=tau*i/9,h=.22+.47*rand();
    twig(x,3.84,z,9,u=>{
     const r=.215*sin(u*2.46)+.112*u;
     return v(x+r*cos(a),3.844+.217*sin(u*PI)-h*u,z+r*sin(a));
    },i%2?cream:0xff8964);
   }
   furniture.push([x-.21,x+.21,z-.22,z+.17]);
  }
 }
 lattice.mesh(world,'后墙花架与海湾纹章',plaster,false);
 const vines=ivy.mesh(world,'垂吊花篮与蔷薇',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false);
 seed=oldSeed;
 // Flower beds follow a walking path up the meadow, their colours in loose, curved drifts.
 const wind={value:0},seconds={value:0},lampLevel={value:0},plants=[];
 function plantMaterial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
   shader.uniforms.headGlow=lampLevel;
   shader.fragmentShader='uniform float headGlow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=headGlow*diffuseColor.rgb*vec3(.18,.135,.09);\n#include <opaque_fragment>');
   shader.uniforms.headWind=wind;shader.uniforms.headTime=seconds;
   shader.vertexShader='uniform float headWind,headTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 garden=instanceMatrix[3].xz;
    float s=sin(.88*garden.x+garden.y*1.17+headTime*1.74)+.21*sin(5.7*garden.y-headTime*2.81);
    transformed.x+=.097*s*headWind*position.y*position.y;
   `);
  };
  return mat;
 }
 const fieldMaterial=plantMaterial();
 function instance(name,geom,items,far=null){
  const mesh=new T.InstancedMesh(geom,fieldMaterial,items.length);mesh.name=name;
  for(let i=0;i<items.length;i++){
   const [x,y,z,w,h,d,yaw,c]=items[i];
   shape.position.set(x,y,z);shape.scale.set(w,h,d);
   shape.rotation.set(0,yaw,0);shape.updateMatrix();
   mesh.setMatrixAt(i,shape.matrix);mesh.setColorAt(i,c);
  }
  mesh.receiveShadow=true;mesh.computeBoundingSphere();world.add(mesh);
  plants.push({mesh,size:items.length,geom,far});
 }
 function ribbons(){
  const pos=[],col=[],idx=[];
  function add(l,r,c,initial=false){
   const n=pos.length/3;pos.push(l.x,l.y,l.z,r.x,r.y,r.z);
   col.push(c.r,c.g,c.b,c.r,c.g,c.b);
   if(!initial)idx.push(n-2,n,n-1,n,n+1,n-1);
  }
  function geometry(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
   g.setIndex(idx);g.computeVertexNormals();return g;
  }
  return {add,geometry};
 }
 function petal(a,s,x,y,w){
  const b=polar(a,x*s,y),c=polar(a+PI/2,w,0);return [b.clone().sub(c),b.clone().add(c)];
 }
 const bud=ribbons(),leaf=ribbons();
 // Three strips per tepal curve around the cup. Alternate inner and outer
 // whorls so tiny gaps let sunlight into the bowl without revealing the stem.
 for(let j=0;j<6;j++){
  const a=j*tau/6,s=j%2?.83:1,delta=.009*cos(4.34*j)+(j%2?.009:0);
  const profile=[
   [.008,.455,.64,0x984638,.83],[.046,.482,.753,0xffad83,.92],
   [.063,.526,.726,0xffded1,1.13],[.061,.579,.688,0xffefe7,1.20],
   [.061,.607+delta,.508,0xfff2ed,1.31],[.067,.624+delta,.174,0xfffafa,1.45]
  ];
  for(let part=0;part<3;part++)for(let k=0;k<profile.length;k++){
   const [rad,h,w,col,light]=profile[k],t=k/(profile.length-1);
   const point=u=>polar(a+w*u+.095*sin(2*t+j),rad*s*(1-.054*u*u),h-.009*t*u*u);
   bud.add(point(2*part/3-1),point(2*(part+1)/3-1),rgb(col,light*(part===1?1:.93)),!k);
  }
 }
 for(let j=0;j<4;j++){
  const a=j*tau/4,s=j===0?.72:1,h=j*.032;
  for(const side of [-1,1]){
   const curve=(x,y,w,c,first=false)=>{
    const vein=polar(a,x*s,y),rim=polar(a,x*s*.86,y+.052*w).add(polar(a+PI/2,w*side,0));
    leaf.add(...(side<0?[rim,vein]:[vein,rim]),rgb(c,side<0?.88:1),first);
   };
   curve(.01,-.028,.013,0x1d4728,true);
   curve(.058,.163+h,.044,0x427439);
   curve(.089,.26+h,.036,0x639746);
   curve(.132,.304+h,.021,0x93b85c);
   curve(.178,.31+h,.001,0xb9ce6b);
  }
 }
 for(const a of [0,PI/2]){
  leaf.add(...petal(a,1,0,0,.008),rgb(0x284120),true);
  leaf.add(...petal(a,1,0,.49,.006),rgb(0xb8cd5f));
 }
 const blooms=[],greens=[],grass=[];
 const paints=[0xfa5339,0xf99356,0xffdd66,0xfff4d3,0xf67c96,0xda365c,0xffc5aa,0xffe578,0xff7842];
 for(let i=0;i<77;i++){
  const x=-7.96-i*.291;
  const p=3.1+1.25*sin((x+8)*.32);
  const path=p+(-3-p)*ease((-x-23)/14);
  for(let j=0;j<49;j++){
   const z=-3.13+j*.303+.21*sin(.63*x+j*.28)+rand()*.154;
   // Widen the strip to the shoreline, then break it up at the timber posts.
   const low=-1.44+.44*sin(x*.75)-1.42*ease((-x-17)/9);
   const high=10.73+.58*cos(.72*x)-3.95*ease((-x-20)/10);
   const reach=ease((-x-22.3)/7.3);
   const drift=.46*cos(.91*x+.33*z)+.19*sin(2.14*z-.52*x);
   if(!ocean.gardenPaths.offPath(x,z)||abs(z-path)<.98+.45*reach||z<low+rand()*.27||z>high-rand()*.3||
      i<3+2.2*sin(.71*z)+rand()||i>73+3.2*sin(.85*z)+rand()||
      rand()<.058+reach*reach*.13||reach>.2&&drift+.62<.85*reach)continue;
   const f=x+.176*(rand()-.5),y=ocean.ground(f,z)-.028,h=.75+rand()*.4+.16*drift;
   const band=(j+3.6*sin(i*.111)+1.75*sin(z*1.01+.19*i)+.28*rand())*.24+5;
   const k=Math.floor(band)+(rand()<.075?1:0),c=paints[k%paints.length];
   const o=[f,y,z,h,h,h,rand()*tau];
   greens.push([...o,rgb(0xf5fff2,.75+.41*rand())]);
   blooms.push([...o,rgb(c,.93+.43*rand())]);
  }
 }
 // Prefix-balanced permutation allows low power mode to thin a field uniformly.
 for(let i=greens.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));
  for(const arr of [greens,blooms])[arr[i],arr[j]]=[arr[j],arr[i]];
 }
 // Use the same plant positions for both distances. At half a pixel a stem
 // needs a silhouette, not the inner faces of six petals.
 const farBud=ribbons(),farLeaf=ribbons();
 for(let j=0;j<3;j++){
  const a=j*tau/3;
  farBud.add(...petal(a,1,0,.456,.018),rgb(0xe6987d),true);
  farBud.add(...petal(a,1,0,.501,.057),rgb(0xffe5d3));
  farBud.add(...petal(a,1,0,.62,.05),rgb(0xfff6ec,1.39));
  farLeaf.add(...petal(a,1,0,-.045,.036),rgb(0x264620),true);
  farLeaf.add(...petal(a,1,.13,.335,.043),rgb(0x74983d));
  farLeaf.add(...petal(a,1,0,-.045,.011),rgb(0x36562b),true);
  farLeaf.add(...petal(a,1,0,.49,.009),rgb(0x9cba49));
 }
 const nearLeaf=leaf.geometry(),nearBloom=bud.geometry(),simpleLeaf=farLeaf.geometry(),simpleBloom=farBud.geometry();
 for(let part=0;part<3;part++){
  const within=row=>Math.min(2,Math.floor((-row[0]-7.8)/7.5))===part;
  instance('Tulips · folded leaves',nearLeaf,greens.filter(within),simpleLeaf);
  instance('Tulips · six cupped petals',nearBloom,blooms.filter(within),simpleBloom);
 }
 // Follow the same distance field used for the limestone ribbons.
 // Irregular sweeps of single cultivars bend into the grade at the two houses.
 const gardenSeed=seed;seed=831055;
 const beds=new Map(),cultivars=[0xf72f4e,0xff8c79,0xffd165,0xfff5d8,0xffb9cc,0xe84979,0xc2366d,0xff6536];
 for(let j=0;j<134;j++)for(let i=0;i<224;i++){
  const x=-14.17+.315*(i+.5*(j%2))+.15*(rand()-.5);
  const z=1.33+.308*j+.15*(rand()-.5);
  if(!ocean.gardenPaths.offPath(x,z))continue;
  if(x< -8&&z<10.74+.65*cos(.72*x)||x< -13.54+.76*sin(.63*z))continue;
  if(x> -5.25&&x<5.75&&z>6.28&&z<17.95||x> -2.55&&x<1.31&&z<6.7)continue;
  if(z<1.92+.47*cos(1.22*x)||x>6.84&&z<6.57+.14*cos(x*.7))continue;
  if(abs(x-49)<1.38&&z<11.6)continue;
  if(z>=21.72&&z<38.82&&x>25.45||z>6.32&&z<=21.72&&abs(x-38)<2.05)continue;
  if(x>2.2&&x<10.3&&z>28.2&&z<39.5||abs(x)<4.4&&z>=32.23&&z<=40.53||abs(x)<1.35&&z>17.52&&z<33)continue;
  if(abs(abs(x)-6.31)<.83&&z<19.1||z<4.11&&abs(x)<5.77)continue;
  const drift=.45*sin(x*.74+z*.42)+.36*cos(z*1.14-x*.18);
  const band=.42*z+.27*x+.61*sin(.62*x+.36*z)+.34*cos(.76*z-.32*x);
  const f=(Math.floor(band+.153*rand())+(rand()<.048?1:0)+32)%cultivars.length;
  const edge=z>40.9?.78:1;
  const h=edge*(.88+.31*rand()+.18*drift),a=rand()*tau;
  if(rand()<.041+max(0,drift)*.052)continue;
  const y=ocean.ground(x,z)-.04,wide=h*1.31,pose=[x,y,z,wide,h,wide,a];
  const id=Math.floor(x/9)+':'+Math.floor(z/9);
  if(!beds.has(id))beds.set(id,{leaves:[],petals:[]});
  const bed=beds.get(id);
  bed.leaves.push([...pose,rgb(0xe0ffee,.76+.51*rand())]);
  bed.petals.push([...pose,rgb(cultivars[f],.98+.47*rand())]);
 }
 for(const {leaves,petals} of beds.values()){
  for(let i=leaves.length-1;i>0;i--){
   const j=Math.floor(rand()*(i+1));
   for(const rows of [leaves,petals])[rows[i],rows[j]]=[rows[j],rows[i]];
  }
  instance('花径 · 青叶',nearLeaf,leaves,simpleLeaf);
  instance('花径 · 郁金香',nearBloom,petals,simpleBloom);
 }

 // Hover over the actual flower heads. Keep a local seed so the rest of
 // the garden remains unchanged when the sampling density changes.
 const motes=[],phases=[];
 seed=9321;
 function scatter(rows){
  for(let i=0;i<rows.length;i+=9){
   const [x,y,z,,h]=rows[i];
   motes.push(x,y+.64*h+.06+rand()*.53,z);
   phases.push(tau*rand(),.63+.73*rand(),rand());
  }
 }
 scatter(blooms);
 for(const {petals} of beds.values())scatter(petals);
 const swarm=new T.BufferGeometry();
 swarm.setAttribute('position',new T.Float32BufferAttribute(motes,3));
 swarm.setAttribute('phase',new T.Float32BufferAttribute(phases,3));
 const fireflies=new T.Points(swarm,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{seconds,night:lampLevel},
  vertexShader:`
   uniform float seconds,night;
   attribute vec3 phase;
   varying float glow;
   varying vec3 tint;
   void main(){
    float u=seconds*phase.y+phase.x;
    vec3 p=position+vec3(.29*sin(u),.092*sin(1.43*u)+.064*cos(.69*u),.22*cos(.87*u+phase.z));
    vec4 view=modelViewMatrix*vec4(p,1.);
    float d=max(.1,-view.z);
    gl_Position=projectionMatrix*view;
    float pulse=.5+.5*cos(1.91*u+.47*sin(.47*u));
    glow=night*(.135+.865*pulse*pulse)*(1.-smoothstep(12.,34.,d))*smoothstep(.24,1.,d);
    tint=mix(vec3(.58,1.,.29),vec3(1.,.78,.27),phase.z);
    gl_PointSize=clamp(109./d,7.,50.);
   }
  `,
  fragmentShader:`
   varying float glow;varying vec3 tint;
   void main(){
    vec2 uv=gl_PointCoord-.5;
    float r=dot(uv,uv);
    float core=exp(-389.*r);
    gl_FragColor=vec4(mix(tint,vec3(1.,1.,.79),core),glow*(1.3*core+.37*exp(-30.*r)));
   }
  `
 }));
 fireflies.name='花间流萤';fireflies.visible=false;world.add(fireflies);
 seed=gardenSeed;
 const blade=ribbons();
 for(let i=0;i<6;i++){
  const a=i*2.4,h=rand()*.26+.13;
  blade.add(...petal(a,1,.052,-.06,.023),rgb(0x30441b),true);
  blade.add(...petal(a,1,.14,h*.82,.011),rgb(0x90ae45));
  blade.add(...petal(a,1,.205,h,.001),rgb(0xf8d269));
 }
 for(let i=0;i<5300;i++){
  const x=-7.82-rand()*47,z=-12.1+rand()*25.7;
  const y=ocean.ground(x,z),p=3.1+1.25*sin((x+8)*.32);
  const a=max(0,min(1,(-x-23)/14)),trail=p+(-3-p)*a*a*(3-2*a);
  if(abs(x+32)<3.36&&z>7.8||abs(x+32)<.92&&z>-.2)continue;
  if(y<1.02||abs(z-trail)<.81||hypot(x-x0,z-z0)<4.26||z<-.22+.21*(x+10))continue;
  const h=(.54+rand()*(x<-26?1.07:.45))*(.84+.18*cos(.62*x-z));
  grass.push([x,y,z,h,h,h,rand()*tau,rgb(0xf7ffeb,.68+rand()*.46)]);
 }
 // Small patches of native grass and daisies continue across the windy
 // face of the hill past the cultivated beds. Keep an open walking lane.
 const stems=[],petals=[];
 for(let i=0;i<530;i++){
  const cx=-11-rand()*53,cz=10+rand()*28;
  if(cx> -25&&cz<15)continue;
  const tone=rand()<.74?0xfffbde:0xffb432;
  const clump=.4+rand()*1.86;
  for(let j=0;j<13;j++){
   const a=j*2.4+rand()*.35,r=clump*rand(),x=cx+cos(a)*r,z=cz+sin(a)*r;
   const h=.61+rand()*.88,y=ocean.ground(x,z);
   if(abs(x+50)<21.5&&z>19||abs(x+32+18*ease((z-5)/19))<1.85||abs(x+32)<3.21&&z>8.57&&z<21.5)continue;
   if(j<3&&rand()<.67){
    const item=[x,y-.022,z,h,h,h,a];
    stems.push([...item,rgb(0xa6ca68,.78+rand()*.43)]);
    petals.push([...item,rgb(tone,1.29)]);
   }
   if(j<8)grass.push([x,y,z,h,h,h,a,rgb(0xbddf90,.68+rand()*.46)]);
  }
 }
 for(let i=grass.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));
  [grass[i],grass[j]]=[grass[j],grass[i]];
 }
 const nearGrass=blade.geometry(),farGrass=nearGrass.clone();
 farGrass.setDrawRange(0,24);
 for(const west of [true,false])instance('South-facing meadow',nearGrass,grass.filter(row=>(row[0]< -32)===west),farGrass);
 const umbels=ribbons(),reed=ribbons();
 for(let i=0;i<6;i++){
  const a=i*2.4;
  umbels.add(...petal(a,1,.006,.353,.009),rgb(0xffb338),true);
  umbels.add(...petal(a,1,.047,.372,.021),rgb(0xffffff));
 }
 for(const a of [0,PI/2]){
  reed.add(...petal(a,1,0,-.028,.005),rgb(0x30441b),true);
  reed.add(...petal(a,1,0,.355,.004),rgb(0x90ae45));
 }
 instance('Hill daisies · stems',reed.geometry(),stems);
 instance('Hill daisies · petals',umbels.geometry(),petals);
 // Thin white timber posts, brass caps and linen rope lead to the entrance.
 const markers=new Batch();
 for(const side of [-1,1]){
  let previous;
  for(let i=0;i<=13;i++){
   const x=-24.22-i*.943,p=3.1+1.25*sin((x+8)*.32),a=max(0,min(1,(-x-23)/14));
   const z=p+(-3-p)*a*a*(3-2*a)+side*1.16,y=ocean.ground(x,z);
   // Two breaks in each guide rope let walkers step into the flower beds.
   if(i===4||i===9){previous=null;continue}
   const post=v(x,y+.56,z);
   markers.add(box,cream,x,y+.246,z,.097,.831,.097,.32);
   markers.add(box,teal,x,y+.594,z,.10,.142,.10,.32);
   markers.add(box,brass,x,y+.68,z,.123,.048,.123,.32);
   if(previous){
    const mid=previous.clone().lerp(post,.5);mid.y-=.074;
    markers.line(mid,previous,.018,0xc89158);markers.line(mid,post,.018,0xc89158);
    for(let q=0;q<3;q++){
     const u=previous.clone().lerp(post,q/3),w=previous.clone().lerp(post,(q+1)/3);
     furniture.push([min(u.x,w.x)-.177,max(u.x,w.x)+.177,min(u.z,w.z)-.177,max(u.z,w.z)+.177]);
    }
   }
   previous=post;
  }
 }
 markers.mesh(world,'Rope guide on the ridge');
 const update=(t,env,player,roomNow=Date.now())=>{
  seconds.value=t;wind.value=env.wind||.5;
  const dark=max(0,min(1,(env.night-.055)/.75));
  glass.emissiveIntensity=dark*2.12;
  lampLevel.value=dark;fireflies.visible=dark>.035;
  lanternMat.color.setRGB(.91+dark*1.96,.92+dark*.27,.90-dark*.44);
  halo.visible=dark>.02&&!env.low;halo.material.uniforms.dim.value=dark;
  picnicMat.emissiveIntensity=dark*.211;
  vines.visible=hypot(player.x,player.z-18)<(env.low?15:23);
  windowMaterial.color.setRGB(.64+2.58*dark,.72+1.11*dark,.78-.33*dark);
  beacon.visible=dark>.025;beacon.rotation.y=(roomNow%17500)*tau/17500;
  beam.material.uniforms.brightness.value=dark*(.74+.62*env.fog);
  for(const {mesh,size,geom,far} of plants){
   if(far){
    const p=mesh.boundingSphere.center;
    const d=hypot(player.x-p.x,player.z-p.z);
    mesh.visible=d<(env.low?36:51);
    mesh.geometry=d>(env.low?7:11)+(mesh.geometry===geom?1:0)?far:geom;
   }
   mesh.count=env.low?Math.ceil(size*.63):size;
  }
 };
 return {atelier:{Batch,v,box,rod,sphere,rgb},update,pass,height,zone,colliders,base,top,garden,grove,benches,furniture,waypoints,center:{x:x0,z:z0}};
}
