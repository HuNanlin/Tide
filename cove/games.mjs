// Rules shared by the server and the offline practice lounge. Never serialize raw games.
import {partyGames} from './party.mjs';
export function bayGames(random=Math.random){

 const seq=n=>Array.from({length:n},(_,i)=>i),valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
 const sort=a=>a.sort((x,y)=>x-y),counts=(a,n=34)=>{const c=Array(n).fill(0);for(const x of a)c[x]++;return c};
 const need=(ok,msg='这一步不合规则')=>{if(!ok)throw Error(msg)};
 const party=partyGames({random,seq,need,shuffle});
 const sizes={landlord:3,mahjong:4,chess:2,jump:2,...party.sizes};
 function shuffle(a){
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a
 }
 function minus(a,b){
  const h=a.slice();
  for(const x of b){const i=h.indexOf(x);need(i!==-1,'请重新选牌');h.splice(i,1)}
  return h
 }
 // Ranks 3..A, 2, small joker, large joker.
 function pattern(cards){
  const n=cards.length,c=counts(cards,15),r=seq(15).filter(i=>c[i]);
  const pack=(name,high)=>({name,high,n});
  if(!n)return null;
  if(n===2&&c[13]&&c[14])return pack('王炸',14);
  if(r.length===1&&n<=4)return pack(['','单张','对子','三张','炸弹'][n],r[0]);
  const triple=r.find(i=>c[i]===3),quad=r.find(i=>c[i]===4);
  if(triple!==undefined&&(n===4||n===5&&r.length===2))return pack(n===4?'三带一':'三带二',triple);
  if(quad!==undefined&&(n===6||n===8&&r.length===3&&r.every(i=>i===quad||c[i]===2)))return pack(n===6?'四带二':'四带两对',quad);
  if(r.at(-1)<12&&r.at(-1)-r[0]===r.length-1){
   for(const [k,min,name] of [[1,5,'顺子'],[2,3,'连对'],[3,2,'飞机']])
    if(r.length>=min&&r.every(i=>c[i]===k))return pack(name,r.at(-1))
  }
  for(const k of [4,5]){
   const len=n/k;if(!Number.isInteger(len)||len<2)continue;
   for(let i=12-len;i>=0;i--){
    if(!seq(len).every(j=>c[i+j]===3))continue;
    const rest=r.filter(j=>j<i||j>=i+len);
    if(k===4||rest.length===len&&rest.every(j=>c[j]===2))return pack(k===4?'飞机带单':'飞机带对',i+len-1)
   }
  }
  return null
 }
 const beats=(p,q)=>!!p&&(!q||p.name==='王炸'||q.name!=='王炸'&&(p.name==='炸弹'&&q.name!=='炸弹'||p.name===q.name&&p.n===q.n&&p.high>q.high));
 function suggest(g,s){
  const a=g.hands[s],c=counts(a,15),q=g.last?.form,r=seq(15).filter(i=>c[i]);
  if(beats(pattern(a),q))return a;
  const opts=[];
  const add=b=>{const p=pattern(b);if(beats(p,q))opts.push({b,p})};
  for(const i of r){
   for(let k=1;k<=c[i];k++)add(Array(k).fill(i));
   if(c[i]>=3)for(const j of r)if(i!==j){add([i,i,i,j]);if(c[j]>=2)add([i,i,i,j,j])}
   for(let k=1;k<=3;k++){
    const line=[];
    for(let j=i;j<12&&c[j]>=k;j++){
     line.push(...Array(k).fill(j));if(line.length>=k*[0,5,3,2][k])add([...line])
    }
   }
  }
  if(c[13]&&c[14])add([13,14]);
  const cost=({p,b})=>(p.name==='王炸'?110:p.name==='炸弹'?85:0)+p.high-3*b.length;
  return opts.sort((a,b)=>cost(a)-cost(b))[0]?.b||[]
 }
 function cardsTurn(g,s,m){
  if(g.phase==='bid'){
   const v=m.value;need(m.op==='bid'&&valid(v,4)&&(!v||v>g.bid),'请叫更高分或不叫');
   if(v){g.bid=v;g.boss=s}
   g.bids[s]=v;g.turn=(s+1)%3;
   if(v===3||g.bids.every(v=>v!==null)){
    if(!g.bid){g.boss=g.first;g.bid=1}
    g.phase='play';g.turn=g.boss;g.hands[g.boss].push(...g.bottom);sort(g.hands[g.boss]);g.factor=g.bid
   }
   return
  }
  if(m.op==='pass'){
   need(g.last,'领出不能过');g.turn=(s+1)%3;
   if(g.turn===g.last.by)g.last=null;
   g.notice=(s+1)+' 号位不出';return
  }
  need(m.op==='play'&&Array.isArray(m.cards)&&m.cards.length<=20&&m.cards.every(i=>valid(i,15)));
  const b=sort(m.cards.slice()),h=minus(g.hands[s],b),form=pattern(b);
  need(form,'牌型不成立');need(beats(form,g.last?.form),'请压过上家或选择不出');
  if(['炸弹','王炸'].includes(form.name))g.factor*=2;
  g.hands[s]=h;g.last={by:s,cards:b,form};g.notice='';g.turn=(s+1)%3;
  if(!h.length){g.win=s;g.reason=g.boss===s?'地主胜':'农民胜'}
 }
 // 108 tiles. Four groups and a pair, or seven pairs.
 function hu(a){
  if(a.length%3!==2||a.some(i=>!valid(i,27)))return false;
  const c=counts(a);
  if(a.length===14&&c.every(n=>n%2===0))return true;
  function groups(){
   const i=c.findIndex(n=>n>0);if(i<0)return true;
   if(c[i]>=3){c[i]-=3;const ok=groups();c[i]+=3;if(ok)return true}
   if(i<27&&i%9<=6&&c[i+1]&&c[i+2]){
    c[i]--;c[i+1]--;c[i+2]--;const ok=groups();c[i]++;c[i+1]++;c[i+2]++;return ok
   }
   return false
  }
  for(let i=0;i<34;i++)if(c[i]>=2){c[i]-=2;const ok=groups();c[i]+=2;if(ok)return true}
  return false
 }

 const suit=i=>Math.floor(i/9),missing=(g,s,i)=>suit(i)===g.lack[s];
 const parallel=g=>g.kind==='mahjong'&&['exchange','lack'].includes(g.phase);
 function canAct(g,s){
  return g.win===null&&valid(s,g.size??sizes[g.kind])&&(parallel(g)?(g.phase==='exchange'?!g.swaps[s]:g.lack[s]<0):s===g.turn)
 }
 // The cursor just picks a pending seat for unattended play.
 function collected(g){
  const pending=seq(4).map(i=>(i+g.first)%4).find(j=>canAct(g,j));
  g.turn=pending??g.first;return pending===undefined
 }
 const price=(g,s,h)=>score(g,s,h)?.base||0;
 function score(g,s,h,extra=0){
  if(h.some(i=>missing(g,s,i))||!hu(h))return 0;
  const all=h.concat(g.melds[s].flat()),c=counts(h);
  const pairs=h.length===14&&c.every(n=>n%2===0);
  const roots=counts(all).filter(n=>n===4).length,pure=new Set(all.map(suit)).size===1;
  const trip=!pairs&&c.every(n=>n%3!==1);
  const fan=(pairs?2:+trip)+(pure?2:0)+roots+extra,paidFan=Math.min(3,fan);
  const patterns=[pure?'清一色':'',pairs?'七对':trip?'碰碰胡':'',roots?roots+'根':''].filter(Boolean);
  return {base:2**paidFan,fan,paidFan,patterns:patterns.length?patterns:['平胡']}
 }
 function pay(g,from,to,n,kong=false){
  g.balance[from]-=n;g.balance[to]+=n;
  if(kong)g.tax.push({from,to,n})
 }
 const active=g=>seq(4).filter(i=>!g.winners.includes(i));
 function finish(g){
  if(g.winners.length<3){
   const live=active(g),ready=live.map(s=>{
    const h=g.hands[s],own=counts(h.concat(g.melds[s].flat()));
    return h.some(i=>missing(g,s,i))?-1:Math.max(...seq(27).map(i=>own[i]<4?price(g,s,[...h,i]):0))
   });
   for(const {from,to,n} of g.tax)if(live.includes(to)&&ready[live.indexOf(to)]<=0)pay(g,to,from,n);
   live.forEach((s,i)=>{
    if(ready[i]<0)for(const j of seq(4))if(!live.includes(j)||ready[live.indexOf(j)]>=0)pay(g,s,j,8);
    if(ready[i]===0)live.forEach((j,k)=>{if(ready[k]>0)pay(g,s,j,ready[k])})
   })
  }
  g.win=-1;g.phase='over';g.reason=(g.winners.length===3?'三家胡牌':'牌尽查叫')+(g.log.length?' · '+g.log.join('、'):'')
 }
 function draw(g,s,afterKong=false){
  if(g.winners.length===3||!g.deck.length)return finish(g);
  while(g.winners.includes(s))s=(s+1)%4;
  g.turn=s;g.phase='discard';g.afterKong=afterKong;
  g.drawn=g.deck.pop();g.hands[s].push(g.drawn);sort(g.hands[s])
 }
 function record(g,seat,action,tile,from=null){
  g.events.push({seat,action,tile,from,step:g.steps+1})
 }
 function kong(g,s,v,type,by){
  record(g,s,{open:'明杠',hidden:'暗杠',added:'补杠'}[type],v,by);
  if(type==='open')pay(g,by,s,2,true);
  else for(const j of active(g))if(j!==s)pay(g,j,s,type==='hidden'?2:1,true);
  g.notice=(s+1)+'号杠牌';g.last=null;draw(g,s,true)
 }
 function winTile(g,s,self){
  const by=self?s:g.last.by,rob=!self&&g.last.rob;
  const detail=score(g,s,self?g.hands[s]:[...g.hands[s],g.last.tile],+(g.afterKong||rob));
  const n=detail.base,before=g.balance[s];need(n);
  if(self){for(const j of active(g))if(j!==s)pay(g,j,s,n+1)}
  else pay(g,by,s,n);
  record(g,s,self?(g.afterKong?'杠上花':'自摸'):rob?'抢杠胡':g.afterKong?'杠上炮':'胡',self?g.drawn:g.last.tile,self?null:by);
  Object.assign(g.events.at(-1),detail,{points:g.balance[s]-before});
  g.winners.push(s);
  g.notice=(s+1)+'号'+(self?'自摸':rob?'抢杠胡':'胡牌')+' +'+(self?(n+1)*active(g).length:n);
  g.log.push(g.notice)
 }
 function respond(g){
  const q=g.queue[0];
  if(q){g.turn=q.seat;g.phase='response';return}
  const {by,tile,rob}=g.last;
  if(rob&&!g.hits){
   g.melds[by].find(a=>a.length===3&&a[0]===tile).push(tile);
   return kong(g,by,tile,'added')
  }
  draw(g,g.hits>1?by:((g.hits?g.winners.at(-1):by)+1)%4)
 }
 function reactions(g,s,i,rob=false){
  g.last={tile:i,by:s,rob};g.drawn=null;g.hits=0;
  record(g,s,rob?'申请补杠':'打出',i);
  if(!rob)g.river.push(g.last);
  const wins=[],meld=[];
  for(let j=1;j<4;j++){
   const seat=(s+j)%4,b=g.hands[seat],options=[];
   if(g.winners.includes(seat)||missing(g,seat,i))continue;
   if(price(g,seat,[...b,i]))wins.push({seat,options:[{op:'hu'}]});
   const n=counts(b)[i];
   if(!rob&&n>=2){
    if(n===3&&g.deck.length)options.push({op:'kong'});
    options.push({op:'pong'});meld.push({seat,options})
   }
  }
  g.queue=wins.concat(meld);respond(g)
 }
 function tilesTurn(g,s,m){
  const h=g.hands[s],i=m.tile;
  if(g.phase==='exchange'){
   const t=m.tiles;
   need(m.op==='exchange'&&Array.isArray(t)&&t.length===3&&t.every(x=>valid(x,27)&&suit(x)===suit(t[0])),'请选择同一门的三张牌');
   minus(h,t);g.swaps[s]=t.slice();
   if(collected(g)){
    g.hands=g.hands.map((a,j)=>sort(minus(a,g.swaps[j]).concat(g.swaps[(j+4-g.direction)%4])));
    g.phase='lack'
   }
   return
  }
  if(g.phase==='lack'){
   need(m.op==='lack'&&valid(m.suit,3));g.lack[s]=m.suit;
   if(collected(g)){g.phase='discard';g.drawn=g.hands[g.first].at(-1);g.opening=true}
   return
  }
  if(g.phase==='response'){
   const q=g.queue[0],v=g.last.tile;
   if(m.op==='pass'){g.queue.shift();respond(g);return}
   need(q.options.some(a=>m.op===a.op));
   if(m.op==='hu'){
    winTile(g,s,false);g.hits++;g.queue.shift();g.queue=g.queue.filter(x=>x.options[0].op==='hu');respond(g);return
   }
   const tiles=Array(m.op==='kong'?4:3).fill(v),by=g.last.by;
   g.hands[s]=minus(h,tiles.slice(1));g.melds[s].push(tiles);g.river.pop();
   g.queue=[];g.drawn=null;g.phase='discard';g.last=null;g.afterKong=false;
   if(m.op==='kong')kong(g,s,v,'open',by);else record(g,s,'碰',v,by);
   return
  }
  if(m.op==='hu'){need(g.drawn!==null);winTile(g,s,true);g.opening=false;g.last=null;draw(g,(s+1)%4);return}
  if(m.op==='kong'){
   need(offers(g,s).some(o=>o.op==='kong'&&o.tile===i));
   const p=g.melds[s].find(a=>a.length===3&&a[0]===i);
   g.hands[s]=minus(h,Array(p?1:4).fill(i));g.opening=false;
   if(p)return reactions(g,s,i,true);
   g.melds[s].push([i,i,i,i]);kong(g,s,i,'hidden');return
  }
  need(m.op==='discard'&&valid(i,27));
  g.hands[s]=minus(h,[i]);g.opening=false;reactions(g,s,i)
 }
 function offers(g,s){
  if(!canAct(g,s))return [];
  if(g.phase==='response')return g.queue[0].options;
  if(g.phase==='lack')return seq(3).map(suit=>({op:'lack',suit}));
  const h=g.hands[s],out=[];
  if(g.phase==='discard'&&g.drawn!==null){
   if(price(g,s,h))out.push({op:'hu'});
   if(g.deck.length)counts(h).forEach((n,i)=>{if(!missing(g,s,i)&&(n===4||n&&g.melds[s].some(a=>a.length===3&&a[0]===i)))out.push({op:'kong',tile:i})})
  }
  return out
 }

 // Red is positive and starts at the bottom. Reject moves exposing either general to a direct attack.
 const side=s=>s===0?1:-1,at=(x,y)=>9*y+x;
 function attacks(b,f,t){
  if(f===t||!b[f]||b[f]*b[t]>0)return false;
  const a=f%9,d=Math.floor(f/9),x=t%9,y=Math.floor(t/9),dx=Math.abs(x-a),dy=Math.abs(y-d);
  const p=Math.abs(b[f]),red=b[f]>0,palace=x>=3&&x<=5&&(red?y>=7:y<=2);
  if(p===7)return (red?d-y:y-d)===1&&!dx||dy===0&&dx===1&&(red?d<=4:d>=5);
  if(p===4)return palace&&dx===1&&dy===1;
  if(p===3)return dx===2&&dy===2&&(red?y>=5:y<=4)&&!b[(f+t)/2];
  if(p===2)return dx*dy===2&&!b[at(dx===2?(a+x)/2:a,dy===2?(d+y)/2:d)];
  if(dx&&dy)return false;
  if(p===5&&dx+dy===1&&palace)return true;
  if(p===5&&(dx||Math.abs(b[t])!==5))return false;
  let count=0;const step=Math.sign(t-f)*(dx?1:9);
  for(let i=f+step;i!==t;i+=step)if(b[i])count++;
  return count===(p===6&&b[t]?1:0)
 }
 function checked(b,s){
  const k=b.indexOf(5*side(s));return k<0||b.some((p,i)=>p*side(s)<0&&attacks(b,i,k))
 }
 function chessMoves(b,s){
  const out=[];
  for(let f=0;f<90;f++)if(b[f]*side(s)>0)for(let t=0;t<90;t++)if(attacks(b,f,t)){
   const next=b.slice();next[t]=next[f];next[f]=0;
   if(!checked(next,s))out.push([f,t])
  }
  return out
 }
 // Six-point board in axial coordinates. Each player has a ten-marble home triangle.
 const holes=[],idx=new Map(),arm=(x,y)=>y<=-5&&x>=-y-4&&x<=4;
 for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++){
  const z=-x-y;
  if(Math.max(x,y,z)<=4||Math.min(x,y,z)>=-4){idx.set(x+','+y,holes.length);holes.push([x,y])}
 }
 const camps=[[],[]];holes.forEach(([x,y],i)=>{if(arm(x,y))camps[0].push(i);if(arm(-x,-y))camps[1].push(i)});
 const rays=holes.map(([x,y])=>[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]].map(([a,b])=>[1,2].map(k=>idx.get((x+a*k)+','+(y+b*k)))));
 function jumpMoves(b,s){
  const out=[];
  b.forEach((p,f)=>{
   if(p!==side(s))return;
   const seen=new Set([f]),dest=new Set();
   for(const [i] of rays[f])if(b[i]===0)dest.add(i);
   for(const k of seen)for(const [mid,to] of rays[k])if(mid!==f&&b[mid]&&b[to]===0){dest.add(to);seen.add(to)}
   for(const to of dest)out.push([f,to])
  });
  return out
 }
 function moves(g){
  return g.kind==='chess'?chessMoves(g.board,g.turn):jumpMoves(g.board,g.turn)
 }
 function boardTurn(g,s,m){
  const {from:f,to:t}=m,b=g.board;
  need(m.op==='move'&&moves(g).some(([x,y])=>x===f&&y===t),'请选择高亮落点');
  const captured=b[t];b[t]=b[f];b[f]=0;g.turn=1-s;g.last={from:f,to:t};
  g.quiet=captured?0:g.quiet+1;
  if(g.kind==='chess'){
   if(Math.abs(captured)===5||!chessMoves(b,g.turn).length){g.win=s;g.reason=checked(b,g.turn)?'将死':'困毙';return}
   g.notice=checked(b,g.turn)?'将军':'';
   if(g.quiet>=120){g.win=-1;g.reason='120 步无吃子';return}
  }else if(camps[s].every(i=>b[i])&&camps[s].some(i=>b[i]===side(s))){
   g.win=s;g.reason='占领对营';return
  }
  const key=g.turn+':'+b.join(',');
  g.repeat[key]=(g.repeat[key]||0)+1;
  if(g.repeat[key]>=3||g.steps>=399){g.win=-1;g.reason='和局'}
 }
 function create(kind,round=1,previous,limit,identity=false){
  need(Object.hasOwn(sizes,kind));
  const mystery=['echo','ferry'].includes(kind);
  const n=mystery?(limit??4):kind==='beacon'?(limit??previous?.size??5):sizes[kind],first=(round-1)%n;
  if(kind==='beacon')need([5,6,7,8].includes(n));
  const g={kind,first,turn:first,win:null,reason:'',notice:'',last:null,steps:0,factor:1,phase:'move'};
  if(mystery){need([4,5,6].includes(n));g.size=n}
  if(kind==='beacon'){g.size=n;g.identity=identity}
  if(party.sizes[kind])return party.create(g,previous);
  if(kind==='landlord'){
   const deck=shuffle(seq(54).map(i=>i<52?i%13:i-39));
   Object.assign(g,{phase:'bid',bid:0,boss:-1,bids:[null,null,null],hands:seq(3).map(()=>sort(deck.splice(0,17))),bottom:deck})
  }else if(kind==='mahjong'){
   const deck=shuffle(seq(108).map(i=>i%27));
   Object.assign(g,{deck,hands:seq(4).map(()=>sort(deck.splice(0,13))),melds:seq(4).map(()=>[]),queue:[],river:[],phase:"exchange",dice:1+Math.floor(random()*6),swaps:[],lack:Array(4).fill(-1),winners:[],balance:[0,0,0,0],tax:[],events:[],log:[],drawn:null});g.hands[first].push(deck.pop());sort(g.hands[first])
  }else{
   g.repeat={};g.quiet=0;g.turn=0;
   const b=g.board=Array(kind==='chess'?90:121).fill(0);
   if(kind==='chess'){
    [1,2,3,4,5,4,3,2,1].forEach((p,i)=>{b[i]=-p;b[81+i]=p});
    for(const i of [19,25]){b[i]=-6;b[89-i]=6}
    for(let i=27;i<=35;i+=2){b[i]=-7;b[89-i]=7}
   }else camps.forEach((row,s)=>row.forEach(i=>b[i]=-side(s)));
   g.repeat['0:'+b.join(',')]=1
  }
  if(kind==='mahjong')g.direction=1+(g.dice-1)%3;
  return g
 }
 function act(g,s,m){
  need(canAct(g,s)&&m&&typeof m.op==='string','未轮到你');
  if(party.sizes[g.kind])party.act(g,s,m);
  else if(m.op==='resign'&&g.board){g.win=1-s;g.reason='认输'}
  else if(g.kind==='landlord')cardsTurn(g,s,m);
  else if(g.kind==='mahjong')tilesTurn(g,s,m);
  else boardTurn(g,s,m);
  g.steps++;return g
 }
 function view(g,s){
  const {kind,phase,turn,win,reason,notice,last,steps,factor}=g;
  const v={kind,phase,turn,win,reason,notice,last,steps,factor};
  if(party.sizes[kind])return {...v,...party.view(g,s)};
  if(g.board)return {...v,board:g.board,legal:turn===s&&win===null?moves(g):[]};
  v.hand=g.hands[s];v.counts=g.hands.map(a=>a.length);
  if(kind==='landlord')return {...v,bid:g.bid,bids:g.bids,boss:g.boss,bottom:phase==='bid'?[]:g.bottom,
   hint:turn===s&&phase==='play'&&win===null?suggest(g,s):[]};
  return {...v,canAct:canAct(g,s),ready:parallel(g)?seq(4).map(j=>!canAct(g,j)):null,events:g.events.slice(),first:g.first,dice:g.dice,direction:g.direction,lack:phase==="lack"?g.lack.map((x,j)=>j===s?x:-1):g.lack,winners:g.winners,balance:g.balance,wall:g.deck.length,melds:g.melds,river:g.river,drawn:s===turn&&!g.opening?g.drawn:null,options:offers(g,s)}
 }
 function bot(g,s=g.turn){
  if(party.sizes[g.kind])return party.bot(g,s);
  if(g.kind==='landlord'){
   if(g.phase==='bid')return {op:'bid',value:g.bid?0:1};
   const cards=suggest(g,s);return cards.length?{op:'play',cards}:{op:'pass'}
  }
  if(g.kind==='mahjong'){
   const groups=seq(3).map(k=>g.hands[s].filter(x=>suit(x)===k));
   const order=seq(3).sort((a,b)=>groups[a].length-groups[b].length);
   if(g.phase==='exchange')return {op:'exchange',tiles:groups[order.find(k=>groups[k].length>=3)].slice(0,3)};
   if(g.phase==='lack')return {op:'lack',suit:order[0]};
   const o=offers(g,s),win=o.find(m=>m.op==='hu');if(win)return win;
   const take=o.find(m=>m.op==='kong');
   if(take)return take;
   if(g.phase==='response'){
    const pong=o.find(m=>m.op==='pong'),t=g.last?.tile??g.river.at(-1)?.tile;
    const joined=[-1,1].filter(d=>suit(t+d)===suit(t)&&g.hands[s].includes(t+d)).length;
    return pong&&joined<2?pong:{op:'pass'}
   }
   const h=g.hands[s],c=counts(h);
   const value=i=>c[i]*4+(i<27?[-2,-1,1,2].reduce((n,d)=>n+(Math.floor((i+d)/9)===Math.floor(i/9)&&c[i+d]?1:0),0):0)+random();
   // Rank tenpai by remaining copies using only this rack and public tiles.
   const candidates=[...new Set(h)],forced=candidates.filter(t=>missing(g,s,t));
   if(forced.length){
    const ranks=forced.map(value);
    return {op:'discard',tile:forced[ranks.indexOf(Math.min(...ranks))]}
   }
   const seen=counts([...h,...g.river.map(x=>x.tile),...g.melds.flat(2)]);
   let choice,best=-Infinity;
   for(const tile of candidates){
    const rest=minus(h,[tile]);let waits=0;
    for(let j=0;j<27;j++)if(!missing(g,s,j)&&seen[j]<4&&hu([...rest,j]))waits+=4-seen[j];
    const score=waits*32-value(tile);
    if(score>best){best=score;choice=tile}
   }
   return {op:'discard',tile:choice}
  }
  let best=-Infinity,move;
  for(const [from,to] of moves(g)){
   let score=random();
   if(g.kind==='jump'){
    const dist=i=>{const [x,y]=holes[i];return y*side(s)+Math.abs(x+y*.5)*.15};
    score+=dist(from)-dist(to)
   }else{
    const b=g.board.slice(),p=b[from],val=[0,9,4,2,2,300,5,1];
    score+=val[Math.abs(b[to])]*2+(Math.floor(from/9)-Math.floor(to/9))*side(s)*.08;
    b[to]=p;b[from]=0;
    if(checked(b,1-s))score+=.85;
    if(b.some((q,i)=>q*p<0&&attacks(b,i,to)))score-=val[Math.abs(p)]
   }
   if(score>best){best=score;move={op:'move',from,to}}
  }
  return move
 }
 function points(g){
  if(g.delta)return g.delta;
  if(g.kind==="mahjong")return g.balance.slice();
  return seq(sizes[g.kind]).map(i=>{
   if(g.win===-1)return 0;
   if(g.kind==='landlord')return (g.win===g.boss?1:-1)*(i===g.boss?2:-1)*g.factor;
   return i===g.win?sizes[g.kind]-1:-1
  })
 }
 return {party,canAct,parallel,create,act,bot,view,points,sizes,holes,camps,pattern,hu,moves,checked}
}
