export function teaLounge({ui,others,clock,solo,club,options,rules,tableHouse,seatPlayers=()=>{},enter,near,ready}){
 const offline=solo||location.protocol==='file:',now=()=>clock.now();
 const labels={landlord:'斗地主',mahjong:'四川麻将',chess:'象棋',jump:'跳棋'};
 const help={
  landlord:'三人 · 叫分 1–3，最高分为地主，全不叫由首家以 1 分坐庄。顺子从五张起，连对三对起，支持飞机、四带二、炸弹和王炸。炸弹翻倍，地主输赢双倍，农民共同胜负。',
  mahjong:'四川血战到底 · 108 张万筒条。依次换同门三张、定缺，先打完缺门。可碰杠不可吃，可抢补杠、一炮多响。胡后退出，三家胡或牌尽结算。平胡 1 分，碰碰胡、每根、杠上花或杠上炮、抢杠胡各加一番，清一色、七对各加两番，三番封顶。自摸每家多付 1，点炮者付。直杠收点杠者 2，暗杠、补杠向未胡者各收 2、1。牌尽查花猪赔 8，未听赔听牌者最大牌分，未听退杠。',
  chess:'两人 · 红先，点棋子再点亮格。将死、困毙或认输结束，胜 +1 负 −1。三次重复或连续 120 步无吃子和局，每局换边。',
  jump:'两人 · 点一枚弹珠，再选相邻空穴或连续跳跃的终点。先占满对面十穴获胜，对方滞留的棋子计作占位。胜 +1 负 −1，三次重复和局，每局换边。'
 };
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
  ui.$('content').innerHTML=html();if(opened&&ui.$('clubRules'))ui.$('clubRules').open=true;panel.scrollTop=top
 }
 function badge(){
  const b=ui.$('returnClub'),r=data?.table,n=data?.invites.filter(m=>m.until>now()).length;
  b.hidden=!n&&!r;
  b.textContent=r?(r.status==='playing'&&r.game.turn===r.mine?'轮到你 · ':'返回 · ')+num(r.room)+' 室':n?'棋牌邀请 · '+n:'';
  b.classList.toggle('turn',!!n||!!r&&r.status==='playing'&&r.game.turn===r.mine)
 }
 function apply(next){
  if(data&&next.change<data.change)return;
  const r=next.table,key=r?r.serial+':'+r.rev:'';
  const inv=next.invites.map(v=>v.serial+':'+v.until).join(',');
  const changed=key!==lastKey||lastInvite!==inv||!data||!r&&next.change!==data.change;
  if(key!==lastKey){
   selected=[];from=-1;feedback='';
   if(ask==='give'||!r||lastKey.split(':')[0]!==String(r.serial))ask='';
   if(!r)room=0
  }
  if(r&&!data?.table){
   enter(r.room,r.members[r.mine].spot)
  }
  observe(r,data?.table);data=next;lastKey=key;lastInvite=inv;badge();if(changed)refresh()
 }
 function receive(m){
  if(offline)return;
  if(!m){club.showGame?.(null);if(data?.table?.round)seatPlayers(null);data=null;lastKey='';ask='';room=0;selected=[];from=-1;badge();refresh();if(m===null)sync();return}
  apply(m)
 }
 async function sync(){
  try{apply(offline?practice.snapshot('self'):await others.club({op:'list'}))}
  catch{if(!data)refresh()}
 }
 function open(n){
  unlock();if(data?.table?.round)seatPlayers(data.table);
  if(!data?.table){room=n??Math.max(0,near());feedback='';ask=''}
  if(offline){localUsers.get('self').nickname=options.nickname;apply(practice.snapshot('self'))}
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
  if(practice&&data?.table&&now()>=data.table.until){practice.tick();apply(practice.snapshot('self'))}
  const sec=Math.floor(now()/1000);if(lastTick===sec)return;lastTick=sec;
  if(data?.invites.some(m=>m.until<=now())){data.invites=data.invites.filter(m=>m.until>now());badge();refresh()}
  if(ui.page!=='club')return;
  const r=data?.table;
  if(r?.status==='waiting'){
   const key=JSON.stringify(others.list().map(p=>p.name));if(key!==lastPeers){lastPeers=key;refresh()}
  }
  const el=ui.$('turnTime');if(el&&r)el.textContent=seconds(r)
 }
 const seconds=r=>Math.max(0,Math.ceil((r.until-now())/1000))+' s';
 const time=r=>'<time id="turnTime">'+seconds(r)+'</time>';
 function lobby(){
  const inv=data.invites.filter(m=>m.until>now()).map(m=>'<div class="invite"><b>'+safe(m.from)+'</b> 邀你加入 '+name(m.room)+'<p>'+labels[m.kind]+' · '+m.rounds+' 局</p>'+
   bar(btn('accept:'+m.room,'应邀入座','gold'),btn('decline:'+m.room,'婉拒'))+'</div>').join('');
  if(!ready()||near()<0)return inv+btn('reach','前往棋牌别墅','gold');
  if(!room)return inv+'<p>选择一间包房 · 可邀请海湾里的伙伴</p><div class="louGrid">'+data.rooms.map(v=>btn('room:'+v.room,'<small>'+num(v.room)+'</small><strong>'+safe(club.rooms[v.room-1].title)+'</strong><span>'+
   (v.status==='empty'?'空闲':labels[v.kind]+' · '+(v.status==='waiting'?v.count+'/'+v.limit:'对局中'))+'</span>','room '+v.status)).join('')+'</div>';
  const t=data.rooms[room-1];
  let out=inv+bar(btn('back','‹ 大厅'),'<b>'+name(room)+'</b>',btn('visit','走去看看'));
  if(t.status!=='empty')return out+'<h3>'+labels[t.kind]+' · '+t.rounds+' 局 · '+t.count+'/'+t.limit+' 人</h3><p>'+help[t.kind]+'</p>'+
   (t.status==='waiting'&&t.count<t.limit?btn('join','加入牌桌','gold'):'<p>本桌已满或正在对局，暂时无法加入。</p>');
  return out+'<div class="variants">'+Object.entries(labels).map(([k,v],i)=>btn('kind:'+k,'<i>'+['♠','中','帥','✶'][i]+'</i>'+v+'<small>'+rules.sizes[k]+' 人</small>',k===kind?'lit':'')).join('')+'</div>'+
   bar(...[5,10].map(n=>btn('rounds:'+n,n+' 局',n===rounds?'lit':'')),btn('create','开桌入座','gold'))+'<p>'+help[kind]+'</p>'
 }
 function guests(r){
  const seats=r.members.map((p,i)=>'<div class="seatName '+(i===r.mine?'mine ':'')+(r.game?.turn===i&&r.status==='playing'?'active':'')+'"><small>'+
   (r.game?.board?i?(r.kind==='chess'?'黑方':'青方'):'红方':r.game?.boss===i?'地主':(i+1)+' 号位')+(p.id===r.host?' · 房主':'')+'</small><b>'+safe(p.name)+(i===r.mine?' (我)':'')+'</b><span>'+sign(p.points)+' 分'+
   (r.game?.counts?'　'+r.game.counts[i]+' 张':'')+'</span></div>').join('');
  return '<div class="louSeats">'+seats+'</div>'
 }
 function waiting(r,host){
  const free=r.limit-r.count;
  const peers=others.list().filter(p=>!r.members.some(m=>m.id===p.id));
  return '<h3>等待入座　'+r.count+' / '+r.limit+'</h3>'+guests(r)+
   (free&&!offline?'<h3>邀请海湾伙伴</h3><div class="peerList">'+(peers.map(p=>btn('invite:'+p.id,safe(p.name)+'　＋')).join('')||'<p>暂无其他在线伙伴</p>')+'</div>':'')+
   bar(host?btn(free?'fill':'start',free?'用 '+free+' 名陪练补齐并开局':'全员开局','gold'):'房主准备开局')+
   '<p>'+help[r.kind]+'</p>'
 }
 const ranks=['3','4','5','6','7','8','9','10','J','Q','K','A','2','小王','大王'];
 const tile=i=>i<27?'一二三四五六七八九'[i%9]+'万筒条'[Math.floor(i/9)]:'东南西北中发白'[i-27];
 let live=true,ac,voice=false,sound=true,drawer='',heard='',lastCue=0;
 function unlock(){
  if(!sound||!globalThis.AudioContext)return;
  try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}
 }
 function cue(e,side){
  if(!sound||globalThis.document?.hidden)return;
  const discard=e.action==='打出',win=/胡|自摸|杠上/.test(e.action);
  if(ac&&ac.state==='running'){
   const t=ac.currentTime;
   const pan=ac.createStereoPanner?.();if(pan){pan.pan.value=[0,.68,0,-.68][side];pan.connect(ac.destination)}
   const knocks=win?[0,.085,.18,.31]:discard?[0,.04]:e.action==='碰'?[0,.12]:[0,.08,.16];
   knocks.forEach((d,k)=>{
    const at=t+d;
    for(const f of [1,2.37,3.76]){
     const o=ac.createOscillator(),a=ac.createGain();
     o.frequency.value=(win?930:discard?680:480)*f*(1+.09*k);
     a.gain.setValueAtTime(.0001,at);a.gain.exponentialRampToValueAtTime(.052/f,at+.002);
     a.gain.exponentialRampToValueAtTime(.0001,at+(win?.39:.054)/f);
     o.connect(a).connect(pan||ac.destination);o.start(at);o.stop(at+.42)
    }
   });
   if(pan)setTimeout(()=>pan.disconnect(),1000)
  }
  if(voice&&globalThis.speechSynthesis){
   const line=new SpeechSynthesisUtterance(discard?tile(e.tile):e.action);
   line.lang='zh-CN';line.rate=1.24;line.volume=.8;
   if(!speechSynthesis.pending)speechSynthesis.speak(line)
  }
 }
 function observe(r,prev){
  const playing=r?.round>0;
  if(r?.rev!==prev?.rev||r?.serial!==prev?.serial)club.showGame?.(r);
  if(!playing&&prev?.round){live=true;seatPlayers(null)}
  if(playing&&(!prev?.round||prev.round!==r.round||prev.serial!==r.serial||r.members.some((m,i)=>m.id!==prev.members[i]?.id)))seatPlayers(r);
  const g=r?.game,e=g?.events?.at(-1);
  if(!playing||prev?.round!==r.round){drawer='';heard='';lastCue=0}
  if(!e)return;
  const id=[r.serial,r.round,e.step,e.action].join('/');
  if(id!==heard){
   heard=id;
   if(prev?.serial===r.serial&&prev.round===r.round){lastCue=now();cue(e,(e.seat-r.mine+4)%4)}
  }
 }
 const positions=['自己','下家','对家','上家'];
 const suitOf=i=>Math.floor(i/9);
 function face(i){
  const n=i%9+1,s=suitOf(i);
  if(!s)return '<b>'+tile(i)[0]+'</b><em>萬</em>';
  const points=[[],[4],[1,7],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8],[0,2,3,4,5,6,8],[0,1,2,3,5,6,7,8],[0,1,2,3,4,5,6,7,8]][n];
  return '<svg viewBox="0 0 36 46" aria-hidden="true">'+points.map((p,k)=>{
   const x=7+11*(p%3),y=9+14*Math.floor(p/3),c=p===4||n===3&&k===0?'#be3630':s===2||k%3===1?'#007557':'#174f8e';
   return s===1?'<g fill="'+c+'"><circle cx="'+x+'" cy="'+y+'" r="'+(n===1?13:5)+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(n===1?9:3)+'" fill="none" stroke="#fff7da" stroke-width="1.3"/></g>':'<path transform="translate('+x+' '+y+') scale('+(n===1?2.65:1)+')" fill="'+c+'" d="M-3 -6H3V-4H2V-1H3V1H2V4H3V6H-3V4H-2V1H-3V-1H-2V-4H-3Z"/>'
  }).join('')+'</svg><u>'+n+'万筒条'[s]+'</u>'
 }
 const mini=(v,lit=false)=>'<i class="mjMini s'+suitOf(v)+(lit?' mjNew':'')+'" title="'+tile(v)+'">'+(v%9+1)+'<span>'+'万筒条'[suitOf(v)]+'</span></i>';
 function mahjong(r){
  const g=r.game,me=r.mine,mine=g.turn===me,events=g.events||[],last=events.at(-1);
  const rel=j=>(j-me+4)%4,who=j=>j===me?'我':safe(r.members[j].name.split(' · ')[0]);
  const play=e=>who(e.seat)+' '+e.action+' '+tile(e.tile)+(e.from!=null?' ← '+who(e.from):'');
  const exchange=g.phase==='exchange',lack=g.phase==='lack',response=g.phase==='response';
  const forced=mine&&g.phase==='discard'&&g.hand.some(v=>suitOf(v)===g.lack[me]);
  function station(m,j){
   const d=rel(j),out=g.river.filter(x=>x.by===j),won=g.winners.includes(j),action=events.findLast(x=>x.seat===j);
   const tags=(g.first===j?'<b>庄</b> ':'')+(won?'已胡':g.lack[j]>=0?'缺'+'万筒条'[g.lack[j]]:'')+' '+sign(g.balance[j]);
   const melds=g.melds[j].map(a=>{
    const v=a[0],kind=events.findLast(e=>e.seat===j&&e.tile===v&&['碰','明杠','补杠','暗杠'].includes(e.action))?.action;
    return '<span>'+ (kind||(a.length===4?'杠':'碰'))+mini(v)+'×'+a.length+'</span>'
   }).join('');
   return '<div class="mjSeat d'+d+(g.turn===j?' active':'')+(won?' won':'')+'"><div class="mjPlayer"><div class="mjPortrait">'+['🦦','🐈','🐇','🐼'][m.spot]+'</div><div><strong>'+who(j)+'</strong><small>'+positions[d]+' '+tags+'</small></div></div>'+
    (d&&!won?'<div class="mjBack" aria-label="余牌 '+g.counts[j]+' 张">'+'<i></i>'.repeat(g.counts[j])+'</div>':'')+
    '<div class="mjSets">'+melds+'</div>'+(action?'<div class="mjAction">'+action.action+' '+tile(action.tile)+'</div>':'')+'</div>'+
    '<div class="mjRiver d'+d+'">'+out.map((x,k)=>mini(x.tile,k===out.length-1&&last?.seat===j&&last.action==='打出')).join('')+'</div>'
  }
  const hand=g.hand.map((v,i)=>({v,i}));
  if(g.drawn!=null){const idx=g.hand.lastIndexOf(g.drawn);if(idx>=0)hand.push(...hand.splice(idx,1))}
  const tiles=hand.map(({v,i},k)=>{
   const picked=selected.includes(i),off=!mine||response||lack||forced&&suitOf(v)!==g.lack[me]||exchange&&!picked&&selected.length&&(selected.length===3||suitOf(v)!==suitOf(g.hand[selected[0]]));
   return '<button class="mjTile s'+suitOf(v)+(picked?' picked':'')+(g.drawn!=null&&k===hand.length-1?' drawn':'')+(forced&&off?' dim':'')+'" title="'+tile(v)+'" aria-label="'+tile(v)+'" aria-pressed="'+picked+'" data-club="card:'+i+'" '+(off?'disabled':'')+'>'+face(v)+'</button>'
  }).join('');
  const buttons=mine?g.options.map((o,i)=>btn('offer:'+i,o.op==='lack'?'缺'+'万筒条'[o.suit]:({pong:'碰',hu:'胡',kong:'杠'})[o.op]+(o.tile!=null?' '+tile(o.tile):''),'call '+o.op)).join('')+
   (exchange?btn('exchange','确认换牌','call',selected.length!==3):lack?'':response?btn('pass','过','pass'):btn('discard','出牌','call',!selected.length)):'';
  const tip=g.winners.includes(me)?'已胡 · 观战中':!mine?'等待 '+who(g.turn)+(exchange?' 换牌':lack?' 定缺':response?' 响应':' 出牌'):exchange?['','传给下家','传给对家','传给上家'][g.direction]+' · 选同门三张 '+selected.length+'/3':lack?'请选择定缺花色':response?play(last):forced?'先打完缺门 · '+'万筒条'[g.lack[me]]:'点选手牌，再点一次打出';
  const overlay=drawer?'<aside class="mjDrawer">'+btn('drawer:hide','收起')+(drawer==='help'?'<p>'+help.mahjong+'</p>':events.slice().reverse().map(e=>'<div>'+play(e)+'</div>').join('')||'尚未出牌')+'</aside>':'';
  return '<div class="mjRoom'+(live?' live':'')+'"><div class="mjHead"><strong>血战到底 <small>'+r.round+'/'+r.rounds+' 局</small></strong>'+btn('live',live?'牌桌':'实景')+btn('sound',sound?'音效开':'音效关')+(globalThis.speechSynthesis?btn('voice',voice?'报牌开':'报牌关'):'')+btn('drawer:history','牌谱')+btn('drawer:help','规则')+btn('exit','离桌')+'</div>'+
   '<div class="mjFelt">'+r.members.map(station).join('')+'<div class="mjCompass dir'+rel(g.turn)+'"><strong>'+g.wall+'</strong>张'+time(r)+'</div>'+
   (last?'<div role="status" class="mjLatest '+(now()-lastCue<650?'fresh':'')+'">'+play(last)+'</div>':'')+'</div>'+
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
 function results(r,host){
  const done=r.status==='final',top=[...r.members].sort((a,b)=>b.points-a.points);
  return '<h3>'+(done?'本轮最终排名':'第 '+r.round+' 局 · '+r.game.reason)+'</h3><div class="results">'+top.map(v=>'<div><b>'+v.rank+'</b><span>'+safe(v.name)+'</span><small>本局 '+sign(v.delta)+'</small><strong>'+sign(v.points)+' 分</strong></div>').join('')+'</div>'+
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
   else if(r.status!=='playing')content=results(r,host)+(g.events?.length?'<details id="clubRules"><summary>本局牌谱</summary>'+g.events.map(e=>'<div>'+safe(r.members[e.seat].name)+' '+e.action+' '+tile(e.tile)+'</div>').join('')+'</details>':'');
   else if(g.kind==='mahjong'&&!ask)return mahjong(r);
   else content=guests(r)+'<div class="turnLabel">'+(mine?'轮到你':safe(r.members[g.turn].name)+' 思考中')+'　'+g.notice+time(r)+'</div>'+
    (g.board?board(g,mine,r.mine===1):hand(g,mine))+
    '<details id="clubRules"><summary>规则与计时</summary><p>'+help[r.kind]+' 超时由陪练代走一步。'+(g.kind==='landlord'?'只比较点数，花色仅作装饰。':'')+'</p></details>';
   content+=bar(btn('exit','离桌','link'),g?.board&&mine&&r.status==='playing'?btn('give','认输','link'):'') 
  }
  if(ask&&r)content='<p>'+(ask==='exit'?(r.status==='playing'||r.status==='break'?'离开后由陪练接手，无法回到本轮。':'确定离开本桌？'):'确认认输，结束本局？')+'</p>'+bar(btn('cancel','取消'),btn('confirm','确认','gold'));
  return '<div class="clubPaper"><small>THE TIDE CLUB　/　'+(offline?'本机陪练':'海湾同桌')+'</small><h2>'+(r?name(r.room)+'　'+labels[r.kind]+'　'+(r.round?r.round+' / ':'')+r.rounds+' 局':'听潮棋牌室')+'</h2>'+
   (feedback?'<div class="clubNote" role="status">'+safe(feedback)+'</div>':'')+content+'</div>'
 }
 function handle(cmd){
  if(pending)return;
  const [k,arg]=cmd.split(':'),i=+arg,r=data?.table,g=r?.game;
  feedback='';
  if(k==='live'){live=!live;return refresh()}
  if(k==='sound'){sound=!sound;if(!sound)voice=false;unlock();return refresh()}
  if(k==='voice'){voice=!voice;if(voice)sound=true;unlock();return refresh()}
  if(k==='drawer'){drawer=arg==='hide'||drawer===arg?'':arg;return refresh()}
  if(r?.kind==='mahjong'||kind==='mahjong')unlock();
  if(k==='sync')return sync();
  if(k==='reach')return enter(0,0);
  if(k==='visit')return enter(room,-1);
  if(k==='room')room=i;
  if(k==='back')room=0;
  if(k==='kind')kind=arg;
  if(k==='rounds')rounds=i;
  if(k==='exit'||k==='give'&&g?.board&&r.status==='playing'&&r.mine===g.turn)ask=k;
  if(k==='cancel')ask='';
  if(k==='confirm'&&ask){
   const exit=ask==='exit';ask='';return exit?send('leave'):send('act',{move:{op:'resign'}})
  }
  if(['create','join','accept'].includes(k)&&!ready()){feedback='请先结束当前动作';return refresh()}
  if((k==='join'||k==='create')&&near()<0){feedback='请先到棋牌大厅';return refresh()}
  if(k==='create')return send('create',{kind,rounds});
  if(k==='join')return send('join',{rev:data.rooms[room-1].rev});
  if(k==='accept'||k==='decline')return send(k,{room:i});
  if(k==='invite')return send(k,{target:arg});
  if(k==='fill'||k==='start')return send('start',{fill:k==='fill'});
  if(k==='next'||k==='again')return send(k);
  if(g&&r.status==='playing'&&r.mine===g.turn){
   const act=move=>send('act',{move});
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
   if(k==='pass')return act({op:'pass'});
   if(k==='play')return act({op:'play',cards:selected.map(j=>g.hand[j])});
   if(k==='exchange')return act({op:'exchange',tiles:selected.map(j=>g.hand[j])});
   if(k==='discard')return act({op:'discard',tile:g.hand[selected[0]]})
  }
  refresh()
 }
 return {open,receive,handle,tick,html}
}
