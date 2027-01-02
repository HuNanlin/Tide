import {warTable} from './war.js';
import {fogCall} from './fogvoice.js';
export function teaLounge({gameCalls=()=>"",ui,others,clock,solo,club,options,rules,tableHouse,seatPlayers=()=>{},enter,near,ready}){
 const offline=solo||location.protocol==='file:',now=()=>clock.now();
 const labels={landlord:'斗地主',mahjong:'四川麻将',chess:'象棋',jump:'跳棋',...rules.party.labels};
 const help={...rules.party.help,
  landlord:'三人 · 叫分 1–3，最高分为地主，全不叫由首家以 1 分坐庄。顺子从五张起，连对三对起，支持飞机、四带二、炸弹和王炸。炸弹翻倍，地主输赢双倍，农民共同胜负。',

  chess:'两人 · 红先，点棋子再点亮格。将死、困毙或认输结束，胜 +1 负 −1。三次重复或连续 120 步无吃子和局，每局换边。',
  jump:'两人 · 点一枚弹珠，再选相邻空穴或连续跳跃的终点。先占满对面十穴获胜，对方滞留的棋子计作占位。胜 +1 负 −1，三次重复和局，每局换边。'
 };
 const phrases='👋大家好 🫖喝杯茶 😄今天手气好 🥰合作愉快 🙏多多关照 🤝好久不见 🤔让我想想 😅差一点 🫣不敢看 😂笑死我了 😭太难了 😎稳住 🤫悄悄听牌 🥳漂亮 👏打得好 😮还有这手 🐢慢慢来 ⏳稍等一下 🧊冷静冷静 🔥状态来了 🍀借点好运 🌊时来运转 🐟摸条大鱼 🍵喝口水 🐼别紧张 🤯看不懂了 🙈手滑了 💪再来一把 🌙晚安啦 🫶谢谢大家'.split(' ');
 const canPlay=r=>r.game.canAct??(r.game.turn===r.mine);
 const bubble=(r,j)=>{return Object.entries(r.signals||{}).filter(([i,m])=>(m.to??+i)===j&&m.until>now()).map(([i,m])=>'<span class="seatSay" data-sender="'+i+'" data-receiver="'+j+'" data-until="'+m.until+'">'+(+i===j?'':(+i+1)+'号送来 ')+phrases[m.index]+'</span>').join('')};
 let hintPage=0;
 let standingUp=false,entered=-1,recipient=-1,identity=true,castSize=4,rollAt=0;
 const isCase=k=>k==='echo'||k==='ferry';
 function guide(kind,classic=identity){
  if(kind==='beacon'&&classic)return '<div class="warBrief"><b>身份对抗 · 先看自己的目标</b><p>主公与护卫消灭叛军和间谍。叛军击败主公。间谍必须独自存活。</p><p>选将 → 自动摸两张 → 点亮牌和目标 → 结束回合 → 弃到当前体力。普通出牌不限，斩击和火攻合计一次，绝技全局一次。</p><p>被攻击时选格挡或承伤。濒危时从本人起依次询问有回春的玩家，没人救援则出局。击败叛军摸三张，主公误杀护卫弃光手牌与护甲。四十轮仍未决则和局。</p></div>';

  if(kind==='beacon')return '<div class="warBrief"><b>王城攻防 · 五轮决胜</b><p>主公、护卫守住五轮。叛军击败主公。间谍亲手击伤三名不同玩家。</p><p>每回合摸两张，最多用两张。先选牌，再点武将。点将牌可查看绝技。</p></div>';
  if(kind!=='mahjong')return '<ol class="howTo">'+help[kind].split('。').filter(Boolean).map(x=>'<li>'+x+'</li>').join('')+'</ol>';
  return '<section class="howTo"><h3>血战到底 <small>四人 · 108 张</small></h3>'+
   '<ol><li><b>换三张</b>全桌共用一颗骰子，1、4 传下家，2、5 传对家，3、6 传上家。四家同时选同花色三张，确认后按本局方向交换。</li><li><b>定缺</b>选万、筒、条中的一门。出牌顺序自由，胡牌前须清掉缺门。</li><li><b>行牌</b>点选后再点一次打出。可碰、杠、抢补杠，不可吃。允许一炮多响。</li><li><b>收局</b>胡牌后观战，三家胡牌或牌墙摸完就结算。</li></ol>'+
   '<h4>番数与得分</h4><table><tbody><tr><th>平胡</th><td>底分 1 分，每番翻倍，最高 8 分</td></tr><tr><th>＋1 番</th><td>碰碰胡、每根、杠上花、杠上炮、抢杠胡</td></tr><tr><th>＋2 番</th><td>清一色、七对</td></tr><tr><th>支付</th><td>点炮者付。自摸时每位未胡者再多付 1 分</td></tr><tr><th>杠分</th><td>直杠由点杠者付 2 分。暗杠、补杠由未胡者各付 2 分、1 分</td></tr><tr><th>流局</th><td>花猪赔 8 分，未听者退杠并按听牌者最大牌分赔付</td></tr></tbody></table>'+
   '<p>例　清一色七对共 4 番，按 3 番结算。自摸时每家付 9 分。</p></section>'
 }
 const picker=()=>'<div class="recipients">发送给 '+data.table.members.map((m,j)=>btn('recipient:'+j,(j+1)+' · '+safe(m.name.split(' · ')[0]),(recipient<0?data.table.mine:recipient)===j?'lit':'')).join('')+'</div><div class="sayGrid">'+phrases.map((p,i)=>{
  const [icon,...text]=Array.from(p);
  return btn('say:'+i,'<span aria-hidden="true">'+icon+'</span><b>'+text.join('')+'</b>')
 }).join('')+'</div>';
 const seenWins=new Set();
 const fanText=e=>e.patterns?' · '+e.patterns.join(' ' )+' '+e.fan+'番'+(e.fan>e.paidFan?'（按'+e.paidFan+'番）':'')+' +'+e.points+'分':'';
 const safe=x=>String(x).replace(/[&<>"']/g,k=>'&#'+k.charCodeAt(0)+';');
 const sign=x=>x>0?'+'+x:String(x);
 const num=i=>String(i).padStart(2,'0');
 const name=i=>num(i)+' · '+safe(club.rooms[i-1]?.title||'海湾');
 const btn=(key,html,cls='',disabled=false)=>'<button type="button" class="lbtn '+cls+'" data-club="'+key+'" '+(disabled?'disabled':'')+'>'+html+'</button>';
 const bar=(...items)=>'<div class="bar">'+items.join('')+'</div>';
 let data=null,room=0,kind='mahjong',rounds=5,selected=[],from=-1,ask='',pending=false,feedback='',lastKey='',lastTick=0,lastPeers='',lastInvite='';
 const localUsers=new Map([['self',{scene:'cove5',nickname:options.nickname}]]);
 const practice=offline?tableHouse(rules,localUsers,()=>{},now):null;
 // Opt-in mono table audio. Each 256 ms frame is relayed only to listeners at this table.
 let radio=null;
 function speakingNames(){
  const r=data?.table,v=radio;
  if(!v||!r||v.serial!==r.serial)return '';
  return r.members.flatMap((m,i)=>!m.bot&&!m.vacant&&v.talking.get(m.id)>v.ctx.currentTime?[(i+1)+'号 '+(i===r.mine?'我':m.name.split(' · ')[0])]:[]).join('、')
 }
 function renderTalkers(){
  const bar=ui.$('tableTalkers');if(!bar)return;
  const names=speakingNames();
  bar.hidden=!names;
  if(names)bar.textContent='🎙 正在说话　'+names
 }
 function lightVoice(v,id,until){
  v.talking.set(id,until);renderTalkers();
  clearTimeout(v.timer);v.timer=setTimeout(function expire(){
   if(v!==radio)return;
   renderTalkers();
   if(speakingNames())v.timer=setTimeout(expire,100)
  },110)
 }
 function level(pcm){
  let energy=0;
  for(let i=0;i<pcm.length;i++)energy+=pcm[i]*pcm[i];
  return Math.sqrt(energy/pcm.length)
 }
 const radioBar=()=>offline?'':btn('listen',radio?'退出语音':'加入语音')+(radio?btn('mic',radio.stream?'关麦':radio.asking?'授权中':'开麦',radio.stream?'directExit':'gold'):'');
 function mute(v){
  if(!v)return;
  v.talking.delete(data?.table?.members[data.table.mine]?.id);renderTalkers();
  v.stream?.getTracks().forEach(t=>t.stop());v.input?.disconnect();v.node?.disconnect();v.stream=null
 }
 function disconnect(){
  const v=radio;if(!v)return;
  radio=null;clearTimeout(v.timer);mute(v);v.ctx.close().catch(()=>{});others.audio({op:'listen',enabled:false,serial:v.serial}).catch(()=>{})
 }
 async function connectAudio(r,k){
  try{
   if(k==='listen'){
    if(radio){disconnect();return}
    const ctx=new AudioContext({sampleRate:16000}),v=radio={ctx,serial:r.serial,ends:new Map(),talking:new Map(),busy:0};
    await ctx.resume();if(v!==radio)return;
    await others.audio({op:'listen',enabled:true,serial:v.serial});
    if(v===radio)ui.note('已加入同桌语音 · 麦克风关闭')
   }else{
    const v=radio;if(!v||v.asking)return;
    if(v.stream){mute(v);return}
    v.asking=true;refresh();
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(v!==radio){stream.getTracks().forEach(t=>t.stop());return}
    v.asking=false;v.stream=stream;
    v.input=v.ctx.createMediaStreamSource(stream);v.node=v.ctx.createScriptProcessor(4096,1,1);
    v.input.connect(v.node);v.node.connect(v.ctx.destination);
    stream.getAudioTracks()[0].onended=()=>{if(v.stream===stream){mute(v);refresh()}};
    v.node.onaudioprocess=e=>{
     if(v.stream!==stream||v.busy>=3)return;
     const a=e.inputBuffer.getChannelData(0),pcm=Int16Array.from(a,x=>Math.max(-1,Math.min(1,x))*32767);
     const volume=level(pcm);
     if(volume<45)return;
     if(volume>=185)lightVoice(v,r.members[r.mine].id,v.ctx.currentTime+.56);
     v.busy++;others.audio({serial:v.serial,audio:btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)))}).catch(()=>{
      if(v===radio){disconnect();refresh();ui.note('语音中断，请重新加入')}
     }).finally(()=>v.busy--)
    }
   }
  }catch{disconnect();ui.note('语音不可用，请检查网络、浏览器与麦克风权限')}
  finally{refresh()}
 }
 function hear(m){
  const v=radio;if(v?.serial!==m.serial||!data?.table?.members.some(p=>p.id===m.from))return;
  const c=v.ctx,b=c.createBuffer(1,4096,16000),pcm=new Int16Array(Uint8Array.from(atob(m.audio),x=>x.charCodeAt(0)).buffer);
  b.copyToChannel(Float32Array.from(pcm,x=>x/32768),0);
  const at=Math.max(c.currentTime+.025,v.ends.get(m.from)||0);if(at>c.currentTime+.6)return;
  const src=c.createBufferSource();src.buffer=b;src.connect(c.destination);src.start(at);v.ends.set(m.from,at+b.duration);
  if(level(pcm)>=185)lightVoice(v,m.from,at+b.duration+.32)
 }
 globalThis.addEventListener?.('pagehide',disconnect);
 globalThis.document?.addEventListener?.('visibilitychange',()=>{if(document.hidden&&radio){disconnect();refresh()}});
 function refresh(){
  if(ui.page!=='club')return;
  const panel=ui.$('panel'),top=panel.scrollTop,opened=ui.$('clubRules')?.open;
  const clue=ui.$('spyClue'),draft=clue?.value,focus=clue&&globalThis.document?.activeElement===clue;
  const host=ui.$('content'),scroll=drawer&&host.querySelector?.('.sheet-'+drawer)?.scrollTop;
  const hand=host.querySelector?.('.warScroll')?.scrollLeft;
  const pages=['dossier','archive','comparison'].map(k=>host.querySelector?.('.'+k)?.open);
  host.innerHTML=html();
  ['dossier','archive','comparison'].forEach((k,i)=>{const el=host.querySelector?.('.'+k);if(el&&pages[i]!=null)el.open=pages[i]});
  if(hand&&host.querySelector?.('.warScroll'))host.querySelector('.warScroll').scrollLeft=hand;
  if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   const seats=host.querySelectorAll?.('.mjSeat,.warSeat,.seatName');
   for(const b of host.querySelectorAll?.('.seatSay[data-sender]')||[]){
    const {sender,receiver,until}=b.dataset,key='gift/'+sender+'/'+until;
    if(sender===receiver||seenWins.has(key)||!seats?.[sender]||!seats[receiver])continue;
    seenWins.add(key);
    const [a,z]=[sender,receiver].map(i=>seats[i].getBoundingClientRect());
    const dx=a.x+a.width/2-z.x-z.width/2,dy=a.y+a.height/2-z.y-z.height/2;
    b.animate?.([{translate:dx+'px '+dy+'px',opacity:0},{translate:dx*.5+'px '+(dy*.5-34)+'px',opacity:1},{translate:'0 0'}],{duration:540,easing:'ease-out'})
   }
  }
  const sheet=host.querySelector?.('.mjDrawer,.warSheet');
  if(sheet&&scroll)sheet.scrollTop=scroll;
  for(const node of host.querySelectorAll?.('[data-win]')||[]){
   if(seenWins.has(node.dataset.win))continue;
   seenWins.add(node.dataset.win);
   if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    node.animate?.([{transform:'translateY(6px) scale(.92)'},{transform:'translateY(0) scale(1)'}],{duration:270,easing:'ease-out'})
  }
  if(draft&&ui.$('spyClue')){ui.$('spyClue').value=draft;if(focus)ui.$('spyClue').focus()}
  if(opened&&ui.$('clubRules'))ui.$('clubRules').open=true;panel.scrollTop=top
 }
 function badge(){
  const b=ui.$('returnClub'),r=data?.table,n=data?.invites.filter(m=>m.until>now()).length;
  b.hidden=!n&&!r;
  b.textContent=n?'查看棋牌邀请 · '+n:r?.kind==='mahjong'&&r.status==='break'?'返回牌桌 · 下一局准备':r?(r.status==='playing'&&canPlay(r)?'返回牌桌 · 轮到你 · ':'返回牌桌 · ')+num(r.room)+' 室':n?'棋牌邀请 · '+n:'';
  if(r?.kind==='mahjong'&&r.status==='playing'&&!n){
   const row=r.game.hand.map(i=>mini(i)).join('');
   b.innerHTML='<span>'+b.textContent+'</span><span class="pocketRack">'+row+'</span>'
  }
  b.classList.toggle('turn',!!n||!!r&&r.status==='playing'&&canPlay(r))
 }
 function apply(next){
  if(data&&next.change<data.change)return;

  const r=next.table,key=r?r.serial+':'+r.rev:'';
  const inv=next.invites.map(v=>v.serial+':'+v.until).join(',');
  const changed=JSON.stringify(r?.signals)!==JSON.stringify(data?.table?.signals)||key!==lastKey||lastInvite!==inv||!data||!r&&next.change!==data.change;
  if(key!==lastKey){
   beaconPick="";
   if(drawer.startsWith('seat')&&(!r||r.serial!==data?.table?.serial||r.round!==data?.table?.round))drawer='';
   if(radio&&radio.serial!==r?.serial)disconnect();
   const old=data?.table;
   if(!(r?.game?.ready&&r.game.canAct&&old?.serial===r.serial&&old.round===r.round&&old.game?.phase===r.game.phase))selected=[];
   from=-1;feedback='';
   if(ask==='give'||!r||lastKey.split(':')[0]!==String(r.serial))ask='';
   if(!r)room=0
  }
  if(r&&r.serial!==data?.table?.serial){
   if(!r.round)room=r.room
  }
  observe(r,next.resumed?null:data?.table);data=next;if(quickBeacon&&!r)pickBeaconRoom();lastKey=key;lastInvite=inv;if(!r)entered=-1;if(r&&!r.round&&r.serial!==entered){entered=r.serial;enter(r.room,r.members[r.mine].spot)}badge();if(changed)refresh()
 }
 function receive(m){
  if(offline)return;
  if(m?.type==='tableAudio')return hear(m);
  if(!m){disconnect();silenceFog()}
  if(m===false&&data?.table){feedback='连接中断，正在尝试恢复座位…';refresh();return}
  if(!m){club.showGame?.(null);if(data?.table?.round)seatPlayers(null);data=null;lastKey='';ask='';room=0;selected=[];from=-1;badge();refresh();if(m===null)sync();return}
  if(m.resumed){lastKey='';feedback='';ask='';selected=[]}
  apply(m);if(m.resumed&&m.table){seatPlayers(m.table);ui.open('club');ui.note('已回到原座位')}
 }
 async function sync(){
  try{apply(offline?practice.snapshot('self'):await others.club({op:'list'}))}
  catch{if(!data)refresh()}
 }
 function open(n,quick=false){
  quickBeacon=!!quick&&!data?.table;beaconPick='';
  ask='';drawer='';unlock();if(data?.table?.round)seatPlayers(data.table);
  if(!data?.table){room=n??Math.max(0,near());feedback='';ask=''}
  if(offline){localUsers.get('self').nickname=options.nickname;apply(practice.snapshot('self'))}
  if(quickBeacon)pickBeaconRoom();
  ui.open('club');if(!offline)sync()
 }
 async function send(op,fields={}){
  if(pending)return;
  const r=data?.table;
  const m={op,room:r?.room??room,rev:r?.rev,serial:r?.serial,...fields};
  pending=true;feedback='';
  try{
   const next=offline?practice.request('self',m):await others.club(m);
   apply(next);
   if(op==='invite')feedback='邀请已送达 · 90 秒有效';
   if(op==='leave'){if(fields.close)ui.open('');room=0;standingUp=!ready()&&near()>=0;ui.note('已离桌，可自由走动')}
   if(['create','join','accept'].includes(op))ui.open('club')
  }catch(e){
   feedback=e.name==='Error'?e.message:'未收到答复，正在核对桌况';
   await sync()
  }finally{pending=false;refresh()}
 }
 function tick(){
  if(radio&&ui.page!=='club')disconnect();
  if(!offline&&!data)return;
  if(standingUp&&ready()){standingUp=false;if(!data?.table)refresh()}
  if(practice&&data?.table&&(now()>=data.table.until||data.table.botDue&&now()>=data.table.botDue)){practice.tick();apply(practice.snapshot('self'))}
  const sec=Math.floor(now()/1000);if(lastTick===sec)return;lastTick=sec;
  if(data?.invites.some(m=>m.until<=now())){data.invites=data.invites.filter(m=>m.until>now());badge();refresh()}
  if(ui.page!=='club')return;
  const r=data?.table;
  if(r?.status==='waiting'||r?.status==='break'){
   const key=JSON.stringify(others.list().map(p=>p.name));if(key!==lastPeers){lastPeers=key;refresh()}
  }
  ui.$("content")?.querySelectorAll?.(".seatSay").forEach(el=>{if(+el.dataset.until<=now())el.remove()});
  const el=ui.$('turnTime');if(el&&r)el.textContent=seconds(r)
 }
 const seconds=r=>{
  const left=Math.max(0,Math.ceil((r.until-now())/1000));
  return r.kind==='mahjong'&&r.status==='break'?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):left+' s'
 };
 const time=r=>'<time id="turnTime">'+seconds(r)+'</time>';
 let guesses={},fullEffects=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 try{
  const saved=localStorage.getItem('tide.war.effects');
  if(saved!==null)fullEffects=saved==='full'
 }catch{}
 let beaconPick='',quickBeacon=false,capacity=5;
 function pickBeaconRoom(){
  if(!data||data.table)return;
  const slot=data.rooms.find(t=>t.kind==='beacon'&&t.status==='waiting'&&t.count<t.limit)||data.rooms.find(t=>t.status==='empty');
  room=slot?.room||0;kind='beacon';if(rounds===1)rounds=5;quickBeacon=false;
  if(!room)feedback='包房都在对局，稍后再试'
 }
 function lobby(){
  const inv=data.invites.filter(m=>m.until>now()).map(m=>'<div class="invite"><b>'+safe(m.from)+'</b> 邀你加入 '+name(m.room)+'<p>'+labels[m.kind]+' · '+m.rounds+' 局</p>'+
   bar(btn('accept:'+m.room,'应邀入座','gold'),btn('decline:'+m.room,'婉拒'))+'</div>').join('');
  if(standingUp&&!ready())return inv+'<p>正在起身，马上返回大厅…</p>';
  if(!ready()||near()<0)return inv+btn('reach','前往棋牌别墅','gold');
  if(!room)return inv+bar(btn('case:echo','剧本杀 · 零点重播'),btn('case:ferry','剧本杀 · 雾港末班船'))+btn('quick','战国争锋 · 5–8 人 · 身份对抗','gold')+'<p>选择一间包房 · 可邀请海湾里的伙伴</p><div class="louGrid">'+data.rooms.map(v=>btn('room:'+v.room,'<small>'+num(v.room)+'</small><strong>'+safe(club.rooms[v.room-1].title)+'</strong><span>'+
   (v.status==='empty'?'空闲':labels[v.kind]+' · '+(v.status==='waiting'||v.status==='break'&&v.count<v.limit?v.count+'/'+v.limit+' · 可加入':v.status==='break'?'局间准备':'对局中'))+'</span>','room '+v.status)).join('')+'</div>';
  const t=data.rooms[room-1];
  let out=inv+bar(btn('back','‹ 大厅'),'<b>'+name(room)+'</b>',btn('visit','走去看看'));
  if(t.status!=='empty')return out+'<h3>'+labels[t.kind]+' · '+t.rounds+' 局 · '+t.count+'/'+t.limit+' 人</h3>'+
   (['waiting','break'].includes(t.status)&&t.count<t.limit?btn('join','加入牌桌','gold'):'<p>本桌已满或正在对局，暂时无法加入。</p>')+guide(t.kind,t.identity);
  const allies=Math.floor((capacity-1)/2);
  const config=isCase(kind)?bar(...[4,5,6].map(n=>btn('cast:'+n,n+' 人',castSize===n?'lit':''))):kind==='beacon'?bar(btn('identity','身份对抗',identity?'lit':''),btn('siege','五轮守城',!identity?'lit':''))+'<section class="fogSetup"><div class="bar"><b>开桌人数</b>'+[5,6,7,8].map(n=>btn('capacity:'+n,n+' 人',capacity===n?'lit':'')).join('')+'</div><p>正方 · 主公 1 人　护卫 '+(allies-1)+' 人<br>反方 · 叛军 '+(capacity-allies-1)+' 人　独立 · 间谍 1 人</p></section>':'';
  return out+'<div class="variants">'+Object.entries(labels).map(([k,v],i)=>btn('kind:'+k,'<i>'+['♠','中','帥','✶','战','谜','●','◐','◉','⚓'][i]+'</i>'+v+'<small>'+(isCase(k)?'4–6':k==='beacon'?'5–8':rules.sizes[k])+' 人</small>',k===kind?'lit':'')).join('')+'</div>'+
   config+bar(...(isCase(kind)?[1,5,10]:[5,10]).map(n=>btn('rounds:'+n,n+' 局',n===rounds?'lit':'')),btn('create','开桌入座','gold'))+guide(kind)
 }
 function guests(r){
  const seats=r.members.map((p,i)=>'<div class="seatName '+(i===r.mine?'mine ':'')+(r.game?.turn===i&&r.status==='playing'?'active':'')+'">'+(r.status==='playing'?btn('recipient:'+i,['🦦','🐈','🐇','🐼','🦊','🐯'][i%6],'avatarBtn'):'')+'<small>'+
   (r.game?.board?i?(r.kind==='chess'?'黑方':'青方'):'红方':r.game?.boss===i?'地主':(i+1)+' 号位')+(p.id===r.host?' · 房主':'')+(p.auto?' · 托管':'')+'</small><b>'+safe(p.name)+(i===r.mine?' (我)':'')+'</b><span>'+sign(p.points)+' 分'+
   (r.game?.counts?'　'+r.game.counts[i]+' 张':'')+'</span>'+bubble(r,i)+'</div>').join('');
  return '<div class="louSeats">'+seats+'</div>'
 }
 function waiting(r,host){
  const free=r.limit-r.count;
  const peers=others.list().filter(p=>!r.members.some(m=>m.id===p.id));
  return '<h3>等待入座　'+r.count+' / '+r.limit+'</h3>'+guests(r)+
   (free&&!offline?'<h3>邀请海湾伙伴</h3><div class="peerList">'+(peers.map(p=>btn('invite:'+p.id,safe(p.name)+'　＋')).join('')||'<p>暂无其他在线伙伴</p>')+'</div>':'')+
   bar(host?btn(free?'fill':'start',free?'用 '+free+' 名陪练补齐并开局':'全员开局','gold'):'房主准备开局')+
   guide(r.kind,r.identity)
 }
 const ranks=['3','4','5','6','7','8','9','10','J','Q','K','A','2','小王','大王'];
 const tile=i=>i<27?'一二三四五六七八九'[i%9]+'万筒条'[Math.floor(i/9)]:'东南西北中发白'[i-27];
 let live=false,ac,voice=!!(gameCalls()||fogCall(0,0)),sound=true,drawer='',heard='',lastCue=0;
 const narrators=['晓晓','晓伊','云希','云健','云扬'],styles=['自然女声','明快女声','清朗男声','有力男声','沉稳男声'];
 let speaker=0,requestId=0;
 try{const old=localStorage.getItem('tide.mahjong.voice');if(old==='off')voice=false;else if(old?.startsWith('neural-')&&narrators[old.slice(7)])speaker=+old.slice(7)}catch{}
 const voices=()=>'<h3>报牌声音</h3><p>微软神经语音 · 麻将与战国争锋共用。点选试听，仅自己生效。</p>'+narrators.map((name,i)=>btn('speaker:'+i,'<strong>'+name+'</strong> '+styles[i]+(voice&&sound&&speaker===i?'　✓':'　▷'),'voicePick'+(voice&&sound&&speaker===i?' lit':''))).join('')+btn('voice',voice&&sound?'关闭报牌':'打开报牌');
 let recording,loading,playing,deferred;
 // Only public, accepted card plays enter this queue. Never infer names from hands or the text log.
 const fogBuffers=new Map(),fogSources=new Set();
 let fogEpoch=0,fogTail=0,fogQueue=Promise.resolve();
 function silenceFog(){
  fogEpoch++;fogTail=0;fogQueue=Promise.resolve();
  for(const source of fogSources)try{source.stop()}catch{}
  fogSources.clear()
 }
 function sayFog(card){
  if(!voice||!sound||!ac||globalThis.document?.hidden)return;
  const id=speaker,epoch=fogEpoch,key=id*8+card;
  fogQueue=fogQueue.then(async()=>{
   if(epoch!==fogEpoch)return;
   if(!fogBuffers.has(key)){
    const raw=fogCall(id,card);
    if(!raw)throw Error('缺少报牌录音');
    const decoded=await ac.decodeAudioData(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer);
    fogBuffers.set(key,decoded)
   }
   if(epoch!==fogEpoch||ac.state!=='running'||globalThis.document?.hidden)return;
   const src=ac.createBufferSource(),vol=ac.createGain();
   src.buffer=fogBuffers.get(key);vol.gain.value=.86;
   src.connect(vol).connect(ac.destination);
   src.onended=()=>{fogSources.delete(src);vol.disconnect()};
   const start=Math.max(ac.currentTime+.015,fogTail);
   src.start(start);fogSources.add(src);fogTail=start+src.buffer.duration+.045
  }).catch(()=>{if(epoch===fogEpoch){feedback='这张牌的语音暂时无法播放';refresh()}})
 }
 function unlock(){
  if(!sound||!globalThis.AudioContext)return;
  try{
   ac??=new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{});
   if(!quickBeacon&&(data?.table?.kind??kind)!=='beacon'&&!loading&&voice&&gameCalls(speaker)){
    const id=++requestId;
    loading=true;
    const bytes=Uint8Array.from(atob(gameCalls(speaker)),x=>x.charCodeAt(0));
    ac.decodeAudioData(bytes.buffer).then(b=>{if(id!==requestId)return;recording=b;if(deferred&&now()-deferred.at<1200)speak(deferred.index,deferred.side);deferred=null}).catch(()=>{if(id!==requestId)return;loading=false;voice=false;feedback='语音包暂不可用';refresh()})
   }
  }catch{}
 }
 function speak(index,side){
  if(!voice||!sound||index==null||!ac)return;
  if(!recording){deferred={index,side,at:now()};return}
  const src=ac.createBufferSource(),gain=ac.createGain(),t=ac.currentTime+.045;
  const pan=ac.createStereoPanner?.();if(pan){pan.pan.value=[0,.36,0,-.36][side];pan.connect(ac.destination)}
  if(playing){playing.gain.gain.setTargetAtTime(0,t-.035,.009);playing.src.stop(t)}
  src.buffer=recording;src.connect(gain).connect(pan||ac.destination);
  const samples=recording.getChannelData(0),hz=recording.sampleRate;
  const begin=index*1.5,end=begin+1.5;
  let first=Math.round(begin*hz),last=Math.floor(end*hz)-1;
  while(first<last&&Math.abs(samples[first])<.014)first++;
  while(last>first&&Math.abs(samples[last])<.014)last--;
  const offset=Math.max(begin,first/hz-.055),len=Math.min(end,last/hz+.09)-offset;
  if(len<.1)return;
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.9,t+.009);gain.gain.setValueAtTime(.9,t+len-.025);gain.gain.linearRampToValueAtTime(0,t+len);
  src.start(t,offset,len);playing={src,gain};src.onended=()=>{if(playing?.src===src)playing=null;pan?.disconnect()}
 }
 function cue(e,side){
  if(!sound||globalThis.document?.hidden||!ac||ac.state!=='running')return;
  const discard=e.action==='打出',idx=discard?e.tile:({'碰':27,'明杠':28,'暗杠':28,'补杠':28,'胡':29,'自摸':30,'抢杠胡':31,'杠上花':32,'杠上炮':33})[e.action];
  if(idx==null)return;
  speak(idx,side);
  // A felt-damped ivory impact with a quieter second contact.
  const hits=discard?[0,.041]:idx===27?[0,.092]:idx===28?[0,.072,.144]:[0,.082,.184];
  const pan=ac.createStereoPanner?.();if(pan){pan.pan.value=[0,.55,0,-.55][side];pan.connect(ac.destination)}
  hits.forEach((d,j)=>{
   const at=ac.currentTime+d,buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*.088),ac.sampleRate),a=buf.getChannelData(0);
   const rate=1+Math.random()*.08;
   for(let i=0;i<a.length;i++){
    const t=i/ac.sampleRate;
    a[i]=(.23*Math.sin(1880*t)+.12*Math.sin(7480*t*rate)+.086*Math.sin(14920*t*rate)) *Math.exp(-t*92)+.3*(Math.random()-.5)*Math.exp(-t*285)
   }
   const hit=ac.createBufferSource(),amp=ac.createGain();amp.gain.value=j?.26:.52;hit.buffer=buf;hit.connect(amp).connect(pan||ac.destination);hit.start(at)
  });
  if(pan)setTimeout(()=>pan.disconnect(),550)
 }
 function observe(r,prev){
  const playing=r?.round>0;
  if(prev?.serial!==r?.serial||prev?.round!==r?.round||prev?.mine!==r?.mine){
   recipient=-1;seenWins.clear();guesses={}
  }
  if(r?.game?.kind==='beacon')r.game.sides.forEach((side,i)=>{if(side!=null)delete guesses[i]});
  if(r?.rev!==prev?.rev||r?.serial!==prev?.serial)club.showGame?.(r?.kind==='mahjong'&&r.status!=='playing'?null:r,artwork);
  if(!playing&&prev?.round){live=false;seatPlayers(null)}
  if(playing&&(!prev?.round||prev.round!==r.round||prev.serial!==r.serial||r.members.some((m,i)=>m.id!==prev.members[i]?.id)))seatPlayers(r);
  const g=r?.game,e=g?.events?.at(-1);
  if(!playing||r.serial!==prev?.serial||r.round!==prev?.round)silenceFog();
  else if(g?.kind==='beacon'&&prev.game?.kind==='beacon'&&prev.status==='playing'){
   for(const call of g.calls??[])if(call.step>prev.game.steps)sayFog(call.card);
   if(ui.page==='club')warTable.animate(ui.$('panel'),g.effects?.filter(e=>e.step>prev.game.steps)??[],fullEffects)
  }
  if(g?.kind==='mahjong'&&prev?.serial===r.serial&&prev?.status==='playing'&&r.status!=='playing'&&g.winners.length<3)speak(34,0);
  if(!playing||prev?.round!==r.round){rollAt=now();drawer='';heard='';lastCue=0}
  if(g?.kind==='mahjong'&&r.status==='playing'){
   if(g.phase==='exchange'&&(prev?.round!==r.round||!prev?.game))speak(35,0);
   if(g.phase==='lack'&&prev?.game?.phase==='exchange')speak(36,0)
  }
  if(!e)return;
  const id=[r.serial,r.round,e.step,e.action].join('/');
  if(id!==heard){
   heard=id;
   if(prev?.serial===r.serial&&prev.round===r.round){lastCue=now();cue(e,(e.seat-r.mine+4)%4)}
  }
 }
 const positions=['自己','下家','对家','上家'];
 const suitOf=i=>Math.floor(i/9);
 // One high-resolution engraving for all surfaces, including the WebGL felt.
 const faces=[];
 function artwork(i){
  if(faces[i])return faces[i];
  if(!globalThis.document?.createElement)return null;
  const canvas=document.createElement('canvas');canvas.width=216;canvas.height=300;
  const c=canvas.getContext('2d'),n=i%9+1;
  c.scale(3,3);c.lineCap='round';c.lineJoin='round';
  const black='#121f31',red='#ba1e26',green='#006047',blue='#123b78',paper='#fffced';
  function line(color,w,...a){
   c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(a[0],a[1]);
   for(let k=2;k<a.length;k+=2)c.lineTo(a[k],a[k+1]);c.stroke()
  }
  function dot(x,y,r,f){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=f;c.fill()}
  function ink(d,f){c.fillStyle=f;c.fill(new Path2D(d))}
  function coin(x,y,r,color){
   dot(x,y,r,color);dot(x,y,r*.75,paper);dot(x,y,r*.62,color);dot(x,y,r*.24,paper);
   if(r>12)for(let j=0;j<8;j++)dot(x+Math.sin(j*Math.PI/4)*r*.44,y+Math.cos(j*Math.PI/4)*r*.44,r*.075,paper)
  }
  function cane(x,y,h,deg=0,f=green){
   c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);c.scale((n===8 ? .75:Math.min(.82,h/32)),h/26);
   line(f,9,0,-10,0,10);line('#fff9dc',3,0,-9,0,9);
   for(const z of [-11,0,11]){line(f,5.5,-3.7,z,3.7,z);line('#96c295',.85,-3,z-1,3,z-1)}
   c.restore()
  }
  if(i<9){
   c.textAlign='center';c.textBaseline='middle';
   for(const [glyph,y,size,color] of [['一二三四五六七八九'[i],23,43,black],['萬',71,51,red]]){
    c.font='bold '+size+'px "KaiTi","STKaiti","Noto Serif CJK SC","Microsoft YaHei",serif';
    c.fillStyle=color;c.fillText(glyph,36,y,63)
   }
  }else if(i<18){
   if(n===1){
    coin(36,50,30,blue);dot(36,50,19,green);
    for(let k=0;k<12;k++)dot(36+Math.sin(k*Math.PI/6)*15,50+Math.cos(k*Math.PI/6)*15,3,paper);
    coin(36,50,11,red)
   }
   if(n===2){coin(36,28,18,green);coin(36,72,18,blue)}
   if(n===3){coin(19,20,13,blue);coin(36,50,13,red);coin(53,80,13,green)}
   if(n===4||n===5){for(const x of [19,53])for(const y of [24,76])coin(x,y,13,n===4?blue:green);if(n===5)coin(36,50,13,red)}
   if(n===6||n===8)for(const x of [20,52])for(let j=0;j<n/2;j++)coin(x,16+j*68/(n/2-1),n===6?12:10,n===8?blue:j?red:green);
   if(n===7){for(let j=0;j<3;j++)coin(15+j*21,15+j*12,9,green);for(const x of [21,51])for(const y of [60,84])coin(x,y,11,red)}
   if(n===9)for(let j=0;j<9;j++)coin(14+j%3*22,20+Math.floor(j/3)*30,10,[green,red,blue][Math.floor(j/3)])
  }else if(n===1){
   ink('M9 22 L26 17 Q39 4 46 26 C65 47 41 58 33 51 Q16 44 28 27Z',green);
   ink('M22 19 L6 23 L22 26Z M30 12 Q22 0 39 9 L47 6 L42 16Z',red);
   dot(32,20,4,paper);dot(32,20,2.3,black);
   ink('M42 31 Q62 38 59 72 Q52 62 34 49 Q28 36 42 31',blue);
   line(paper,2.4,39,36,52,53);line(paper,2,37,42,45,53);
   for(let k=0;k<3;k++){const x=12+17*k;line(green,7,34+k*5,52,x,85);dot(x,84,7,green);dot(x,84,4,paper);dot(x,84,2.5,blue)}
   line(red,3.5,24,47,16,56,9,56)
  }else if(n===8){
   for(const k of [-1,1]){
    for(const x of [14,58])cane(x,50+20*k,31);
    cane(29,50+20*k,26,-21*k,blue);cane(43,50+20*k,26,21*k,blue)
   }
  }else if(n===6){
   for(const x of [15,36,57])for(const y of [27,73])cane(x,y,32)
  }else if(n===7){
   cane(36,17,22,0,red);for(const x of [15,36,57])for(const y of [46,78])cane(x,y,25)
  }else if(n===9){
   for(const x of [15,36,57])for(const y of [19,50,81])cane(x,y,24,0,x===36?red:green)
  }else{
   if(n===3)cane(36,25,34);
   if(n===5)cane(36,50,33,0,red);
   for(const x of n===2?[36]:[19,53])for(const y of n===3?[72]:[26,74])cane(x,y,35)
  }
  canvas.url=canvas.toDataURL();return faces[i]=canvas
 }
 function face(i){
  const art=artwork(i);
  if(!art)return tile(i);
  return '<img alt="'+tile(i)+'" draggable="false" src="'+art.url+'">'
 }
 const mini=(v,lit=false)=>'<i class="mjMini s'+suitOf(v)+(lit?' mjNew':'')+'" title="'+tile(v)+'">'+face(v)+'</i>';
 function mahjong(r){
  const g=r.game,me=r.mine,mine=canPlay(r)&&!r.members[me].auto,events=g.events||[],last=events.at(-1);
  const rel=j=>(j-me+4)%4,who=j=>j===me?'我':safe(r.members[j].name.split(' · ')[0]);
  const play=e=>who(e.seat)+' '+e.action+' '+tile(e.tile)+(e.from!=null?' ← '+who(e.from):'')+fanText(e);
  const exchange=g.phase==='exchange',lack=g.phase==='lack',response=g.phase==='response';
  const progress=g.ready?g.ready.filter(Boolean).length+'/4 已确认':'';
  const medal=e=>e?.patterns?'<div class="huSeal" data-win="'+[r.serial,r.round,e.seat,e.step].join('-')+'" role="status"><b>'+e.action+'</b>'+fanText(e)+'</div>':'';
  function station(m,j){
   const d=rel(j),out=g.river.filter(x=>x.by===j),won=g.winners.includes(j),action=events.findLast(x=>x.seat===j);
   const tags=(g.first===j?'<b>庄</b> ':'')+(g.ready?(g.ready[j]?'已确认':'选择中'):won?'已胡':g.lack[j]>=0?'缺'+'万筒条'[g.lack[j]]:'')+' <span class="seatScore">'+sign(g.balance[j])+'</span>';
   const melds=g.melds[j].map(a=>{
    const v=a[0],kind=events.findLast(e=>e.seat===j&&e.tile===v&&['碰','明杠','补杠','暗杠'].includes(e.action))?.action;
    return btn('drawer:meld'+j,'<b>'+ (kind||(a.length===4?'杠':'碰'))+'<em>'+tile(v)+'</em></b><span class="openTiles">'+mini(v).repeat(a.length)+'</span>','meld '+(a.length===4?'four':''))
   }).join('');
   return '<div class="mjSeat d'+d+((g.ready?!g.ready[j]:g.turn===j)?' active':'')+(won?' won':'')+'">'+bubble(r,j)+'<div class="mjPlayer">'+btn('recipient:'+j,['🦦','🐈','🐇','🐼'][m.spot],'mjPortrait')+'<div><strong>'+who(j)+'</strong><small>'+positions[d]+(m.auto?' · 托管 ':' ')+tags+'</small></div></div>'+
    (d&&!won?'<div class="mjBack" aria-label="余牌 '+g.counts[j]+' 张">'+'<i></i>'.repeat(g.counts[j])+'</div>':'')+
    '<div class="mjSets">'+melds+'</div>'+medal(won?events.findLast(e=>e.seat===j&&e.patterns):action)+(action&&!won?'<div class="mjAction">'+action.action+' '+tile(action.tile)+'</div>':'')+'</div>'+
    '<div class="mjRiver d'+d+'">'+out.map((x,k)=>mini(x.tile,k===out.length-1&&last?.seat===j&&last.action==='打出')).join('')+'</div>'
  }
  const hand=g.hand.map((v,i)=>({v,i}));
  if(g.drawn!=null){const idx=g.hand.lastIndexOf(g.drawn);if(idx>=0)hand.push(...hand.splice(idx,1))}
  const tiles=hand.map(({v,i},k)=>{
   const picked=selected.includes(i),off=!mine||response||lack||exchange&&!picked&&selected.length&&(selected.length===3||suitOf(v)!==suitOf(g.hand[selected[0]]));
   return '<button class="mjTile s'+suitOf(v)+(suitOf(v)===g.lack[me]?' missingSuit':'')+(picked?' picked':'')+(g.drawn!=null&&k===hand.length-1?' drawn':'')+'" title="'+tile(v)+'" aria-label="'+tile(v)+'" aria-pressed="'+picked+'" data-club="card:'+i+'" '+(off?'disabled':'')+'>'+face(v)+'</button>'
  }).join('');
  const buttons=mine?g.options.map((o,i)=>btn('offer:'+i,o.op==='lack'?'缺'+'万筒条'[o.suit]:({pong:'碰',hu:'胡',kong:'杠'})[o.op]+(o.tile!=null?' '+tile(o.tile):response&&g.last?' '+tile(g.last.tile):''),'call '+o.op)).join('')+
   (exchange?btn('exchange','确认换牌','call',selected.length!==3):lack?'':response?btn('pass','过','pass'):btn('discard','出牌','call',!selected.length)):'';
  const tip=g.winners.includes(me)?'已胡 · 观战中':!mine&&g.ready?'已提交 · '+progress:!mine?'等待 '+who(g.turn)+(exchange?' 换牌':lack?' 定缺':response?' 响应':' 出牌'):exchange?['','传给下家','传给对家','传给上家'][g.direction]+' · 选同门三张 '+selected.length+'/3':lack?'选定缺门 · '+progress:response?'请选择':'点选手牌，再点一次打出';
  const inspectSeat=/^meld[0-3]$/.test(drawer)?Number(drawer.at(-1)):-1;
  const enlarged=inspectSeat<0?'':g.melds[inspectSeat].map(a=>{
   const v=a[0],e=events.findLast(e=>e.seat===inspectSeat&&e.tile===v&&/碰|杠/.test(e.action));
   return '<div class="bigMeld"><strong>'+(e?.action||(a.length===4?'杠':'碰'))+'　'+tile(v)+'</strong><div>'+mini(v).repeat(a.length)+'</div></div>'
  }).join('');
  const overlay=drawer?'<aside class="mjDrawer sheet-'+drawer+'"><header><b>'+(inspectSeat>=0?who(inspectSeat)+' · 碰杠明细':({say:'牌桌表情',voices:'报牌声音',help:'玩法说明',history:'本局牌谱'})[drawer])+'</b>'+btn('drawer:hide','关闭 ×')+'</header>'+(inspectSeat>=0?enlarged:drawer==='voices'?voices():drawer==='say'?picker():drawer==='help'?bar(btn('shrink','收起') ,btn('drawer:say','表情') ,btn('live',live?'牌桌':'实景') ,btn('sound',sound?'音效开':'音效关'),(gameCalls()?btn('drawer:voices',voice?narrators[speaker]+' ▾':'报牌关'):'') ,btn('drawer:history','牌谱'))+guide('mahjong')+'<p>收起保留座位。中途离桌由电脑打完本局，结算后座位空出。</p>'+btn('exit','离桌…','quit'):events.slice().reverse().map(e=>'<div>'+mini(e.tile)+play(e)+'</div>').join('')||'尚未出牌')+'</aside>':'';
  return '<div class="mjRoom'+(live?' live':'')+'"><div class="mjHead"><strong>血战到底 <small>'+r.round+'/'+r.rounds+' 局</small></strong>'+btn('exit','离桌','directExit')+btn('auto',r.members[me].auto?'取消托管':'托管')+radioBar()+btn('drawer:help','菜单')+'</div>'+
   '<div class="mjFelt">'+(exchange?'<div class="diceRead" title="1、4 下家 · 2、5 对家 · 3、6 上家"><b style="animation-delay:-'+Math.min(1000,Math.max(0,now()-rollAt))+'ms">'+['','⚀','⚁','⚂','⚃','⚄','⚅'][g.dice]+'</b>'+g.dice+' 点 · 换给'+positions[g.direction]+'</div>':'')+r.members.map(station).join('')+'<div class="mjCompass dir'+rel(g.turn)+'"><strong>'+g.wall+'</strong>张'+time(r)+'</div>'+
   (last?'<div role="status" class="mjLatest '+(/碰|杠/.test(last.action)?'meldFlash ':'')+(!last.patterns&&now()-lastCue<650?'fresh':'')+'">'+mini(last.tile,true)+play(last)+'</div>':'')+'</div>'+
   '<div class="mjControls"><span>'+(r.members[me].auto?'电脑代打中 · 点取消托管接手':feedback?safe(feedback):tip)+'</span>'+buttons+'</div><div class="mjRack">'+tiles+'</div>'+overlay+'</div>'
 }
 function card(i,pos=-1,disabled=true){
  const suit=i===14||i<13&&i%2?'rust':'dark';
  return btn('card:'+pos,'<strong>'+ranks[i]+'</strong>'+(i<13?'♠♥♣♦'[i%4]:'★'),'piece '+suit+(pos!==-1&&selected.includes(pos)?' picked':''),disabled)
 }
 const showCards=a=>a.map(i=>card(i)).join('');
 function hand(g,mine){
  const top=g.phase==='bid'?'<div class="bidding">'+g.bids.map((n,i)=>(i+1)+' 号 '+(n===null?'待叫':n===0?'不叫':n+' 分')).join('　')+'</div>':
    '<div class="river">底牌 '+showCards(g.bottom)+'　× '+g.factor+'</div>';
  const center=g.last?(g.last.by+1)+' 号 · '+g.last.form.name+'<div class="river">'+showCards(g.last.cards)+'</div>':g.phase==='bid'?'三人依次叫分':'自由出牌';
  const buttons=[];
  if(mine){
   if(g.phase==='bid'){
    for(let n=0;n<=3;n++)if(!n||n>g.bid)buttons.push(btn('bid:'+n,n?n+' 分':'不叫'))
   }else buttons.push(btn('hint','提示'),btn('pass','不出','',!g.last),btn('play','出牌','gold',!selected.length))
  }
  return top+'<div class="mat">'+center+'</div><div class="cards">'+g.hand.map((v,i)=>card(v,i,!mine||g.phase!=='play')).join('')+'</div>'+bar(...buttons)
 }

 function board(g,mine,reverse){
  const chess=g.kind==='chess';
  const path=[];
  if(chess){
   for(let i=0;i<10;i++)path.push('M5 '+(5+10*i)+'h80');
   for(let i=0;i<9;i++)path.push('M'+(5+10*i)+' 5'+(!i||i===8?'v90':'v40m0 10v40'));
   path.push('M35 5l20 20M55 5L35 25M35 75L55 95M55 75L35 95')
  }
  let out=chess?'<svg viewBox="0 0 90 100"><path d="'+path.join('')+'"/></svg><i>楚 河　　 汉 界</i>':'';
  const own=reverse?-1:1;
  for(const [i,v] of g.board.entries()){
   const [a,b]=chess?[i%9,Math.floor(i/9)]:rules.holes[i];
   let x=chess?(a+.5)*100/9:50+(a+b/2)*7.6,y=chess?(b+.5)*10:50+b*5.65;
   const dest=mine&&g.legal.some(([f,t])=>from===f&&i===t),pick=mine&&v*own>0,test=g.last&&(g.last.from===i||g.last.to===i);
   const text=chess&&v?(v>0?' 車馬相仕帥炮兵':' 車馬象士將砲卒')[Math.abs(v)]:'';
   const css='cell '+(v>0?'red':v?'black':'blank')+(dest?' dest':'')+(from===i?' chosen':'')+(test?' trail':'')+(!chess&&rules.camps[0].includes(i)?' north':!chess&&rules.camps[1].includes(i)?' south':'');
   out+='<button style="left:'+(reverse?100-x:x)+'%;top:'+(reverse?100-y:y)+'%" aria-label="'+(text||(!v?'空位':v>0?'红珠':'青珠'))+' '+(i+1)+'" class="'+css+'" data-club="cell:'+i+'" '+(dest||pick?'':'disabled')+'>'+text+'</button>'
  }
  return '<div class="'+(chess?'xiangqi':'starboard')+'">'+out+'</div>'
 }
 function partyTable(g,me){
  const p=rules.party,choose=(i,v)=>btn('choice:'+i,v,'gold');
  if(g.cells){
   const counts=[1,2].map(k=>g.cells.filter(x=>x===k).length);
   return '<div class="stoneInfo">你执'+(me?'白':'黑')+'　● 黑 '+counts[0]+'　○ 白 '+counts[1]+'</div><div class="stones n'+g.n+'" style="--n:'+g.n+'">'+g.cells.map((v,i)=>{
    const ok=g.choices.includes(i);
    return '<button aria-label="'+(i%g.n+1)+' 列 '+(Math.floor(i/g.n)+1)+' 行" data-club="choice:'+i+'" class="stone s'+v+(g.last===i?' last':'')+'" '+(ok?'':'disabled')+'></button>'
   }).join('')+'</div>'
  }
  const r=data.table,story=!!g.chapter,voting=g.phase==='vote',my=g.choices.length>0;
  const names=story?g.names:r.members.map(m=>safe(m.name.split(' · ')[0]));
  const line=story?['陈述','搜证','质询','密投']:['描述','投票'];
  const phase=g.chapter||(voting?'投票':'描述'),n=names.length,step=(g.turn-g.first+n)%n;
  const route=names.map((_,k)=>{
   const i=(g.first+k)%n;
   return '<div class="seatName '+(k===step?'current':k<step?'done':'')+'">'+bubble(r,i)+btn('recipient:'+i,(i+1)+' · '+(i===me?'我':names[i]))+'<small>'+(k<step?'✓ 已'+phase:k===step?phase+'中':'等待')+'</small></div>'
  }).join('');
  const log=g.talk.map(t=>story?safe(t):(t.seat+1)+' 号 · '+safe(t.text)).reverse();
  const prompt=story?({陈述:'交代案发时你在哪',搜证:'交线索，或亮证协助调查',质询:'查验一人的'+g.item,密投:'选出凶手，提交后无法更改'})[phase]:voting?'投出你认为拿了不同词的人':'描述你的词，别直接说出答案';
  const proof=story?g.trail.map(t=>'<p>'+t+'</p>').join(''):'';
  const info=story?'<details class="dossier"><summary>我的秘密和线索 · 仅自己可见</summary>'+g.intro+'<p>'+g.motive+'</p>我的'+g.badges[me]+'<p>'+g.clue+'</p></details>':'';
  const head=story?'<h3>'+g.role+' · '+(g.mission.startsWith('你是凶手')?'凶手':'调查方')+'</h3><div>'+g.mission+'</div>'+info+'<div class="dispatch">'+g.event+(phase==='搜证'?'　亮证 '+g.pledges+'/2':'')+'</div>':'<h3>你的词　'+g.word+' <small>仅你可见</small></h3>';
  const paged=!story&&!voting&&my;
  const choices=paged?g.choices.slice((hintPage%Math.ceil(g.choices.length/4))*4,(hintPage%Math.ceil(g.choices.length/4)+1)*4):g.choices;
  const options=choices.map(i=>(story&&g.puzzle&&i===3?'<strong>'+g.puzzle+'</strong>':'')+choose(i,story?'<span>'+g.options[i]+(line.indexOf(phase)>=2?'<br><small>'+g.findings[i]+'</small>':'')+'</span>':voting?'投 '+(i+1)+' 号':g.clues[i])).join('');
  const input=my&&!voting?'<div class="spyLine"><input id="spyClue" maxlength="'+(story?60:32)+'" placeholder="也可自己输入发言">'+btn(story?'discuss':'tell','发言')+'</div>':'';
  return '<article class="caseFile '+g.kind+'"><div class="caseSteps" style="grid-template-columns:repeat('+line.length+',1fr)">'+line.map(c=>'<span class="'+(phase===c?'here':'')+'">'+c+'</span>').join('')+'</div>'+head+
   '<div class="track" style="--people:'+n+'">'+route+'</div>'+
   '<div class="nextMove">'+time(r)+(my?'轮到你 · '+prompt:'等待 '+names[g.turn]+' '+phase)+' </div>'+
   (proof?'<div class="caseProof">'+proof+'</div>':'')+
   '<div class="testimony">'+(log[0]||'等待首位玩家发言')+'</div>'+
   '<div class="responses '+(story&&line.indexOf(phase)<2?'wide':'')+'">'+options+'</div>'+input+
   (paged?btn('rotateHints','换一批 ↻','shuffleHints'):'')+
   (story&&proof?'<details class="comparison" open><summary>物证比对 · '+(g.kind==='echo'?'先看挂绳颜色，再看工牌图案':'先看徽章材质，再看徽章图案')+'</summary>'+names.map((x,i)=>g.badges[i]?'<p><b>'+x+(i===me?'（我）':'')+'</b>　'+g.badges[i]+'。<br>'+g.findings[i]+'</p>':'').join('')+'</details>':'')+
   '<details class="archive" '+(!story?'open':'')+'><summary>发言记录 · '+log.length+'</summary>'+log.map(t=>'<p>'+t+'</p>').join('')+'</details></article>'
 }
 function mjSummary(r,host){
  const done=r.status==='final',free=r.limit-r.count,me=r.members[r.mine],last=r.history.at(-1);
  const peers=others.list().filter(p=>!r.members.some(m=>m.id===p.id));
  const rows=r.members.map((p,i)=>{
   const status=p.vacant?'等待入座':p.bot?'电脑':p.ready?'已准备':'未准备';
   const control=host&&!done&&(p.bot||p.vacant)?btn('seatBot:'+i,p.vacant?'＋ 电脑':'移除电脑','manageSeat'):'';
   return '<div class="settleSeat '+(p.vacant?'vacant':p.ready?'yes':'')+'"><small>'+(i+1)+'</small><b>'+safe(p.name.split(' · ')[0])+(p.id===r.host?' · 房主':'')+(i===r.mine?'（我）':'')+'</b><span>'+status+'</span>'+control+'</div>'
  }).join('');
  const invite=free&&!offline&&!done?'<div class="peerList">'+(peers.map(p=>btn('invite:'+p.id,'邀请 '+safe(p.name))).join('')||'暂无其他在线伙伴，可等待加入')+'</div>':'';
  const hint=free?'还有 '+free+' 个空位，邀请伙伴或由房主添加电脑':'全员准备后自动开局';
  const next=done?(host?btn('again','再来一轮','gold'):'等待房主重开'):btn('next',me.ready?'已准备 · 等待同桌':'下一局 · 准备','gold',me.ready);
  const scores=(last?.score||[]).map((p,i)=>'<div><span>'+safe(p.name.replace(' · SELF','（我）'))+'</span><b>'+sign(r.settledDelta?.[i]??r.members[i].delta)+'</b><small>累计 '+sign(p.total)+'</small></div>').join('');
  return '<section class="mjSummary"><h3>'+(done?'最终结算':'第 '+r.round+' / '+r.rounds+' 局结束')+'</h3><p>'+safe(r.game.reason)+'</p><div class="scoreGrid">'+scores+'</div>'+
   (done?'':'<h3>下一局座位 '+r.count+' / 4</h3><div class="readyList">'+rows+'</div><p>'+hint+' · 剩余 '+time(r)+'</p>'+invite)+
   bar(next,btn('shrink','保留座位'),btn('close','离桌','directExit'))+'<small>点右上角 × 会离桌。保留座位后，点「返回牌桌」继续。</small></section>'
 }
 function results(r,host){
  if(r.kind==='mahjong')return mjSummary(r,host);
  const done=r.status==='final',top=[...r.members].sort((a,b)=>b.points-a.points);
  const controls=(done?(host?btn('again','再来一轮','gold'):'等待房主再开一轮'):'<div class="readyList">'+r.members.map(m=>'<span class="'+(m.ready?'yes':'')+'">'+(m.ready?'✓ ':'○ ')+safe(m.name)+(m.ready?' 已准备':' 未准备')+'</span>').join('')+'</div>'+bar(btn('next',r.members[r.mine].ready?'已准备 · 等待同桌':'下一局','gold',r.members[r.mine].ready),'全部准备后开局 · 房间保留 '+time(r)));
  return controls+'<h3>'+(done?'本轮最终排名 · '+r.game.reason:'第 '+r.round+' 局 · '+r.game.reason)+'</h3>'+ (r.game.events||[]).filter(e=>e.patterns).map(e=>'<p class="huSeal">'+safe(r.members[e.seat].name)+'　'+e.action+fanText(e)+'</p>').join('')+'<div class="results">'+top.map(v=>'<div><b>'+v.rank+'</b><span>'+safe(v.name)+'</span><small>本局 '+sign(v.delta)+'</small><strong>'+sign(v.points)+' 分</strong></div>').join('')+'</div>'+
   (r.game.reveal?r.game.reveal.map((v,i)=>'<p>'+(i+1)+' 号　'+safe(r.members[i].name)+'　'+v+'</p>').join(''):'')+
   '<div class="ledger">'+r.history.slice(0,-1).map(h=>'<div>第 '+h.round+' 局　'+h.reason+'　'+safe(h.who)+'</div>').join('')+'</div>'
 }
 function html(){
  const room=data?.table;
  const notices=room?data.invites.filter(v=>v.until>now()).map(v=>'<div class="switchInvite">'+safe(v.from)+' 邀你加入 '+labels[v.kind]+btn('accept:'+v.room,'离开本桌并接受','gold')+btn('decline:'+v.room,'拒绝')+'</div>').join(''):'';
  const active=speakingNames();
  return (radio?'<div id="tableTalkers" role="status" '+(active?'':'hidden')+'>🎙 正在说话　'+safe(active)+'</div>':'')+(notices?'<aside class="switchBox">'+notices+'</aside>':'')+tableContent()
 }
 function tableContent(){
  const r=data?.table;

  let content='';
  if(!data)content='<p>正在连接棋牌室…</p>'+btn('sync','重新连接');
  else if(!r)content=lobby();
  else{
   const host=r.members[r.mine].id===r.host,g=r.game,mine=g?.turn===r.mine;
   if(r.status==='waiting')content=waiting(r,host);
   else if(r.status!=='playing')content=results(r,host)+(g.events?.length?'<details id="clubRules"><summary>本局牌谱</summary>'+g.events.map(e=>'<div>'+safe(r.members[e.seat].name)+' '+e.action+' '+tile(e.tile)+fanText(e)+'</div>').join('')+'</details>':'');
   else if(g.kind==='mahjong'){if(!ask)return mahjong(r)}
   else if(g.kind==='beacon'){if(!ask)return warTable(r,{radioBar,guesses,fullEffects,rules,btn,time,bubble,safe,guide,voices,picker,drawer,voiceName:voice&&sound?narrators[speaker]:'关',focus:beaconPick,feedback})}
   else if(g.chapter||g.word)content=partyTable(g,r.mine)+'<details id="clubRules"><summary>规则与计时</summary>'+guide(r.kind)+'</details>';
   else content=guests(r)+'<div class="turnLabel">'+(mine?'轮到你':safe(r.members[g.turn].name)+' 思考中')+'　'+g.notice+time(r)+'</div>'+
    (g.choices?partyTable(g,r.mine):g.board?board(g,mine,r.mine===1):hand(g,mine))+
    '<details id="clubRules"><summary>规则与计时</summary>'+guide(r.kind,r.identity)+'<p>超时由陪练代走一步。'+(g.kind==='landlord'?'只比较点数，花色仅作装饰。':'')+'</p></details>';
   if(r.status==='playing'&&(g.chapter||g.word)&&!ask)return '<div class="clubPaper storyPaper">'+bar(btn('exit','离桌','directExit'),radioBar(),btn('auto',r.members[r.mine].auto?'取消托管':'托管'),'<b>'+labels[g.kind].replace('剧本杀 · ','')+(g.pass?' · '+g.pass+'轮':'')+'</b>')+(drawer==='say'?picker():'')+(feedback?safe(feedback):'')+content+'</div>';
   if(r.status==='playing'&&g.kind!=='mahjong')content=bar(btn('auto',r.members[r.mine].auto?'取消托管':'托管'),btn('drawer:say',drawer==='say'?'收起表情':'表情'))+(drawer==='say'?picker():'')+content;
   if(r.kind==='mahjong'&&r.status!=='waiting'&&r.status!=='playing')content=bar(radioBar())+content;
   else content=bar(btn('exit','离桌','directExit'),radioBar(),g?.board&&mine&&r.status==='playing'?btn('give','认输','link'):'')+content 
  }
  if(ask&&r)content='<p>'+(ask==='exit'?(r.kind==='mahjong'?(r.status==='playing'?'电脑只代打到本局结束，下一局会空出座位。':'离桌后座位立即空出，可重新接受邀请。'):r.status==='playing'||r.status==='break'?'离开后由陪练接手，无法回到本轮。':'确定离开本桌？'):'确认认输，结束本局？')+'</p>'+bar(btn('cancel','继续游戏','gold'),btn('confirm',ask==='exit'?'确认离桌':'确认认输'));
  return '<div class="clubPaper"><small>THE TIDE CLUB　/　'+(offline?'本机陪练':'海湾同桌')+'</small><h2>'+(r?name(r.room)+'　'+labels[r.kind]+'　'+(r.round?r.round+' / ':'')+r.rounds+' 局':'听潮棋牌室')+'</h2>'+
   (feedback?'<div class="clubNote" role="status">'+safe(feedback)+'</div>':'')+content+'</div>'
 }
 function handle(cmd){
  if(pending)return;
  const [k,arg]=cmd.split(':'),i=+arg,r=data?.table,g=r?.game;
  feedback='';
  if(g?.kind==='beacon')unlock();
  if(k==='rotateHints'){hintPage++;return refresh()}
  if(k==='listen'||k==='mic')return r&&connectAudio(r,k);
  if(k==='effects'&&g?.kind==='beacon'){
   fullEffects=!fullEffects;
   try{localStorage.setItem('tide.war.effects',fullEffects?'full':'simple')}catch{}
   return refresh()
  }
  if(k==='guess'&&g?.kind==='beacon'){
   const seat=Number(drawer.slice(4));
   if(/^seat[0-7]$/.test(drawer)&&seat!==r.mine&&g.sides[seat]===null){
    if(['护','叛','谍','疑'].includes(arg))guesses[seat]=arg;
    else delete guesses[seat]
   }
   drawer='';return refresh()
  }
  if(k==='case'&&!r&&isCase(arg)){kind=arg;rounds=1;const dest=data.rooms.find(t=>t.kind===kind&&t.status==='waiting'&&t.count<t.limit)||data.rooms.find(t=>t.status==='empty');room=dest?.room||0;if(!room)feedback='暂无空桌';return refresh()}
  if(k==='quick'&&!r){rounds=5;identity=true;pickBeaconRoom();return refresh()}
  if(k==='focus'&&g?.kind==='beacon'&&canPlay(r)){
   beaconPick=arg==='clear'||beaconPick===arg?'':arg;return refresh()
  }
  if(k==='auto')return send('auto',{enabled:!r.members[r.mine].auto});
  if(k==='recipient'){recipient=i;drawer='say';refresh();ui.$('content')?.querySelector?.('.recipients')?.scrollIntoView?.({block:'nearest'});return}
  if(k==='say'){drawer='';return send('say',{index:i,to:recipient<0?r.mine:recipient})}
  if(k==='shrink'){drawer='';disconnect();ui.open('');ui.note('座位已保留，点「返回牌桌」继续');return}
  if(k==='live'){live=!live;return refresh()}
  if(k==='sound'){sound=!sound;if(!sound)silenceFog();if(!sound&&playing)playing.src.stop();unlock();return refresh()}
  if(k==='speaker'||k==='voice'){
   silenceFog();
   if(playing){playing.src.stop();playing=null}
   if(k==='speaker'&&narrators[i]){
    if(speaker!==i){speaker=i;recording=null;loading=false;requestId++}
    voice=true
   }else voice=!(voice&&sound);
   try{localStorage.setItem('tide.mahjong.voice',voice?'neural-'+speaker:'off')}catch{}
   deferred=null;if(voice){sound=true;unlock();if(g?.kind==='beacon')sayFog(0);else speak(30,0)}
   return refresh()
  }
  if(k==='drawer'){drawer=arg==='hide'||drawer===arg?'':arg;return refresh()}
  if(['beacon','mahjong'].includes(r?.kind??kind))unlock();
  if(k==='sync')return sync();
  if(k==='reach')return enter(0,0);
  if(k==='visit')return enter(room,-1);
  if(k==='room')room=i;
  if(k==='back')room=0;
  if(k==='cast')castSize=i;
  if(k==='identity'||k==='siege')identity=k==='identity';
  if(k==='kind'){kind=arg;rounds=isCase(kind)?1:rounds===1?5:rounds}
  if(k==='rounds')rounds=i;
  if(k==='capacity'&&[5,6,7,8].includes(i))capacity=i;
  if(k==='close'){
   if(!r||r.kind!=='mahjong'){ui.open('');return}
   if(drawer&&r.status==='playing'){drawer='';return refresh()}
   if(r.status==='playing'){ask='exit';return refresh()}
   return send('leave',{close:true,round:r.round})
  }
  if(k==='exit'){drawer='';ui.$('panel').scrollTop=0}
  if(k==='exit'||k==='give'&&g?.board&&r.status==='playing'&&r.mine===g.turn)ask=k;
  if(k==='cancel')ask='';
  if(k==='confirm'&&ask){
   const exit=ask==='exit';ask='';return exit?send('leave'):send('act',{move:{op:'resign'}})
  }
  if(['create','join'].includes(k)&&!r&&!ready()){feedback='请先结束当前动作';return refresh()}
  if((k==='join'||k==='create')&&near()<0){feedback='请先到棋牌大厅';return refresh()}
  if(k==='create')return send('create',{kind,rounds,identity,limit:isCase(kind)?castSize:kind==='beacon'?capacity:undefined});
  if(k==='join')return send('join',{rev:data.rooms[room-1].rev});
  if(k==='accept'||k==='decline')return send(k,{room:i,inviteSerial:data.invites.find(x=>x.room===i)?.serial});
  if(k==='seatBot')return send('seatBot',{index:i});
  if(k==='invite')return send(k,{target:arg});
  if(k==='fill'||k==='start')return send('start',{fill:k==='fill'});
  if(k==='next'||k==='again')return send(k,{round:r.round});
  if(g&&r.status==='playing'&&canPlay(r)&&!r.members[r.mine].auto){
   const act=move=>send('act',{move});
    if(k==='discuss'||k==='tell'&&g.chapter)return act({op:'testify',text:ui.$('spyClue')?.value});
    if(k==='tell')return act({op:'describe',text:ui.$('spyClue')?.value});
    if(k==='choice')return act({op:'choose',value:i});
   if(k==='bid')return act({op:'bid',value:i});
   if(k==='cell'){
    if(g.legal.some(([a,b])=>a===from&&b===i))return act({op:'move',from,to:i});
    from=i===from?-1:i
   }
   if(k==='card'){
    if(g.phase==='discard'&&selected.includes(i))return act({op:'discard',tile:g.hand[i]});
    if(selected.includes(i))selected=selected.filter(j=>j!==i);
    else if(g.kind==='mahjong'&&g.phase!=='exchange')selected=[i];else selected.push(i)
   }
   if(k==='hint'){
    selected=[];for(const c of g.hint)selected.push(g.hand.findIndex((v,j)=>!selected.includes(j)&&v===c));
    if(!selected.length)feedback='建议不出'
   }
   if(k==='offer')return act(g.options[i]);
   if(k==='pass'){if(g.kind==='mahjong')speak(34,0);return act({op:'pass'})}
   if(k==='play')return act({op:'play',cards:selected.map(j=>g.hand[j])});
   if(k==='exchange')return act({op:'exchange',tiles:selected.map(j=>g.hand[j])});
   if(k==='discard')return act({op:'discard',tile:g.hand[selected[0]]})
  }
  refresh()
 }
 return {open,receive,handle,tick,html,atTable:()=>!!data?.table}
}
