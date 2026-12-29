// Slots are zero based in storage. Numbers on site and in the catalogue are 01–100.
export function memorialGrove({chest,options,ui,market,frameVisit,online,gardenKey}){
 const names=['春樱','银杏','红枫','金橘','蓝花楹','雪松'];
 const safe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const stamp=t=>new Date(t+28800000).toISOString().slice(0,10);
 const key=gardenKey||'solo';
 let remote=[],ready=!online,unavailable=false,visible=[],prior=null,owner;
 function plants(){
  const own=chest.trees();
  if(prior===own&&owner===options.nickname)return visible;
  prior=own;owner=options.nickname;
  // Server positions for legacy trees take precedence over a local projection.
  const rows=remote.filter(t=>t.gardenKey!==key);
  own.slice(0,1).forEach((tree,i)=>{
   const saved=remote.find(t=>t.gardenKey===key&&t.number===i+1);
   rows.push({name:tree.name||'小树 0'+(i+1),at:tree.at,number:i+1,nickname:owner,gardenKey:key,
    species:tree.species??i,bonsai:!!tree.bonsai,slot:saved?.slot??tree.slot})
  });
  visible=memorialGrove.allocate(rows);
  return visible
 }
 function receive(list){
  if(Array.isArray(list)){ready=true;remote=list;unavailable=false}else unavailable=true;
  prior=null;plants();
  if(ui.page==='groveBook')ui.open('groveBook')
 }
 function visit(slot){
  if(!Number.isInteger(slot)||slot<0||slot>=100)return;
  const a=plants()[slot];
  ui.open('');frameVisit(market.garden(slot),.52);
  ui.note((slot+1)+' 号 · '+(a?a.nickname+' · '+a.name+' · '+stamp(a.at):'空席 · 在仓库中使用认领码'))
 }
 function mine(i){
  const s=plants().findIndex(t=>t?.gardenKey===key&&t.number===i+1);
  if(s>=0){visit(s);return true}
  ui.note('这株旧藏保存在仓库，不占公共席位。');return false
 }
 function section(offset){
  const seats=plants().slice(offset,offset+50);
  return '<h3>'+(offset?'内圈 · 盆景台':'外圈 · 乔木林')+'　余 '+seats.filter(t=>!t).length+' / 50</h3><div class="placeGrid">'+seats.map((a,i)=>{
   const n=i+offset;
   return '<button class="'+(a?a.gardenKey===key?'mine':'taken':'')+'" data-action="sapling'+n+'" title="'+(a?safe(a.nickname+' · '+a.name):'空席')+'">'+String(n+1).padStart(2,'0')+'</button>'
  }).join('')+'</div>'+(seats.some(Boolean)?'<details class="registry"><summary>查看'+(offset?'盆景':'乔木')+'树牌</summary>'+seats.map((a,i)=>a?'<button class="choice" data-action="sapling'+(i+offset)+'"><b>'+(i+offset+1)+' · '+safe(a.name)+'　'+names[a.species]+'</b><small>'+safe(a.nickname)+'　'+stamp(a.at)+'</small></button>':'').join('')+'</details>':'')
 }
 function html(){
  return '<div class="groveList"><small>山顶纪念林　'+(online?'全湾共享':'单人漫步')+' · 100 席</small><h2>山风有信</h2>'+
   (unavailable?'<p>暂时无法刷新名册，请稍后再试。</p>':!ready?'<p>正在读取共享名册…</p>':'<p>点击编号看实景。深绿为已种，金色为自己。每人任选一席，在仓库用认领码种下。</p>')+
   '<div class="choices two"><button class="choice" data-action="groveVisit">去入口　›</button><button class="choice" data-action="shop">去小铺　›</button></div>'+
   (chest.trees().length?'<button class="choice" data-action="myPlant">看我的树　›</button>':'')+
   (chest.bag().codes.length?'<button class="choice" data-action="openPlantBag">使用认领码　›</button>':'')+
   (ready?section(0)+section(50):'')+'</div>'
 }
 function handle(a){
  if(a==='openGrove')ui.open('groveBook');
  else if(a==='myPlant')mine(0);
  else if(a==='openPlantBag')chest.handle('use:'+(chest.bag().bonsaiCodes.includes(chest.bag().codes[0])?'bonsai':'seed'));
  else if(a==='groveVisit'){ui.open('');frameVisit([-50,19.6,1.59,Math.PI,.105,'stand'],1)}
  else if(/^sapling\d+$/.test(a))visit(+a.slice(7))
 }
 return {mine,receive,handle,html,plants,available:()=>ready&&!unavailable?plants():null}
}
memorialGrove.allocate=rows=>{
 const slots=Array(100).fill(null),legacy=[];
 for(const a of [...rows].sort((a,b)=>a.at-b.at||(a.gardenKey<b.gardenKey?-1:a.gardenKey>b.gardenKey?1:a.number-b.number))){
  if(a.number>1)continue;
  const i=a.slot;
  if(Number.isInteger(i)&&i>=0&&i<100&&(i>=50)===!!a.bonsai&&!slots[i])slots[i]=a;
  else legacy.push(a)
 }
 for(const a of legacy){
  const i=slots.findIndex((v,i)=>!v&&(i>=50)===!!a.bonsai);
  if(i>=0)slots[i]={...a,slot:i}
 }
 return slots
};
// Keep ownership indexes stable. Reserve the four avenues between arcs.
const groveSites=Array.from({length:100},(_,i)=>{
 const [start,count,r]=i<28?[0,28,10.85]:i<50?[28,22,8.45]:i<80?[50,30,6.05]:[80,20,3.65];
 const j=i-start,half=count/2,side=j%half,k=Math.ceil(half/2),part=side<k?0:1;
 const arc=(side-part*k+.5)/(part?half-k:k);
 const theta=Math.floor(j/half)*Math.PI+part*Math.PI/2+.55/r+arc*(Math.PI/2-1.1/r);
 const dx=1.55*Math.sin(theta),dz=-Math.cos(theta);
 const x=-50+r*dx,z=35.6+r*dz,yaw=Math.atan2(dx,-dz);
 return {site:[x,z],view:[x-1.2*dx,z-1.2*dz,1.59,yaw,i<50?-.16:-.28,'stand']};
});
memorialGrove.site=i=>groveSites[i].site;
memorialGrove.visit=i=>groveSites[i].view.slice();
memorialGrove.prepare=cape=>{
 for(let i=0;i<100;i++){
  const [x,z]=memorialGrove.site(i);
  cape.furniture.push([x-.48,x+.48,z-.44,z+.44])
 }
 cape.furniture.push([-51.28,-48.72,34.32,36.88]);
 for(const side of [-1,1]){
  const x=-50+side*2.62;
  cape.furniture.push([x-.94,x+.94,22.36,22.94]);
  const lamp=-50+side*2.917;
  cape.furniture.push([lamp-.28,lamp+.28,21.71,22.3])
 }
};
