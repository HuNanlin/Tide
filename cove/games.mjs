// Rules shared by the server and the offline practice lounge. Never serialize raw games.
export function bayGames(random=Math.random){
 const sizes={landlord:3,mahjong:4,chess:2,jump:2};
 const seq=n=>Array.from({length:n},(_,i)=>i),valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
 const sort=a=>a.sort((x,y)=>x-y),counts=(a,n=34)=>{const c=Array(n).fill(0);for(const x of a)c[x]++;return c};
 const need=(ok,msg='这一步不合规则')=>{if(!ok)throw Error(msg)};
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
 // 136 tiles. Four groups and a pair, or seven pairs.
 function hu(a){
  if(a.length%3!==2)return false;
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
 function draw(g,s){
  g.turn=s;g.phase='discard';g.drawn=null;
  if(!g.deck.length){g.win=-1;g.reason='流局';return}
  g.drawn=g.deck.pop();g.hands[s].push(g.drawn);sort(g.hands[s])
 }
 function respond(g){
  const q=g.queue[0];if(!q)return draw(g,(g.last.by+1)%4);
  g.turn=q.seat;g.phase='response'
 }
 function tilesTurn(g,s,m){
  const h=g.hands[s],i=m.tile;
  if(g.phase==='response'){
   const q=g.queue[0],v=g.last.tile;
   if(m.op==='pass'){g.queue.shift();respond(g);return}
   const o=q.options.find(a=>m.op===a.op&&(a.op!=='chi'||m.start===a.start));need(o);
   if(m.op==='hu'){g.win=s;g.reason='和牌';return}
   const tiles=m.op==='chi'?[o.start,o.start+1,o.start+2]:Array(m.op==='kong'?4:3).fill(v);
   g.hands[s]=minus(h,minus(tiles,[v]));g.melds[s].push(tiles);g.river.pop();
   g.queue=[];g.drawn=null;g.phase='discard';g.last=null;
   if(m.op==='kong')draw(g,s);
   return
  }
  if(m.op==='hu'){need(g.drawn!==null&&hu(h));g.win=s;g.reason='自摸';return}
  if(m.op==='kong'){
   need(g.drawn!==null&&g.deck.length&&valid(i,34));
   const p=g.melds[s].find(a=>a.length===3&&a.every(x=>x===i));
   g.hands[s]=minus(h,Array(p?1:4).fill(i));if(p)p.push(i);else g.melds[s].push([i,i,i,i]);
   draw(g,s);return
  }
  need(m.op==='discard'&&valid(i,34));
  g.hands[s]=minus(h,[i]);g.last={tile:i,by:s};g.river.push(g.last);g.drawn=null;
  const wins=[],meld=[],eat=[];
  for(let j=1;j<4;j++){
   const seat=(s+j)%4,b=g.hands[seat],c=counts(b),options=[];
   if(hu([...b,i]))wins.push({seat,options:[{op:'hu'}]});
   if(c[i]>=2)options.push({op:'pong'});
   if(c[i]>=3&&g.deck.length)options.push({op:'kong'});
   if(options.length)meld.push({seat,options});
   if(j===1&&i<27){
    const ways=[];
    for(let start=i-i%9;start<=i;start++)if(start%9<7&&start+2>=i&&[start,start+1,start+2].every(x=>x===i||c[x]))ways.push({op:'chi',start});
    if(ways.length)eat.push({seat,options:ways})
   }
  }
  g.queue=[...wins,...meld,...eat];respond(g)
 }
 function offers(g,s){
  if(s!==g.turn||g.win!==null)return [];
  if(g.phase==='response')return g.queue[0].options;
  const h=g.hands[s],out=[];
  if(g.drawn!==null){
   if(hu(h))out.push({op:'hu'});
   if(g.deck.length)counts(h).forEach((n,i)=>{if(n===4||n&&g.melds[s].some(a=>a.length===3&&a.every(x=>x===i)))out.push({op:'kong',tile:i})})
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
 function create(kind,round=1){
  need(Object.hasOwn(sizes,kind));
  const n=sizes[kind],first=(round-1)%n;
  const g={kind,first,turn:first,win:null,reason:'',notice:'',last:null,steps:0,factor:1,phase:'move'};
  if(kind==='landlord'){
   const deck=shuffle(seq(54).map(i=>i<52?i%13:i-39));
   Object.assign(g,{phase:'bid',bid:0,boss:-1,bids:[null,null,null],hands:seq(3).map(()=>sort(deck.splice(0,17))),bottom:deck})
  }else if(kind==='mahjong'){
   const deck=shuffle(seq(136).map(i=>i%34));
   Object.assign(g,{deck,hands:seq(4).map(()=>sort(deck.splice(0,13))),melds:seq(4).map(()=>[]),queue:[],river:[]});draw(g,first)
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
  return g
 }
 function act(g,s,m){
  need(g.win===null&&s===g.turn&&m&&typeof m.op==='string','未轮到你');
  if(m.op==='resign'&&g.board){g.win=1-s;g.reason='认输'}
  else if(g.kind==='landlord')cardsTurn(g,s,m);
  else if(g.kind==='mahjong')tilesTurn(g,s,m);
  else boardTurn(g,s,m);
  g.steps++;return g
 }
 function view(g,s){
  const {kind,phase,turn,win,reason,notice,last,steps,factor}=g;
  const v={kind,phase,turn,win,reason,notice,last,steps,factor};
  if(g.board)return {...v,board:g.board,legal:turn===s&&win===null?moves(g):[]};
  v.hand=g.hands[s];v.counts=g.hands.map(a=>a.length);
  if(kind==='landlord')return {...v,bid:g.bid,bids:g.bids,boss:g.boss,bottom:phase==='bid'?[]:g.bottom,
   hint:turn===s&&phase==='play'&&win===null?suggest(g,s):[]};
  return {...v,wall:g.deck.length,melds:g.melds,river:g.river,drawn:s===turn?g.drawn:null,options:offers(g,s)}
 }
 function bot(g,s=g.turn){
  if(g.kind==='landlord'){
   if(g.phase==='bid')return {op:'bid',value:g.bid?0:1};
   const cards=suggest(g,s);return cards.length?{op:'play',cards}:{op:'pass'}
  }
  if(g.kind==='mahjong'){
   const o=offers(g,s);if(o.length)return o[0];
   const h=g.hands[s],c=counts(h);
   const value=i=>c[i]*4+(i<27?[-2,-1,1,2].reduce((n,d)=>n+(Math.floor((i+d)/9)===Math.floor(i/9)&&c[i+d]?1:0),0):0)+random();
   const scores=h.map(value);return {op:'discard',tile:h[scores.indexOf(Math.min(...scores))]}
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
  return seq(sizes[g.kind]).map(i=>{
   if(g.win===-1)return 0;
   if(g.kind==='landlord')return (g.win===g.boss?1:-1)*(i===g.boss?2:-1)*g.factor;
   return i===g.win?sizes[g.kind]-1:-1
  })
 }
 return {create,act,bot,view,points,sizes,holes,camps,pattern,hu,moves,checked}
}
