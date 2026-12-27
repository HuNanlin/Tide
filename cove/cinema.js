// East beach outdoor screening. The same Beijing-time slot is used on every client.
export function beachCinema(T,scene,ocean,avatar,register,renderer){
 const films=[
  ['鲁布和曼迪游康尼岛','01831480','00694289',1903],
  ['火车大劫案','00000765','00694220',1903],
  ['小火车大劫案','02612215','00694236',1905]
 ];
 const {sin,cos,PI}=Math,clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const clock=now=>{
  const s=(now/1000+28800)%86400,age=(s-68400+86400)%86400;
  return {age,open:age<39600,setup:s>=68280&&s<68400,progress:(s-68280)/120,slot:Math.floor(age/900)%3,seek:age%900}
 };
 const root=new T.Group(),rig=new T.Group(),drape=new T.Group(),lights=new T.Group();
 scene.add(root);root.add(rig,lights);rig.add(drape);
 const X=25.88,Z=-9.5,Y=.88;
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
 const lens=new T.PerspectiveCamera(51,1.5,.15,2350);
 let target=null,lastShot=-1;
 function views(sec,low){
  if(!target){
   target=new T.WebGLRenderTarget(low?384:600,low?256:400,{stencilBuffer:false});
   target.texture.colorSpace=T.SRGBColorSpace
  }
  if(sec-lastShot<(low?.22:.12)&&sec>=lastShot&&screen.material.map===target.texture)return;
  lastShot=sec;
  const shot=Math.floor(sec/12)%4,p=smooth(sec%12/12);
  if(shot===1){lens.position.set(-13+17*p,6.5-2*p,-23);lens.lookAt(-1,1.7,8)}
  if(shot===2){lens.position.set(-24-4*p,9+5*p,-16+7*p);lens.lookAt(-41,7,-2)}
  if(shot===3){lens.position.set(8+16*p,6.8,-7);lens.lookAt(19+10*p,1.4,9)}
  const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate;
  try{
   root.visible=false;renderer.shadowMap.needsUpdate=false;
   renderer.setRenderTarget(target);renderer.render(scene,lens)
  }finally{
   renderer.setRenderTarget(old);root.visible=true;renderer.shadowMap.needsUpdate=shadow
  }
  screen.material.map=target.texture
 }
 function poster(sec,setup,progress){
  const sky=c.createLinearGradient(0,0,0,400);
  sky.addColorStop(0,setup?'#432859':'#78cdd0');sky.addColorStop(.9,setup?'#ff9376':'#ffedbd');
  c.fillStyle=sky;c.fillRect(0,0,900,600);
  disc(686,239+16*sin(sec*.21),111,'#fff3c1');
  for(let k=0;k<5;k++){
   c.fillStyle=['#61b4b9','#389899','#287987','#185a70','#113e56'][k];
   c.beginPath();c.moveTo(0,600);
   for(let x=0;x<=906;x+=6)c.lineTo(x,325+k*42+sin(x*.018+sec*.83+k)*13+cos(x*.007-sec*.6)*19);
   c.lineTo(900,600);c.fill()
  }
  c.save();c.translate(580+sin(sec*.22)*148,380+8*cos(sec*1.4));c.rotate(.08*sin(sec*1.4));
  c.fillStyle='#183951';c.beginPath();c.moveTo(-64,0);c.lineTo(59,0);c.lineTo(42,20);c.lineTo(-47,20);c.fill();
  for(const s of [-1,1]){c.fillStyle=s<0?'#fffce4':'#ef6740';c.beginPath();c.moveTo(s*4,-8);c.lineTo(s*4,s<0?-137:-110);c.lineTo(s*59,-8);c.fill()}
  c.restore();
  for(let i=0;i<5;i++){
   const x=870-(sec*34+72*i)%970,y=59+31*cos(i+sec*.5),a=10*sin(sec*4+i);
   c.strokeStyle='#fffdf0';c.lineWidth=4;c.beginPath();c.moveTo(x-19,y-a);c.lineTo(x,y);c.lineTo(x+19,y-a);c.stroke()
  }
  label('T I D E    /    O P E N   A I R',290,104,21,setup?'#fff7d4':'#174757');
  label(setup?'夜 场 将 启':'等 潮 海 湾',290,193,74,setup?'#fff7d4':'#174757');
  label(setup?'放映队正在搭灯架':'拾贝  ·  喂海鸥  ·  逛小铺',290,249,30,'#154259');
  label(setup?'距开场 '+Math.ceil((1-progress)*120)+' 秒':'每晚 19:00   海边免费放映',450,545,35)
 }
 const video=document.createElement('video');
 video.muted=true;video.defaultMuted=true;video.playsInline=true;video.crossOrigin='anonymous';video.preload='auto';
 let id=-1,failed=false,lastPaint=-1,lastCheck=-1,lastSource=-1,showing=false,attempt=0;
 function release(){
  id=-1;attempt++;video.onloadedmetadata=video.onerror=null;video.pause();video.removeAttribute('src');video.load();showing=false
 }
 function start(slot,seek,age){
  release();id=slot;lastSource=age;failed=false;
  const key=attempt,no=films[slot][1];
  let triedCatalog=false;
  video.onerror=async()=>{
   if(key!==attempt)return;
   failed=true;
   if(triedCatalog||document.documentElement?.hasAttribute('data-solo'))return;
   triedCatalog=true;
   try{
    // Only the same archive's silent catalog item, never a third-party reissue.
    const res=await fetch('https://www.loc.gov/item/'+films[slot][2]+'/?fo=json',{credentials:'omit',signal:AbortSignal.timeout(8000)});
    if(!res.ok)return;
    const meta=await res.json();
    const mp4=(meta.resources||[]).flatMap(r=>r.files||[]).flat().map(f=>f?.url).find(url=>typeof url==='string'&&url.startsWith('https://tile.loc.gov/')&&url.includes(no)&&url.endsWith('.mp4')&&url!==video.src);
    if(mp4&&key===attempt){failed=false;video.src=mp4}
   }catch{}
  };
  video.onloadedmetadata=()=>{
   if(key!==attempt)return;
   if(Number.isFinite(video.duration)&&seek>=video.duration)return;
   try{video.currentTime=seek}catch{}
   video.play().catch(()=>{if(key===attempt)failed=true})
  };
  video.src='https://tile.loc.gov/streaming-services/iiif/service:mbrs:ntscrm:'+no+':'+no+'/full/,240/0/full/default.mp4'
 }
 function update(now,t,dt,player,low=false){
  const {open,setup,slot,seek,progress,age}=clock(now),sec=now/1000;
  root.visible=true;
  if(setup)stage(t,dt,progress);
  else{
   if(crew.length)for(const actor of crew.splice(0))actor.dispose();
   bridge.position.z=0;bridge.scale.y=1;bridge.visible=lights.visible=open
  }
  const near=Math.hypot(player.x-X,player.z-Z)<22;
  if(!open){
   if(id!==-1)release();
   if(!setup&&near&&renderer&&sec%48>=12){views(sec,low);return}
   screen.material.map=map;
   const stamp=Math.floor(sec*(near?12:1));
   if(stamp!==lastPaint){lastPaint=stamp;poster(sec,setup,progress);map.needsUpdate=true}
   return
  }
  screen.material.map=map;
  if(!near){if(id!==-1)release();if(open){
    if(Math.floor(now/1000)!==lastPaint){lastPaint=Math.floor(now/1000);short(now/1000,'海岸露天影院 · 免费入场');map.needsUpdate=true}
   }return}
  if(id!==-1&&!failed&&!showing&&age-lastSource>24&&video.readyState<2)failed=true;
  if(slot!==id||age<lastSource||age-lastSource>900||(failed&&age-lastSource>120))start(slot,seek,age);
  if(t-lastCheck<1/20)return;lastCheck=t;
  const ended=Number.isFinite(video.duration)&&seek>=video.duration;
  if(!failed&&!ended&&video.readyState>=2&&!video.paused&&Math.abs(video.currentTime-seek)>3&&!video.seeking){
   try{video.currentTime=seek}catch{}
  }
  showing=false;
  if(!failed&&!ended&&video.readyState>=2&&!video.paused&&!video.seeking&&Math.abs(video.currentTime-seek)<4){
   const w=Math.min(900,546*video.videoWidth/video.videoHeight);
   c.fillStyle='#080f17';c.fillRect(0,0,900,600);
   try{c.drawImage(video,(900-w)/2,0,w,546);showing=true}catch{failed=true}
  }
  if(showing)label(films[slot][0]+'   ·   '+films[slot][3]+'      /      美国国会图书馆',450,584,20);
  else short(seek,ended?'幕间短片 · 下一场 '+films[(slot+1)%3][0]:failed||age-lastSource>10?'片源暂不可用 · 加映《归帆》':'正在连接片源 · '+films[slot][0]);
  map.needsUpdate=true
 }
 function title(now){
  const s=clock(now);
  return s.setup?'放映队搭台中':!s.open?'海湾短片 · 经典机位巡游':showing?films[s.slot][0]:'《归帆》 · 今晚连映三部公版片'
 }
 // All three archive masters are silent films. Their live accompaniment,
 // the day reels and the original short each have a distinct local cue.
 function soundtrack(now,{x,z}){
  const {open,setup,slot}=clock(now);
  const distance=Math.hypot(X-x,Z-z);
  const cue=setup?'setup':!open?'day':showing&&id===slot?['boardwalk','express','miniature'][slot]:'return';
  return {cue,angle:Math.atan2(X-x,z-Z),level:smooth((22-distance)/13.9)}
 }
 return {update,title,clock,films,soundtrack,active:()=>root.visible,center:[X,Z]}
}
