// Each local guest keeps a private collection, separate from room and sponsorship state.
export function seaChest({ui,read,write,journal,save,shells,clock}){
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
 let selected=-1,confirm=false,memory=false,slots=Array(limit).fill(null);
 const raw=read(key,null);
 const sane=v=>v&&typeof v.type==='string'&&Object.hasOwn(kinds,v.type)&&Number.isInteger(v.n)&&!!kinds[v.type][v.n]&&(v.type!=='shell'||Number.isInteger(v.ref)&&v.ref>=0&&v.ref<shells.length)&&Number.isFinite(v.at)&&Math.abs(v.at)<8e15;
 function restore(list){
  slots=slots.map((_,i)=>sane(list?.[i])?list[i]:null);
  const present=new Set();
  for(const [i,v] of slots.entries())if(v?.type==='shell'){
   if(present.has(v.ref))slots[i]=null;else present.add(v.ref)
  }
  journal.shells=[...present];shells.forEach((v,i)=>v.visible=!present.has(i));
  selected=-1;confirm=false
 }
 if(Array.isArray(raw))restore(raw);
 else{
  for(const [i,ref] of journal.shells.slice(0,limit).entries())slots[i]={type:'shell',n:ref%3,ref,at:0};
  if(journal.shells.length)memory=!write(key,slots)
 }
 const update=()=>{memory=!write(key,slots);if(ui.page==='chest')ui.open('chest')};
 const count=()=>slots.filter(Boolean).length;
 function add(type,ref=undefined){
  const issue=ref??today();
  if(type==='shell'&&slots.some(v=>v?.type===type&&v.ref===ref))return false;
  if(type==='letter'&&slots.some(v=>v?.type===type&&v.n===issue)){ui.note('今天的信已在仓库');return false}
  const i=slots.indexOf(null);
  if(i<0){
   if(type==='fish'){journal.released++;ui.note('仓库已满，鱼已放生')}
   else ui.note('仓库已满，整理后再来');
   return false
  }
  const n=type==='letter'?issue:type==='shell'?ref%3:Math.floor(Math.random()*kinds.fish.length);
  const v=slots[i]={type,n,ref,at:clock.now()};
  update();ui.note(title(v)+' · 已入仓 '+count()+'/20'+(memory?'（本次有效）':''));return true
 }
 function handle(c){
  if(c==='letter')return add('letter');
  if(c==='reset'){selected=-1;confirm=false}
  if(c.startsWith('slot:')){selected=+c.slice(5);confirm=false}
  const v=slots[selected];
  if(c==='remove'&&v)confirm=true;
  if(c==='discard'&&v&&confirm){
   if(v.type==='fish')journal.released++;
   if(v.type==='shell'&&shells[v.ref]){
    shells[v.ref].visible=true;journal.shells=journal.shells.filter(i=>i!==v.ref)
   }
   slots[selected]=null;selected=-1;confirm=false;save();update()
  }
  ui.open('chest')
 }
 function html(){
  const v=slots[selected];
  const grid=slots.map((v,i)=>v?'<button data-pack="slot:'+i+'" class="'+(selected===i?'chosen':'')+'" title="'+title(v)+'">'+art(v.type,v.n)+'<small>'+title(v)+'</small></button>':'<i>'+String(i+1).padStart(2,'0')+'</i>').join('');
  const remove=v?.type==='fish'?'放生':v?.type==='shell'?'放回海滩':'移除信件';
  return '<div class="chestPaper"><small>COASTAL COLLECTION</small><h2>小仓库　'+count()+' / 20</h2><div class="storageGrid">'+grid+'</div>'+
   (v?'<section><strong>'+title(v)+'</strong><small>'+date(v.at)+'</small>'+(v.type==='letter'?renderLetter(v.n):'')+
    '<div class="bar"><button data-pack="reset">'+(confirm?'取消':'收起')+'</button><button data-pack="'+(confirm?'discard':'remove')+'">'+(confirm?'确认':'')+remove+'</button></div></section>':
    '<p>拾贝和渔获自动入仓，瓶中信可手动收藏。</p>')+
   '<small>'+(memory?'本次有效，浏览器存储不可用':'仅保存在此浏览器 · 北京时间')+'</small></div>'
 }
 addEventListener('storage',e=>{if(e.key===key){restore(read(key,[]));if(ui.page==='chest')ui.open('chest')}});
 return {add,handle,html,letter,count,openLetter(){openDay=today()},keepLetter(){return add('letter',openDay??today())}}
}
