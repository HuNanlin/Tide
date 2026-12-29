// Shared progression rules. Only the server advances a multiplayer passport.
const trails=[
 {title:'灯塔失落的星图',guides:['栗子','晚棠'],color:0xffce66,icon:'✦',story:'栗子捡到一张没有星星的航海图。听说沿着花香，就能找到它的北极星。',
  stages:[
   [-15,2.12,'拾起星针'],
   [-37.94,-3.83,'拼好星图'],
   [-38.88,-6.25,'点亮北极星']],
  end:'金星落回图上，远航的小船又有了方向。'},
 {title:'给浪花的回信',guides:['小汐','米粒'],color:0x5ddbd6,icon:'✉',story:'退潮后，小汐扫出半封信。海鸥衔走的另一半，应该就在浅湾。',
  stages:[
   [1.3,-2.55,'捞起漂流信'],
   [4.74,-2.15,'对齐两半信纸'],
   [7.5,1.45,'托海鸥寄信']],
  end:'一只黑尾鸥衔走了回信，在海面上画了个圈。'},
 {title:'老舟的潮汐铃',guides:['老舟','可可'],color:0xff9d69,icon:'♫',story:'老舟说，潮声里藏着三枚会唱歌的铜铃。从岸边顺着栈桥听。',
  stages:[
   [-2,-2.7,'摇响岸铃'],
   [-2,-10.4,'收集浪声'],
   [-2,-18.45,'合奏潮汐曲']],
  end:'三枚铜铃轻轻碰在一起，远处传来渔船的汽笛声。'},
 {title:'被风吹散的野餐',guides:['青柠','阿棋'],color:0xf592af,icon:'❀',story:'青柠的野餐清单被风吹散了。把它们找回来，今晚就有樱花茶。',
  stages:[
   [0,9.1,'捡起茶单'],
   [0,33.55,'收好花签'],
   [-50,35.75,'还原野餐清单']],
  end:'清单最后写着，给每位新朋友多留一杯茶。'},
 {title:'遗失的电影票',guides:['星野','团团'],color:0xaba1ff,icon:'◈',story:'星野的首映票被风折成三角。沿着小铺和银幕之间的海岸找一找。',
  stages:[
   [38.7,1.4,'核对票根'],
   [32.7,2.8,'盖上海风印章'],
   [35.88,-1.46,'兑换首映票']],
  end:'银幕亮起，星野在你身旁留了一把看海的躺椅。'}
];
const endings=[
 ['把星针拨向哪一颗星，才能为航船指北？',['启明星','北极星','天狼星'],1,'栗子说，星名里藏着方向。'],
 ['谁能把回信带回海上？',['黑尾鸥','小灰鼠','梅花鹿'],0,'米粒正给一群白翅膀的信使撒口粮。'],
 ['按你走过的路线，三枚铜铃应该怎样敲响？',['桥中、岸边、海上','海上、桥中、岸边','岸边、桥中、海上'],2,'老舟让你从近岸走向深海。'],
 ['把桌上的最后一杯茶留给谁？',['只留给青柠','下一位新朋友','给小店的盆景'],1,'青柠说野餐不需要请柬，第一次来的客人也有位置。'],
 ['首映票上还缺开场时间。放映队每天几点开始夜场？',['19:00','12:00','22:00'],0,'星野说搭灯架从 18:58 开始，两分钟后夜场灯就亮了。']
];
function advance(bag,ref,point,answer){
 if(!Number.isInteger(ref)||ref<0)return '';
 const i=Math.floor(ref/10),j=ref%10,route=trails[i],dest=route?.stages[j];
 if(!dest||!point||!(Math.hypot(dest[0]-point.x,dest[1]-point.z)<=2.25))return '';
 const progress=bag.exploration??=trails.map(()=>0);
 if((progress[i]||0)!==j||j===route.stages.length-1&&answer!==endings[i][2])return '';
 progress[i]=j+1;
 if(j+1===route.stages.length){bag.coins+=200;return route.end+'　＋200 潮币'}
 return dest[2]
}
function create({T,scene,path,player,register,chest,ui,soundscape}){
 const stage=i=>chest.bag().exploration[i]||0;
 const next=i=>trails[i]?.stages[stage(i)];
 const chatter=[
  ['花田中央那条小路上，昨晚好像掉了颗星星。','灯塔最底下那级台阶，风一吹就有翻纸声。','站在塔顶数星星，总有一颗一动不动。'],
  ['浅湾潮水一退，信纸就贴在沙子上。','那口小潮池边，怎么还有半张纸？','黑尾鸥等口粮的地方，又多了一封信。'],
  ['栈桥靠岸那头，风里有点铜铃声。','走到栈桥正中，连脚步都像在合奏。','最远那只铃铛呀，听起来像船笛。'],
  ['木屋露台上那张茶单，压着朵小花。','上次坐在野餐桌朝海那边，捡到过花签。','纪念林两排灯的正中间，飘着一张茶单。新朋友也有一杯。'],
  ['小满又在柜台前扫出了半张电影票。','最靠小店的那排躺椅间，有个小印章。','银幕正前方的沙子里全是旧票根。夜场总在七点亮灯。']
 ];
 function hint(person){
  const i=trails.findIndex(q=>q.guides.includes(person));
  return chatter[i]?.[stage(i)]||''
 }
 // Real objects at ground level. No halo, tooltip, navigation or task list.
 const items=trails.map(({color},i)=>{
  const root=new T.Group();root.userData.trail=i;scene.add(root);register(root,'discovery');
  const part=(geo,c,x,y,z)=>{
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.62}));
   m.position.set(x,y,z);root.add(m);return m
  };
  if(i===2){
   part(new T.CylinderGeometry(.064,.124,.16,18),0xb2824c,0,.1,0);
   part(new T.TorusGeometry(.044,.014,6,18),0xbb8735,0,.207,0);
   part(new T.CylinderGeometry(.13,.13,.021,18),0xf3ca73,0,.02,0)
  }else{
   part(new T.BoxGeometry(.32,.018,.22),0xffedcf,0,.012,0);
   part(new T.BoxGeometry(.064,.005,.218),color,.106,.024,0);
   for(let n=0;n<3;n++)part(new T.BoxGeometry(.136,.004,.009),0x9b7244,-.05,.024,.047*(n-1));
   part(new T.CylinderGeometry(.034,.037,.012,8),i===4?0x8654aa:0xb64936,-.105,.03,.053)
  }
  const hit=part(new T.BoxGeometry(.59,.3,.47),0,0,.11,0);hit.material.visible=false;
  root.rotation.y=.6+i*1.7;
  return root
 });
 let busy=false,riddle=-1,celebrate=-1;
 function dist(i){
  const d=next(i);return d?Math.hypot(player.x-d[0],player.z-d[1]):Infinity
 }
 function tick(){
  items.forEach((root,i)=>{
   root.visible=dist(i)<11;if(!root.visible)return;
   const [x,z]=next(i);root.position.set(x,path.surface(x,z)+.012,z)
  })
 }
 function puzzle(scrap){
  if(celebrate>=0){
   const q=trails[celebrate];
   return '<small>海湾往事　'+q.icon+'</small><h2>'+q.title+'</h2><p>'+q.end+'</p>'+(scrap?.(celebrate)||'')+'<h2>＋200 潮币</h2><p>已存入仓库 · 余额 '+chest.bag().coins+' 潮币</p>'
  }
  const [question,choices]=endings[riddle];
  return '<h2>'+trails[riddle].title+'</h2><p>'+question+'</p><div class="choices">'+choices.map((s,n)=>'<button class="choice" data-action="solve'+n+'">'+s+'</button>').join('')+'</div>'
 }
 function solve(a){
  if(riddle<0||busy)return;
  if(Number(a.slice(5))!==endings[riddle][2]){ui.open('');return}
  return discover(riddle,Number(a.slice(5)))
 }
 async function discover(i,answer){
  if(busy||!next(i)||dist(i)>1.95)return;
  if(stage(i)===2&&answer===undefined){riddle=i;celebrate=-1;ui.open('puzzle');return}
  busy=true;
  try{
   const j=stage(i);
   await chest.handle('quest:'+(i*10+j),{x:player.x,z:player.z,answer});
   if(stage(i)>j){soundscape.ring();if(!next(i)){riddle=-1;celebrate=i;ui.open('puzzle')}}
  }finally{busy=false}
 }
 return {tick,hint,discover,puzzle,solve,close:i=>dist(i)<=1.95}
}
export const expeditions={trails,endings,advance,create};
