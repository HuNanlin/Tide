// One set of reach checks for the toolbar, touch prompts, ray picks and keyboard.
export function localInteractions({T,player,path,ocean,cape,hotspots,house,pier,beachClub,others,tasks,program}){
 const flat=(p)=>Math.hypot(player.x-p.x,player.z-p.z);
 const room=(x,z)=>path.deck(x,z)&&z>11.52;
 const onPorch=()=>path.deck(player.x,player.z)&&player.z<11.38;
 const temp=new T.Vector3();
 const area=()=>cape.zone(player.x,player.z);
 const shore=()=>!area()&&!path.deck(player.x,player.z)&&
    (path.pier(player.x,player.z)?player.z< -2:player.z<ocean.coast(player.x)+4.35);
 const animals=hotspots.filter(o=>['bird','cat','crab'].includes(o.userData.hotspot));
 const shells=pier.shells;
 const seats=[...beachClub.seats,...house.loungers];
 const seatReach=s=>!!s&&flat(s)<(s.kind==='bench'?3.25:3.45)&&
    (s.kind==='terrace'?onPorch():s.kind==='fishing'?path.pier(player.x,player.z):!path.deck(player.x,player.z));
 const free=list=>list.filter(s=>seatReach(s)&&!others.occupied(s.id)).sort((a,b)=>flat(a)-flat(b))[0];
 const within=(item,r)=>{
  if(!item?.visible||!item.getWorldPosition)return false;
  const p=item.getWorldPosition(temp);
  return flat(p)<r&&Math.abs(player.y-p.y)<2.25&&room(player.x,player.z)===room(p.x,p.z)
    &&path.deck(player.x,player.z)===path.deck(p.x,p.z);
 };
 function nearest(list,r){
  let found;
  for(const o of list)if(within(o,r)){found=o;r=flat(temp)}
  return found;
 }
 const table=()=>onPorch()&&Math.hypot(player.x-.96,player.z-7.85)<=1.85;
 const byFrame=()=>room(player.x,player.z)&&Math.hypot(player.x-2.045,player.z-17.22)<2.65;
 function tea(now){
  return !tasks.tea?['tea','泡茶 · 2 分钟']:tasks.tea.end>now?
    ['tea','泡茶中 '+program.remaining(tasks.tea.end-now),true]:['cup','喝茶'];
 }
 function incense(now){
  return tasks.incense?.end>now?['incense','余香 '+program.remaining(tasks.incense.end-now),true]:['incense','点香'];
 }
 function can(tag,item,time){
  switch(tag){
   case 'tea':case 'cup':case 'incense':return table();
   case 'mount':case 'unmount':return byFrame();
   case 'book':case 'lamp':case 'radio':case 'chime':case 'card':return within(item,2.05);
   case 'window':return !!item&&path.deck(player.x,player.z)&&flat(item.getWorldPosition(temp))<2.45;
   case 'door':return path.deck(player.x,player.z)&&Math.hypot(player.x,player.z-11.5)<2.5;
   case 'bed':return room(player.x,player.z)&&Math.hypot(player.x+3.47,player.z-15.83)<2.65;
   case 'shell':return within(item,1.48);
   case 'bird':case 'cat':case 'crab':return within(item,3.15);
   case 'observe':return !!nearest(animals,3.15);
   case 'fishseat':case 'bench':return seatReach(item?.userData?.spot);
   case 'sunbed':return seatReach(item?.userData?.seat);
   case 'sunbathe':return !!free(seats);
   case 'findfish':return !!free(pier.spots);
   case 'rock':case 'stone':case 'fish':case 'lantern':return shore();
   case 'castle':case 'draw':return path.sand(player.x,player.z,time)&&!area();
   case 'windowseat':return !item||within(item,2.1);
   default:return true;
  }
 }
 function label(tag,now){
  if(['tea','cup','incense'].includes(tag)&&others.busy())return '茶桌使用中';
  if(tag==='cup'||tag==='tea')return tag==='cup'&&!tasks.tea?'先泡茶':tea(now)[1];
  if(tag==='incense')return incense(now)[1];
 }
 function available({seat,posture,time,now,mode,moving,desk}){
  const keys=[],items=[],menu=[];
  if(moving||mode||desk||posture==='bed')return {keys:mode==='draw'?['draw']:mode==='fish'?['fish']:[],items,menu};
  if(seat)return {keys:seat.kind==='fishing'?['fish']:[],items,menu};
  const animal=nearest(animals,3.15);
  const dry=can('draw',null,time),coast=shore();
  if(coast)keys.push('fish','lantern');
  if(dry)keys.push('draw');
  if(free(seats))keys.push('sunbathe');
  if(table()){
   if(others.busy())items.push(['tea','茶桌使用中',true]);
   else items.push(tea(now),incense(now));
  }
  else if(room(player.x,player.z)&&Math.hypot(player.x-3.76,player.z-13.35)<1.85&&[37,38,39].some(id=>!others.occupied(id)))items.push(['windowseat','坐到书桌前']);
  else if(area()==='grove'&&free(cape.benches))items.push(['sitbench','坐长凳']);
  else if(can('bed')&&posture==='stand')items.push(['bed','躺下']);
  else if(nearest(shells,1.48))items.push(['collect','拾贝']);
  if(animal&&items.length<2)items.push(['observe',{cat:'看看猫',crab:'观察螃蟹',bird:'观察海鸟'}[animal.userData.hotspot]]);
  if(coast)menu.push(['stone','打水漂']);
  if(dry)menu.push(['castle','堆沙堡']);
  if(animal)menu.push(['observe','观察动物']);
  if(free(pier.spots))menu.push(['findfish','附近空钓位']);
  return {keys,items,menu};
 }
 return {can,byFrame,label,available,free,seats,animal:()=>nearest(animals,3.15),shell:()=>nearest(shells,1.48)};
}
