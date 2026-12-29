// The same table layout is used for every seat. Rotate the view, never the seat numbers.
export function warTable(r,{rules,btn,time,bubble,safe,guide,voices,picker,drawer,voiceName,focus,feedback}){
 const {game:g,mine:me,members}=r,n=members.length,{heroes,cards,identity,goals}=rules.party.beacon;
 const mine=g.turn===me,hero=heroes[g.crew[me]],role=g.sides[me],lord=g.first;
 
 const whom=i=>(i+1)+'号'+(i===me?' · 我':'');
 const title=i=>identity(g.sides[i],i===lord);
 const label=i=>i===lord?'主公 · 正方':g.sides[i]===0?'护卫 · 正方':g.sides[i]===1?'叛军 · 反方':g.sides[i]===2?'间谍 · 独立':'身份未明';
 const portrait=id=>id<0?'<span class="unpicked">将</span>':'<span class="warPortrait" style="background-position:'+((id%4)*100/3)+'% '+(Math.floor(id/4)*100/3)+'%"></span>';
 const choose=(m,t,c='burn')=>btn('choice:'+g.moves.indexOf(m),t,c);
 const picked=g.moves.filter(m=>m.type==='skill'?focus==='skill':m.type==='play'&&focus==='c'+m.index);
 const cmd=picked[0],skill=cmd?.type==='skill';
 const targets=cmd?.target!=null;
 const active=skill?hero.slice(1):cmd?cards[cmd.card]:null;
 const turn=(mine?'轮到你':whom(g.turn))+' · '+({play:'出牌',draft:'选将',response:'应战',trim:'弃牌'})[g.phase];
 const grid={
  5:[[50,100],[0,57],[23,0],[77,0],[100,57]],
  6:[[50,100],[0,77],[0,23],[50,0],[100,23],[100,77]],
  7:[[50,100],[9,85],[0,34],[29,0],[71,0],[100,34],[91,85]],
  8:[[50,100],[21,94],[0,50],[21,6],[50,0],[79,6],[100,50],[79,94]]
 }[n];
 const people=members.map((p,i)=>{
  const [x,y]=grid[(i-me+n)%n],id=g.crew[i],h=heroes[id],opt=picked.find(m=>m.target===i);
  const state=g.turn===i?' acting':'';
  const personal=p.name.split(' · ')[0];
  const backs='<span class="warBacks" aria-label="手牌 '+g.counts[i]+' 张">'+
   '<i></i>'.repeat(Math.min(5,g.counts[i]))+'<small>'+g.counts[i]+'</small></span>';
  const body=portrait(id)+'<span class="warFlag side'+g.sides[i]+'">'+label(i)+'</span>'+
   '<span class="warTag">'+(i===me?'我':(i+1)+'号')+'</span>'+
   '<span class="warName">'+(h?h[0]:'待选将')+'</span>'+
   '<span class="warVital">'+(g.hp[i]?'<b>♥</b> '+g.hp[i]+'/'+g.maxHP[i]:'休整')+(g.armor[i]?'　甲 '+g.armor[i]:'')+'</span>'+
   '<span class="warPlayer">'+(i===me?(i+1)+'号 · ':'')+safe(personal)+'</span>'+backs+
   (opt?'<strong class="warAim">选定</strong>':'')+
   (g.marks.includes(i)?'<span class="warMark">已伤</span>':'');
  return '<article class="warSeat'+state+(i===me?' myself':'')+(opt?' valid':'')+(targets&&!opt?' out':'')+'" style="left:'+x+'%;top:'+y+'%">'+
   (opt?choose(opt,body,'warGeneral'):btn('drawer:seat'+i,body,'warGeneral',targets))+bubble(r,i)+'</article>'
 }).join('');
 const identityLine='<div class="warID side'+role+'"><b>你的身份 · '+title(me)+'</b><span>'+goals[role]+(role===2?'　'+g.marks.length+'/3':'')+'</span></div>';
 const notes=g.log.slice(-2).map(t=>'<div>'+safe(t)+'</div>').join('');
 const lead='<div class="warHead"><strong>列国争锋</strong><small>'+n+' 人局　'+r.round+'/'+r.rounds+' 局</small>'+identityLine+
  '<div class="warNav">'+btn('drawer:guide','规则')+btn('drawer:history','战报')+btn('drawer:voices','报牌 · '+voiceName)+btn('drawer:say','表情')+btn('shrink','收起')+btn('exit','离桌')+'</div></div>';
 const last=g.calls.at(-1);
 const facing=last&&!active?'<div class="warCast type'+last.card+'"><small>'+whom(last.seat)+'</small>'+warArt(last.card)+'<b>'+cards[last.card][0]+'</b></div>':'';
 const center='<div class="warCenter">'+facing+'<small>第 '+g.cycle+' / '+g.rounds+' 轮　·　主公 '+g.hp[lord]+'/'+g.maxHP[lord]+'</small>'+
  '<strong>'+turn+'　'+time(r)+'</strong>'+
  (active?'<b>'+active[0]+'　'+active[1]+'</b><div>'+(targets?'点击高亮武将':'点击确认出牌')+'</div>':'<div class="battleLog" aria-live="polite">'+notes+'</div>')+'</div>';
 const arena='<div class="warField"><div class="warWood"><div class="warFelt"><div class="warSeal"></div></div></div>'+center+'<div class="warRing">'+people+'</div></div>';
 const tools=[];
 let prompt='';
 if(g.phase==='response'){
  prompt=whom(g.incoming.from)+' 攻击 '+whom(g.turn)+' · '+g.incoming.power+' 点伤害'+(g.incoming.card===1?'（穿甲）':'');
  for(const m of g.moves)tools.push(choose(m,m.type==='block'?'打出格挡':'承受攻击',m.type==='block'?'burn':''))
 }else if(g.phase==='trim'){
  prompt=mine?'点选弃牌，还需弃 '+(g.hand.length-5)+' 张':whom(g.turn)+' 正在弃牌'
 }else if(g.phase==='play'){
  if(cmd){
   prompt=targets?'点选目标，立即使用「'+active[0]+'」':active[1];
   if(!targets)tools.push(choose(cmd,'确认 · '+active[0]));
   tools.push(btn('focus:clear','取消'))
  }else if(mine){
   prompt='剩余 '+g.actions+' 次行动　'+(g.attacked?'本回合已攻击':'选手牌或发动武将技');
   tools.push(choose(g.moves.find(m=>m.type==='end'),'结束回合','endTurn'))
  }else prompt=whom(g.turn)+' 正在行动　·　点武将看技能';
 }
 let hand='';
 if(g.phase==='draft'){
  hand='<div class="warDraft">'+(mine?'<strong>选一位武将<br><small>绝技每局一次</small></strong>'+g.moves.map(m=>{
   const [name,spell,desc]=heroes[m.hero];
   return choose(m,portrait(m.hero)+'<span><strong>'+name+'</strong><b>'+spell+'</b><small>'+desc+'</small></span>','heroPick')
  }).join(''):'<b>等待 '+whom(g.turn)+' 选将</b>'+(hero?'<span>'+hero.join('　·　')+'</span>':''))+'</div>'
 }else{
  const enabled=g.moves.some(m=>m.type==='skill');
  const skillButton=btn('focus:skill','<small>武将技 · '+(g.spent[me]?'已用':mine&&g.phase==='play'&&!enabled?'无目标':'免费')+'</small><b>'+hero[1]+'</b><span>'+hero[2]+'</span>','warSkill'+(skill?' chosen':''),!enabled);
  const cardsRow=g.hand.map((c,i)=>{
   const m=g.moves.find(a=>(a.type==='play'||a.type==='discard')&&a.index===i);
   const [name,desc,kind]=cards[c],art=warArt(c);
   const face='<small>'+kind+'</small>'+art+'<b>'+name+'</b><span>'+desc+'</span>';
   const style='warCard type'+c+(focus==='c'+i?' chosen':'');
   if(m?.type==='discard')return choose(m,face,style);
   if(c===3&&g.phase==='response'&&mine)return choose(g.moves.find(m=>m.type==='block'),face,style);
   const why=!mine?'等待你的回合':c===3?'被攻击时使用':c===4?'目前无人受伤':c===6?'身份已查明':c===7?'对方没有手牌':g.attacked?'本回合已攻击':'暂不可用';
   return btn('focus:c'+i,face,style,!m).replace('<button','<button title="'+name+' · '+(m?desc:why)+'"')
  }).join('');
  hand='<div class="warAction"><span>'+prompt+'</span>'+tools.join('')+'</div><div class="warRow">'+skillButton+'<div class="warScroll"><div class="warHand">'+(cardsRow||'暂无手牌')+'</div></div></div>'
 }
 let sheet='',heading='';
 if(drawer==='guide'){
  heading='身份与胜负';sheet=warGuide(n,heroes,cards)
 }else if(drawer==='voices'){heading='报牌';sheet=voices()}
 else if(drawer==='history'){heading='最近战报';sheet=g.log.slice().reverse().map(t=>'<p>'+safe(t)+'</p>').join('')}
 else if(drawer==='say'){heading='牌桌表情';sheet=picker()}
 else if(drawer.startsWith('seat')){
  const i=Number(drawer.slice(4)),h=heroes[g.crew[i]];
  heading=whom(i)+'　'+safe(members[i].name);
  sheet='<div class="warBio">'+portrait(g.crew[i])+'<div><strong>'+(h?h[0]:'待选将')+'</strong><b>'+label(i)+'</b><p>体力 '+g.hp[i]+'/'+g.maxHP[i]+'　护甲 '+g.armor[i]+'　手牌 '+g.counts[i]+'</p>'+
  (h?'<b>'+h[1]+(g.spent[i]?' · 已用':' · 每局一次')+'</b><p>'+h[2]+'</p>':'')+'</div></div>'
 }
 return '<div class="warTable">'+lead+arena+'<div class="warFooter">'+hand+'</div>'+
  (feedback?'<div class="warNotice">'+safe(feedback)+'</div>':'')+
  (sheet?'<div class="warShade"><aside class="warSheet sheet-'+drawer+'"><div class="warTop">'+heading+btn('drawer:hide','关闭 ×')+'</div>'+sheet+'</aside></div>':'')+'</div>'
}
function warGuide(n,heroes,cards){
 const defenders=Math.floor((n-1)/2);
 return '<div class="warRules"><div class="side0"><b>正方　主公 1 · 护卫 '+(defenders-1)+'</b>保护主公，守住五轮</div>'+
  '<div class="side1"><b>反方　叛军 '+(n-defenders-1)+'</b>击败主公，攻下王城</div>'+
  '<div class="side2"><b>独立　间谍 1</b>亲手击伤三名不同玩家</div></div>'+
  '<h3>如何出牌</h3><p>主公先手，每回合摸 2 张，最多用 2 张。斩击和火攻合计限 1 次。</p><p>先选牌，再点高亮的武将。无目标牌点确认。武将技免费，每局 1 次。</p><h3>攻击与防守</h3>'+
  '<p>格挡可抵消整次攻击。每点护甲挡 1 点普通伤害，火攻无视护甲。斩击打掉体力后，目标随机失去 1 张牌。</p><p>体力归零后身份公开，下回合恢复 2 点体力，仅有 1 次行动。主公倒下则立即判叛军胜。</p>'+
  '<h3>时限与手牌</h3><p>手牌上限 5 张，多余的在回合结束时弃掉。响应限时 15 秒，其他操作 60 秒，超时自动代行。点武将可查看技能。密探结果和间谍进度仅本人可见。</p>'+
  '<h3>八种战牌</h3><div class="warIndex">'+cards.map(([name,d])=>'<span><b>'+name+'</b> '+d+'</span>').join('')+'</div>'+
  '<h3>武将绝技</h3>'+heroes.map(([name,skill,d])=>'<p><b>'+name+' · '+skill+'</b>　'+d+'</p>').join('')
}
function warArt(i){
 const paths=[
  'M7 12 32 4 57 12V31Q55 47 32 60Q9 47 7 31ZM32 6V57M10 19H54M14 29H50M21 39H43',
  'M32 3C37 20 20 23 21 35Q14 32 14 22C0 46 19 61 32 60C56 60 64 33 44 16L42 29Q43 14 32 3ZM32 57Q17 49 33 33Q48 48 32 57Z',
  'M6 58 23 41M14 32 32 50M20 38 45 9 59 4 54 19 27 44ZM23 41 50 14M4 50 14 60M7 17 17 22M37 56 54 44',
  'M6 10 14 9 48 46 43 51 8 17ZM57 10 49 9 16 46 21 51 55 17ZM37 52 51 38M13 38 27 52M44 46 56 59M20 46 8 59M32 3V15',
  'M32 58Q15 25 39 10M32 42Q6 43 6 19Q33 21 32 42M31 31Q30 6 54 6Q54 28 31 31M28 54Q56 56 57 33Q39 32 28 54',
  'M13 61V4M9 9H17M16 12Q28 4 42 13L58 12 49 24 59 34Q47 40 34 33Q22 29 16 36ZM33 15V31M25 22H41',
  'M3 32Q32 -4 61 32Q32 68 3 32ZM45 32A13 13 0 1 1 19 32A13 13 0 1 1 45 32M32 26V38M26 32H38M32 3V10M32 54V61',
  'M23 19 15 5 29 9 35 4 49 7 40 19Q75 58 32 59Q-9 58 23 19ZM20 20H44M32 29V52M25 32 32 39 39 32M25 42 32 49 39 42'
 ];
 return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+paths[i]+'" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
}
