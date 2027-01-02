// 列国争锋. Server-owned identities. All clients receive only their individual view.
export function beaconRules({random,seq,need,shuffle,size=5}){
 const seats=seq(size),guards=Math.floor((size-1)/2),rebels=size-guards-1;
 const required=3,rounds=5;
 const camps=['正方','反方','间谍'];
 const identity=(side,leader)=>leader?'主公':side==null?'身份未明':['护卫','叛军','间谍'][side];
 const goals=['保护主公，守住五轮','击败主公，攻下王城','亲手击伤三名不同玩家'];
 const heroes=[
  ['公孙远','运筹帷幄','摸 3 张牌'],
  ['燕红缨','飞燕夺符','随机夺取一人 2 张牌'],
  ['秦岳','固若金汤','自己获得 2 点护甲'],
  ['厉破军','破阵斩','攻击一人，造成 2 点伤害'],
  ['风青羽','疾风连射','摸 1 张牌，行动次数 +1'],
  ['司星玄','观星识人','私下看清所有身份'],
  ['苏灵芝','妙手回天','一人回血 2，自己摸 1 张'],
  ['荆无尘','背水一战','弃光手牌，摸 5 张并加 1 甲'],
  ['韩子仪','合纵连横','全员摸 1 张，自己多摸 1 张'],
  ['芈昭华','凤仪天下','自己回血、加甲、摸牌各 1'],
  ['卫长风','明修栈道','摸 2 张牌，再加 1 甲'],
  ['蒙骁','整军备战','换掉最左两张牌，加 2 甲'],
  ['夜凌霜','潜影窃令','查一人身份，夺其 1 张牌'],
  ['白少衡','同袍共战','给一人加 1 甲，双方各摸 1 张'],
  ['洛惊鸿','百步穿杨','摸 2 张牌，攻击一人造成 1 伤害'],
  ['石千钧','浴血重生','自己回血 2，再加 1 甲']
 ];
 const cards=[
  ['铁壁','一人护甲 +1','防御'],['火攻','穿甲伤害 1','攻击'],['斩击','伤 1，敌弃 1','攻击'],['格挡','挡一次攻击','反应'],
  ['回春','一人回血 1','治疗'],['征兵','自己摸 2 张','补给'],['密探','查一人身份','计策'],['夺粮','夺一张手牌','计策']
 ];
 const help='主公和护卫同属正方，主公活过五轮即获胜。叛军是反方，主公体力归零即获胜。间谍独自行动，亲手击伤三名不同玩家就能抢先获胜，击败主公时优先判叛军胜。主公公开，其余身份靠密探查验或负伤休整时公开。开局选将，起手四张，主公先行动，每回合摸两张牌。每回合最多用两张主动牌，斩击和火攻合计限一次，武将技每局一次，不占行动。遭到攻击时可用格挡抵消整次伤害，每点护甲自动抵消一点普通伤害，火攻无视护甲。斩击打伤目标后，目标随机失去一张牌。主公以外的角色体力归零后公开身份，下回合恢复两点体力，只行动一次。回合结束弃至五张，响应限时 15 秒，其他操作 60 秒，超时由陪练代行。';
 const who=i=>(i+1)+'号';
 function record(g,text){
  g.notice=text;g.log.push(text);if(g.log.length>16)g.log.shift()
 }
 function announce(g,seat,card){
  g.calls.push({step:g.steps+1,seat,card});
  if(g.calls.length>12)g.calls.shift()
 }
 function draw(g,s,n){
  for(let i=0;i<n;i++){
   if(!g.deck.length)g.deck=shuffle(g.pile.splice(0));
   if(g.deck.length)g.hands[s].push(g.deck.pop())
  }
 }
 function create(g){
  const order=shuffle(seq(heroes.length)),factions=shuffle([...Array(guards-1).fill(0),...Array(rebels).fill(1),2]);
  factions.splice(g.first,0,0);
  Object.assign(g,{phase:'draft',cycle:1,marks:[],maxHP:seats.map(i=>i===g.first?[3,6,4,7][size-5]:3),actions:0,attacked:false,effects:[],calls:[],log:[],factions,
   crew:seats.map(()=>-1),offers:seats.map(i=>order.slice(2*i,2*i+2)),spent:seats.map(()=>false),
   deck:shuffle([9,12,23,15,9,8,6,6].flatMap((n,i)=>Array(n).fill(i))),pile:[],hands:seats.map(()=>[]),
   armor:seats.map(()=>0),exposed:seats.map(i=>i===g.first),known:seats.map(()=>[]),
   pressure:seats.map(()=>0),incoming:null});
  g.hp=g.maxHP.slice();for(const i of seats)draw(g,i,4);
  record(g,who(g.first)+'是主公，率先选将');return g
 }
 function finish(g,cause,camp){
  const n=g.factions.filter(k=>k===camp).length;
  g.delta=g.factions.map(k=>k===camp?seats.length-n:-n);
  g.incoming=null;g.win=camp===0?g.first:g.factions.indexOf(camp);g.reason=camps[camp]+'胜 · '+cause;g.phase='over';record(g,g.reason)
 }
 function begin(g,s){
  const weak=!g.hp[s];if(weak)g.hp[s]=2;
  g.phase='play';g.turn=s;g.actions=weak?1:2;g.attacked=false;draw(g,s,2);
  if(weak)record(g,who(s)+'重返战场 · 本回合行动 1 次')
 }
 function next(g,s){
  if(g.identity){
   if(g.hands[s].length>g.hp[s]){g.phase='trim';return}
   let j=s;
   do{j=(j+1)%size;if(j===g.first)g.cycle++}while(!g.hp[j]);
   if(g.cycle>40){g.delta=seats.map(()=>0);g.win=-1;g.phase='over';g.reason='四十轮僵局';return}
   return begin(g,j)
  }
  if(g.hands[s].length>5){g.phase='trim';return}
  const j=(s+1)%size;
  if(j===g.first){
   if(g.cycle===rounds)return finish(g,'主公守住王城',0);
   g.cycle++
  }
  begin(g,j)
 }
 const visible=(g,s,i)=>g.exposed[i]||s===i||g.known[s].includes(i);
 // Legal commands are indexed from the acting seat's snapshot, never from a client-supplied card or role.
 function legal(g,s){
  if(g.win!==null||g.turn!==s)return [];
  const hand=g.hands[s],out=[];
  if(g.phase==='draft')return g.offers[s].map(hero=>({type:'hero',hero}));
  if(g.phase==='rescue')return [{type:'save'},{type:'decline'}];
  if(g.phase==='trim')return hand.map((card,index)=>({type:'discard',index,card}));
  if(g.phase==='response'){
   if(hand.includes(3))out.push({type:'block'});
   return [...out,{type:'take'}]
  }
  const others=seats.filter(i=>s!==i&&g.hp[i]>0),hurt=seats.filter(i=>g.hp[i]>0&&g.hp[i]<g.maxHP[i]);
  const add=(move,targets)=>{for(const target of targets)out.push({...move,target})};
  for(const [index,card] of hand.entries()){
   const cmd={type:'play',index,card};
   if(card===1||card===2){if(!g.attacked)add(cmd,others)}
   else if(card===4)add(cmd,hurt);
   else if(card===6)add(cmd,others.filter(i=>!visible(g,s,i)));
   else if(card===0)add(cmd,seats.filter(i=>g.hp[i]>0))
   else if(card===7)add(cmd,others.filter(i=>g.hands[i].length))
   else if(card===5)out.push(cmd)
  }
  if(!g.spent[s]){
   const hero=g.crew[s],cmd={type:'skill',hero};
   if(hero===1||hero===12)add(cmd,others.filter(i=>g.hands[i].length));
   else if(hero===3||hero===14)add(cmd,others);
   else if(hero===13)add(cmd,seats.filter(i=>g.hp[i]>0));
   else if(hero===6)add(cmd,hurt);
   else out.push(cmd)
  }
  out.push({type:'end'});return out
 }
 function resume(g,s){
  g.turn=s;g.phase='play';g.incoming=null;
  if(!g.actions)next(g,s)
 }
 function take(g,i,dest){
  const h=g.hands[i];if(h.length)dest.push(h.splice(Math.floor(random()*h.length),1)[0])
 }
 function resolve(g,s,block){
  const {from,power,card}=g.incoming;
  if(block){
   announce(g,s,3);g.pile.push(g.hands[s].splice(g.hands[s].indexOf(3),1)[0]);
   record(g,who(s)+'打出格挡 · 抵消攻击')
  }else{
   const absorbed=card===1?0:Math.min(power,g.armor[s]),loss=power-absorbed;
   g.armor[s]-=absorbed;g.hp[s]=Math.max(0,g.hp[s]-loss);
   const disarm=loss&&card===2&&g.hands[s].length;
   if(disarm)take(g,s,g.pile);
   if(g.identity&&!g.hp[s]){
    record(g,who(s)+' 濒危 · 等待救援');
    g.patient=s;g.aidQueue=seq(size).map(i=>(s+i)%size).filter(i=>(i===s||g.hp[i])&&g.hands[i].includes(4));
    return callAid(g)
   }
   if(!g.hp[s])g.exposed[s]=true;
   record(g,who(s)+(loss?' 体力 −'+loss:' 护甲挡住攻击')+(disarm?' · 失去 1 张牌':'')+(!g.hp[s]?' · '+identity(g.factions[s],s===g.first)+'倒下':''));
   if(g.identity)return resume(g,from);
   if(!g.hp[g.first])return finish(g,'主公战败',1);
   if(loss&&g.factions[from]===2&&!g.marks.includes(s)){
    g.marks.push(s);
    if(g.marks.length===required)return finish(g,'击伤三人，夺取王印',2)
   }
  }
  resume(g,from)
 }
 function callAid(g){
  if(g.aidQueue.length){g.phase='rescue';g.turn=g.aidQueue.shift();return}
  const s=g.patient,from=g.incoming.from;
  g.patient=null;g.exposed[s]=true;record(g,who(s)+' 出局 · '+identity(g.factions[s],s===g.first));
   if(g.identity){
    if(!g.hp[s]){
     g.pile.push(...g.hands[s].splice(0));g.armor[s]=0;
     if(g.factions[s]===1)draw(g,from,3);
     if(from===g.first&&g.factions[s]===0){g.pile.push(...g.hands[from].splice(0));g.armor[from]=0}
     const alive=seats.filter(i=>g.hp[i]);
     if(!g.hp[g.first])return finish(g,'主公倒下',alive.length===1&&g.factions[alive[0]]===2?2:1);
     if(alive.every(i=>g.factions[i]===0))return finish(g,'敌对势力已清除',0)
    }
    return resume(g,from)
   }
 }
 function attack(g,s,target,power,card=null){
  g.incoming={from:s,power,card};g.phase='response';g.turn=target;
  if(!g.hands[target].includes(3))resolve(g,target,false)
 }
 function act(g,s,m){
  const moves=legal(g,s);
  need(m.op==='choose'&&Number.isInteger(m.value)&&m.value>=0&&m.value<moves.length);
  const move=moves[m.value],{type,hero,card}=move;
  const hp=g.hp.slice(),armor=g.armor.slice(),target=move.target??s;
  execute(g,s,move);
  // The effect feed contains only public outcomes. Never serialize the command,
  // private intelligence, hand index, draw pile or actual stolen cards.
  const emit=(from,to,kind,label)=>{
   g.effects.push({step:g.steps+1,from,to,kind,label,hp:g.hp[to]-hp[to],armor:g.armor[to]-armor[to]});
   if(g.effects.length>12)g.effects.shift()
  };
  if(type==='play')emit(s,target,['guard','fire','cut','block','heal','draw','spy','steal'][card],cards[card][0]);
  if(type==='skill'){
   const kinds=['draw','steal','guard','cut','draw','spy','heal','guard','draw','heal','guard','guard','steal','guard','cut','heal'];
   emit(s,target,kinds[hero]==='heal'&&hp[target]===g.hp[target]?'guard':kinds[hero],heroes[hero][1])
  }
  if(type==='take')emit(s,s,g.hp[s]<hp[s]?'hit':'guard','承伤');
  if(type==='block')emit(s,s,'block','格挡');
  if(type==='save')emit(s,g.hp.findIndex((n,i)=>n>hp[i]),'heal','回春救援');
  if(!g.identity&&!hp[g.turn]&&g.hp[g.turn]>0)emit(g.turn,g.turn,'heal','重返战场')
 }
 function execute(g,s,{type,index,target,hero,card}){
  const h=g.hands[s];
  if(type==='hero'){
   g.crew[s]=hero;record(g,who(s)+'选定'+heroes[hero][0]);g.turn=(s+1)%seats.length;
   if(g.turn===g.first)begin(g,g.first);
   return
  }
  if(type==='decline')return callAid(g);
  if(type==='save'){
   const i=g.patient;g.hp[i]=1;g.patient=null;g.aidQueue=[];
   g.pile.push(h.splice(h.indexOf(4),1)[0]);announce(g,s,4);record(g,who(s)+' 用回春救下 '+who(i));return resume(g,g.incoming.from)
  }
  if(type==='take'||type==='block')return resolve(g,s,type==='block');
  if(type==='discard'){g.pile.push(h.splice(index,1)[0]);return next(g,s)}
  if(type==='end'){g.actions=0;return next(g,s)}
  const note=label=>record(g,who(s)+(target==null?'':' → '+who(target))+' · '+label);
  if(type==='skill'){
   g.spent[s]=true;note(heroes[hero][1]);
   if(hero===0)draw(g,s,3);
   if(hero===1){take(g,target,h);take(g,target,h)}
   if(hero===2)g.armor[s]+=2;
   if(hero===3)return attack(g,s,target,2);
   if(hero===4){if(g.identity)g.attacked=false;else g.actions++;draw(g,s,1)}
   if(hero===5)g.known[s]=seats.slice();
   if(hero===6){g.hp[target]=Math.min(g.maxHP[target],g.hp[target]+2);draw(g,s,1)}
   if(hero===8){for(const i of seats)if(!g.identity||g.hp[i])draw(g,i,1);draw(g,s,1)}
   if(hero===9){g.hp[s]=Math.min(g.maxHP[s],g.hp[s]+1);g.armor[s]++;draw(g,s,1)}
   if(hero===10){g.armor[s]++;draw(g,s,2)}
   if(hero===11){const n=Math.min(2,h.length);g.pile.push(...h.splice(0,n));draw(g,s,n);g.armor[s]+=2}
   if(hero===12){g.known[s].push(target);take(g,target,h)}
   if(hero===13){g.armor[target]++;draw(g,s,1);draw(g,target,1)}
   if(hero===14){draw(g,s,2);return attack(g,s,target,1)}
   if(hero===15){g.hp[s]=Math.min(g.maxHP[s],g.hp[s]+2);g.armor[s]++}
   if(hero===7){g.pile.push(...h.splice(0));draw(g,s,5);g.armor[s]++}
   return
  }
  announce(g,s,card);if(!g.identity)g.actions--;g.pile.push(h.splice(index,1)[0]);note(cards[card][0]);
  if(target===g.first)g.pressure[s]+=card===0||card===4?-3:3;
  if(card===1||card===2){g.attacked=true;return attack(g,s,target,1,card)}
  if(card===0)g.armor[target]++;
  if(card===4)g.hp[target]++;
  if(card===5)draw(g,s,2);
  if(card===6)g.known[s].push(target);
  if(card===7)take(g,target,h);
  if(!g.actions)next(g,s)
 }
 function view(g,s){
  const moves=legal(g,s),end=g.win!==null;
  return {patient:g.patient,identity:g.identity,choices:seq(moves.length),moves,required,rounds,cycle:g.cycle,maxHP:g.maxHP.slice(),marks:g.factions[s]===2?g.marks.slice():[],attacked:g.attacked,actions:g.actions,first:g.first,
   crew:g.crew.slice(),hp:g.hp.slice(),armor:g.armor.slice(),spent:g.spent.slice(),hand:g.hands[s].slice(),
   counts:g.hands.map(h=>h.length),log:g.log.slice(),effects:g.effects.map(e=>({...e})),calls:g.calls.map(c=>({...c})),incoming:g.incoming&&{...g.incoming},
   sides:g.factions.map((k,i)=>end||visible(g,s,i)?k:null),
   reveal:end?g.factions.map((k,i)=>identity(k,i===g.first)+' · '+heroes[g.crew[i]][0]):null}
 }
 function bot(g,s){
  const v=view(g,s),camp=v.sides[s],lord=g.first;
  // Use only the seat's observations and publicly played actions.
  const threat=i=>v.sides[i]===camp?-30:camp===2&&g.identity?(i===lord&&g.hp.filter(Boolean).length>2?-18:9):camp===2?v.marks.includes(i)?-10:(i===lord?-2:2):
   camp===1&&i===lord?15:v.sides[i]!=null?6:Math.max(-8,Math.min(8,g.pressure[i]*(camp===0?1:-1)));
  const aid=i=>camp===0&&i===lord?11:v.sides[i]===camp?3:-24;
  function score({card:c,type:t,target:i,hero}){
   if(t==='hero')return random();
   if(t==='save')return s===g.patient||v.sides[g.patient]===camp||camp===2&&g.patient===lord&&g.hp.filter(Boolean).length>1?30:-30;
   if(t==='decline')return 0;
   if(t==='block')return 30;
   if(t==='take'||t==='end')return 0;
   if(t==='skill')return [7,5,6,8,10,8,7,2,4,7,5,5,6,6,6,6][hero]+(i==null?0:(hero===6||hero===13)?aid(i):threat(i));
   if(t==='discard')return [-2,-6,-5,-8,-4,-3,2,1][c];
   if(c===0)return (g.armor[i]<2?3:-6)+aid(i);
   if(c===1||c===2)return (c===1?8:g.armor[i]?1:10)+threat(i);
   if(c===4)return 6+aid(i);
   if(c===5)return 5;
   if(c===6)return 3;
   return 3+threat(i)
  }
  const best=v.moves.map((m,value)=>({value,weight:score(m)+random()*.3})).sort((a,b)=>b.weight-a.weight)[0];
  return {op:'choose',value:best.value}
 }
 return {heroes,camps,identity,goals,cards,help,create,act,view,bot}
}
