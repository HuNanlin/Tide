import {fashion} from './fashion.js';
import {expeditions} from './quests.js';
// Each local guest keeps a private collection, separate from room and sponsorship state.
export function seaChest({ui,read,write,journal,save,shells,clock,offlineGift=false,remote=null,canUse=()=>true,effect=()=>false,nearShop=()=>false,getPlots=()=>Array(100).fill(null),canVisit=()=>true}){
 const key='tide.chest.1',limit=20;
 const letters=[
  ['潮水来信','你好，捡到瓶子的人。\n\n写这封信时，潮水刚好退到栈桥的第三根木桩。猫睡在桌边，茶还差一分钟。\n\n愿你也有这样的一分钟，什么都不用做。','等潮的建造者'],
  ['风的方向','山顶那棵小树，刚长出第一对新叶。海风从叶片中间穿过去，很小声地响了一下。','守塔人'],
  ['微光','我在林间挂了盏灯。要是你回来得晚，沿着那一串小星星就能找到桌子。','野餐的旅人'],
  ['未寄出的船票','早上去钓台，一条鱼也没等到。倒是看见海豚换了三次气。明天我还来。','阿岚'],
  ['一块空地','沙滩右边有一块没被踩过的沙地，留给你写字。退潮前我替你看着。','小满'],
  ['天晴以后','雨停的那一分钟，花瓣里的天空，和真正的天空一样大。','花田管理员'],
  ['下一班船','等下一班船靠岸，再告诉我你从哪里来。现在先坐下吧。','栈桥上的朋友']
 ];
 const kinds={shell:['杏色扇贝','雪白扇贝','珊瑚扇贝'],fish:['银鲳','黄鳍鲷','花鲈','竹荚鱼','青衣鱼','红石斑'],letter:letters.map(x=>x[0])};
 const title=v=>kinds[v.type][v.n];
 const today=()=>Math.floor((clock.now()+28800000)/86400000)%letters.length;
 let openDay=null;
 const renderLetter=i=>'<article class="bottleNote">'+letters[i][1].replaceAll('\n','<br>')+'<address>'+letters[i][2]+'</address></article>';
 const letter=()=>renderLetter(openDay??today());
 const date=at=>at?new Date(at+28800000).toISOString().slice(0,16).replace('T',' · '):'从海边小记带来';
 const art=(type,n)=>{
  const color=type==='shell'?['#dc926b','#ad9680','#bf6d61'][n]:['#6a95a3','#c89346','#437b77','#5483a2','#418579','#c67561'][n];
  const shape=type==='shell'?'<path fill="'+color+'" d="M29 50Q-7 26 12 17Q13 10 21 12Q26 3 32 10Q39 3 44 12Q52 10 53 18Q70 26 35 50L39 55H25Z"/><path stroke="#fff1d0" d="M15 21L30 48L23 15M32 13V47M41 15L34 48L49 21"/>':
   type==='fish'?'<path fill="'+color+'" d="M6 32Q14 17 29 19L38 14L35 21L47 28L59 19Q55 31 59 45L46 37Q20 54 6 32Z"/><circle cx="16" cy="30" r="2" fill="white"/><path stroke="#fff4ca" d="M22 25Q29 32 22 39M38 28L32 32L38 35"/>':
   '<g transform="rotate(-12,32,32)" stroke="#50837d"><rect x="7" y="15" width="50" height="34" rx="3" fill="#fffae9"/><path d="M8 17L32 35L56 17M8 48L24 30M56 48L40 30"/><circle cx="32" cy="34" r="6" stroke="none" fill="#c66948"/></g>';
  return '<svg viewBox="0 0 64 64" stroke="none" style="stroke:none" aria-hidden="true">'+shape+'</svg>'
 };
 const grades=['普通','稀有','金色珍藏'],prices={shell:[5,16,55],fish:[10,30,95]};
 const products={
  food:['海鸥口粮',4,'一份引来一群海鸥','M8 22L17 9H47L56 22L52 55H12ZM10 24H54M25 37Q33 23 42 35Q32 48 25 37Z'],
  bonsai:['盆景认领码',66,'选树种、取名，摆放在纪念林盆景台','M13 44H51L46 55H18ZM32 43Q43 31 27 26Q22 21 33 16M31 24Q8 36 6 18Q20 10 31 24M31 17Q26 2 52 10Q49 26 31 17'],
  seed:['乔木认领码',100,'选树、取名，栽到山顶纪念林','M31 45V22M31 32Q7 35 9 12Q30 12 31 32M31 23Q34 4 55 8Q54 30 31 23M17 43H47L43 57H21Z'],
  fire:['海岸烟花',18,'在沙滩点亮三束烟花','M20 53L37 23L49 30L32 59ZM37 23L52 11L49 30M21 17L17 8M14 25L6 24M26 22L31 14M38 38L28 39']
 };
 const price=v=>prices[v.type]?.[v.grade]||0;
 const randomGrade=()=>{const x=Math.random();return x<.05?2:x<.28?1:0};
 const day=()=>Math.floor((clock.now()+28800000)/86400000);
 const label=v=>grades[v.grade]||'';
 const num=(n,f=0)=>Number.isSafeInteger(n)&&n>=0?n:f;
 const codeOK=s=>typeof s==='string'&&/^BAY-[0-9A-F]{8}$/.test(s);
 const makeCode=()=>{const a=new Uint32Array(1);globalThis.crypto.getRandomValues(a);return 'BAY-'+a[0].toString(16).toUpperCase().padStart(8,'0')};
 let selected=-1,confirm=false,memory=false,slots=Array(limit).fill(null),account,quote=null,tab='buy',receipt='',lastDay=day();
 const sane=v=>v&&typeof v.type==='string'&&Object.hasOwn(kinds,v.type)&&Number.isInteger(v.n)&&!!kinds[v.type][v.n]&&(v.type!=='shell'||Number.isInteger(v.ref)&&v.ref>=0&&v.ref<shells.length)&&Number.isFinite(v.at)&&Math.abs(v.at)<8e15;
 function syncBeach(){
  const held=slots.filter(v=>v?.type==='shell').map(v=>v.ref);
  journal.shells=held;
  shells.forEach((o,i)=>{o.visible=!held.includes(i)&&account.sold[i]!==day()})
 }
 function restore(raw){
  const doc=Array.isArray(raw)?{slots:raw}:raw||{},held=new Set();
  slots=Array.from({length:limit},(_,i)=>{
   const v=doc.slots?.[i];if(!sane(v))return null;
   if(v.type==='shell'){if(held.has(v.ref))return null;held.add(v.ref)}
   return {...v,grade:v.type==='letter'?null:[0,1,2].includes(v.grade)?v.grade:0}
  });
  const trees=Array.isArray(doc.trees)?doc.trees.filter(v=>codeOK(v?.code)&&Number.isFinite(v.at)).slice(0,6):[];
  const codes=[...new Set(Array.isArray(doc.codes)?doc.codes.filter(codeOK):[])].filter(k=>!trees.some(v=>v.code===k)).slice(0,6-trees.length);
  account={rev:num(doc.rev),...(offlineGift?{welcome:true}:{}),coins:num(doc.coins)+(offlineGift&&!doc.welcome?1000:0),food:num(doc.food,3),fire:num(doc.fire),codes,trees,sold:{},fed:num(doc.fed)};
  account.bonsaiCodes=codes.filter(k=>Array.isArray(doc.bonsaiCodes)&&doc.bonsaiCodes.includes(k));
  account.owned=Object.keys(fashion.goods).filter(k=>Array.isArray(doc.owned)&&doc.owned.includes(k));
  account.wear={};
  for(const k of account.owned){
   const slot=fashion.goods[k][2];if(doc.wear?.[slot]===k)account.wear[slot]=k
  }
  account.exploration=expeditions.trails.map((q,i)=>Math.min(q.stages.length,num(doc.exploration?.[i])));
  for(let i=0;i<shells.length;i++)if(doc.sold?.[i]===day())account.sold[i]=day();
  selected=-1;confirm=false;quote=null;syncBeach()
 }
 const raw=read(key,null);
 restore(raw||journal.shells.slice(0,limit).map(ref=>({type:'shell',ref,n:ref%3,at:0})));
 function persist(){
  account.rev++;memory=!write(key,{...account,slots});syncBeach();save();
  if(ui.page==='chest'||ui.page==='shop')ui.open(ui.page)
 }
 if(!raw||Array.isArray(raw)||offlineGift&&!raw.welcome)persist();
 let pending=false;
 function applyRemote(){
  restore(remote.player.bag);
  journal.fish=remote.player.fish;journal.released=remote.player.released;
  if(['chest','shop','profile'].includes(ui.page))ui.open(ui.page)
 }
 if(remote){
  remote.onTrees=applyRemote;
  remote.onCredit=amount=>{applyRemote();ui.note('收到奖励 · +'+amount+' 潮币',4500)}
 }
 async function submit(cmd,arg,success='',plant={}){
  if(pending){ui.note('正在同步仓库，请稍候');return false}
  pending=true;
  try{
   const answer=await remote.request('inventory',{cmd,arg,...plant,rev:account.rev});
   receipt=success;applyRemote();
   if(cmd==='use'||cmd==='redeem'){
    ui.open('');effect(cmd==='use'?arg:'planted',account.trees.length-1)
   }else if(cmd!=='quest'&&(answer.notice||success))ui.note(answer.notice||success,cmd==='quest'?6000:2900);
   return true
  }catch(e){
   try{await remote.request('session');applyRemote()}catch{}
   ui.note(e.message,4800);return false
  }finally{pending=false}
 }
 function current(){
  if(remote)return !pending;
  if(memory)return true;
  const doc=read(key,null);
  if(doc&&doc.rev===account.rev)return true;
  restore(doc);if(!doc)persist();ui.note('仓库已更新，请重新选择');if(ui.page)ui.open(ui.page);return false
 }
 function tick(){if(lastDay!==day()){lastDay=day();syncBeach()}}
 const count=()=>slots.filter(Boolean).length;
 function add(type,ref){
  if(remote)return submit(type,ref);
  if(!current()||!Object.hasOwn(kinds,type))return false;
  const issue=ref??today();
  if(type==='shell'&&(!shells[ref]||account.sold[ref]===day()||slots.some(v=>v?.type===type&&v.ref===ref)))return false;
  if(type==='letter'&&slots.some(v=>v?.type===type&&v.n===issue)){ui.note('今天的信已在仓库');return false}
  const i=slots.indexOf(null);
  if(i<0){
   if(type==='fish'){journal.released++;ui.note('仓库已满，鱼已放生')}
   else ui.note('仓库已满，整理后再来');
   return false
  }
  const n=type==='letter'?issue:type==='shell'?ref%3:Math.floor(Math.random()*kinds.fish.length);
  const grade=type==='letter'?null:type==='shell'?shoreGrade(ref):randomGrade();
  const v=slots[i]={type,n,ref,grade,at:clock.now()};
  persist();ui.note(label(v)+' '+title(v)+' · 已入仓 '+count()+'/20'+(memory?'（本次有效）':''));return true
 }
 // The grade at a shell's location is stable until the next tide day.
 function shoreGrade(ref){
  const x=((Math.imul(day(),31)+Math.imul(ref,47))%100+100)%100;return x<5?2:x<28?1:0
 }
 const btn=(cmd,label,cls='',disabled=false)=>'<button type="button" data-pack="'+cmd+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const money=()=>'<span class="bayMoney"><i>潮</i>'+account.coins+' 潮币</span>';
 const gradeTag=v=>v.type==='letter'?'':'<span class="grade g'+v.grade+'">'+label(v)+'</span>';
 const itemArt=k=>'<svg class="bayArt" viewBox="0 0 64 64" fill="none" stroke-width="3"><path stroke="currentColor" d="'+products[k][3]+'"/></svg>';
 const planting=k=>k==='seed'||k==='bonsai';
 const supply=k=>k==='seed'?account.codes.length-account.bonsaiCodes.length:k==='bonsai'?account.bonsaiCodes.length:account[k];
 const stock=()=>Object.keys(products).map(k=>btn('use:'+k,itemArt(k)+'<span>'+products[k][0]+' <b>×'+supply(k)+'</b></span>','supply',!supply(k))).join('');
 const localHint=()=>remote?'<small class="saveHint">'+(remote.local?'本机测试存档':'云端仓库')+' · '+remote.player.id+'</small>':'<small class="saveHint">'+(memory?'浏览器存储不可用，变更只在本次有效':'此浏览器的私人仓库 · 北京时间')+'</small>';
 function openShop(){
  selected=-1;confirm=false;quote=null;receipt='';tab='buy';ui.open('shop')
 }
 const showShop=()=>ui.open('shop');
 function shop(){
  const sell=tab==='sell',sellable=slots.flatMap((v,i)=>v&&price(v)?[{v,i}]:[]);
  let body='';
  if(quote){
   const buy=quote.kind==='buy';
   body='<div class="bayConfirm"><small>'+(buy?'确认购买':'确认出售')+'</small><strong>'+quote.name+'</strong><p>潮币余额　'+account.coins+' → '+(account.coins+quote.delta)+'</p>'+
    (quote.gold?'<p>这是金色珍藏，售出后无法撤回。</p>':'')+'<div class="bar">'+btn('cancelTrade','取消','pale')+btn('commit',buy?'确认购买':'确认出售')+'</div></div>'
  }else if(tab==='style'){body=fashion.shop(account)}else if(sell){
   body='<p>普通、稀有、金色珍藏依次计价。贝壳 5 / 16 / 55，鱼 10 / 30 / 95 潮币。</p>'+
    (sellable.map(({v,i})=>'<div class="bayLine">'+art(v.type,v.n)+'<div><strong>'+title(v)+'</strong>'+gradeTag(v)+'</div>'+btn('sell:'+i,'卖出 +'+price(v))+'</div>').join('')||'<p class="bayEmpty">暂时没有可卖的物品。去海边拾贝或到栈桥钓鱼吧。</p>')
  }else{
   body=Object.entries(products).map(([k,[name,cost,hint]])=>{
    const full=planting(k)&&(account.trees.length+account.codes.length>=1||!getPlots()?.some((a,i)=>!a&&(i>=50)===(k==='bonsai')));
    return '<div class="bayLine">'+itemArt(k)+'<div><strong>'+name+'</strong><small>'+hint+'</small><small>已有 '+supply(k)+'</small></div>'+btn('buy:'+k,full?(account.trees.length?'已有席位':account.codes.length?'已有认领码':'暂无空席'):cost+' 潮币','',full||cost>account.coins)+'</div>'
   }).join('')+'<p>潮币仅在海湾使用，出售贝壳和渔获即可获得。</p>'
  }
  return '<div class="chestPaper bayPaper"><small>THE TIDE STORE</small><h2>潮汐小铺</h2>'+money()+
   '<div class="shopTabs">'+btn('tab:buy','买东西',tab==='buy'?'here':'')+btn('tab:style','选装扮',tab==='style'?'here':'')+btn('tab:sell','卖给店主',sell?'here':'')+'</div>'+
   (receipt?'<div role="status" class="bayReceipt">'+receipt+'</div>':'')+body+'<div class="bar">'+btn('bag','打开仓库')+btn('viewShop','看看店铺','pale')+'</div>'+localHint()+'</div>'
 }
 function trade(cmd,arg){
  if(!nearShop()){ui.note('请先走到潮汐小铺柜台');return}
  if(!current())return;
  receipt='';
  if(cmd==='tab'){quote=null;tab=['sell','style'].includes(arg)?arg:'buy'}
  if(cmd==='cancelTrade')quote=null;
  if(cmd==='buy'&&Object.hasOwn(fashion.goods,arg)&&!quote){
   const [name,cost]=fashion.goods[arg];
   if(account.coins<cost||account.owned.includes(arg))return;
   quote={kind:'buy',arg,name,delta:-cost,rev:account.rev}
  }
  if(cmd==='buy'&&Object.hasOwn(products,arg)&&!quote){
   const [name,cost]=products[arg];if(account.coins<cost||planting(arg)&&account.trees.length+account.codes.length>=1)return;
   quote={kind:'buy',arg,name,delta:-cost,rev:account.rev}
  }
  if(cmd==='sell'&&Number.isInteger(+arg)&&!quote){
   const v=slots[+arg];if(!v||!price(v))return;
   quote={kind:'sell',arg:+arg,name:label(v)+' · '+title(v),gold:v.grade===2,delta:price(v),rev:account.rev}
  }
  if(cmd==='commit'&&quote){
   const q=quote;quote=null;
   if(q.rev!==account.rev||account.coins+q.delta<0){receipt='仓库有变动，请重新选择';return showShop()}
   if(remote)return submit(q.kind,q.arg,(q.kind==='sell'?'已售出 ':'已入仓 ')+q.name+'　'+(q.delta>0?'+':'')+q.delta+' 潮币');
   if(q.kind==='sell'){
    const v=slots[q.arg];if(!v||price(v)!==q.delta)return;
    if(v.type==='shell')account.sold[v.ref]=day();
    slots[q.arg]=null;receipt='已出售 '+q.name+'　+'+q.delta+' 潮币'
   }else{
    if(planting(q.arg)){
     let k=makeCode();while(account.codes.includes(k)||account.trees.some(t=>t.code===k))k=makeCode();account.codes.push(k);
     if(q.arg==='bonsai')account.bonsaiCodes.push(k)
    }else if(Object.hasOwn(fashion.goods,q.arg))account.owned.push(q.arg);
    else account[q.arg]++;
    receipt='已入仓 · '+q.name+'　'+q.delta+' 潮币'
   }
   account.coins+=q.delta;selected=-1;confirm=false;persist()
  }
  showShop()
 }
 const speciesNames=['春樱','银杏','红枫','金橘','蓝花楹','雪松'];
 function seedCard(name,i){
  const [base,lit,accent]=[['#d96a87','#ffaabd','#fff3e7'],['#db9020','#ffce48','#fff1a0'],['#af3630','#ec5c34','#ffab61'],['#296342','#589a4b','#ff9e11'],['#66549d','#a58ce3','#f1d3ff'],['#175e53','#33846e','#7db192']][i];
  const canopy=i===5?'<path fill="'+base+'" d="M24 2 7 36h34Z"/><path fill="'+lit+'" d="M24 3 10 28h28Z"/><path fill="'+accent+'" d="M24 1 14 19h20Z"/>':
   '<g transform="translate(24 20) scale('+[1,.72,.94,.73,.88,1][i]+' '+[.86,1.1,.97,.84,1,1][i]+')">'+
   [[0,0,17],[-12,4,9],[12,4,9],[2,-8,9],[-9,-6,9],[9,-4,8],[-3,4,10]].map(([x,y,r],k)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(k>2?lit:base)+'"/>').join('')+
   [[-11,-2],[3,-9],[9,4],[-6,10],[15,-4]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===3?3.5:2)+'" fill="'+accent+'"/>').join('')+'</g>';
  return '<label><input type="radio" name="seedSpecies" value="'+i+'" '+(i?'':'checked')+'><span><svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="44" rx="15" ry="3" fill="#c6ce92"/><path d="M22 44 23 21h3l1 23Z" fill="#915831"/>'+canopy+'</svg>'+name+'</span></label>'
 }
 function seats(mini){
  if(account.trees.length)return '<p>你已有席位，可退回多余的认领码。</p>';
  const offset=mini?50:0,places=getPlots();
  if(!places)return '<p>正在读取名册，请稍后再打开仓库。</p>';
  return '<b>选择空席 · '+(mini?'内圈盆景台':'外圈乔木林')+'</b><div class="placeGrid">'+places.slice(offset,offset+50).map((a,i)=>
   '<label><input type="radio" name="plot" value="'+(offset+i)+'" '+(a?'disabled':'')+'><span>'+String(offset+i+1).padStart(2,'0')+'</span></label>').join('')+'</div>'
 }
 function handle(c,choice){
  const [cmd,arg]=c.split(':');
  if(c==='letter')return add('letter');
  if(c==='shop'||c==='viewShop')return effect(c);
  if(c==='bag'){selected=-1;confirm=false;quote=null;return ui.open('chest')}
  if(['tab','buy','sell','commit','cancelTrade'].includes(cmd))return trade(cmd,arg);
  if(!current())return;
  if(cmd==='quest'){
   if(remote)return submit('quest',+arg,'',{answer:choice?.answer});
   const message=expeditions.advance(account,+arg,choice,choice?.answer);
   if(!message)return;
   persist();return true
  }
  if(cmd==='wear'&&account.owned.includes(arg)){
   if(remote)return submit('wear',arg);
   account.wear={...account.wear};const slot=fashion.goods[arg][2];
   if(account.wear[slot]===arg)delete account.wear[slot];else account.wear[slot]=arg;
   persist();if(ui.page==='profile')ui.open('profile');return true
  }
  if(cmd==='use'){
   if(!Object.hasOwn(products,arg)||!supply(arg))return;
   if(planting(arg)){selected=arg==='seed'?-2:-3;confirm=false;return ui.open('chest')}
   if(remote){if(!canUse()){ui.note('请先完成当前活动');return}return submit('use',arg)}
   if(!effect(arg))return;
   account[arg]--;if(arg==='food')account.fed++;
   persist();return ui.open('')
  }
  if(cmd==='refund'||cmd==='returnCode'){
   if(!account.codes.includes(arg))return;
   const amount=products[account.bonsaiCodes.includes(arg)?'bonsai':'seed'][1];
   if(cmd==='returnCode'&&!globalThis.confirm('退回这张认领码，收回 '+amount+' 潮币？'))return;
   if(remote)return submit('refund',arg,'已退回 '+amount+' 潮币');
   account.codes=account.codes.filter(v=>v!==arg);account.bonsaiCodes=account.bonsaiCodes.filter(v=>v!==arg);
   account.coins+=amount;selected=-1;persist();ui.open('chest');return
  }
  if(cmd==='redeem'){
   const i=account.codes.indexOf(arg);
   if(i<0||account.trees.length>=1||!canVisit())return;
   const species=choice?.species??Number(globalThis.document?.querySelector('input[name=seedSpecies]:checked')?.value||0);
   const number=account.trees.length+1;
   const name=(choice?.name??globalThis.document?.getElementById('seedName')?.value??'').normalize('NFKC').trim().replace(/ +/g,' ')||'小树 0'+number;
   if(!Number.isInteger(species)||!speciesNames[species]||!/^[\p{L}\p{N} _·-]{1,10}$/u.test(name)||!/[\p{L}\p{N}]/u.test(name))return ui.note('树名限 1 至 10 个字，可用文字、数字、空格、点号或短横线');

   const bonsai=account.bonsaiCodes.includes(arg);
   const slot=choice?.slot??Number(globalThis.document?.querySelector('input[name=plot]:checked')?.value);
   const places=getPlots();
   if(!Number.isInteger(slot)||slot<0||slot>=100||(slot>=50)!==bonsai)return ui.note('请先选择一个空席');
   if(!places||places[slot]){ui.open('chest');return ui.note('这个席位暂不可用，请重新选择')}
   if(remote)return submit('redeem',arg,'',{species,name,slot});
   account.bonsaiCodes=account.bonsaiCodes.filter(v=>v!==arg);
   account.codes.splice(i,1);account.trees=[...account.trees,{bonsai,slot,code:arg,at:clock.now(),name,number,species}];
   selected=-1;persist();effect('planted',account.trees.length-1);return
  }
  if(cmd==='trees')return effect('trees',account.trees[arg]?+arg:account.trees.length-1);
  if(c==='reset'){selected=-1;confirm=false}
  if(cmd==='slot'){selected=+arg;confirm=false}
  const v=slots[selected];
  if(c==='remove'&&v)confirm=true;
  if(c==='discard'&&v&&confirm){
   if(remote)return submit('discard',selected,'已从仓库移出');
   if(v.type==='fish')journal.released++;
   slots[selected]=null;selected=-1;confirm=false;persist()
  }
  ui.open('chest')
 }
 function html(){
  const v=slots[selected];
  const grid=slots.map((v,i)=>v?btn('slot:'+i,art(v.type,v.n)+'<small>'+title(v)+'</small>'+gradeTag(v),(selected===i?'chosen ':'')+'g'+v.grade):'<i>'+String(i+1).padStart(2,'0')+'</i>').join('');
  const remove=v?.type==='fish'?'放生':v?.type==='shell'?'放回海滩':'移除信件';
  return '<div class="chestPaper bayPaper"><small>COASTAL COLLECTION</small><h2>小仓库　'+count()+' / 20</h2>'+money()+
   '<div class="bayStock">'+stock()+'</div>'+
   (selected<=-2?'<section><b>山顶纪念林 · '+(selected===-3?'选一盆盆景':'选一棵乔木')+'</b><div class="seedForm"><div class="seedSet" role="radiogroup" aria-label="树种">'+speciesNames.map(seedCard).join('')+'</div><input id="seedName" aria-label="树名" placeholder="给小树起名（选填）" maxlength="10" autocomplete="off"></div>'+seats(selected===-3)+'<small>认领后公开昵称、树名与日期。每人共一席，种下后无法换位。</small>'+account.codes.filter(k=>account.bonsaiCodes.includes(k)===(selected===-3)).map(k=>'<div class="bayCode"><code>'+k+'</code>'+(account.trees.length?'':btn('redeem:'+k,'兑换种下'))+btn('returnCode:'+k,'退码','pale')+'</div>').join('')+'</section>':'')+
   (v?'<section><strong>'+title(v)+'</strong>'+gradeTag(v)+'<small>'+date(v.at)+'</small>'+(v.type==='letter'?renderLetter(v.n):'<p>小铺收购价 '+price(v)+' 潮币</p>')+
    '<div class="bar">'+btn('reset',confirm?'取消':'收起')+btn(confirm?'discard':'remove',(confirm?'确认':'')+remove,'pale')+'</div></section>':'')+
   '<div class="storageGrid">'+grid+'</div><div class="bar">'+btn('shop','去潮汐小铺')+account.trees.map((a,i)=>btn('trees:'+i,(i?'旧藏 · ':Number.isInteger(a.slot)?(a.slot+1)+' 号 · ':'')+(a.bonsai?'盆景 · ':'乔木 · ')+(a.name||'小树 0'+(i+1)).replace(/[<>&]/g,'')+' · '+speciesNames[a.species??i%6],'pale')).join('')+'</div>'+
   '<p>点口粮喂海鸥，点烟花燃放。已喂 '+account.fed+' 次。售出的贝壳次日刷新。</p>'+localHint()+'</div>'
 }
 if(!remote)globalThis.addEventListener?.('storage',e=>{if(e.key===key||e.key===null){restore(read(key,null));receipt='';if(['chest','shop','profile'].includes(ui.page))ui.open(ui.page)}});
 return {add,handle,html,letter,letterIndex:()=>openDay??today(),count,tick,openShop,shop,bag:()=>account,trees:()=>account.trees,food:()=>account.food,openLetter(){openDay=today()},keepLetter(){return add('letter',openDay??today())}}
}
