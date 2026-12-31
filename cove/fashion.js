// The store, account and multiplayer server share these IDs. Prices are integer tide coins.
const names={otter:'海獭',bunny:'垂耳兔',panda:'小熊猫',cat:'橘猫',fox:'赤狐',shiba:'柴犬',koala:'考拉',polar:'北极熊',deer:'梅花鹿',penguin:'企鹅',calico:'三花猫',seal:'海豹',mouse:'小灰鼠',lion:'小狮子',courier:'海邮阿澄',diver:'潜水阿屿',newt:'桃花螈',bud:'橡果芽芽',beacon:'灯塔零号',sylph:'风栖铃音',postie:'汐见阿澄',reef:'苍礁阿屿'};
const kinds=Object.keys(names);
const trio=['postie','sylph','reef'];
const goods={
 straw:['雏菊草帽',25,'hat'],beret:['樱桃贝雷帽',35,'hat'],beanie:['雪绒针织帽',20,'hat'],
 coral:['珊瑚围巾',15,'scarf'],mint:['薄荷围巾',10,'scarf'],lemon:['柠檬围巾',20,'scarf'],
 satchel:['焦糖书包',30,'bag'],hiker:['松林登山包',40,'bag'],shellbag:['珍珠贝壳包',50,'bag']
};
const slots={hat:'帽子',scarf:'围巾',bag:'背包'};
function emblem(id){
 const color={coral:'#d94c43',mint:'#24a68e',lemon:'#e89b1b',satchel:'#b65c30',hiker:'#256952'}[id];
 const draw={
  straw:'<path fill="#d79539" d="M16 34Q15 11 32 11T48 34"/><path fill="#2d7464" d="M16 25h32v10H16z"/><ellipse cx="32" cy="36" rx="28" ry="9" fill="#efbe69"/><path stroke="white" stroke-width="6" stroke-linecap="round" d="M40 23v11m-5-5h10"/><circle cx="40" cy="29" r="3" fill="#efa427"/>',
  beret:'<path fill="#8e2844" d="M14 34h36v9H14z"/><path fill="#e34d69" d="M6 28Q8 13 32 14T58 26Q61 39 34 39T6 28"/><circle cx="27" cy="13" r="4" fill="#a03143"/><path stroke="#ffc880" d="M18 24l4 8 4-8" fill="none" stroke-width="3"/>',
  beanie:'<path fill="#376d9f" d="M13 39Q10 15 32 15T51 39"/><path fill="#6ba4c3" d="M10 33H54V45H10z"/><circle fill="#ffeedb" cx="32" cy="12" r="8"/><path stroke="#ffeedb" stroke-width="3" d="M11 38h42"/>',
  shellbag:'<path fill="#cc7897" d="M26 49Q-1 31 9 24Q9 16 17 16Q21 8 27 11Q32 7 37 11Q45 9 47 16Q55 16 55 24Q66 30 38 49z"/><path stroke="#ffd9d1" stroke-width="5" stroke-linecap="round" d="M15 25l14 19-5-25m25 6L35 44l5-25m-8-3v24"/><circle cx="32" cy="44" r="7" fill="#fff5dd"/>'
 }[id]||(goods[id][2]==='scarf'?
  '<path d="M15 27l2 24 13-4-3-26m8 4 6 21 12-5-9-23" fill="'+color+'"/><path stroke="#fff2da" stroke-width="4" d="M17 42l12-3m10-1 11-4"/><path d="M16 19Q25 25 48 17" stroke="'+color+'" stroke-width="17" fill="none" stroke-linecap="round"/>':
  '<path d="M25 16Q25 3 32 3T39 16" stroke="#965738" stroke-width="4" fill="none"/><rect x="12" y="12" rx="12" width="40" height="41" fill="'+color+'"/><rect x="16" y="29" width="32" height="19" rx="5" fill="#e39c52"/><path d="M18 33h28" stroke="#ffecd3" stroke-width="3"/><rect x="28" y="18" rx="2" width="8" height="8" fill="#ffecd3"/>');
 return '<svg viewBox="0 0 64 58" aria-hidden="true">'+draw+'</svg>'
}
function cards(account,buy){
 const owned=account?.owned||[],wear=account?.wear||{};
 return Object.keys(slots).map(slot=>{
  const keys=Object.keys(goods).filter(k=>goods[k][2]===slot&&(buy||owned.includes(k)));
  if(!keys.length)return '';
  return '<h4>'+slots[slot]+'</h4><div class="bayRack">'+keys.map(k=>{
   const [name,price]=goods[k],unlocked=owned.includes(k),on=wear[slot]===k;
   const text=on?'取下':unlocked?'穿戴':price+' 潮币';
   return '<button type="button" data-pack="'+(unlocked?'wear':'buy')+':'+k+'"'+(unlocked?' aria-pressed="'+on+'"':account.coins<price?' disabled':'')+'>'+emblem(k)+'<b>'+name+'</b><small>'+text+'</small></button>'
  }).join('')+'</div>'
 }).join('')
}
function shop(account){return '<section class="bayFashion">'+cards(account,true)+'</section>'}
function closet(account){return '<section class="bayFashion"><h3>随身衣柜</h3>'+(cards(account,false)||'<p>在潮汐小铺挑选帽子、围巾和背包，买后可以随时换穿。</p>')+'<button class="choice" data-action="shop">去潮汐小铺　›</button></section>'}
export const fashion={kinds,names,goods,shop,closet,trio};
