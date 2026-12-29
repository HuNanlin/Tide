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
 const bubble=(r,j)=>{const msg=r.signals?.[j];return msg?.until>now()?'<span class="seatSay" data-until="'+msg.until+'">'+phrases[msg.index]+'</span>':''};
 function guide(kind){
  if(kind!=='mahjong')return '<ol class="howTo">'+help[kind].split('。').filter(Boolean).map(x=>'<li>'+x+'</li>').join('')+'</ol>';
  return '<section class="howTo"><h3>血战到底 <small>四人 · 108 张</small></h3>'+
   '<ol><li><b>换三张</b>四家同时选同花色三张，确认后按本局方向交换。</li><li><b>定缺</b>选万、筒、条中的一门。出牌顺序自由，胡牌前须清掉缺门。</li><li><b>行牌</b>点选后再点一次打出。可碰、杠、抢补杠，不可吃。允许一炮多响。</li><li><b>收局</b>胡牌后观战，三家胡牌或牌墙摸完就结算。</li></ol>'+
   '<h4>番数与得分</h4><table><tbody><tr><th>平胡</th><td>底分 1 分，每番翻倍，最高 8 分</td></tr><tr><th>＋1 番</th><td>碰碰胡、每根、杠上花、杠上炮、抢杠胡</td></tr><tr><th>＋2 番</th><td>清一色、七对</td></tr><tr><th>支付</th><td>点炮者付。自摸时每位未胡者再多付 1 分</td></tr><tr><th>杠分</th><td>直杠由点杠者付 2 分。暗杠、补杠由未胡者各付 2 分、1 分</td></tr><tr><th>流局</th><td>花猪赔 8 分，未听者退杠并按听牌者最大牌分赔付</td></tr></tbody></table>'+
   '<p>例　清一色七对共 4 番，按 3 番结算。自摸时每家付 9 分。</p></section>'
 }
 const picker=()=>'<div class="sayGrid">'+phrases.map((p,i)=>{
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
 function refresh(){
  if(ui.page!=='club')return;
  const panel=ui.$('panel'),top=panel.scrollTop,opened=ui.$('clubRules')?.open;
  const clue=ui.$('spyClue'),draft=clue?.value,focus=clue&&globalThis.document?.activeElement===clue;
  const host=ui.$('content'),scroll=drawer&&host.querySelector?.('.sheet-'+drawer)?.scrollTop;
  host.innerHTML=html();
  const sheet=host.querySelector?.('.mjDrawer');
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
  b.textContent=r?(r.status==='playing'&&canPlay(r)?'返回牌桌 · 轮到你 · ':'返回牌桌 · ')+num(r.room)+' 室':n?'棋牌邀请 · '+n:'';
  if(r?.kind==='mahjong'&&r.status==='playing'){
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
   const old=data?.table;
   if(!(r?.game?.ready&&r.game.canAct&&old?.serial===r.serial&&old.round===r.round&&old.game?.phase===r.game.phase))selected=[];
   from=-1;feedback='';
   if(ask==='give'||!r||lastKey.split(':')[0]!==String(r.serial))ask='';
   if(!r)room=0
  }
  if(r&&!data?.table){
   if(!r.round)enter(r.room,r.members[r.mine].spot)
  }
  observe(r,next.resumed?null:data?.table);data=next;if(quickBeacon&&!r)pickBeaconRoom();lastKey=key;lastInvite=inv;badge();if(changed)refresh()
 }
 function receive(m){
  if(offline)return;
  if(!m)silenceFog();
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
   if(op==='leave')room=0;
   if(['create','join','accept'].includes(op))ui.open('club')
  }catch(e){
   feedback=e.name==='Error'?e.message:'未收到答复，正在核对桌况';
   await sync()
  }finally{pending=false;refresh()}
 }
 function tick(){
  if(!offline&&!data)return;
  if(practice&&data?.table&&(now()>=data.table.until||data.table.botDue&&now()>=data.table.botDue)){practice.tick();apply(practice.snapshot('self'))}
  const sec=Math.floor(now()/1000);if(lastTick===sec)return;lastTick=sec;
  if(data?.invites.some(m=>m.until<=now())){data.invites=data.invites.filter(m=>m.until>now());badge();refresh()}
  if(ui.page!=='club')return;
  const r=data?.table;
  if(r?.status==='waiting'){
   const key=JSON.stringify(others.list().map(p=>p.name));if(key!==lastPeers){lastPeers=key;refresh()}
  }
  ui.$("content")?.querySelectorAll?.(".seatSay").forEach(el=>{if(+el.dataset.until<=now())el.remove()});
  const el=ui.$('turnTime');if(el&&r)el.textContent=seconds(r)
 }
 const seconds=r=>Math.max(0,Math.ceil((r.until-now())/1000))+' s';
 const time=r=>'<time id="turnTime">'+seconds(r)+'</time>';
 let beaconPick='',quickBeacon=false,capacity=5;
 function pickBeaconRoom(){
  if(!data||data.table)return;
  const slot=data.rooms.find(t=>t.kind==='beacon'&&t.status==='waiting'&&t.count<t.limit)||data.rooms.find(t=>t.status==='empty');
  room=slot?.room||0;kind='beacon';quickBeacon=false;
  if(!room)feedback='包房都在对局，稍后再试'
 }
 function beaconTable(r){
  const g=r.game,me=r.mine,{heroes,cards,identity,goals}=rules.party.beacon;
  const mine=g.turn===me,role=g.sides[me],id=g.crew[me],hero=heroes[id];
  const seat=i=>(i+1)+'号 '+safe(r.members[i].name.split(' · ')[0]);
  const nameOf=i=>i===me?'自己':seat(i);
  const phase={draft:'选将',play:'出牌',response:'应对突袭',trim:'弃牌'}[g.phase];
  const choose=(m,text,style='gold')=>btn('choice:'+g.moves.indexOf(m),text,style);
  const pending=g.moves.filter(m=>m.type==='skill'?beaconPick==='skill':m.type==='play'&&beaconPick==='c'+m.index);
  const players=r.members.map((p,i)=>{
   const side=g.sides[i],h=heroes[g.crew[i]];
   return '<article class="'+(i===g.turn?'moving ':'')+(i===me?'self':'')+'">'+bubble(r,i)+
    '<small>'+seat(i)+(me===i?' · 我':'')+'</small><strong>'+(h?h[0]:'待选')+'</strong>'+
    '<span class="camp'+side+'">'+identity(side,i===g.first)+'</span>'+
    '<small class="life">'+(g.hp[i]?'♥'.repeat(g.hp[i])+'♡'.repeat(3-g.hp[i]):'休整')+(g.armor[i]?' ◈'+g.armor[i]:'')+' · '+g.counts[i]+'牌</small>'+
    (h?'<small>'+h[1]+(g.spent[i]?' · 已用':'')+'</small>':'')+'</article>'
  }).join('');
  const forecast=g.tide>0?'涨潮 +1':g.tide<0?'落雾 −1':'平潮 ±0';
  const lead='<div class="fogMeter"><span>反方</span><div><b style="width:'+g.light*10+'%"></b></div><span>正方</span></div>'+
   '<div class="fogScore"><span>第 '+g.cycle+' / 6 轮 · '+forecast+'</span><strong>灯火 '+g.light+' / 10</strong><span>潮印 '+g.seals+' / '+g.required+'</span></div>';
  const header='<div class="fogIdentity camp'+role+'"><strong>'+'你的身份 · '+identity(role,me===g.first)+'</strong>　'+goals[role]+'</div>';
  let controls='';
  if(g.phase==='draft'){
   controls=mine?'<div class="fogDraft">'+g.moves.map(m=>{
    const [n,t,d]=heroes[m.hero];
    return choose(m,'<strong>'+n+'</strong><b>'+t+'</b><span>'+d+'</span><small>选定此人</small>','heroPick')
   }).join('')+'</div>':'<p>每人从两名角色中任选一位。每个技能整局限用一次，不消耗行动。</p>'
  }else{
   if(g.phase==='response')controls='<p>'+seat(g.incoming.from)+' 突袭 '+nameOf(g.turn)+'，伤害 '+g.incoming.power+'</p>'+
    bar(...g.moves.map(m=>choose(m,m.type==='block'?'打出护网':'承受攻击',m.type==='block'?'gold':'')));
   if(g.phase==='trim'&&mine)controls='<p>请再弃 '+(g.hand.length-5)+' 张，点一张即弃掉。</p>';
   if(mine&&g.phase==='play'){
    const skill=g.moves.find(m=>m.type==='skill');
    controls='<div class="fogTools">'+btn('focus:skill',hero[1]+(g.spent[me]?' · 已用':' · 免费'),beaconPick==='skill'?'lit':'',!skill)+
     '<span>'+hero[2]+'</span>'+choose(g.moves.find(m=>m.type==='end'),'结束回合','')+'</div>';
    if(pending.length){
     const desc=beaconPick==='skill'?hero[1]:cards[pending[0].card][0];
     controls+=bar('<b>'+desc+'</b>',...pending.map(m=>choose(m,m.target==null?'确认使用':nameOf(m.target))),btn('focus:clear','取消'))
    }
   }
   controls+='<div class="fogHand">'+g.hand.map((c,index)=>{
    const [n,d,icon]=cards[c],opt=g.moves.find(m=>m.index===index);
    const tile='<i>'+icon+'</i><b>'+n+'</b><small>'+d+'</small>';
    if(g.phase==='trim'&&mine)return choose(opt,tile,'fogCard discard');
    return btn('focus:c'+index,tile,'fogCard c'+c+(beaconPick==='c'+index?' lit':''),!opt)
   }).join('')+'</div>'
  }
  return '<section class="fogBoard"><div class="fogAudio">'+btn('drawer:voices',drawer==='voices'?'收起音色 ▴':'报牌 · '+(voice&&sound?narrators[speaker]:'已关闭')+' ▾')+'</div>'+
   (drawer==='voices'?'<div class="fogVoices">'+voices()+'</div>':'')+lead+'<div class="fogCrew">'+players+'</div>'+header+
   '<div class="fogTurn"><b>'+(mine?'轮到你':seat(g.turn))+' · '+phase+(g.phase==='play'?' · 余 '+g.actions+' 次行动':'')+'</b>'+time(r)+'</div>'+
   controls+'<div class="fogLog">'+g.log.slice(-3).reverse().map(t=>'<span>'+safe(t)+'</span>').join('')+'</div>'+
   '<details id="clubRules"><summary>玩法、卡牌和十六位角色</summary>'+guide('beacon')+
   '<p>点选一张亮起的牌，再点目标或确认使用。护网只在遇袭时使用。普通突袭造成 1 点伤害，鱼汤可以给自己或其他人使用。探灯的结果只有你能看到。响应限时 15 秒，其余操作 60 秒，超时由陪练代行。</p>'+
   heroes.map(([n,t,d])=>'<p><b>'+n+' · '+t+'</b>　'+d+'</p>').join('')+'</details></section>'
 }
 function lobby(){
  const inv=data.invites.filter(m=>m.until>now()).map(m=>'<div class="invite"><b>'+safe(m.from)+'</b> 邀你加入 '+name(m.room)+'<p>'+labels[m.kind]+' · '+m.rounds+' 局</p>'+
   bar(btn('accept:'+m.room,'应邀入座','gold'),btn('decline:'+m.room,'婉拒'))+'</div>').join('');
  if(!ready()||near()<0)return inv+btn('reach','前往棋牌别墅','gold');
  if(!room)return inv+btn('quick','雾港风云 · 5–8 人 · 三阵营','gold')+'<p>选择一间包房 · 可邀请海湾里的伙伴</p><div class="louGrid">'+data.rooms.map(v=>btn('room:'+v.room,'<small>'+num(v.room)+'</small><strong>'+safe(club.rooms[v.room-1].title)+'</strong><span>'+
   (v.status==='empty'?'空闲':labels[v.kind]+' · '+(v.status==='waiting'?v.count+'/'+v.limit:'对局中'))+'</span>','room '+v.status)).join('')+'</div>';
  const t=data.rooms[room-1];
  let out=inv+bar(btn('back','‹ 大厅'),'<b>'+name(room)+'</b>',btn('visit','走去看看'));
  if(t.status!=='empty')return out+'<h3>'+labels[t.kind]+' · '+t.rounds+' 局 · '+t.count+'/'+t.limit+' 人</h3>'+
   (t.status==='waiting'&&t.count<t.limit?btn('join','加入牌桌','gold'):'<p>本桌已满或正在对局，暂时无法加入。</p>')+guide(t.kind);
  const allies=Math.floor((capacity-1)/2);
  const config=kind==='beacon'?'<section class="fogSetup"><div class="bar"><b>开桌人数</b>'+[5,6,7,8].map(n=>btn('capacity:'+n,n+' 人',capacity===n?'lit':'')).join('')+'</div><p>正方首领 1 人　正方护卫 '+(allies-1)+' 人<br>反方叛军 '+(capacity-allies-1)+' 人　中立间谍 1 人</p></section>':'';
  return out+'<div class="variants">'+Object.entries(labels).map(([k,v],i)=>btn('kind:'+k,'<i>'+['♠','中','帥','✶','灯','谜','●','◐'][i]+'</i>'+v+'<small>'+(k==='beacon'?'5–8':rules.sizes[k])+' 人</small>',k===kind?'lit':'')).join('')+'</div>'+
   config+bar(...[5,10].map(n=>btn('rounds:'+n,n+' 局',n===rounds?'lit':'')),btn('create','开桌入座','gold'))+guide(kind)
 }
 function guests(r){
  const seats=r.members.map((p,i)=>'<div class="seatName '+(i===r.mine?'mine ':'')+(r.game?.turn===i&&r.status==='playing'?'active':'')+'"><small>'+
   (r.game?.board?i?(r.kind==='chess'?'黑方':'青方'):'红方':r.game?.boss===i?'地主':(i+1)+' 号位')+(p.id===r.host?' · 房主':'')+'</small><b>'+safe(p.name)+(i===r.mine?' (我)':'')+'</b><span>'+sign(p.points)+' 分'+
   (r.game?.counts?'　'+r.game.counts[i]+' 张':'')+'</span>'+bubble(r,i)+'</div>').join('');
  return '<div class="louSeats">'+seats+'</div>'
 }
 function waiting(r,host){
  const free=r.limit-r.count;
  const peers=others.list().filter(p=>!r.members.some(m=>m.id===p.id));
  return '<h3>等待入座　'+r.count+' / '+r.limit+'</h3>'+guests(r)+
   (free&&!offline?'<h3>邀请海湾伙伴</h3><div class="peerList">'+(peers.map(p=>btn('invite:'+p.id,safe(p.name)+'　＋')).join('')||'<p>暂无其他在线伙伴</p>')+'</div>':'')+
   bar(host?btn(free?'fill':'start',free?'用 '+free+' 名陪练补齐并开局':'全员开局','gold'):'房主准备开局')+
   guide(r.kind)
 }
 const ranks=['3','4','5','6','7','8','9','10','J','Q','K','A','2','小王','大王'];
 const tile=i=>i<27?'一二三四五六七八九'[i%9]+'万筒条'[Math.floor(i/9)]:'东南西北中发白'[i-27];
 let live=false,ac,voice=!!(gameCalls()||fogCall(0,0)),sound=true,drawer='',heard='',lastCue=0;
 const narrators=['知夏','晴川','小满','向晨','松岳'],styles=['温和女声','活力女声','轻柔女声','清朗男声','沉稳男声'];
 let speaker=1,requestId=0;
 try{const old=localStorage.getItem('tide.mahjong.voice');if(old==='off')voice=false;else if(old!==null&&narrators[old])speaker=+old}catch{}
 const voices=()=>'<h3>报牌声音</h3><p>与麻将共用音色和开关。点选即可试听，仅自己生效。</p>'+narrators.map((name,i)=>btn('speaker:'+i,'<strong>'+name+'</strong> '+styles[i]+(voice&&sound&&speaker===i?'　✓':'　▷'),'voicePick'+(voice&&sound&&speaker===i?' lit':''))).join('')+btn('voice',voice&&sound?'关闭报牌':'打开报牌');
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
  if(prev?.serial!==r?.serial||prev?.round!==r?.round)seenWins.clear();
  if(r?.rev!==prev?.rev||r?.serial!==prev?.serial)club.showGame?.(r,artwork);
  if(!playing&&prev?.round){live=false;seatPlayers(null)}
  if(playing&&(!prev?.round||prev.round!==r.round||prev.serial!==r.serial||r.members.some((m,i)=>m.id!==prev.members[i]?.id)))seatPlayers(r);
  const g=r?.game,e=g?.events?.at(-1);
  if(!playing||r.serial!==prev?.serial||r.round!==prev?.round)silenceFog();
  else if(g?.kind==='beacon'&&prev.game?.kind==='beacon'&&prev.status==='playing'){
   for(const call of g.calls??[])if(call.step>prev.game.steps)sayFog(call.card)
  }
  if(g?.kind==='mahjong'&&prev?.status==='playing'&&r.status!=='playing'&&g.winners.length<3)speak(34,0);
  if(!playing||prev?.round!==r.round){drawer='';heard='';lastCue=0}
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
   c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);c.scale(Math.min(1.14,h/24),h/26);
   line(f,9,0,-10,0,10);line('#fff9dc',3,0,-9,0,9);
   for(const z of [-11,0,11]){line(f,5.5,-3.7,z,3.7,z);line('#96c295',.85,-3,z-1,3,z-1)}
   c.restore()
  }
  if(i<9){
   // Brush-style numerals and the same vermilion traditional 萬 on every device.
   const glyphs=['','M10 25 Q24 25 55 20 L64 25 Q61 29 56 28 Q35 27 15 32 Z',
    'M18 14 Q32 13 48 9 L55 14 L51 17 L23 21 Z M6 34 Q22 35 56 29 L65 34 L62 38 Q36 36 13 42 Z',
    'M15 10 L49 6 L56 10 L53 13 L20 16 Z M19 23 L46 19 L53 23 L50 26 L24 29 Z M7 37 L55 32 L65 37 L61 41 L12 44 Z',
    'M9 10 L17 12 L18 43 L12 41 Z M13 11 L56 7 L63 11 L58 41 L51 43 L55 14 L14 17 Z M25 15 L32 14 Q31 29 18 34 Q25 26 25 15 M37 13 L44 12 L43 25 L54 24 L52 30 Q37 33 37 27 Z M16 36 L55 33 L54 39 L16 42 Z',
    'M14 10 L52 6 L59 11 L56 13 L18 16 Z M30 14 L39 13 L30 39 L22 40 Z M16 24 L47 19 L54 23 L49 38 L42 39 L45 26 L20 30 Z M6 38 L57 33 L65 39 L61 42 L12 44 Z',
    'M28 5 Q40 5 42 15 L34 18 Z M6 21 L56 15 L65 20 L61 24 L12 28 Z M24 27 L33 30 Q24 42 9 45 Q21 36 24 27 M41 28 Q59 30 61 42 L53 44 Z',
    'M6 24 L56 12 L65 16 L62 20 L12 31 Z M25 6 L36 8 Q31 31 35 34 Q39 39 53 34 L56 25 L61 40 Q35 49 28 39 Q24 35 25 6',
    'M23 13 L33 17 Q27 35 6 43 Q20 29 23 13 M37 9 L44 9 Q49 28 67 36 L55 42 Q42 31 37 9',
    'M11 21 L45 14 L53 18 Q43 35 48 37 L58 35 L61 26 L65 40 Q38 50 37 36 L43 21 L15 28 Z M25 5 L35 7 Q34 33 8 45 Q26 29 25 5'];
   ink(glyphs[n],black);
   line(red,4.7,12,56,58,52);line(red,5.4,25,50,27,60);line(red,5.4,47,48,44,58);
   line(red,4.6,18,63,20,77,53,75,55,61,18,63);line(red,3.3,20,70,53,68);
   line(red,5.3,12,81,13,94);line(red,4.2,12,81,61,79,59,94,53,91);
   line(red,5.2,36,63,36,88);line(red,4.4,22,90,47,87);line(red,4,45,84,50,90)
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
    for(const x of [12,60])cane(x,50+22*k,35);
    cane(26,50+22*k,28,43*k);cane(46,50+22*k,28,-43*k)
   }
  }else if(n===7){
   cane(36,17,22,0,red);for(const x of [15,36,57])for(const y of [46,78])cane(x,y,25)
  }else if(n===9){
   for(const x of [15,36,57])for(const y of [19,50,81])cane(x,y,24,0,x===36?red:green)
  }else{
   if(n===3)cane(36,25,34);
   if(n===5)cane(36,50,33,0,red);
   for(const x of n===2?[36]:[19,53])for(const y of n===3?[72]:n===6?[19,50,81]:[26,74])cane(x,y,n===6?24:35)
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
  const g=r.game,me=r.mine,mine=canPlay(r),events=g.events||[],last=events.at(-1);
  const rel=j=>(j-me+4)%4,who=j=>j===me?'我':safe(r.members[j].name.split(' · ')[0]);
  const play=e=>who(e.seat)+' '+e.action+' '+tile(e.tile)+(e.from!=null?' ← '+who(e.from):'')+fanText(e);
  const exchange=g.phase==='exchange',lack=g.phase==='lack',response=g.phase==='response';
  const progress=g.ready?g.ready.filter(Boolean).length+'/4 已确认':'';
  const medal=e=>e?.patterns?'<div class="huSeal" data-win="'+[r.serial,r.round,e.seat,e.step].join('-')+'" role="status"><b>'+e.action+'</b>'+fanText(e)+'</div>':'';
  function station(m,j){
   const d=rel(j),out=g.river.filter(x=>x.by===j),won=g.winners.includes(j),action=events.findLast(x=>x.seat===j);
   const tags=(g.first===j?'<b>庄</b> ':'')+(g.ready?(g.ready[j]?'已确认':'选择中'):won?'已胡':g.lack[j]>=0?'缺'+'万筒条'[g.lack[j]]:'')+' '+sign(g.balance[j]);
   const melds=g.melds[j].map(a=>{
    const v=a[0],kind=events.findLast(e=>e.seat===j&&e.tile===v&&['碰','明杠','补杠','暗杠'].includes(e.action))?.action;
    return '<span>'+ (kind||(a.length===4?'杠':'碰'))+mini(v)+'×'+a.length+'</span>'
   }).join('');
   return '<div class="mjSeat d'+d+((g.ready?!g.ready[j]:g.turn===j)?' active':'')+(won?' won':'')+'">'+bubble(r,j)+'<div class="mjPlayer"><div class="mjPortrait">'+['🦦','🐈','🐇','🐼'][m.spot]+'</div><div><strong>'+who(j)+'</strong><small>'+positions[d]+' '+tags+'</small></div></div>'+
    (d&&!won?'<div class="mjBack" aria-label="余牌 '+g.counts[j]+' 张">'+'<i></i>'.repeat(g.counts[j])+'</div>':'')+
    '<div class="mjSets">'+melds+'</div>'+medal(won?events.findLast(e=>e.seat===j&&e.patterns):action)+(action&&!won?'<div class="mjAction">'+action.action+' '+tile(action.tile)+'</div>':'')+'</div>'+
    '<div class="mjRiver d'+d+'">'+out.map((x,k)=>mini(x.tile,k===out.length-1&&last?.seat===j&&last.action==='打出')).join('')+'</div>'
  }
  const hand=g.hand.map((v,i)=>({v,i}));
  if(g.drawn!=null){const idx=g.hand.lastIndexOf(g.drawn);if(idx>=0)hand.push(...hand.splice(idx,1))}
  const tiles=hand.map(({v,i},k)=>{
   const picked=selected.includes(i),off=!mine||response||lack||exchange&&!picked&&selected.length&&(selected.length===3||suitOf(v)!==suitOf(g.hand[selected[0]]));
   return '<button class="mjTile s'+suitOf(v)+(picked?' picked':'')+(g.drawn!=null&&k===hand.length-1?' drawn':'')+'" title="'+tile(v)+'" aria-label="'+tile(v)+'" aria-pressed="'+picked+'" data-club="card:'+i+'" '+(off?'disabled':'')+'>'+face(v)+'</button>'
  }).join('');
  const buttons=mine?g.options.map((o,i)=>btn('offer:'+i,o.op==='lack'?'缺'+'万筒条'[o.suit]:({pong:'碰',hu:'胡',kong:'杠'})[o.op]+(o.tile!=null?' '+tile(o.tile):''),'call '+o.op)).join('')+
   (exchange?btn('exchange','确认换牌','call',selected.length!==3):lack?'':response?btn('pass','过','pass'):btn('discard','出牌','call',!selected.length)):'';
  const tip=g.winners.includes(me)?'已胡 · 观战中':!mine&&g.ready?'已提交 · '+progress:!mine?'等待 '+who(g.turn)+(exchange?' 换牌':lack?' 定缺':response?' 响应':' 出牌'):exchange?['','传给下家','传给对家','传给上家'][g.direction]+' · 选同门三张 '+selected.length+'/3':lack?'选定缺门 · '+progress:response?play(last):'点选手牌，再点一次打出';
  const overlay=drawer?'<aside class="mjDrawer sheet-'+drawer+'"><header><b>'+({say:'牌桌表情',voices:'报牌声音',help:'玩法说明',history:'本局牌谱'})[drawer]+'</b>'+btn('drawer:hide','关闭 ×')+'</header>'+(drawer==='voices'?voices():drawer==='say'?picker():drawer==='help'?guide('mahjong')+'<p>收起后点「返回牌桌」继续游戏。离桌会让陪练接手本轮。</p>'+btn('exit','离桌…','quit'):events.slice().reverse().map(e=>'<div>'+mini(e.tile)+play(e)+'</div>').join('')||'尚未出牌')+'</aside>':'';
  return '<div class="mjRoom'+(live?' live':'')+'"><div class="mjHead"><strong>血战到底 <small>'+r.round+'/'+r.rounds+' 局</small></strong>'+btn('live',live?'牌桌':'实景')+btn('sound',sound?'音效开':'音效关')+(gameCalls()?btn('drawer:voices',voice?narrators[speaker]+' ▾':'报牌关'):'')+btn('drawer:say','表情')+btn('drawer:history','牌谱')+btn('drawer:help','菜单')+btn('shrink','收起')+'</div>'+
   '<div class="mjFelt">'+r.members.map(station).join('')+'<div class="mjCompass dir'+rel(g.turn)+'"><strong>'+g.wall+'</strong>张'+time(r)+'</div>'+
   (last?'<div role="status" class="mjLatest '+(!last.patterns&&now()-lastCue<650?'fresh':'')+'">'+mini(last.tile,true)+play(last)+'</div>':'')+'</div>'+
   '<div class="mjControls"><span>'+(feedback?safe(feedback):tip)+'</span>'+buttons+'</div><div class="mjRack">'+tiles+'</div>'+overlay+'</div>'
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
  return '<section class="warTable"><small>第 '+g.pass+' 轮　/　仅你可见</small><h3>你的词　'+g.word+'</h3>'+(g.choices.length?(g.phase==='vote'?'选出你怀疑的卧底':'写一句或选一条，不要说出你的词。<div class="spyLine"><input id="spyClue" placeholder="自定义描述，最多 32 字" maxlength="32" autocomplete="off">'+btn('tell','发言','gold')+'</div>'):'')+bar(...g.choices.map(i=>choose(i,g.phase==='vote'?'投 '+(i+1)+' 号':g.clues[i])))+'</section>'+g.talk.map(x=>'<p>'+(x.seat+1)+' 号　'+safe(x.text)+'</p>').join('')
 }
 function results(r,host){
  const done=r.status==='final',top=[...r.members].sort((a,b)=>b.points-a.points);
  return '<h3>'+(done?'本轮最终排名':'第 '+r.round+' 局 · '+r.game.reason)+'</h3>'+ (r.game.events||[]).filter(e=>e.patterns).map(e=>'<p class="huSeal">'+safe(r.members[e.seat].name)+'　'+e.action+fanText(e)+'</p>').join('')+'<div class="results">'+top.map(v=>'<div><b>'+v.rank+'</b><span>'+safe(v.name)+'</span><small>本局 '+sign(v.delta)+'</small><strong>'+sign(v.points)+' 分</strong></div>').join('')+'</div>'+
   (r.game.reveal?r.game.reveal.map((v,i)=>'<p>'+(i+1)+' 号　'+safe(r.members[i].name)+'　'+v+'</p>').join(''):'')+
   '<div class="ledger">'+r.history.map(h=>'<div>第 '+h.round+' 局　'+h.reason+'　'+safe(h.who)+'</div>').join('')+'</div>'+
   bar(host?btn(done?'again':'next',done?'再来一轮':'下一局','gold'):'等待房主',done?'':'自动开始 '+time(r))
 }
 function html(){
  const r=data?.table;

  let content='';
  if(!data)content='<p>正在连接棋牌室…</p>'+btn('sync','重新连接');
  else if(!r)content=lobby();
  else{
   const host=r.members[r.mine].id===r.host,g=r.game,mine=g?.turn===r.mine;
   if(r.status==='waiting')content=waiting(r,host);
   else if(r.status!=='playing')content=results(r,host)+(g.events?.length?'<details id="clubRules"><summary>本局牌谱</summary>'+g.events.map(e=>'<div>'+safe(r.members[e.seat].name)+' '+e.action+' '+tile(e.tile)+fanText(e)+'</div>').join('')+'</details>':'');
   else if(g.kind==='mahjong'){if(!ask)return mahjong(r)}
   else if(g.kind==='beacon')content=beaconTable(r);
   else content=guests(r)+'<div class="turnLabel">'+(mine?'轮到你':safe(r.members[g.turn].name)+' 思考中')+'　'+g.notice+time(r)+'</div>'+
    (g.choices?partyTable(g,r.mine):g.board?board(g,mine,r.mine===1):hand(g,mine))+
    '<details id="clubRules"><summary>规则与计时</summary>'+guide(r.kind)+'<p>超时由陪练代走一步。'+(g.kind==='landlord'?'只比较点数，花色仅作装饰。':'')+'</p></details>';
   if(r.status==='playing'&&g.kind!=='mahjong')content+=btn('drawer:say',drawer==='say'?'收起表情':'表情')+(drawer==='say'?picker():'');
   content+=bar(btn('exit','离桌','link'),g?.board&&mine&&r.status==='playing'?btn('give','认输','link'):'') 
  }
  if(ask&&r)content='<p>'+(ask==='exit'?(r.status==='playing'||r.status==='break'?'离开后由陪练接手，无法回到本轮。':'确定离开本桌？'):'确认认输，结束本局？')+'</p>'+bar(btn('cancel','继续游戏','gold'),btn('confirm',ask==='exit'?'确认离桌':'确认认输'));
  return '<div class="clubPaper"><small>THE TIDE CLUB　/　'+(offline?'本机陪练':'海湾同桌')+'</small><h2>'+(r?name(r.room)+'　'+labels[r.kind]+'　'+(r.round?r.round+' / ':'')+r.rounds+' 局':'听潮棋牌室')+'</h2>'+
   (feedback?'<div class="clubNote" role="status">'+safe(feedback)+'</div>':'')+content+'</div>'
 }
 function handle(cmd){
  if(pending)return;
  const [k,arg]=cmd.split(':'),i=+arg,r=data?.table,g=r?.game;
  feedback='';
  if(g?.kind==='beacon')unlock();
  if(k==='quick'&&!r){pickBeaconRoom();return refresh()}
  if(k==='focus'&&g?.kind==='beacon'&&canPlay(r)){
   beaconPick=arg==='clear'||beaconPick===arg?'':arg;return refresh()
  }
  if(k==='say'){drawer='';return send('say',{index:i})}
  if(k==='shrink'){ui.open('');ui.note('座位已保留，点「返回牌桌」继续');return}
  if(k==='live'){live=!live;return refresh()}
  if(k==='sound'){sound=!sound;if(!sound)silenceFog();if(!sound&&playing)playing.src.stop();unlock();return refresh()}
  if(k==='speaker'||k==='voice'){
   silenceFog();
   if(playing){playing.src.stop();playing=null}
   if(k==='speaker'&&narrators[i]){
    if(speaker!==i){speaker=i;recording=null;loading=false;requestId++}
    voice=true
   }else voice=!(voice&&sound);
   try{localStorage.setItem('tide.mahjong.voice',voice?String(speaker):'off')}catch{}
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
  if(k==='kind')kind=arg;
  if(k==='rounds')rounds=i;
  if(k==='capacity'&&[5,6,7,8].includes(i))capacity=i;
  if(k==='exit')drawer='';
  if(k==='exit'||k==='give'&&g?.board&&r.status==='playing'&&r.mine===g.turn)ask=k;
  if(k==='cancel')ask='';
  if(k==='confirm'&&ask){
   const exit=ask==='exit';ask='';return exit?send('leave'):send('act',{move:{op:'resign'}})
  }
  if(['create','join','accept'].includes(k)&&!ready()){feedback='请先结束当前动作';return refresh()}
  if((k==='join'||k==='create')&&near()<0){feedback='请先到棋牌大厅';return refresh()}
  if(k==='create')return send('create',{kind,rounds,limit:kind==='beacon'?capacity:undefined});
  if(k==='join')return send('join',{rev:data.rooms[room-1].rev});
  if(k==='accept'||k==='decline')return send(k,{room:i});
  if(k==='invite')return send(k,{target:arg});
  if(k==='fill'||k==='start')return send('start',{fill:k==='fill'});
  if(k==='next'||k==='again')return send(k);
  if(g&&r.status==='playing'&&canPlay(r)){
   const act=move=>send('act',{move});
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
