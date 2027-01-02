// One controller per bay. Browser practice supplies a single local user, the server uses live SSE identities.
export function tableHouse(rules,users,send,now=Date.now,onResult=()=>{}){
 const all=new Map(),mail=new Map(),lastInvite=new Map(),slots=Array.from({length:10},(_,i)=>i+1);
 const owns=id=>[...all.values()].find(r=>r.members.some(p=>p.id===id));
 const guard=(x,msg='牌桌已变化，请重试')=>{if(!x)throw Error(msg)};
 const name=id=>(users.get(id)?.nickname||'潮客')+' · '+(users.get(id)?.badge||id).slice(-4).toUpperCase();
 // Logical sides alternate. Physical arrival spots stay assigned until the guest leaves.
 const human=(id,members=[])=>({id,name:name(id),points:0,bot:false,
  spot:[0,1,2,3,4,5,6,7].find(i=>!members.some(p=>p.spot===i))});
 let serial=0,change=0;
 const label=r=>({room:r.room,kind:r.kind,rounds:r.rounds,round:r.round,status:r.status,host:r.host,
  identity:r.identity,count:r.members.filter(p=>!p.vacant).length,limit:r.limit,rev:r.rev});
 const available=r=>r&&(r.status==='waiting'&&r.members.length<r.limit||r.status==='break'&&r.kind==='mahjong'&&r.members.some(p=>p.vacant));
 const humanSeat=p=>!p.bot&&!p.vacant;
 const complete=r=>r.members.every(p=>!p.vacant&&(p.bot||p.ready));
 const vacate=({spot})=>({spot,name:'空位',points:0,bot:false,vacant:true,ready:false,id:'vacant'+spot});
 function inbox(id){
  const messages=mail.get(id)||[];
  const fresh=messages.filter(x=>x.until>now()&&available(all.get(x.room))&&all.get(x.room).serial===x.serial);
  if(fresh.length)mail.set(id,fresh);else mail.delete(id);
  return fresh
 }
 function snapshot(id){
  const r=owns(id),rooms=slots.map(room=>all.has(room)?label(all.get(room)):{room,status:'empty'});
  let table=null;
  if(r){
   const mine=r.members.findIndex(p=>p.id===id);
   const members=r.members.map((p,i)=>({...p,rank:1+r.members.filter(q=>!q.vacant&&q.points>p.points).length,delta:p.fresh||p.vacant?0:r.delta?.[i]??0}));
   table={...label(r),members,mine,settledDelta:r.kind==='mahjong'&&r.delta?r.delta:undefined,signals:{...r.signals},botDue:r.botDue,until:r.until,serial:r.serial,history:r.history,
    game:r.g?r.members[mine].fresh?{kind:r.kind,reason:r.g.reason,events:[],hand:[]}:rules.view(r.g,mine):null}
  }
  return {type:'club',change,rooms,table,invites:inbox(id)}
 }
 function inform(ids){for(const id of new Set(ids))if(users.has(id))send(id,snapshot(id))}
 function update(r,broad=false){
  r.rev=++change;
  if(broad)inform([...users].filter(([,p])=>p.scene==='cove5').map(([id])=>id));
  else inform(r.members.filter(humanSeat).map(p=>p.id))
 }
 function clean(n){
  for(const [id,list] of mail){
   const rest=list.filter(m=>m.room!==n);if(rest.length)mail.set(id,rest);else mail.delete(id)
  }
 }
 function leave(id){
  if(!users.has(id))mail.delete(id);lastInvite.delete(id);
  const r=owns(id);if(!r)return;
  const i=r.members.findIndex(p=>p.id===id);
  if(r.status==='waiting')r.members.splice(i,1);
  else if(r.kind==='mahjong'&&r.status!=='playing')r.members[i]=vacate(r.members[i]);
  else if(r.kind==='mahjong')Object.assign(r.members[i],{id:'auto'+i,bot:true,temporary:true,name:'本局代打',auto:false});
  else Object.assign(r.members[i],{id:'auto'+i,bot:true,name:r.members[i].name+' · 托管'});
  if(id===r.host)r.host=r.members.find(humanSeat)?.id;
  if(!r.members.some(humanSeat)){all.delete(r.room);clean(r.room)}
  else if(r.status==="break"&&complete(r))return start(r);
  else if(r.status==='playing'&&rules.parallel(r.g))r.botDue=now()+700;
  else if(r.status==='playing'&&r.g.turn===i)r.until=now()+850;
  update(r,true)
 }
 function deadline(r){
  r.phaseRev=change+1;r.botDue=0;
  if(rules.parallel(r.g)){r.botDue=now()+700;r.until=now()+60000;return}
  const delay=['echo','ferry'].includes(r.kind)?4500:r.kind==='spy'?3200:r.kind==='beacon'&&r.g.calls.at(-1)?.step===r.g.steps?1000:
   r.kind==="mahjong"&&r.g.phase==="discard"?1250:700;
  const p=r.members[r.g.turn];
  p.manualUntil=now()+(['response','rescue'].includes(r.g.phase)?15000:60000);
  r.until=p.bot||p.auto?now()+delay:p.manualUntil
 }
 function start(r){
  if(r.round&&r.limit===2)r.members.reverse();
  r.members.forEach(p=>{p.ready=false;delete p.fresh});r.signals={};r.g=rules.create(r.kind,++r.round,r.g,r.limit,r.identity);r.status='playing';r.delta=null;clean(r.room);deadline(r);update(r,true)
 }
 function advance(r,move,seat=r.g.turn){
  const g=r.g,phase=g.phase;rules.act(g,seat,move);
  if(g.win===null){if(!rules.parallel(g)||phase!==g.phase)deadline(r);update(r);return}
  r.delta=rules.points(g);r.members.forEach((p,i)=>p.points+=r.delta[i]);
  if(r.kind==='mahjong')onResult(r.members.map((p,i)=>({id:p.id,bot:p.bot,points:r.delta[i],hu:g.winners.includes(i)})));
  r.history.push({round:r.round,reason:g.reason,who:g.win<0?'':r.members[g.win].name,score:r.members.map(p=>({name:p.name,total:p.points}))});
  if(r.kind==='mahjong')r.members=r.members.map(p=>p.temporary?vacate(p):p);
  r.members.forEach(p=>{p.ready=!!p.bot;p.auto=false});r.status=r.round===r.rounds?'final':'break';r.until=now()+(r.status==='final'?300000:900000);update(r,true)
 }
 function tick(){
  for(const r of all.values()){
   if(r.status==='playing'&&rules.parallel(r.g)){
    const g=r.g,phase=g.phase,timeout=now()>=r.until;
    if(!timeout&&(!r.botDue||now()<r.botDue))continue;
    r.botDue=0;
    for(let i=0;i<4&&phase===g.phase;i++)if((timeout||r.members[i].bot||r.members[i].auto)&&rules.canAct(g,i))advance(r,rules.bot(g,i),i);
    continue
   }
   if(now()<r.until)continue;
   if(r.status==='playing')advance(r,rules.bot(r.g));
   
   else {all.delete(r.room);clean(r.room);update(r,true)}
  }
 }
 function request(id,m){
  guard(users.get(id)?.scene==='cove5','连接已断开');
  const r=owns(id),room=m.room,op=m.op;
  if(op==='list')return snapshot(id);
  if(op==='decline'){mail.set(id,inbox(id).filter(x=>x.room!==room));return snapshot(id)}
  if(op==='leave'){if(r&&m.close)guard(r.round===m.round&&r.status!=='playing','新一局已开始，请确认离桌');if(r&&m.serial!==undefined)guard(m.serial===r.serial);leave(id);return snapshot(id)}
  if(op==='create'){
   guard(!r,'请先离开当前房间');guard(slots.includes(room)&&!all.has(room),'房间已有人');
   guard(typeof m.kind==='string'&&Object.hasOwn(rules.sizes,m.kind)&&([5,10].includes(m.rounds)||['echo','ferry'].includes(m.kind)&&m.rounds===1),'请选择玩法和局数');
   const mystery=['echo','ferry'].includes(m.kind);
   if(mystery)guard([4,5,6].includes(m.limit??4),'请选择四至六人');
   const limit=mystery?(m.limit??4):m.kind==='beacon'?(m.limit??5):rules.sizes[m.kind];
   if(m.kind==='beacon')guard([5,6,7,8].includes(limit),'请选择五至八人');
   const q={identity:m.kind==="beacon"&&m.identity===true,limit,host:id,serial:++serial,room,kind:m.kind,rounds:m.rounds,round:0,status:'waiting',members:[human(id)],history:[],until:now()+600000};
   all.set(room,q);mail.delete(id);update(q,true)
  }else if(op==='accept'||op==='join'){
   guard(!r||op==='accept'&&room!==r.room,'已在其他房间');const q=all.get(room);
   guard(available(q),'该桌已满或已经开局');
   if(m.rev!==undefined&&op==='join')guard(m.rev===q.rev,'桌况有变化，请重新选房');
   if(op==='accept')guard(inbox(id).some(x=>x.room===room&&(!m.inviteSerial||x.serial===m.inviteSerial)),'邀请已失效');
   if(r)leave(id);
   if(q.status==='break'){
    const idx=q.members.findIndex(p=>p.vacant);
    q.members[idx]={...human(id),spot:q.members[idx].spot,fresh:true,ready:false}
   }else q.members.push(human(id,q.members));
   q.until=now()+(q.status==='break'?900000:600000);mail.delete(id);update(q,true)
  }else{
   guard(r&&r.room===room,'当前不在这间房');
   const host=label(r).host===id;
   if(op==='auto'){
    guard(r.status==='playing'&&m.serial===r.serial);
    const i=r.members.findIndex(p=>p.id===id),p=r.members[i];
    if(m.enabled!==undefined)guard(typeof m.enabled==='boolean');
    const desired=m.enabled??!p.auto;if(desired===!!p.auto)return snapshot(id);p.auto=desired;
    if(rules.parallel(r.g)){if(p.auto)r.botDue=Math.min(r.botDue||Infinity,now()+550)}
    else if(r.g.turn===i){if(p.auto){p.manualUntil=r.until;r.until=Math.min(r.until,now()+650)}else r.until=p.manualUntil??r.until}
    update(r)
   }else if(op==='seatBot'){
    guard(host&&r.kind==='mahjong'&&r.status==='break'&&r.serial===m.serial&&r.rev===m.rev,'仅房主可管理局间座位');
    const i=m.index,p=r.members[i];guard(Number.isInteger(i)&&p&&(p.vacant||p.bot));
    if(p.vacant)r.members[i]={id:'cpu'+p.spot,spot:p.spot,bot:true,ready:true,points:0,fresh:true,name:['白帆','阿棠','小满','云朵'][p.spot]+' · 电脑'};
    else r.members[i]=vacate(p);
    if(complete(r))start(r);else update(r,true)
   }else if(op==='next'){
    guard(r.status==='break'&&(m.serial===r.serial&&m.round===r.round||m.rev===r.rev));
    r.members.find(p=>p.id===id).ready=true;
    if(complete(r))start(r);else update(r)
   }else if(op==='say'){
    const seat=r.members.findIndex(p=>p.id===id),at=now();
    guard(r.status==='playing'&&m.serial===r.serial&&Number.isInteger(m.index)&&m.index>=0&&m.index<30);
    guard(!r.signals[seat]||at-r.signals[seat].at>=1800,'请歇一歇再发');
    const to=m.to??seat;guard(Number.isInteger(to)&&to>=0&&to<r.members.length);
    r.signals[seat]={to,index:m.index,at,until:at+4200};change++;inform(r.members.filter(humanSeat).map(p=>p.id))
   }else if(op==='invite'){
    guard(available(r),'本桌已满');
    const target=m.target;guard(users.get(target)?.scene==='cove5'&&owns(target)!==r,'对方已离线或已在本桌');
    const t=now();guard(t-(lastInvite.get(id)??-Infinity)>=1200,'请稍后再邀请');
    const prev=inbox(target);guard(!prev.some(x=>x.room===room),'邀请已发出，等对方回应');
    lastInvite.set(id,t);mail.set(target,[...prev,{...label(r),serial:r.serial,from:name(id),until:t+90000}]);
    change++;inform([target])
   }else{
    guard(m.rev===r.rev||(op==='act'&&r.status==='playing'&&rules.parallel(r.g)&&Number.isInteger(m.rev)&&m.rev>=r.phaseRev&&m.rev<r.rev&&m.serial===r.serial),'桌况已更新');
    if(op==='act'){
     guard(!r.members.find(p=>p.id===id).auto,'请先取消托管');guard(r.status==='playing','尚未开局');advance(r,m.move,r.members.findIndex(p=>p.id===id))
    }else{
     guard(host,'由房主操作');
     if(op==='start'){
      guard(r.status==='waiting');const cap=r.limit;
      guard(r.members.length===cap||m.fill===true,'还有空位，邀请伙伴或选择陪练');
      while(r.members.length<cap){const i=r.members.length;r.members.push({spot:[0,1,2,3,4,5,6,7].find(n=>!r.members.some(p=>p.spot===n)),id:'bot'+i,name:['白帆','阿棠','小满','云朵','小汐','北岸','星野','小夏'][i]+' · 陪练',bot:true,points:0})}
      if(['beacon','echo','ferry'].includes(r.kind))r.members.forEach((m,i)=>m.spot=i);
      if(r.kind==="mahjong")r.members.sort((a,b)=>a.spot-b.spot);
      start(r)
     }
     else if(op==='again'){
      guard(r.status==='final');r.members=r.members.filter(humanSeat);r.members.forEach(p=>p.points=0);
      Object.assign(r,{status:'waiting',round:0,g:null,history:[],delta:null,until:now()+600000});update(r,true)
     }else guard(false,'未知操作')
    }
   }
  }
  return snapshot(id)
 }
 // A verified replacement connection keeps the seat, host role and score.
 function restore(old,id){
  const r=owns(old);if(!r||owns(id)||!users.has(id))return false;
  Object.assign(r.members.find(m=>m.id===old),{id,name:name(id)});
  if(r.host===old)r.host=id;
  mail.delete(old);lastInvite.delete(old);update(r,true);return true
 }
 function rename(id){
  const r=owns(id);if(!r)return;
  const member=r.members.find(m=>m.id===id),next=name(id);
  if(member.name!==next){member.name=next;update(r)}
 }
 return {request,snapshot,tick,leave,restore,rename,voicePeers(id,serial){
  const r=owns(id);
  return r&&r.serial===serial?r.members.filter(p=>humanSeat(p)&&p.id!==id).map(p=>p.id):[]
 },has:id=>!!owns(id)}
}
