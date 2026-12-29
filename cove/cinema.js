// Local public-domain silent prints. Frames 0–832 and 833–1927, 24 fps.
export function beachCinema(T,scene,ocean,avatar,register){
 const films=[['海水浴','Baignade_en_mer.webm'],['铁匠','Les_Forgerons_(1895).webm']];
 const {sin,cos,PI}=Math,clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const clock=now=>{
  const s=(now/1000+28800)%86400,age=(s-68400+86400)%86400;
  const seek=age%(1928/24);
  return {age,open:age<39600,setup:s>=68280&&s<68400,progress:(s-68280)/120,slot:Number(seek>=833/24),seek}
 };
 const root=new T.Group(),rig=new T.Group(),drape=new T.Group(),lights=new T.Group();
 scene.add(root);root.add(rig,lights);rig.add(drape);
 const X=35.88,Z=-9.5,Y=.88;
 root.position.set(X,Y,Z);root.scale.setScalar(1.32);root.visible=false;
 const box=new T.BoxGeometry(),bulb=new T.SphereGeometry(.052,10,7);
 const wood=new T.MeshStandardMaterial({color:0x974e2c,roughness:.59}),gold=new T.MeshStandardMaterial({color:0xe5ac5d,metalness:.45,roughness:.38}),ink=new T.MeshStandardMaterial({color:0x132831}),lit=new T.MeshBasicMaterial({color:0xffdf94,toneMapped:false});
 function item(parent,geom,mat,x,y,z){
  const m=new T.Mesh(geom,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 function beam(parent,x,y,z,w,h,d,mat=wood){
  const m=item(parent,box,mat,x,y,z);m.scale.set(w,h,d);return m
 }
 // Fixed viewing stage on pilings. The crew uses the same deck as the screen.
 beam(root,0,-.12,.32,10.4,.24,3.2);
 beam(root,0,-.11,1.93,10.46,.065,.065,gold);
 for(let i=-4;i<=4;i++){
  for(const side of [-1,1])beam(root,1.22*i,-1.65,.32+side*1.37,.185,3.08,.185,ink);
  item(root,bulb,lit,i*1.22,-.105,1.98)
 }
 for(const s of [-1,1]){
  beam(root,3.19*s,.08,0,.65,.16,.85);
  beam(root,3.19*s,.22,0,.27,.26,.27,gold);
  beam(rig,3.19*s,2.56,0,.134,5.12,.134);
  for(const y of [.46,1,4.73,5.06])beam(rig,3.19*s,y,0,.17,.09,.17,gold);
  const brace=beam(rig,3.19*s,.7,.31,.08,1.32,.08);brace.rotation.x=-.45;
  for(let k=1;k<10;k++){
   const y=.28+k*.468;item(lights,bulb,lit,s*3.19,y,.115)
  }
 }
 beam(rig,0,4.86,0,6.72,.15,.16);
 beam(rig,0,.56,0,6.27,.12,.12,gold);
 for(let k=-14;k<=14;k++)item(lights,bulb,lit,k*.22,4.96+.21*(k/14)**2,.11);
 drape.position.set(0,4.77,.09);
 beam(drape,0,-2.1,0,6.18,4.2,.06,ink);
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=600;
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 const screen=item(drape,new T.PlaneGeometry(6,4),new T.MeshBasicMaterial({map,toneMapped:false}),0,-2.1,.04);
 register(screen,'cinema');
 const light=new T.PointLight(0xffbd78,8,7,2);light.position.set(0,3.6,1);lights.add(light);
 // The screen is permanent. A telescoping lighting bridge is installed at dusk.
 const bridge=new T.Group();root.add(bridge);
 for(const side of [-1,1]){
  beam(bridge,side*3.49,2.73,.45,.096,5.46,.096,gold);
  beam(bridge,side*3.49,.09,.45,.52,.18,.52,ink);
  beam(bridge,side*3.49,5.21,.45,.11,.84,.11,ink).rotation.z=side*.81
 }
 beam(bridge,0,5.47,.45,7.46,.12,.12,gold);
 for(let i=-3;i<=3;i++){
  beam(bridge,i,5.33,.45,.24,.21,.22,ink);
  item(bridge,bulb,lit,i,5.28,.58).scale.setScalar(1.55)
 }
 const crew=[];
 function stage(t,dt,p){
  if(!crew.length)for(const [a,b] of [['otter','阿澜'],['bunny','月白'],['panda','阿竹']])crew.push(avatar.createGuest(a,b));
  for(const [j,v] of crew.entries()){
   const side=j?1:-1,walk=smooth((p-.04*j)/.28),leave=smooth((p-.78-.03*j)/.18);
   const x=j===2?X-7*(1-walk)+4.3*leave+1.77+sin(p*PI*4)*.33:X+side*(4.65+(1-walk+leave)*1.76),z=Z+(j===2?1.35:.89)+.72*(1-walk+leave);
   const moving=walk<1||leave>0;
   v.root.visible=leave<1;v.update(x,Y,z,moving?(j===2?1.57:side*(leave>0?1.7:-1.42)):0,'stand',moving?dt*.5:0,t,dt,
    moving?{}:{rigging:true,yaw:0});
  }
  bridge.position.z=-.79*(1-smooth((p-.73)/.055));bridge.visible=p>.24;bridge.scale.y=.12+.88*smooth((p-.27)/.48);
  lights.visible=p>.76
 }
 function label(txt,x,y,size,color='#fff0c2'){
  c.fillStyle=color;c.textAlign='center';c.font='bold '+size+'px Microsoft YaHei, sans-serif';c.fillText(txt,x,y)
 }
 function disc(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 // A separate original silent short during changes and network interruptions.
 function short(sec,reason){
  const u=sec%75,p=u/75,horizon=332,moon=92+Math.sin(p*PI)*32;
  const sky=c.createLinearGradient(0,0,0,410);
  sky.addColorStop(0,'#0b1a40');sky.addColorStop(.58,'#335587');sky.addColorStop(1,'#ee9364');
  c.fillStyle=sky;c.fillRect(0,0,900,600);
  for(let i=0;i<92;i++)disc((i*321.3)%899,24+(i*i*37)%260,1.15+sin(u+i)*.8,'#fff2bd');
  disc(639,moon,53,'#ffe6ac');
  for(let k=0;k<2;k++){
   c.fillStyle=['#344466','#17344e'][k];c.beginPath();c.moveTo(0,400);
   for(let x=0;x<915;x+=8)c.lineTo(x,310+24*k-29*sin(x*.01+k)-16*sin(.036*x+2*k)-4*sin(x*.09+k));
   c.lineTo(900,407);c.fill()
  }
  c.fillStyle='#102b44';c.fillRect(0,horizon,900,268);
  for(let i=0;i<130;i++){
   const y=horizon+(i*23.31)%265,x=(i*163.8+sin(u+i)*22)%900;
   c.fillStyle=Math.abs(x-639)<72?'#fabe75':'#275b71';c.fillRect(x,y,9+i%39,1+i%3)
  }
  c.save();c.translate(127,296);
  c.fillStyle='#f3cfa1';c.beginPath();c.moveTo(-24,48);c.lineTo(-13,-76);c.lineTo(13,-76);c.lineTo(24,48);c.fill();
  c.fillStyle='#b24f44';c.fillRect(-17,-57,34,24);c.fillRect(-20,-11,40,23);c.fillRect(-22,-85,44,10);
  c.fillStyle='#11223c';c.fillRect(-15,-113,30,28);disc(0,-100,9,'#ffce72');
  const beam=640*Math.sin(u*.29);
  c.fillStyle='rgba(255,234,173,.25)';c.beginPath();c.moveTo(0,-100);c.lineTo(beam,-153);c.lineTo(beam,-15);c.fill();c.restore();
  const boat=1000-1130*p,bob=411+sin(u*2.15)*5;
  c.save();c.translate(boat,bob);c.rotate(sin(u*1.74)*.06);
  c.fillStyle='#f7b96d';c.beginPath();c.moveTo(-65,-8);c.lineTo(62,-8);c.lineTo(40,12);c.lineTo(-39,12);c.fill();
  c.fillStyle='#ffe6bf';c.fillRect(-3,-140,5,136);
  c.beginPath();c.moveTo(-9,-132);c.quadraticCurveTo(-55,-95,-68,-18);c.lineTo(-9,-18);c.fill();
  c.fillStyle='#e87d5c';c.beginPath();c.moveTo(5,-109);c.quadraticCurveTo(58,-58,49,-20);c.lineTo(5,-20);c.fill();
  c.restore();
  for(let i=0;i<4;i++){
   const x=boat-34*i+20*sin(u*.4),y=114+26*i+24*sin(u*.35+i),wing=10*sin(u*4+i);
   c.strokeStyle='#fef4d6';c.lineWidth=3;c.beginPath();c.moveTo(x-12,y-wing);c.lineTo(x,y);c.lineTo(x+12,y-wing);c.stroke()
  }
  if(u<10)label('归 帆',450,246,66);
  label(u<10?'浅湾原创默片':u<31?'天黑之前，小船丢了回家的航线。':u<57?'每隔几秒，海面就亮起一道光。':'循着那束光，它终于找到了港湾。',450,517,26);
  label(reason,450,570,19,'#bfdcdb')
 }
 const video=document.createElement('video');
 video.muted=video.defaultMuted=video.playsInline=video.loop=true;
 video.preload='auto';
 let active=false,failed=false,showing=false,loading=false,lastPaint=-1,retry=false,startedAt=0,lastTime=-1;
 let texture;
 function play(){
  if(!active||!video.src)return;
  if(Number.isFinite(video.duration)&&video.duration>0)video.currentTime=clock(latest).seek%video.duration;
  video.play().then(()=>{retry=false}).catch(()=>{if(active)retry=true})
 }
 video.onloadedmetadata=play;
 video.onerror=()=>{failed=true};
 // A browser that suppresses muted autoplay can resume on the next gesture.
 const resume=()=>{if(active&&retry)play()};
 let latest=0;
 async function prepare(){
  if(loading||video.src)return;
  loading=true;
  try{
   const {localReel}=await import('./reels.js');
   video.src=localReel()
  }catch{failed=true}finally{loading=false}
 }
 function update(now,t,dt,player,low=false){
  latest=now;
  const {open,setup,progress}=clock(now);
  root.visible=true;
  if(setup)stage(t,dt,progress);
  else{
   if(crew.length)for(const actor of crew.splice(0))actor.dispose();
   bridge.position.z=0;bridge.scale.y=1;bridge.visible=lights.visible=open
  }
  const distance=Math.hypot(player.x-X,player.z-Z);
  if(distance<34&&!failed)prepare();
  const near=distance<(active?30:26)&&!document.hidden;
  if(near!==active){
   active=near;startedAt=now;lastTime=-1;
   if(near){
    document.addEventListener?.('pointerdown',resume);
    if(video.readyState>=1)play()
   }else{
    document.removeEventListener?.('pointerdown',resume);video.pause();
    if(texture){texture.dispose();texture=null}
   }
  }
  if(near&&video.currentTime!==lastTime){lastTime=video.currentTime;startedAt=now}
  showing=near&&!failed&&!video.paused&&video.readyState>=2&&now-startedAt<3500;
  if(showing){
   if(!texture){
    texture=new T.VideoTexture(video);texture.colorSpace=T.SRGBColorSpace;
    texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
   }
   screen.material.map=texture;screen.scale.x=video.videoWidth/video.videoHeight/1.5;
   return
  }
  screen.material.map=map;screen.scale.x=1;
  const fallback=near&&(failed||retry||now-startedAt>=3500);
  const stamp=fallback?Math.floor(now*(low?.012:.024)):near?-2:-3;
  if(stamp===lastPaint)return;lastPaint=stamp;
  if(fallback)short(now/1000,retry?'点一下继续放映':'海湾加映 · 归帆');
  else{
   c.fillStyle='#143941';c.fillRect(0,0,900,600);
   c.strokeStyle='#e3bf7d';c.lineWidth=3;c.strokeRect(30,30,840,540);
   label('浅 湾 露 天 影 院',450,158,42);label('海水浴   /   铁匠',450,312,72);
   label('卢米埃尔  ·  1895  ·  法国',450,395,31);
   label(near?'正在放映':'公版默片连映   ·   免费入场',450,513,25)
  }
  map.needsUpdate=true
 }
 function title(now){
  const slot=showing?Number(video.currentTime>=833/24):clock(now).slot;
  return failed?'归帆':films[slot][0]+' · 1895'
 }
 function soundtrack(now,{x,z}){
  const {open,setup,slot}=clock(now),distance=Math.hypot(X-x,Z-z);
  const cue=setup?'setup':!open?'day':showing?['boardwalk','miniature'][slot]:'return';
  return {cue,angle:Math.atan2(X-x,z-Z),level:smooth((22-distance)/13.9)}
 }
 return {update,title,clock,films,soundtrack,active:()=>root.visible,watching:()=>active,center:[X,Z]}
}