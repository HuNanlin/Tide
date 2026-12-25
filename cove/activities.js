// One activity rig per participant. All animations use seconds, not frame counts.
export function activities(T,scene,ocean,pier,path){
 const V=T.Vector3,PI=Math.PI,{sin,cos}=Math,smooth=T.MathUtils.smoothstep;
 const clamp=x=>Math.max(0,Math.min(1,x)),actors=new Map();
 const durations={stone:1.24,castle:3.43,lantern:2.42,cast:1.89,reel:2.45,observe:6.4,brew:3.2,drink:2.8,light:2.1};
 const basic=(color,opacity=1)=>new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false});
 const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o;
 };
 const ball=new T.SphereGeometry(1,13,9),clay=new T.MeshStandardMaterial({color:0xd2a76f});
 const wood=new T.MeshStandardMaterial({color:0xc98648}),iron=new T.MeshStandardMaterial({color:0x273c44,metalness:.38}),gold=new T.MeshStandardMaterial({color:0xe9aa52,metalness:.34});
 const hi=new T.MeshStandardMaterial({color:0xf17c39}),white=new T.MeshStandardMaterial({color:0xf3e9db});
 const lineMat=basic(0xfff4dc,.84),up=new V(0,1,0);
 const linkDirection=new V();
 function link(o,a,b){
  const d=linkDirection.subVectors(b,a);
  o.scale.y=d.length();o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(up,d.normalize());
 }
 // Marker drapes over curved wet sand. Route beads mark only the planned bends.
 const mark=new T.Group();mark.name='Walk destination';scene.add(mark);mark.visible=false;
 const rings=[[.238,.288,0xffffed],[.305,.338,0x12afac],[.001,.054,0xffffef],[.338,.359,0xddffef]].map(([i,o,c])=>{
  const geo=new T.RingGeometry(i,o,64);geo.rotateX(-PI/2);
  const m=mesh(mark,geo,basic(c));m.material.toneMapped=false;m.renderOrder=10;
  m.userData.original=geo.attributes.position.array.slice();
  const echo=mesh(mark,geo,basic(c));echo.renderOrder=11;
  echo.material.toneMapped=false;echo.material.depthFunc=T.GreaterDepth;
  m.userData.behind=echo;
  return m;
 });
 const dots=new T.InstancedMesh(ball,basic(0xfff5d9,.73),36);dots.name='Route lights';dots.frustumCulled=false;dots.visible=false;scene.add(dots);
 // Keep the route distance legible even when the destination is behind the backpack.
 const card=document.createElement('canvas');card.width=192;card.height=108;
 const pen=card.getContext('2d'),stamp=new T.CanvasTexture(card);stamp.colorSpace=T.SRGBColorSpace;
 stamp.minFilter=T.LinearFilter;stamp.generateMipmaps=false;
 const tag=mesh(mark,new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  uniforms:{imageMap:{value:stamp},fade:{value:1}},depthTest:false,depthWrite:false,transparent:true,
  vertexShader:`varying vec2 vUv;
   void main(){
    vec4 head=modelViewMatrix*vec4(0.,0.,0.,1.);
    head.xy+=vec2(1.778*position.x,position.y+.5)*(-head.z)*.087/projectionMatrix[1][1];
    vUv=uv;gl_Position=projectionMatrix*head;
   }`,
  fragmentShader:`uniform sampler2D imageMap;uniform float fade;varying vec2 vUv;
   void main(){
    gl_FragColor=texture2D(imageMap,vUv);
    gl_FragColor.a*=fade;
    #include <colorspace_fragment>
   }`
 }));
 tag.name='Distance to destination';tag.renderOrder=19;
 let lastDistance='';
 function meter(metres){
  const value=metres.toFixed(metres>=10?0:1)+' m';
  if(lastDistance===value)return;
  lastDistance=value;
  pen.clearRect(0,0,192,108);pen.beginPath();
  pen.arc(43,39,33,PI/2,PI*1.5);pen.arc(149,39,33,PI*1.5,PI*2.5);
  pen.lineTo(111,72);pen.lineTo(96,96);pen.lineTo(81,72);pen.closePath();
  pen.fillStyle='rgba(11,59,62,.89)';pen.fill();
  pen.lineWidth=3;pen.strokeStyle='#bcfff0';pen.stroke();
  pen.font='bold 39px Arial';pen.fillStyle='#fffbed';pen.textAlign='center';pen.textBaseline='middle';
  pen.fillText(value,96,41,149);stamp.needsUpdate=true;
 }
 const point=new T.Object3D();
 let dest=null,arrived=-1;
 function goal(route,t){
  const end=route[route.length-1];dest=end&&{x:end.x,z:end.z,at:t};arrived=-1;
  dots.visible=false;mark.visible=!!dest;
 }
 function guide(route,player,t){
  if(!dest)return;
  if(!route.length&&arrived<0)arrived=t;
  const fade=arrived<0?1:1-smooth(t-arrived,0,.36);
  if(fade<=0){goal([],t);return}
  const {x,z}=dest,age=t-dest.at,travel=(age*1.04)%1;
  const radius=(1+.33*Math.exp(-age*8)+.036*sin(5*age))*Math.min(1.55,1+Math.hypot(player.x-x,player.z-z)*.023);
  const floor=(x,z)=>path.pier(x,z)?path.surface(x,z):Math.max(path.surface(x,z),ocean.waterAt(x,z,t)?ocean.waterHeight(x,z,t): -5);
  mark.position.set(x,floor(x,z)+.03,z);
  rings.forEach((m,j)=>{
   const attr=m.geometry.attributes.position,a=m.userData.original,r=radius*(j===3?1+.68*travel:1);
   for(let k=0;k<attr.count;k++){
    const u=a[k*3]*r,w=a[k*3+2]*r;
    attr.setXYZ(k,u,T.MathUtils.clamp(floor(x+u,z+w)-mark.position.y+.035,-.14,.14),w);
   }
   attr.needsUpdate=true;m.material.opacity=fade*(j===3?.78*(1-travel):.94);
   m.userData.behind.material.opacity=m.material.opacity*.47;
  });
  let count=0,metres=0,from=player;
  for(const p of route){
   const d=Math.hypot(p.x-from.x,p.z-from.z);metres+=d;
   for(let i=.56;i<d-.44&&count<36;i+=.73){
    const q=i/d,x=from.x+(p.x-from.x)*q,z=from.z+(p.z-from.z)*q;
    point.position.set(x,floor(x,z)+.037,z);
    point.scale.set(.039,.016,.039);point.updateMatrix();dots.setMatrixAt(count++,point.matrix);
   }
   from=p;
  }
  tag.visible=metres>.35;
  if(tag.visible){
   tag.position.y=.12*radius+.025*sin(age*4.2);
   tag.material.uniforms.fade.value=smooth(metres,.35,.84);
   meter(metres);
  }
  dots.count=count;dots.instanceMatrix.needsUpdate=true;dots.visible=count>0;
 }
 // Ballistic spray and short-lived foam rings are pooled for all players.
 const particles=new T.InstancedMesh(ball,basic(0xffffff,.87),240),puffs=[];
 particles.frustumCulled=false;particles.name='Splash and sand grains';particles.count=0;scene.add(particles);
 const foam=Array.from({length:10},()=>{
  const circle=mesh(scene,new T.RingGeometry(.90,1,48),basic(0xecffff));
  circle.visible=false;circle.rotation.x=-PI/2;return circle;
 });
 let nextRing=0;
 function spray(x,y,z,t,power=1,sand=false){
  if(!sand){
   ocean.ripple(x,z,t);
   const o=foam[nextRing++%foam.length];o.visible=true;o.position.set(x,y,z);o.userData={t,power};
  }
  for(let i=0;i<19;i++){
   const a=i*2.4+Math.random(),v=(.25+Math.random())*power;
   puffs.push({x,y,z,t,vx:v*cos(a),vz:v*sin(a),vy:(.55+Math.random()*1.9)*power,r:(.008+Math.random()*.018)*power,sand});
  }
  if(puffs.length>240)puffs.splice(0,puffs.length-240);
 }
 const pearl=new T.Color(0xe4ffff),sandHue=new T.Color(0xe8b772);
 function tick(t){
  let count=0;
  for(let i=puffs.length-1;i>=0;i--){
   const p=puffs[i],u=t-p.t,h=u*(p.vy-4.905*u);
   if(h<-.01){puffs.splice(i,1);continue}
   point.position.set(p.x+p.vx*u,p.y+h,p.z+p.vz*u);point.scale.set(p.r,1.56*p.r,p.r);
   point.updateMatrix();particles.setMatrixAt(count,point.matrix);particles.setColorAt(count++,p.sand?sandHue:pearl);
  }
  particles.visible=count>0;particles.count=count;if(count){
   particles.instanceMatrix.needsUpdate=true;
   if(particles.instanceColor)particles.instanceColor.needsUpdate=true;
  }
  for(const o of foam)if(o.visible){
   const age=t-o.userData.t;o.visible=age<.85;
   o.scale.setScalar(.048+age*o.userData.power*.95);o.material.opacity=.72*(1-smooth(age,0,.85));
   o.position.y=ocean.waterHeight(o.position.x,o.position.z,t)+.019;
  }
  for(const g of actors.values())if(g.flight){
   const f=g.flight,u=t-f.t;
   const times=[0,f.first,f.first+.445,f.first+.773,f.first+1.006];
   while(f.hits<4&&u>=times[f.hits+1]){
    const step=f.hits++,x=f.x+f.dx*f.offset[step],z=f.z+f.dz*f.offset[step];
    spray(x,ocean.waterHeight(x,z,t),z,t,1.04-.14*step);
   }
   const i=f.hits;
   if(i===4){g.flight=null;g.stone.visible=false;continue}
   const q=clamp((u-times[i])/(times[i+1]-times[i]));
   const endX=f.x+f.dx*f.offset[i],endZ=f.z+f.dz*f.offset[i];
   const startX=i?f.x+f.dx*f.offset[i-1]:f.a.x,startZ=i?f.z+f.dz*f.offset[i-1]:f.a.z;
   const x=startX+(endX-startX)*q,z=startZ+(endZ-startZ)*q;
   const y=ocean.waterHeight(x,z,t);
   g.stone.position.set(x,y+(i?0:(f.a.y-y)*(1-q))+4.905*(times[i+1]-times[i])**2*q*(1-q)+.023,z);
   g.stone.rotation.set(.24*sin(16*u),u*32,.1*cos(19*u));
  }
 }
 function fishing(g){
  const rig=g.rig=new T.Group();scene.add(rig);rig.name='Fly rod and line';
  // Each player reuses a short chain and the same line samples every frame.
  g.joints=Array.from({length:11},()=>new V());
  g.axis=new V();g.butt=new V();g.splash=new V();g.linePoint=new V();
  g.segments=Array.from({length:10},(_,j)=>mesh(rig,new T.CylinderGeometry(.014-j*.001,.015-j*.001,1,7),j%3?iron:gold));
  g.handle=mesh(rig,new T.CylinderGeometry(.025,.03,1,12),wood);
  g.spool=mesh(rig,new T.CylinderGeometry(.065,.065,.055,16),gold);g.spool.rotation.z=PI/2;
  const bob=g.bob=new T.Group();rig.add(bob);
  mesh(bob,ball,white).scale.set(.066,.076,.066);
  mesh(bob,ball,hi,0,.075,0).scale.set(.059,.059,.059);
  mesh(bob,new T.CylinderGeometry(.009,.012,.154,8),iron,0,.17,0);
  const line=g.line=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:22},()=>new V())),lineMat);
  line.frustumCulled=false;rig.add(line);
  const fish=g.catch=new T.Group();rig.add(fish);
  mesh(fish,ball,new T.MeshStandardMaterial({color:0x9dbfc4,metalness:.38,roughness:.26})).scale.set(.092,.055,.184);
  mesh(fish,new T.ConeGeometry(.095,.12,4),hi,0,0,.193).rotation.x=-PI*.5;
  for(const s of [-1,1])mesh(fish,ball,iron,s*.058,.022,-.112).scale.setScalar(.018);
 }
 function rod(g,m,hand,t){
  if(!g.rig)fishing(g);
  g.rig.visible=true;
  const u=m.progress,cast=m.action==='cast',reel=m.action==='reel',wait=!cast&&!reel;
  const waved=wait&&m.bite?.14*sin(17*t):.021*sin(3.6*t);
  const elevation=cast?.54+1.23*smooth(u,0,.36)-1.59*smooth(u,.36,.62)+.26*smooth(u,.62,1):.44+waved+(reel?.78*sin(PI*u):0);
  const unit=g.axis.set(sin(m.yaw)*cos(elevation),sin(elevation),-cos(m.yaw)*cos(elevation));
  const a=g.butt.copy(hand).addScaledVector(unit,-.22),b=g.joints[0].copy(hand).addScaledVector(unit,.24);
  link(g.handle,a,b);g.spool.position.copy(hand).addScaledVector(unit,.12);g.spool.position.y-=.049;
  const bend=.134+(cast?.31*sin(u*PI*3):reel?.32*sin(PI*u):waved);
  let tip=b;
  for(let j=0;j<10;j++){
   const v=(j+1)/10,end=g.joints[j+1].copy(b).addScaledVector(unit,v*2.19);
   end.y-=bend*v*v;link(g.segments[j],tip,end);tip=end;
  }
  const x=m.x+.18*sin(.73*t),z=m.z+.14*cos(.66*t);
  const splash=g.splash.set(x,ocean.waterHeight(x,z,t)+.042+waved,z);
  const amt=cast?smooth(u,.54,.96):reel?1-smooth(u,.05,.74):1;
  g.bob.position.copy(tip).addScaledVector(up,-.42).lerp(splash,amt);
  g.bob.position.y+=(cast?1.23:.36)*4*amt*(1-amt);
  g.bob.rotation.set(.14*sin(t*3),0,.22*cos(t*4));
  if(cast&&u>.94&&!g.hit){g.hit=true;spray(x,splash.y,z,t,.63)}
  const attr=g.line.geometry.attributes.position;
  for(let j=0;j<attr.count;j++){
   const v=j/(attr.count-1),p=g.linePoint.copy(tip).lerp(g.bob.position,v);
   p.y+=.21*v-(reel?.19:.66)*4*v*(1-v)*amt;attr.setXYZ(j,p.x,p.y,p.z);
  }
  attr.needsUpdate=true;
  g.catch.visible=!!(reel&&m.caught&&u>.09&&u<.96);
  if(g.catch.visible){
   const q=smooth(u,.51,.96);g.catch.position.copy(g.bob.position).lerp(splash,q);
   g.catch.position.y+=.04+.44*sin(q*PI);g.catch.rotation.set(-.3+.35*sin(30*t),m.yaw+PI*.44,.31*sin(26*t));
   if(u>.91&&!g.hit){g.hit=true;spray(x,splash.y,z,t,1)}
  }
 }
 function gesture(key,avatar,m,player,t,local){
  const a=m?.action||'';
  if(!a&&!actors.has(key))return;
  let g=actors.get(key);if(!g){g={paw:new V()};actors.set(key,g)}
  if(g.action!==a||g.nonce!==m?.nonce){
   if(g.lamp?.held){g.lamp.held=false;g.lamp.t=t-300;g.lamp.o.visible=false}
   if(g.stone&&!g.flight)g.stone.visible=false;
   if(g.rig)g.rig.visible=false;
   if(g.spade)g.spade.visible=false;
   if(g.lens)g.lens.visible=false;
   Object.assign(g,{action:a,nonce:m?.nonce,lamp:null,release:null,hit:false,digs:-1});
  }
  if(!a){
   if(g.fort&&g.done&&t-g.done>190)g.fort.fort.visible=false;
   return
  }
  if(a==='brew'||a==='drink'||a==='light')return;
  const u=m.progress,h=avatar.hand(g.paw,1);
  if(a==='stone'){
   if(!g.stone){
    g.stone=mesh(scene,new T.IcosahedronGeometry(.083,2),iron);
    g.stone.scale.set(1,.46,.83);g.stone.name='Skipping stone';
   }
   g.stone.visible=true;
   if(u<.53){g.stone.position.copy(h);g.flight=null}
   else if(!g.release){
    g.release=h.clone();
    const d=Math.max(.01,Math.hypot(m.x-h.x,m.z-h.z));
    g.flight={a:g.release,t,x:m.x,z:m.z,hits:0,dx:(m.x-h.x)/d,dz:(m.z-h.z)/d,first:Math.min(.89,.35+d*.039),offset:[0,2.35,4.03,5.12]};
   }
  }else if(a==='lantern'){
   if(!g.lamp)g.lamp=pier.lantern(m.x,m.z,t,true);
   const l=g.lamp;
   if(l.held){
    const q=smooth(u,.28,.68);
    const source=h.clone().lerp(avatar.hand(new V(),-1),.48);source.y-=.086;
    l.o.position.copy(source).lerp(new V(m.x,ocean.waterHeight(m.x,m.z,t)+.026,m.z),q);
    l.o.position.y+=.094*sin(q*PI);l.o.rotation.set(.08*cos(5*t),m.x+.12*t,.05*sin(4*t));
    if(u>=.68){l.held=false;l.t=t;spray(m.x,l.o.position.y,m.z,t,.37)}
   }
  }else if(a==='castle'){
   if(!g.spade){
    const sp=g.spade=new T.Group();scene.add(sp);
    mesh(sp,new T.CylinderGeometry(.018,.018,.37,9),wood,0,-.1,0);
    mesh(sp,new T.BoxGeometry(.126,.162,.038),hi,0,-.32,0);
    mesh(sp,new T.TorusGeometry(.046,.013,6,12),hi,0,.099,0);
   }
   g.spade.visible=true;g.spade.position.copy(h);
   const beat=(u-.12)*4.87,pat=sin(PI*beat)**2;
   g.spade.rotation.set(.47+.61*pat,-m.yaw,.15*cos(beat*PI),'YXZ');
   const dig=Math.floor(beat);
   if(dig>g.digs&&u<.87){
    g.digs=dig;const x=m.x+.39*cos(dig*2.4),z=m.z+.33*sin(dig*2.4);
    spray(x,ocean.ground(x,z)+.12+.31*u,z,t,.9,true);
   }
   if(!local){if(!g.fort)g.fort=pier.sandFort();g.fort.update(m.x,m.z,clamp(u*1.12),1,t);g.done=t}
  }else if(a==='observe'){
   if(!g.lens){
    g.lens=new T.Group();scene.add(g.lens);
    for(const s of [-1,1]){
     mesh(g.lens,new T.CylinderGeometry(.053,.077,.16,16),iron,s*.07,0,0).rotation.x=PI/2;
     mesh(g.lens,new T.CylinderGeometry(.075,.075,.026,16),gold,s*.07,0,-.064).rotation.x=PI/2;
    }
   }
   g.lens.visible=avatar.root.visible&&u>.09&&u<.91;
   g.lens.position.copy(h).lerp(avatar.hand(new V(),-1),.5);
   g.lens.position.y+=.035;
   g.lens.rotation.set(.14,-m.yaw,0,'YXZ');
   g.lens.scale.setScalar(smooth(u,.09,.19)*(1-smooth(u,.81,.91)));
  }else if(['cast','reel','fish'].includes(a))rod(g,m,h,t);
 }
 function drop(key){
  const g=actors.get(key);if(!g)return;
  if(g.lamp?.held){g.lamp.held=false;g.lamp.t=-1e8}
  for(const o of [g.rig,g.spade,g.lens,g.stone,g.fort?.fort]){
   if(!o)continue;scene.remove(o);o.traverse(child=>{if(child.geometry&&child.geometry!==ball)child.geometry.dispose()});
  }
  actors.delete(key);
 }
 return {durations,gesture,drop,goal,guide,tick,mark};
}
