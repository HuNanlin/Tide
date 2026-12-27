// One owner per courtyard. Adjacent east and west plots never share planting slots.
export function memorialGrove({chest,options,ui,market,frameVisit,online,gardenKey}){
 const names=['春樱','银杏','红枫','金橘','蓝花楹','雪松'];
 const safe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const stamp=t=>new Date(t+28800000).toISOString().slice(0,10);
 let remote=[],ready=!online,unavailable=false,plots=[],page=0,total=1,visible=[],prior=null,owner;
 function rebuild(){
  const own=chest.trees();
  if(prior===own&&owner===options.nickname)return;
  prior=own;owner=options.nickname;
  const byOwner=new Map();
  for(const t of remote){
   const key=t.gardenKey||t.nickname;
   if(!byOwner.has(key))byOwner.set(key,[]);
   byOwner.get(key).push(t)
  }
  if(own.length)byOwner.set(gardenKey||owner,own.map((tree,i)=>({name:tree.name||'小树 0'+(i+1),at:tree.at,number:i+1,nickname:owner,species:tree.species??i,bonsai:!!tree.bonsai})));
  plots=Array.from(byOwner,([key,items])=>({key,nickname:items[0].nickname,items:items.sort((a,b)=>a.number-b.number)}));
  total=Math.max(1,Math.ceil(plots.length/2));select(page)
 }
 function select(n){
  page=Math.min(total-1,Math.max(0,n));
  visible=Array(24).fill(null);
  market.setBoards([0,1].map(side=>{
   const plot=plots[page*2+side];
   if(!plot)return '';
   let tree=0,bonsai=0;
   for(const a of plot.items)visible[side*12+(a.bonsai?6+bonsai++:tree++)]=a;
   return plot.nickname
  }))
 }
 function receive(list){
  if(Array.isArray(list)){ready=true;remote=list;unavailable=false}else unavailable=true;
  prior=null;rebuild();
  if(ui.page==='groveBook')ui.open('groveBook')
 }
 function visit(slot){
  const a=visible[slot];if(!a)return;
  frameVisit(market.garden(slot),.44);
  ui.note(a.nickname+' · '+a.name+' · '+stamp(a.at))
 }
 function mine(i){
  rebuild();
  const idx=plots.findIndex(p=>p.key===(gardenKey||owner));
  if(idx<0)return;
  select(Math.floor(idx/2));visit(visible.findIndex(a=>a?.nickname===owner&&a.number===i+1))
 }
 function html(){
  rebuild();
  return '<div class="groveList"><small>山顶纪念林　'+(online?'全湾共享':'单人漫步')+' · '+plots.length+' 座庭院</small><h2>山风有信</h2>'+
   (unavailable?'<p>暂时无法刷新公共名册。自己的树仍可查看。</p>':!ready?'<p>正在读取共享名册…</p>':'')+
   '<p>一人一院，乔木在前，盆景在后。每人合计可认领 6 株。</p>'+
   (plots.some(p=>p.key===(gardenKey||owner))?'<button class="choice" data-action="myYard">回我的庭院　›</button>':'')+
   (total>1?'<div class="choices two">'+(page>0?'<button class="choice" data-action="gardenPrev">上一园</button>':'')+(page+1<total?'<button class="choice" data-action="gardenNext">下一园</button>':'')+'</div><small>第 '+(page+1)+' 园 / 共 '+total+' 园</small>':'')+
   plots.slice(page*2,page*2+2).map(({nickname,items},side)=>{const i=page*2+side;return '<h3>第 '+(1+Math.floor(i/2))+' 园 · '+(i%2?'东':'西')+'院　'+safe(nickname)+'</h3>'+
    items.map(a=>'<button class="choice" data-action="sapling'+(i*6+a.number-1)+'"><b>'+safe(a.name)+'　·　'+names[a.species]+'</b>　›<small>'+(a.bonsai?'盆景台':'乔木林')+'　'+stamp(a.at)+'</small></button>').join('')}).join('')+
   '<button class="choice" data-action="groveVisit">去山顶看庭院　›</button><button class="choice" data-action="shop">去小铺买认领码　›</button></div>'
 }
 function handle(a){
  if(a==='groveHtml')return html();
  rebuild();
  if(a==='openGrove')ui.open('groveBook');
  else if(a==='gardenPrev'||a==='gardenNext'){select(page+(a==='gardenNext'?1:-1));ui.open('groveBook')}
  else if(a==='myYard')mine(0);
  else if(a==='groveVisit')frameVisit([-32,17.6,1.59,Math.PI,-.018,'stand'],1);
  else if(/^sapling\d+$/.test(a)){
   const id=+a.slice(7),idx=Math.floor(id/6);
   if(!plots[idx])return;
   select(Math.floor(idx/2));
   visit(visible.findIndex(t=>t?.nickname===plots[idx].nickname&&t.number===1+id%6))
  }
 }
 return {mine,receive,handle,html,page:()=>page,plants(){rebuild();return visible}}
}

