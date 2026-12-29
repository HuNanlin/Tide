// Fog Harbour. The server owns all hidden state. Only view() is sent to a seat.
export function beaconRules({random,seq,need,shuffle,size=5}){
 const seats=seq(size),guards=Math.floor((size-1)/2),fog=size-guards-1;
 const tidal=cycle=>size%2===0?1:cycle%2===1?-1:0;
 const required=4;
 const camps=['正方','反方','中立间谍'];
 const identity=(side,leader)=>leader?'正方首领':side==null?'身份未明':['正方护卫','反方叛军','中立间谍'][side];
 const goals=['让灯火达到 10，或终局至少为 5。首领与护卫共同获胜。','让灯火归零，或终局低于 5。叛军共同获胜。','让轮末灯火四次恰好停在 5，独自获胜。'];
 const heroes=[
  ['砚舟','启封','摸三张牌。'],
  ['绛帆','借风','从一名对手那里随机拿走两张手牌，牌不足则拿走全部。'],
  ['柏崖','石堤','获得两层护甲，每层自动挡下一点伤害。'],
  ['岚锋','破浪','向一人发起两点突袭，可被护网挡下。'],
  ['稚鸥','顺流','多一次行动并摸一张牌。'],
  ['夜衡','星图','私下查明所有人的阵营。'],
  ['荻青','还春','为一人恢复两点体力，自己摸一张牌。'],
  ['银沙','换舱','洗掉所有手牌，重新摸五张，并获得一层护甲。'],
  ['临江','鸣钟','所有人各摸一张，你再多摸一张。'],
  ['白露','守夜','恢复一点体力，获得一层护甲并摸一张。'],
  ['舟衡','临风','将灯火向中线拨一格，摸两张牌。'],
  ['青砾','海市','以两张新牌替换最早拿到的两张牌，获得两层护甲。'],
  ['朔云','巡航','查明一人的阵营并随机拿走其一张手牌。'],
  ['南弦','护渡','给一名角色一层护甲，对方和自己各摸一张。'],
  ['照野','连弩','发动一次普通突袭，摸两张牌。'],
  ['渔火','急救','自己恢复到满体力，再获得一层护甲。']
 ];
 const cards=[
  ['添灯','灯火 +1','☀'],['布雾','灯火 −1','☾'],['断索','攻击一人','⚔'],['护网','遇袭时使用','◈'],
  ['鱼汤','回复 1 体力','♨'],['开舱','摸两张牌','▤'],['探灯','查一人阵营','◎'],['归潮','向 5 靠近两格','≈']
 ];
 const help='5 至 8 人，四种身份，三个阵营。只有正方首领公开身份。正方护卫与首领同队，反方叛军自成一队，中立间谍独自取胜。灯火从 5 起，达到 10 正方胜，降至 0 反方胜。所有人各行动一次后结算潮汐。五人和七人局的奇数轮灯火减 1、偶数轮不变，六人和八人局每轮灯火加 1，此时若正好为 5 则中立间谍记一枚潮印，集齐四枚立刻胜。第六轮结束仍未决出胜负时，至少 5 正方胜，低于 5 反方胜。每人从两位不重复的角色中选一位，起手四张，从正方首领开始依次行动。回合开始摸两张，最多打两张主动牌，每回合限用一次断索。每位角色有一个整局可用一次的免费技能，在行动用完前发动。遇袭时可用护网抵消，受伤还会随机失去一张牌。体力耗尽会公开身份，下个回合恢复到两点但只有一次行动。结束回合后需弃至五张。胜方每人获得败方人数对应的分数，败方每人扣除胜方人数对应的分数。';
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
  const order=shuffle(seq(heroes.length)),factions=shuffle([...Array(guards-1).fill(0),...Array(fog).fill(1),2]);
  factions.splice(g.first,0,0);
  Object.assign(g,{phase:'draft',cycle:1,light:5,seals:0,actions:0,attacked:false,calls:[],log:[],factions,
   crew:seats.map(()=>-1),offers:seats.map(i=>order.slice(2*i,2*i+2)),spent:seats.map(()=>false),
   deck:shuffle([18,18,15,11,7,7,5,7].flatMap((n,i)=>Array(n).fill(i))),pile:[],hands:seats.map(()=>[]),
   hp:seats.map(()=>3),armor:seats.map(()=>0),exposed:seats.map(i=>i===g.first),known:seats.map(()=>[]),
   pressure:seats.map(()=>0),incoming:null});
  for(const i of seats)draw(g,i,4);
  record(g,who(g.first)+'是正方首领，先选角色');return g
 }
 function finish(g,cause,camp){
  const n=g.factions.filter(k=>k===camp).length;
  g.delta=g.factions.map(k=>k===camp?seats.length-n:-n);
  g.win=g.factions.indexOf(camp);g.reason=camps[camp]+'胜 · '+cause;g.phase='over';record(g,g.reason)
 }
 function check(g){
  g.light=Math.max(0,Math.min(10,g.light));
  if(g.light===0)finish(g,'灯火熄灭',1);
  if(g.light===10)finish(g,'灯塔照亮全港',0);
  return g.win!==null
 }
 function begin(g,s){
  const weak=!g.hp[s];if(weak)g.hp[s]=2;
  g.phase='play';g.turn=s;g.actions=weak?1:2;g.attacked=false;draw(g,s,2);
  if(weak)record(g,who(s)+'靠岸休整，本回合只有一次行动')
 }
 function next(g,s){
  if(g.hands[s].length>5){g.phase='trim';return}
  const j=(s+1)%seats.length;
  if(j===g.first){
   const shift=tidal(g.cycle);g.light+=shift;if(check(g))return;
   const calm=g.light===5;if(calm)g.seals++;
   record(g,'第 '+g.cycle+' 轮 '+(shift>0?'涨潮 +1':shift<0?'落雾 −1':'平潮')+'，灯火 '+g.light+(calm?' · 潮印 +1':''));
   if(g.seals===required)return finish(g,'集齐四枚潮印',2);
   if(g.cycle===6)return finish(g,'终局灯火 '+g.light,g.light>=5?0:1);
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
  if(g.phase==='trim')return hand.map((card,index)=>({type:'discard',index,card}));
  if(g.phase==='response'){
   if(hand.includes(3))out.push({type:'block'});
   return [...out,{type:'take'}]
  }
  const others=seats.filter(i=>s!==i&&g.hp[i]>0),hurt=seats.filter(i=>g.hp[i]>0&&g.hp[i]<3);
  const add=(move,targets)=>{for(const target of targets)out.push({...move,target})};
  for(const [index,card] of hand.entries()){
   const cmd={type:'play',index,card};
   if(card===2){if(!g.attacked)add(cmd,others)}
   else if(card===4)add(cmd,hurt);
   else if(card===6)add(cmd,others.filter(i=>!visible(g,s,i)));
   else if(card!==3&&(card!==7||g.light!==5))out.push(cmd)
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
  const {from,power}=g.incoming;
  if(block){
   announce(g,s,3);
   g.pile.push(g.hands[s].splice(g.hands[s].indexOf(3),1)[0]);record(g,who(s)+'用护网拦下突袭')
  }else{
   const absorbed=Math.min(power,g.armor[s]),loss=power-absorbed;
   g.armor[s]-=absorbed;g.hp[s]=Math.max(0,g.hp[s]-loss);
   if(loss)take(g,s,g.pile);
   if(!g.hp[s])g.exposed[s]=true;
   record(g,who(s)+(loss?'受伤 −'+loss+' 体力':'用护甲挡下突袭')+(!g.hp[s]?' · 阵营公开':''))
  }
  resume(g,from)
 }
 function attack(g,s,target,power){
  g.incoming={from:s,power};g.phase='response';g.turn=target;
  if(!g.hands[target].includes(3))resolve(g,target,false)
 }
 function act(g,s,m){
  const moves=legal(g,s);
  need(m.op==='choose'&&Number.isInteger(m.value)&&m.value>=0&&m.value<moves.length);
  const {type,index,target,hero,card}=moves[m.value],h=g.hands[s];
  if(type==='hero'){
   g.crew[s]=hero;record(g,who(s)+'选定'+heroes[hero][0]);g.turn=(s+1)%seats.length;
   if(g.turn===g.first)begin(g,g.first);
   return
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
   if(hero===4){g.actions++;draw(g,s,1)}
   if(hero===5)g.known[s]=seats.slice();
   if(hero===6){g.hp[target]=Math.min(3,g.hp[target]+2);draw(g,s,1)}
   if(hero===8){for(const i of seats)draw(g,i,1);draw(g,s,1)}
   if(hero===9){g.hp[s]=Math.min(3,g.hp[s]+1);g.armor[s]++;draw(g,s,1)}
   if(hero===10){g.light+=Math.sign(5-g.light);draw(g,s,2)}
   if(hero===11){const n=Math.min(2,h.length);g.pile.push(...h.splice(0,n));draw(g,s,n);g.armor[s]+=2}
   if(hero===12){g.known[s].push(target);take(g,target,h)}
   if(hero===13){g.armor[target]++;draw(g,s,1);draw(g,target,1)}
   if(hero===14){draw(g,s,2);return attack(g,s,target,1)}
   if(hero===15){g.hp[s]=3;g.armor[s]++}
   if(hero===7){g.pile.push(...h.splice(0));draw(g,s,5);g.armor[s]++}
   return
  }
  announce(g,s,card);g.actions--;g.pile.push(h.splice(index,1)[0]);note(cards[card][0]);
  if(card===2){g.attacked=true;return attack(g,s,target,1)}
  if(card===4)g.hp[target]++;
  if(card===5)draw(g,s,2);
  if(card===6)g.known[s].push(target);
  const delta=card===0?1:card===1?-1:card===7?Math.sign(5-g.light)*Math.min(2,Math.abs(5-g.light)):0;
  g.pressure[s]+=delta;g.light+=delta;
  if(!check(g)&&!g.actions)next(g,s)
 }
 function view(g,s){
  const moves=legal(g,s),end=g.win!==null;
  return {choices:seq(moves.length),moves,tide:tidal(g.cycle),required,light:g.light,cycle:g.cycle,seals:g.seals,actions:g.actions,first:g.first,
   crew:g.crew.slice(),hp:g.hp.slice(),armor:g.armor.slice(),spent:g.spent.slice(),hand:g.hands[s].slice(),
   counts:g.hands.map(h=>h.length),log:g.log.slice(),calls:g.calls.map(c=>({...c})),incoming:g.incoming&&{...g.incoming},
   sides:g.factions.map((k,i)=>end||visible(g,s,i)?k:null),
   reveal:end?g.factions.map((k,i)=>identity(k,i===g.first)+' · '+heroes[g.crew[i]][0]):null}
 }
 function bot(g,s){
  const v=view(g,s),camp=v.sides[s],aim=camp===0?10:camp===1?0:5-v.tide;
  const moveValue=d=>Math.abs(aim-v.light)-Math.abs(aim-v.light-d);
  const threat=i=>v.sides[i]===camp?-18:v.sides[i]!==null?4:camp===0?-g.pressure[i]:camp===1?g.pressure[i]:Math.abs(g.pressure[i]);
  function score(m){
   const {card:c,type:t,target:i,hero}=m;
   if(t==='hero')return random();
   if(t==='block')return 30;
   if(t==='take'||t==='end')return 0;
   if(t==='skill')return [7,5,6,5,10,8,7,2,4,7,5,5,6,6,5,6][hero]+(i==null?0:(hero===6||hero===13)?(v.sides[i]===camp?6:-20):threat(i));
   if(t==='discard')return c===3?-4:c===0?-moveValue(1)*4:c===1?-moveValue(-1)*4:c===6?1:-1;
   if(c<2)return moveValue(c===0?1:-1)*12;
   if(c===2)return 3+threat(i);
   if(c===4)return v.sides[i]===camp?6:-8;
   if(c===5)return 5;
   if(c===6)return 2;
   return moveValue(Math.sign(5-v.light)*Math.min(2,Math.abs(5-v.light)))*8
  }
  const best=v.moves.map((m,value)=>({value,weight:score(m)+random()*.3})).sort((a,b)=>b.weight-a.weight)[0];
  return {op:'choose',value:best.value}
 }
 return {heroes,camps,identity,goals,cards,help,create,act,view,bot}
}
