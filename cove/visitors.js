// All peers use metres in the same scene. One open EventSource owns one seat.
export function visitors(T,scene,avatar,options,beachClub,fx,onPresence,onConflict,{clock,onGrove,onSand,onFire,onGreet,onSupport,onClub,account,solo=false}){
 const strokes=[];
 let inkSeq=0,packet=null;
 function paint({lines}){
  for(const [x,z,u,v] of lines)onSand?.({x:u,z:v},{x,z})
 }
 const bySeat=new Map(beachClub.seats.map(s=>[s.id,s]));
 const peers=new Map(),clamp=T.MathUtils.clamp;
 let channel,id='',token='',previous=0,sent='',last=-99,pending=false,first=true;
 let tableUser=null,restoring=false;
 const seatKey='tide.seat.resume'+(account?'.'+account.player.id:'');
 let previousSeat;
 try{previousSeat=JSON.parse(sessionStorage.getItem(seatKey))}catch{}
 function rememberSeat(s){
  if(!id||restoring)return;
  previousSeat=s?.table?{previous:id,proof:token}:null;
  try{if(previousSeat)sessionStorage.setItem(seatKey,JSON.stringify(previousSeat));else sessionStorage.removeItem(seatKey)}catch{}
 }
 async function resume(owner){
  if(!previousSeat||previousSeat.previous===id){onClub?.(null);return}
  restoring=true;
  for(const delay of [0,500,1600,2800,...Array(17).fill(4900)]){
   if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
   if(owner!==id)return;
   try{
    const snap=await update.club({op:'restore',...previousSeat});
    if(owner!==id)return;
    restoring=false;rememberSeat(snap);onClub?.({...snap,resumed:true});return
   }catch(e){if(e.message==='原座位已失效')break}
  }
  if(owner===id){restoring=false;onClub?.(null)}
 }
 const label=(name,id)=>name+' · '+(id?id.slice(-4).toUpperCase():'我');
 const local=()=>{avatar.setIdentity(options.kind,label(options.nickname,options.accountID||id));onPresence(id?peers.size+1:0,id)};
 function remove(key){
  const g=peers.get(key);if(!g)return;
  g.a.dispose();fx.drop(key);peers.delete(key);
 }
 function receive(p){
  if(!p?.id||p.id===id||p.scene!=='cove5'||!Number.isFinite(p.x)||!Number.isFinite(p.z))return;
  let g=peers.get(p.id),name=label(p.nickname,p.badge||p.id);
  if(!g){
   g={a:avatar.createGuest(p.kind,name),x:p.x,z:p.z,yaw:p.angle||0,kind:p.kind,name};
   peers.set(p.id,g);onPresence(peers.size+1,id);
  }
  if(g.kind!==p.kind||g.name!==name){g.a.setIdentity(p.kind,name);g.kind=p.kind;g.name=name}
  if(Math.hypot(p.x-g.x,p.z-g.z)>5){g.x=p.x;g.z=p.z}
  if(g.salutation&&(p.state==='walk'||p.state!==g.p?.state&&g.p))g.salutation=null;
  const outfit=JSON.stringify(p.wear||{});
  if(g.wear!==outfit||g.p?.kind!==p.kind){g.a.setWear(p.wear||{});g.wear=outfit}
  g.p=p;g.at=performance.now();
 }
 function connect(){
  if(solo||!/^https?:$/.test(globalThis.location?.protocol||'')||typeof EventSource!=='function')return;
  try{channel=new EventSource('/events?scene=cove5')}catch{return}
  channel.onmessage=e=>{
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.type==='signedOut'){channel.close();id='';account?.expired();return}
   if(m.type==='coinCredit'){account?.credit(m);return}
   if(m.type==='accountStats'){account?.stats(m.stats);return}
   if(m.type==='clock'||m.type==='init'){
    clock.sync(m.serverNow);
    if(m.type==='clock')return;
    clock.refresh();
   }
   if(m.type==='grove'||m.type==='groveUnavailable')return onGrove?.(m.trees);
   if(m.type==='fire')return onFire?.(m.at);
   if(m.type==='sand')return paint(m);
   if(m.type==='tableAudio'){onClub?.(m);return}
   if(m.type==='club'){if(!restoring){rememberSeat(m);onClub?.(m)}return}
   if(m.type==='support'){onSupport?.(m);return}
   if(m.type==='table'){tableUser=m;return}
   if(m.type==='greet'){
    const g=peers.get(m.id);
    if(g&&Number.isFinite(m.at)&&Math.abs(clock.now()-m.at)<2500){
     g.salutation=m;
     if(!m.target||m.target===id)onGreet(g.name,m,m.target===id);
    }
    return;
   }
   if(m.type==='init'){
    for(const key of peers.keys())remove(key);
    id=m.id;token=m.token;tableUser=null;last=-99;sent='';
    strokes.length=0;packet=null;
    for(const e of m.writing||[])paint(e);
    for(const e of m.sky||[])onFire?.(e.at);
    for(const p of m.players||[])receive(p);
    const self=m.players?.find(p=>p.id===id);
    if(!first)onSupport?.();
    if(first&&self)onPresence(peers.size+1,id,self);
    first=false;local();restoring=false;resume(id);
   }else if(m.type==='leave'){remove(m.id);onPresence(peers.size+1,id)}
   else receive(m.player||m);
  };
  channel.onerror=()=>{id='';onClub?.(false);for(const key of peers.keys())remove(key);local()};
 }
 function close(){channel?.close();id='';for(const k of peers.keys())remove(k)}
 function update(t,player,angle,pose,surface,detail,seat){
  if(!id)return;
  const dt=clamp(t-previous,0,.12),k=1-Math.exp(-dt*15);previous=t;
  for(const [key,g] of peers){
   const p=g.p,spot=bySeat.get(p.seat),x=g.x,z=g.z;
   g.x+=(p.x-g.x)*k;g.z+=(p.z-g.z)*k;
   const d=p.angle-g.yaw;g.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*k;
   const moved=Math.hypot(g.x-x,g.z-z),h=surface(g.x,g.z);
   const a=p.action||'',duration=fx.durations[a]||999;
   const phase=clamp((p.progress||0)+Math.min(.18,(performance.now()-g.at)/1000)/duration,0,1);
   g.jump=((g.jump||0)*.3+(p.jump||0)*.7);
   const m={jump:g.jump,draw:a==="draw",action:a,progress:phase,yaw:g.yaw,x:p.aimX,z:p.aimZ,nonce:p.nonce,bite:p.bite,caught:p.caught,seatY:spot?.seatY,recline:spot?.recline};
   if(g.salutation){
    const phase=(clock.now()-g.salutation.at)/2400;
    if(phase>=1)g.salutation=null;
    else {
     const target=g.salutation.target===id?player:peers.get(g.salutation.target);
     m.gesture=g.salutation.gesture;m.greetPhase=clamp(phase,0,1);
     if(target&&!a&&p.seat<0&&['stand','sit'].includes(p.state))m.yaw=Math.atan2(target.x-g.x,g.z-target.z);
    }
   }
   const state=p.state==='walk'?'stand':p.state;
   g.a.update(g.x,h,g.z,g.yaw,state,moved,t,dt,m);
   
   g.a.root.visible=Math.hypot(g.x-player.x,g.z-player.z)>.44;
   fx.gesture(key,g.a,m,{x:g.x,z:g.z,y:h+1.4},t,false);
  }
  if(pending||t-last<.075)return;
  const msg={id,token,x:+player.x.toFixed(3),z:+player.z.toFixed(3),angle:+Math.atan2(Math.sin(angle),Math.cos(angle)).toFixed(3),
   state:pose,seat:seat?.id??-1,nickname:options.nickname,kind:options.kind,action:detail?.action||'',nonce:detail?.nonce||0,
   jump:+(detail?.jump||0).toFixed(3),bite:!!detail?.bite,caught:!!detail?.caught,aimX:detail?.x||0,aimZ:detail?.z||0,progress:Math.round((detail?.progress||0)*100)/100};
  if(!packet&&strokes.length)packet={lines:strokes.splice(0,48),seq:++inkSeq,attempts:0};
  if(packet){msg.lines=packet.lines;msg.inkSeq=packet.seq;packet.attempts++}
  const body=JSON.stringify(msg);if(!msg.lines&&body===sent&&t-last<8)return;
  sent=body;last=t;pending=true;
  fetch('/move',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:globalThis.AbortSignal?.timeout?.(4500)}).then(r=>{
   if(msg.id!==id)return;
   if(r.ok&&packet?.seq===msg.inkSeq)packet=null;
   if(r.status===409)onConflict(msg.seat);
   if(!r.ok)sent='';
  }).catch(()=>sent='').finally(()=>{
   if(msg.id===id&&packet?.attempts>=3)packet=null;
   pending=false
  });
 }
 update.stroke=(p,a=p)=>{
  if(!id)return;
  if(strokes.length>=240)strokes.shift();
  strokes.push([...(a?[a.x,a.z]:[p.x,p.z]),p.x,p.z].map(x=>+x.toFixed(3)))
 };
 update.list=()=>[...peers].map(([id,g])=>({id,name:g.name,nickname:g.p.nickname,kind:g.kind,x:g.x,z:g.z}));
 update.pick=(ray,limit,surface,player)=>{
  const v=new T.Vector3(),sphere=new T.Sphere();let chosen;
  for(const [key,g] of peers){
   if(!g.a.root.visible||(g.z>11.5)!==(player.z>11.5))continue;
   const floor=surface(g.x,g.z),low=['bed','sun','lounger','sit'].includes(g.p.state);
   for(const h of low?[.44,.77]:[.56,1,1.25]){
    sphere.center.set(g.x,floor+h,g.z);sphere.radius=.34;
    if(ray.intersectSphere(sphere,v)){
     const distance=ray.origin.distanceTo(v);
     if(distance<limit){chosen=key;limit=distance}
    }
   }
  }
  return chosen;
 };
 update.greet=async(gesture,target='')=>{
  if(!id)return target?404:0;
  try{
   const r=await fetch('/greet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,token,target,gesture})});
   return r.status;
  }catch{return 503}
 };
 update.occupied=seat=>[...peers.values()].some(g=>g.p?.seat===seat);
 update.identity=local;
 update.online=()=>!!id;
 update.audio=async m=>{
  if(!id)throw Error('尚未连接');
  const response=await fetch('/api/v1/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...m,id,token}),signal:AbortSignal.timeout(3500)});
  if(!response.ok&&response.status!==429)throw Error('语音连接失败')
 };
 update.club=async m=>{
  if(restoring&&m.op!=='restore')throw Error('正在恢复原座位，请稍候');
  const me=id;if(!me)throw Error('等待连接海湾');
  const r=await fetch('/api/v1/club',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...m,id,token}),signal:globalThis.AbortSignal?.timeout?.(8000)});
  const reply=await r.json();
  if(me!==id)throw Error('已重新连接');
  if(reply.state)onClub?.(reply.state);
  if(!r.ok)throw Error(reply.error||'牌桌暂不可用');
  rememberSeat(reply);return reply
 };
 update.busy=()=>!!(tableUser?.id&&tableUser.id!==id&&tableUser.until>clock.now());
 update.reserve=async(ticket,release=false)=>{
  const owner=id;if(!owner)return 403;
  try{
   const r=await fetch('/api/v1/table',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id,token,ticket,release}),signal:globalThis.AbortSignal?.timeout?.(3000)});
   return owner===id?r.status:403;
  }catch{return 503}
 };
 local();connect();globalThis.addEventListener?.('pagehide',close);
 globalThis.addEventListener?.('pageshow',e=>{if(e.persisted)connect()});
 return update;
}
