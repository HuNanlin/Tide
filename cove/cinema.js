import {projector} from './projector.js';
export function beachCinema(T,scene,ocean,avatar,register){
 const deck=projector(),{clock,films,fmt}=deck;
 const {sin,cos,PI}=Math,clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const root=new T.Group(),rig=new T.Group(),drape=new T.Group(),lights=new T.Group();
 scene.add(root);root.add(rig,lights);rig.add(drape);
 const X=49,Z=-9.5,Y=.88;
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
 beam(rig,0,4.51,0,6.72,.15,.16);
 beam(rig,0,.83,0,6.27,.12,.12,gold);
 for(let k=-14;k<=14;k++)item(lights,bulb,lit,k*.22,4.96+.21*(k/14)**2,.11);
 drape.position.set(0,4.77,.09);
 beam(drape,0,-2.1,0,6.18,3.56,.06,ink);
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540;
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 const screen=item(drape,new T.PlaneGeometry(6,3.375),new T.MeshBasicMaterial({map,toneMapped:false}),0,-2.1,.04);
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
 function bay(sec){
  c.save();c.scale(960/900,.9);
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
  c.restore()
 }
 // A physical playbill remains readable even when the screen has no print.
 const board=document.createElement('canvas');board.width=480;board.height=800;
 const b=board.getContext('2d'),poster=new T.CanvasTexture(board);
 poster.colorSpace=T.SRGBColorSpace;
 const stand=new T.Group();root.add(stand);stand.position.set(4.38,0,.96);stand.rotation.y=-.34;
 for(const side of [-1,1])beam(stand,side*.53,1.46,0,.09,2.92,.12);
 beam(stand,0,1.8,.06,1.61,2.62,.1,gold);
 beam(stand,0,3.17,.05,1.8,.12,.37,wood);
 beam(stand,0,3.09,.21,1.45,.04,.05,lit);
 const sign=item(stand,new T.PlaneGeometry(1.5,2.5),new T.MeshBasicMaterial({map:poster,toneMapped:false}),0,1.8,.12);
 register(sign,'cinema');
 function bill(q){
  b.fillStyle='#0a3039';b.fillRect(0,0,480,800);
  b.textAlign='center';
  function line(str,y,size,col='#ffe3ad'){
   b.font='bold '+size+'px Microsoft YaHei, sans-serif';b.fillStyle=col;b.fillText(str,240,y)
  }
  line('T I D E   /   C I N E M A',52,24);line('工位动一动',123,58,'#fff9e9');
  line('晴川原声    ·    每期 90 秒',172,27,'#8ed7c9');
  films.forEach((film,i)=>{
   const top=201+i*66,playing=film===q.film;
   b.fillStyle=playing?'#fbd697':i%2?'#123f46':'#15494e';b.fillRect(22,top,436,61);
   b.fillStyle=playing?'#0c3942':'#e1f6e6';b.font='bold 31px Microsoft YaHei, sans-serif';
   b.fillText(film.ep,68,top+42);b.fillText(film.name,225,top+42);
   if(playing){b.font='bold 24px Microsoft YaHei, sans-serif';b.fillText('本场',400,top+40)}
  });
  line('下场   '+q.start+'   '+q.next.name,777,26);
  poster.needsUpdate=true
 }
 // A stationary illustrated surround keeps vertical footage intact on the wide screen.
 const sides=document.createElement('canvas');sides.width=1280;sides.height=720;
 const g=sides.getContext('2d'),surround=new T.CanvasTexture(sides);surround.colorSpace=T.SRGBColorSpace;
 const backdrop=item(drape,new T.PlaneGeometry(6,3.375),new T.MeshBasicMaterial({map:surround,toneMapped:false}),0,-2.1,.035);
 backdrop.visible=false;register(backdrop,'cinema');
 function panels(q){
  const grad=g.createLinearGradient(0,0,0,720);
  grad.addColorStop(0,'#102e43');grad.addColorStop(.68,'#146069');grad.addColorStop(1,'#15394a');
  g.fillStyle=grad;g.fillRect(0,0,1280,720);
  g.fillStyle='#ffcf85';g.beginPath();g.arc(1120,580,84,0,PI*2);g.fill();
  for(let i=0;i<4;i++){
   g.fillStyle=['#39858a','#286575','#174961','#0b344b'][i];g.beginPath();g.moveTo(0,720);
   for(let x=0;x<=1280;x+=4)g.lineTo(x,568+37*i+24*sin(x*.009+i*1.2)+18*sin(x*.018-i*.8));
   g.lineTo(1280,720);g.fill()
  }
  g.textAlign='center';
  function caption(txt,x,y,px,color='#fff3d6'){
   g.font='bold '+px+'px Microsoft YaHei, sans-serif';g.fillStyle=color;g.fillText(txt,x,y)
  }
  caption('T I D E    /    0 1 – 0 8',219,133,27,'#96ded3');
  caption('工位动一动',219,232,60);
  caption(q.film.ep,219,393,144,'#ffcf85');caption(q.film.name,219,472,46);
  caption('下 一 期',1061,178,33,'#96ded3');
  caption(q.next.name,1061,270,52);
  caption(q.start,1061,349,42,'#ffcf85');
  caption('晴川原声  ·  90 秒',1061,428,28);
  surround.needsUpdate=true
 }
 const ui=document.getElementById('filmbar'),dialog=document.getElementById('filmview');
 const info=ui?.querySelector('details'),summary=ui?.querySelector('summary'),audio=ui?.querySelector('button');
 const media=dialog?.querySelector('section'),soundKey=dialog?.querySelector('button'),rows=[];
 const enlarged=()=>!!dialog?.open;
 if(ui){
  summary.onclick=()=>deck.unlock();
  soundKey.onclick=audio.onclick=()=>{if(deck.sound())deck.toggle();else{deck.unlock();if(!deck.sound())deck.toggle()}};
  ui.querySelector('button:last-child').onclick=()=>{
   info.open=false;deck.unlock();dialog.showModal()
  };
  dialog.querySelector('button:last-child').onclick=()=>dialog.close();
  dialog.onclose=()=>media.replaceChildren();
  for(const film of films){
   const row=document.createElement('li');
   for(const text of [film.ep,film.name,'']){
    const col=document.createElement('span');col.textContent=text;row.append(col)
   }
   info.querySelector('ol').append(row);rows.push(row)
  }
  ui.addEventListener('keydown',e=>{if(e.key==='Escape')info.open=false;e.stopPropagation()})
 }
 let texture=null,lastPaint='',lastBill='',lastUI='',watching=false;
 function resetTexture(){
  screen.material.map=map;screen.scale.set(1,1,1);backdrop.visible=false;
  if(texture){texture.dispose();texture=null}
 }
 function suspend(){deck.stop();resetTexture();media?.replaceChildren();watching=false}
 function update(now,t,dt,player,low=false,focused=false,volume=1){
  const distance=Math.hypot(player.x-X,player.z-Z);
  const near=distance<(watching?30:26)&&!document.hidden;
  const watch=near&&focused&&distance<22;
  // Walkers see the animated playbill. Open the stream only for viewers.
  const q=deck.update(now,watch,watch,low,smooth((22-distance)/9)*.8*volume,dt);
  const {open,setup,progress,film,next}=q;
  watching=watch;
  root.visible=true;
  if(setup)stage(t,dt,progress);
  else{
   if(crew.length)for(const actor of crew.splice(0))actor.dispose();
   bridge.position.z=0;bridge.scale.y=1;bridge.visible=lights.visible=open
  }
  const key=film.id+q.start;
  if(lastBill!==key){bill(q);panels(q);lastBill=key}
  const status=deck.status(q),v=deck.video();
  if(ui){
   ui.hidden=!watch;
   if(!watch){info.open=false;if(enlarged())dialog.close()}
   const stamp=key+status+deck.sound();
   if(watch&&stamp!==lastUI){
    summary.textContent=film.ep+' '+film.name+' · '+status;
    for(const button of [audio,soundKey]){
     button.textContent=deck.sound()?'原声 开':'原声 关';
     button.setAttribute('aria-pressed',String(deck.sound()))
    }
    dialog.querySelector('strong').textContent=film.ep+' · '+film.name;
    dialog.querySelector('small').textContent='下期  '+q.start+'  '+next.name;
    let at=now-q.seek*1000;
    for(let n=0;n<rows.length;n++){
     const i=(q.slot+n)%rows.length,row=rows[i],sec=Math.round(at/1000+28800)%86400;
     row.lastChild.textContent=n?fmt(sec/60)+':'+String(sec%60).padStart(2,'0'):'本场';
     row.classList.toggle('current',n===0);at+=films[i].duration*1000
    }
    lastUI=stamp
   }
   if(enlarged()){
    if(v&&media.firstChild!==v)media.replaceChildren(v);
    if(!v&&media.textContent!==status)media.textContent=status
   }
  }
  if(v){
   if(texture?.image!==v){
    resetTexture();texture=new T.VideoTexture(v);texture.colorSpace=T.SRGBColorSpace;
    texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
    screen.material.map=texture;backdrop.visible=true;
    const aspect=v.videoWidth/v.videoHeight/(16/9);
    screen.scale.set(Math.min(1,aspect),Math.min(1,1/aspect),1)
   }
   return
  }
  if(texture)resetTexture();
  const stamp=key+status+(near?Math.floor(now*(low?.008:.015)):'far');
  if(stamp===lastPaint)return;lastPaint=stamp;
  bay(now/1000);
  label('T I D E    /    海 边 放 映',480,72,23);
  label('工位动一动',480,176,55,'#fff7de');
  c.fillStyle='#092438dc';c.fillRect(0,443,960,97);
  label(film.ep+'  '+film.name+'    /    '+(watch?status:'点银幕观影'),480,485,26);
  label('晴川原声    ·    8 期连映',480,521,18,'#a4cacf');
  map.needsUpdate=true
 }
 function title(now){const {film}=clock(now);return '工位动一动 '+film.ep+' · '+film.name}
 return {update,title,clock,films,unlock:deck.unlock,suspend,enlarged,
  soundtrack:()=>({level:Math.min(1,deck.level()*1.4)}),active:()=>root.visible,focused:()=>!!ui&&!ui.hidden,watching:()=>watching,center:[X,Z]}
}
