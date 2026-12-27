// Short coastal performances, built on demand. Time is relative to the
// scheduled start so joining late and reopening a tab give the same tableau.
export function coastShows(T,ocean,{dust,random}){
 const {sin,cos,PI}=Math,tau=2*PI,V=T.Vector3,sat=v=>Math.min(1,Math.max(0,v));
 const ease=v=>(v=sat(v),v*v*(3-2*v)),fade=(t,len,edge=4)=>ease(t/edge)*ease((len-t)/edge);
 const palette=[0xe14e3d,0xffad31,0x1a9f98,0x3776bd,0xeb7759,0x7370b7],linen=0xfff4d5;
 const baseMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68});
 const knot=new T.Object3D();
 function batch(){
  const xyz=[],rgb=[];
  function vertex(p,c){xyz.push(...p);rgb.push(c.r,c.g,c.b)}
  function tri(a,b,d,color){const c=new T.Color(color);vertex(a,c);vertex(b,c);vertex(d,c)}
  function quad(a,b,d,e,c){tri(a,b,d,c);tri(a,d,e,c)}
  function pole(a,b,r,c,n=5){
   const A=new V(...a),B=new V(...b),dir=B.clone().sub(A).normalize();
   const u=dir.clone().cross(Math.abs(dir.y)<.9?new V(0,1,0):new V(0,0,1)).normalize(),v=dir.clone().cross(u);
   const at=(p,i)=>p.clone().addScaledVector(u,r*cos(i*tau/n)).addScaledVector(v,r*sin(i*tau/n)).toArray();
   for(let i=0;i<n;i++)quad(at(A,i),at(A,i+1),at(B,i+1),at(B,i),c);
  }
  function skin(rows,cols,at,paint){
   for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)
    quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),paint(i,j));
  }
  function geometry(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   g.computeVertexNormals();return g;
  }
  function mesh(root,mat=baseMat){const o=new T.Mesh(geometry(),mat);root.add(o);return o}
  return {tri,quad,pole,skin,mesh,geometry};
 }
 function sails(root){
  const boats=[],foam=dust(root,720,true,false);
  for(let k=0;k<7;k++){
   const b=batch(),c=palette[k%6];
   // A flared hull with a teak gunwale and two curved cloth panels.
   const hull=[[-.23,1.27,.19],[.07,1.69,.40],[.18,1.76,.45],[.23,1.79,.45],[.225,1.69,.38]];
   b.skin(4,20,(i,j)=>{const [y,w,d]=hull[i],a=j*tau/20;return [w*cos(a),y+.12*cos(a)**4,d*sin(a)]},i=>[0x174255,c,linen,0x7f4526][i]);
   b.pole([.31,.04,0],[.31,4.52,0],.033,0x674a35);
   b.pole([-1.65,.51,0],[.31,.49,0],.035,0x845939);
   for(const s of [-1,1]){
    const sail=(i,j)=>{
     const u=i/8,v=j/7,width=s<0?1.86:1.39;
     return [.31+s*(.06+width*(1-u)*v),.53+u*(s<0?3.86:3.16)+v*(1-u)*.14,.33*sin(v*PI)*(1-u)];
    };
    b.skin(8,7,sail,(i,j)=>j===0||i===0||i===5?linen:i===6?0xf4b650:s<0?c:0xffedc8);
   }
   b.tri([.3,4.5,0],[-.41,4.37,.07],[.3,4.24,0],0xe85431);
   boats.push(b.mesh(root));
  }
  let dir,data;
  return {plan(seed){const r=random(seed);dir=r()>.5?1:-1;data=boats.map((_,k)=>[k*7+r()*3,-31-k%3*7-r()*3,r()*tau,.91+r()*.35])},
   draw(t,total,env){
    boats.forEach((o,k)=>{
     const [gap,z0,phase,size]=data[k],x=(t/total*172-64-gap)*dir,z=z0+1.1*sin(phase+t*.27),y=ocean.waterHeight(x,z);
     o.position.set(x,y,z);o.rotation.set(.09*sin(2*t+phase),dir<0?PI-.13:.13,.04*cos(t*2.3+phase));
     o.scale.setScalar(size*fade(t,total));
     for(let j=0;j<90;j+=env.low?2:1){
      const f=((j*.618+t*.57)%1),px=x-dir*(1+4*f),pz=z+(j%2?1:-1)*(.18+f*.83+.12*sin(j*8+t));
      foam.dot(px,ocean.waterHeight(px,pz)+.052,pz,[.91,1,1],.12+.27*f,.7*(1-f)*fade(t,total));
     }
    });foam.flush();
   }};
 }
 function balloons(root){
  const fleet=[];
  for(let k=0;k<6;k++){
   const b=batch(),c=palette[k],accent=palette[(k+1)%6];
   const profile=[[0,.41],[.72,.72],[1.6,1.44],[2.65,2.08],[3.4,2.26],[4.18,2.16],[4.94,1.82],[5.55,1.16],[5.84,.48],[5.88,.02]];
   b.skin(9,48,(i,j)=>{
    const a=j*tau/48,[y,r]=profile[i],d=r*(j%3===0?.956:1);
    return [cos(a)*d,y,sin(a)*d];
   },(i,j)=>i===0||i===8?accent:i===3&&k%2?linen:Math.floor(j/3)%2?c:k%2?accent:linen);
   b.skin(3,12,(i,j)=>[.38*cos(j*tau/12),[-1.38,-1.32,-.91,-.83][i],.38*sin(j*tau/12)],i=>i===1?0xb57443:0x543b2f);
   for(let i=0;i<4;i++){const a=i*PI/2;b.pole([.33*cos(a),-.89,.33*sin(a)],[.71*cos(a),.75,.71*sin(a)],.02,0x755335)}
   fleet.push(b.mesh(root));
  }
  let data,side;
  return {plan(seed){const r=random(seed);side=r()<.5?1:-1;data=fleet.map((_,k)=>[r()*6.2,3+r()*10,-38-k%3*14-r()*5,1.05+r()*.52])},
   draw(t,len){
    fleet.forEach((o,k)=>{
     const [phase,h,z,size]=data[k],u=t/len;
     o.position.set(side*(u*165-55-12*k),h+4*u+1.4*sin(t*.29+phase),z+1.4*sin(.1*t+phase));
     o.rotation.set(.03*cos(t*.4),t*.091+phase,.068*sin(t*.35+phase));
     o.scale.setScalar(size*fade(t,len,6));
    });
   }};
 }
 function kites(root){
  const birds=[],count=5;
  for(let k=0;k<count;k++){
   const b=batch(),c=palette[k];
   for(const s of [-1,1]){
    const top=[0,1,0],toe=[0,-1.34,0],tip=[s*1.04,.15,-.16],inner=[0,.16,.23];
    b.tri(top,inner,tip,c);b.tri(inner,toe,tip,k%2?0xfabd40:linen);
    b.tri([s*.16,.21,.17],[s*.39,.54,.027],[s*.72,.22,-.049],linen);
    b.pole(top,tip,.013,0x653f31);b.pole(tip,toe,.013,0x653f31);
   }
   b.pole([0,-1.34,0],[0,1,0],.019,0x694933);
   const kite=b.mesh(root),geo=new T.BufferGeometry(),tail=new T.BufferAttribute(new Float32Array(36*6),3),ix=[];
   for(let i=0;i<35;i++){const j=2*i;ix.push(j,j+1,j+2,j+2,j+1,j+3)}
   geo.setAttribute('position',tail);geo.setIndex(ix);
   const ribbon=new T.Mesh(geo,new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));kite.add(ribbon);ribbon.frustumCulled=false;
   const reel=new T.BufferGeometry(),wire=new T.BufferAttribute(new Float32Array(3*18),3);
   reel.setAttribute('position',wire);
   const line=new T.Line(reel,new T.LineBasicMaterial({color:0xfff8dd,opacity:.65,transparent:true,depthWrite:false}));
   line.frustumCulled=false;root.add(line);
   birds.push({kite,wire,tail,line});
  }
  let phase;
  return {plan(seed){const r=random(seed);phase=birds.map(()=>r()*tau)},draw(t,len){
   birds.forEach(({kite,wire,tail,line},k)=>{
    const a=t*.56+phase[k],v=fade(t,len,6),x0=k*4.6+3.7,z0=-1.4;
    const x=x0+v*(1.92*sin(a)+1.18*cos(a*.63)-4),z=z0-v*(12+1.8*k+cos(a)),y=ocean.ground(x0,z0)+v*(6.6+1.43*sin(1.12*a)+k%3*1.24);
    kite.position.set(x,y,z);kite.rotation.set(-.28,.4*sin(a*.63),-.21*cos(a)-.09);kite.scale.setScalar(v*.74);
    for(let i=0;i<36;i++){
     const q=i/35,dx=q*(sin(9*q-3*a)+.65*sin(4*q-a*2.1)),dy=-1.33-3.57*q,dz=q*cos(7*q-2.2*a);
     tail.setXYZ(2*i,dx-.062,dy,dz);tail.setXYZ(2*i+1,dx+.062,dy,dz);
    }
    for(let i=0;i<18;i++){const q=i/17;wire.setXYZ(i,x0+(x-x0)*q,ocean.ground(x0,z0)*(1-q)+y*q-.66*sin(PI*q)*v,z0+(z-z0)*q)}
    line.visible=v>.1;tail.needsUpdate=wire.needsUpdate=true;
   });
  }};
 }
 function butterflies(root){
  const b=batch(),n=76;
  for(const [x,z,w,h] of [[.055,.024,.061,.057],[.044,-.041,.045,.04]]){
   const p=(a,r)=>[x+w*r*cos(a),.005*sin(a),z+h*r*sin(a)+.011*cos(a)];
   for(let i=0;i<15;i++){
    const a=i*tau/15,d=(i+1)*tau/15;
    b.tri([.015,0,z],p(a,.85),p(d,.85),0xfffcf2);
    b.quad(p(a,.85),p(a,1),p(d,1),p(d,.85),i%3?0x391f21:0xfff2a6);
   }
  }
  b.pole([0,0,-.057],[0,0,.068],.006,0x211316);
  const obj=new T.InstancedMesh(b.geometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),n*2);
  obj.frustumCulled=false;root.add(obj);
  let data;
  return {plan(seed){
   const r=random(seed);data=Array.from({length:n},(_,i)=>{
    const c=new T.Color([0xff9525,0xffdc58,0x83daff,0xfffbdb,0xff7160][i%5]);
    for(let j=0;j<2;j++)obj.setColorAt(2*i+j,c);
    return [-9-r()*14,r()*9-.2,r()*tau,.5+r()*1.25,.52+r()*.58];
   });obj.instanceColor.needsUpdate=true;
  },draw(t,len,env,quiet,player){
   obj.count=env.low?90:n*2;
   for(let i=0;i<obj.count/2;i++){
    const [x,z,phase,size,speed]=data[i],u=t*speed+phase,amt=fade(t,len,5);
    const a=x+1.22*cos(u),d=z+.94*sin(u*1.4);
    knot.position.set(a,ocean.ground(a,d)+.58+amt*(.73+.46*sin(u*2.5)+.24*cos(u*.46)),d);
    for(let s=0;s<2;s++){
     knot.rotation.set(.26*cos(u),u+PI*s,(s?1:-1)*(.42+.82*sin(t*35+phase)),'YXZ');
     const distance=player?knot.position.distanceTo(player):2;
     knot.scale.setScalar(size*amt*ease((distance-.43)/.91));knot.updateMatrix();obj.setMatrixAt(i*2+s,knot.matrix);
    }
   }obj.instanceMatrix.needsUpdate=true;
  }};
 }
 function lanterns(root){
  const b=batch(),n=108,flame=dust(root,320);
  // Folded rice paper, warm translucent belly, brass hoops and a tassel.
  // All fittings share the same per-instance transform as the lantern shell.
  const rings=[[-.31,.106,0x992f1b],[-.286,.132,0xffc765],[-.254,.132,0xffec94],[-.204,.178,0xffbb55],[-.078,.232,0xff8936],[.098,.239,0xff512d],[.216,.205,0xe23724],[.271,.134,0xfeb853],[.294,.128,0x9e261c],[.309,.007,0xff8044]];
  b.skin(rings.length-1,24,(i,j)=>{
   const [y,r]=rings[i],a=tau*j/24,d=r*(j%2?.97:1);
   return [d*cos(a),y,d*sin(a)];
  },(i,j)=>i>1&&i<7&&j%4===0?0xffb85e:rings[i][2]);
  b.pole([-.11,-.298,0],[.11,-.298,0],.009,0x9b5023);
  b.pole([0,-.298,0],[0,-.185,0],.036,0xfff2a3);
  b.pole([.103,-.298,0],[.11,-.428,0],.008,0xfeb24a);
  b.pole([.11,-.426,0],[.118,-.531,0],.022,0xf64d30);
  const obj=new T.InstancedMesh(b.geometry(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}),n);
  obj.frustumCulled=false;root.add(obj);
  let data;
  return {plan(seed){
   const r=random(seed);data=Array.from({length:n},()=>[r()*49-23,-21-r()*29,r()*21+.45,.38+r()*.33,.67+r()*.72,r()*tau]);
  },draw(t,len,env){
   const a=fade(t,len,6);obj.count=env.low?64:n;
   for(let i=0;i<obj.count;i++){
    const [x,z,delay,speed,size,p]=data[i],u=(t-delay+32)%32,v=a*fade(u,32,2.6),px=x+sin(t*.57+p)*.57+u*.205,y=.7+u*speed,pz=z-.17*u;
    knot.position.set(px,y,pz);knot.rotation.set(.08*cos(t+p),u*.25,.12*sin(t+p));
    knot.scale.setScalar(size*v);knot.updateMatrix();obj.setMatrixAt(i,knot.matrix);
    flame.dot(px,y-.1,pz,[1,.43,.13],1.86*size,.84*v);
    flame.dot(px,y-.26,pz+.15,[1,.83,.43],.36,v);
    flame.dot(px,ocean.waterHeight(px,pz)+.061,pz,[1,.48,.11],1.5,v*.53/(1+.32*y));
   }
   obj.instanceMatrix.needsUpdate=true;flame.flush();
  }};
 }
 function fireflies(root){
  const glints=dust(root,900);
  let bugs;
  return {plan(seed){const r=random(seed);bugs=Array.from({length:400},()=>[-8-r()*16,r()*10-.5,tau*r(),.24+.64*r(),r()*3.7])},
   draw(t,len,env){
    const a=fade(t,len)*sat(env.night*2);
    for(let i=0;i<bugs.length;i+=env.low?2:1){
     const [cx,cz,p,v,k]=bugs[i],q=p+t*v,x=cx+1.05*sin(q),z=cz+.8*cos(q*.65+k);
     const y=ocean.ground(x,z)+.7+(.41+k*.16)*(.9+sin(q*1.7+k));
     const b=a*(.08+.92*(.5+.5*sin(q*3.5+k))**3);
     glints.dot(x,y,z,[.99,1,.41],.027,b*1.8);
     glints.dot(x,y,z,[.74,1,.18],.26,b*.60);
    }glints.flush();
   }};
 }
 function glowtide(root){
  let clusters;
  const lights=dust(root,2600,true),sparks=dust(root,2100);
  return {plan(seed){
   const r=random(seed);clusters=Array.from({length:2000},()=>[r()*38-6,r()*tau,r()*3,r()]);
  },draw(t,len,env){
   const a=fade(t,len);
   for(let i=0;i<clusters.length;i+=env.low?2:1){
    const [x,p,k,b]=clusters[i],s=.46*t+.24*x+p*.067;
    const z=ocean.shore(x)-1.18-k*1.5+.85*sin(s)+.39*cos(s*1.43);
    if(!ocean.waterAt(x,z,t)||ocean.inPool(x,z)||Math.abs(x+2)<1.3)continue;
    const y=ocean.waterHeight(x,z)+.039;
    const w=a*(.55+.45*sin(t*1.9+p))*sat(.7+.65*sin(x*.83+.7*t+k*4.7));
    lights.dot(x,y,z,[.02,.5,1],.49+b*.9,w*.69);
    sparks.dot(x,y+.025,z,[.12,.94,1],.042+b*.084,w*1.35);
   }
   lights.flush();sparks.flush();
  }};
 }
 function aurora(root){
  const mat=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{time:{value:0},opacity:{value:1},phase:{value:0}},
   vertexShader:`varying vec2 v;uniform float time,phase;
    void main(){
     v=uv;float a=(v.x-.5)*3.6;
     float q=a*3.6+phase;
     float w=sin(q+time*.18)+.51*sin(q*2.45-time*.22);
     float radius=105.+13.*w;
     vec3 p=vec3(radius*sin(a),10.+w*6.+v.y*(35.+6.*cos(q)), -radius*cos(a));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying vec2 v;uniform float time,phase,opacity;
    void main(){
     float q=v.x*30.+time*.17+phase+v.y*.26;
     float ray=.65+.25*sin(7.2*q)+.085*sin(21.5*q+sin(q))+.08*cos(85.*q);
     float a=smoothstep(.0,.17,v.y)*pow(1.-v.y,2.)*(.52+.48*sin(q))*ray;
     vec3 hue=mix(vec3(.09,1.,.65),vec3(.34,.18,.91),smoothstep(.10,.67,v.y+.11*cos(q)));
     gl_FragColor=vec4(hue,a*opacity);
    }`
  });
  const veil=new T.Mesh(new T.PlaneGeometry(1,1,190,8),mat);
  veil.frustumCulled=false;veil.renderOrder=1;root.add(veil);
  return {plan(seed){mat.uniforms.phase.value=seed%100},draw(t,len,env){
   mat.uniforms.time.value=t;mat.uniforms.opacity.value=fade(t,len,9)*1.45*(1-env.cloud*.35);
  }};
 }
 // Two unlisted encounters. They enter the public feed only once they begin.
 function whale(root){
  const b=batch(),spray=dust(root,950),graphite=0x2d495b,belly=0xd8e4db;
  const body=[[-4.45,.09,.11],[-3.8,.22,.26],[-2.8,.42,.53],[-1.2,.72,.77],[.2,.95,.89],[1.66,.97,.76],[2.91,.78,.6],[3.72,.45,.39],[4,.07,.17]];
  b.skin(8,24,(i,j)=>{
   const [x,r,h]=body[i],a=j*tau/24;
   return [x,h*cos(a)+.12*(1-x*.18)**2,r*sin(a)];
  },(i,j)=>i>=3&&j>=8&&j<=15?(j%2?belly:0xbacdc8):j%6?graphite:0x3e5868);
  b.tri([-2,.49,0],[-2,1.23,0],[-1.2,.97,0],graphite);
  for(const s of [-1,1]){
   b.quad([.8,-.02,s*.76],[-.06,-.28,s*1.8],[-1.84,-.31,s*2.19],[-.41,-.32,s*.7],graphite);
   b.quad([-3.54,.32,0],[-4.64,.39,s*1.98],[-5.14,.4,s*1.21],[-4.54,.36,0],graphite);
   b.pole([2.3,.13,.85*s],[2.31,.13,.94*s],.083,0x0c2631);
  }
  const o=b.mesh(root);let offset;
  return {plan(seed){offset=(seed%5)-2},draw(t,len){
   const cycle=t%12,u=cycle/12,z=-30-offset,x=11+offset+u*13-6.5;
   const y=-1.42+1.37*sin(PI*u)+1.14*ease((u-.4)*6)*(1-ease((u-.66)*4));
   o.position.set(x,y,z);o.rotation.set(.32*sin(u*tau),-.19,.6*cos(u*PI)-.29*ease((u-.71)*4));
   o.visible=u>.02&&u<.996;
   for(let j=0;j<380;j++){
    const p=(j*.618+cycle*1.2)%1,a=j*2.4,jet=ease((u-.19)*12)*(1-ease((u-.38)*12));
    const px=x+1.22+.73*cos(a)*p,py=y+1.18+(3.8*p-2.4*p*p)*jet;
    spray.dot(px,py,z+p*sin(a)*.67,[.81,.95,1],.086+.14*p,.62*(1-p)*jet);
    const power=sat(1-Math.abs(u-.78)*9),w=2.32*p;
    const sx=x+w*cos(a)-1.77,sz=z+w*sin(a);
    spray.dot(sx,ocean.waterHeight(sx,sz)+.09+power*3.1*p*(1-p),sz,[.87,.97,1],.08+.18*p,fade(t,len)*(.36+.55*power)*(1-p));
   }
   spray.flush();
  }};
 }
 function stars(root){
  // A constellation in the shape of a sailing skiff.
  const points=[[-7,0],[-4,-3],[4,-3],[7,0],[-7,0],[0,0],[0,8],[-5,1],[0,1],[1,1],[1,6],[5,1],[1,1]];
  const dots=dust(root,1800);
  let dx;
  return {plan(seed){dx=seed%12-6},draw(t,len){
   const a=fade(t,len,7),n=points.length,u=t/len;
   for(let i=0;i<n;i++){
    const [x,y]=points[i],p=ease((u*2.8*n-i)*.8),h=11+y*1.47+sin(.64*t)*.37,X=x*1.5+dx;
    dots.dot(X,h,-42,[.65,.93,1],1.65,p*a*(.78+.22*sin(t*3+i)));
    dots.dot(X,h,-42,[1,.97,.7],.37,p*a*1.7);
    if(i===0)continue;
    const [px,py]=points[i-1];
    for(let j=0;j<104;j++){
     const q=j/104;
     dots.dot(X+(px-x)*1.5*(1-q),h+(py-y)*1.47*(1-q),-42,[.43,.8,1],.125,a*sat(9*(p-q))*.66);
    }
   }dots.flush();
  }};
 }
 return {kites,sails,balloons,butterflies,lanterns,aurora,glowtide,fireflies,whale,stars};
}
