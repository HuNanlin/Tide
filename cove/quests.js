// Shared progression rules. Only the server advances a multiplayer passport.
const trails=[
 {title:'灯塔失落的星图',guides:['栗子','晚棠'],color:0xffce66,icon:'✦',story:'栗子捡到一张没有星星的航海图。听说沿着花香，就能找到它的北极星。',
  stages:[
   [-15,2.12,'郁金香田的小路中央，有一枚金色星针。','拾起星针'],
   [-37.94,-3.83,'星针指向西边的红白灯塔。去螺旋阶梯脚下找图纸。','拼好星图'],
   [-38.88,-6.25,'最后一颗星在脚下看不见。沿阶梯上到灯塔观景台。','点亮北极星']],
  end:'金星落回图上，远航的小船又有了方向。'},
 {title:'给浪花的回信',guides:['阿苇','米粒'],color:0x5ddbd6,icon:'✉',story:'退潮后，阿苇扫出半封信。海鸥衔走的另一半，应该就在浅湾。',
  stages:[
   [1.3,-2.55,'去浅湾看海的地方，找一封浮在浪花上的信。','捞起漂流信'],
   [4.74,-2.15,'信里画着一个盛满海水的小石碗，去潮池边找找。','对齐两半信纸'],
   [7.5,1.45,'沿海岸向东，去海鸥等口粮的沙地，把回信交给它。','托海鸥寄信']],
  end:'一只黑尾鸥衔走了回信，在海面上画了个圈。'},
 {title:'老舟的潮汐铃',guides:['老舟','可可'],color:0xff9d69,icon:'♫',story:'老舟说，潮声里藏着三枚会唱歌的铜铃。从岸边顺着栈桥听。',
  stages:[
   [-2,-2.7,'第一枚铜铃挂在从岸边上栈桥的路上。','摇响岸铃'],
   [-2,-10.4,'沿着长长的桥面走到中段，听两侧浪花的合声。','收集浪声'],
   [-2,-18.45,'继续走到栈桥尽头，第三枚铃在最靠海的地方。','合奏潮汐曲']],
  end:'三枚铜铃轻轻碰在一起，远处传来渔船的汽笛声。'},
 {title:'被风吹散的野餐',guides:['青柠','阿棋'],color:0xf592af,icon:'❀',story:'青柠的野餐清单被风吹散了。把它们找回来，今晚就有樱花茶。',
  stages:[
   [0,9.1,'先到木屋露台，找一张带粉色花印的茶单。','捡起茶单'],
   [0,21.55,'穿过花田，野餐桌靠海一侧有一枚花形书签。','收好花签'],
   [-32,25.7,'最后一张纸藏在山顶纪念林，乔木与盆景两排之间。','还原野餐清单']],
  end:'清单最后写着，给每位新朋友多留一杯茶。'},
 {title:'遗失的电影票',guides:['星野','团团'],color:0xaba1ff,icon:'◈',story:'星野的首映票被风折成三角。沿着小铺和银幕之间的海岸找一找。',
  stages:[
   [38.7,1.4,'先问问店主。潮汐小铺柜台前有个紫色票根。','核对票根'],
   [32.7,2.8,'票根指向最靠商店的两排躺椅，去过道找印章。','盖上海风印章'],
   [25.88,-1.46,'走到海上银幕正前方的沙滩，那里是最佳观影点。','兑换首映票']],
  end:'银幕亮起，星野在你身旁留了一把看海的躺椅。'}
];
const endings=[
 ['把星针拨向哪一颗星，才能为航船指北？',['启明星','北极星','天狼星'],1,'栗子说，星名里藏着方向。'],
 ['谁能把回信带回海上？',['黑尾鸥','小灰鼠','梅花鹿'],0,'米粒正给一群白翅膀的信使撒口粮。'],
 ['按你走过的路线，三枚铜铃应该怎样敲响？',['桥中、岸边、海上','海上、桥中、岸边','岸边、桥中、海上'],2,'老舟让你从近岸走向深海。'],
 ['把桌上的最后一杯茶留给谁？',['只留给青柠','下一位新朋友','给小店的盆景'],1,'青柠说野餐不需要请柬，第一次来的客人也有位置。'],
 ['首映票上还缺开场时间。放映队每天几点开始夜场？',['19:00','12:00','22:00'],0,'星野说搭灯架从 18:58 开始，两分钟后银幕就亮了。']
];
function advance(bag,ref,point,answer){
 if(!Number.isInteger(ref)||ref<0)return '';
 const i=Math.floor(ref/10),j=ref%10,route=trails[i],dest=route?.stages[j];
 if(!dest||!point||!(Math.hypot(dest[0]-point.x,dest[1]-point.z)<=2.25))return '';
 const progress=bag.exploration??=trails.map(()=>0);
 if((progress[i]||0)!==j||j===route.stages.length-1&&answer!==endings[i][2])return '';
 progress[i]=j+1;
 if(j+1===route.stages.length){bag.coins+=200;return route.end+'　＋200 潮币'}
 return dest[3]+' · '+route.stages[j+1][2]
}
function create({T,scene,path,player,register,chest,ui,walkTo,soundscape}){
 const stage=i=>chest.bag().exploration[i]||0;
 const done=i=>stage(i)>=trails[i].stages.length;
 let tracking=-1,busy=false,riddle=-1,reveal=false,celebrate=-1;
 const objects=trails.map(({color,icon},i)=>{
  const root=new T.Group();root.userData.trail=i;scene.add(root);register(root,'discovery');
  const disc=document.createElement('canvas');disc.width=disc.height=144;
  const c=disc.getContext('2d');c.beginPath();c.arc(72,72,65,0,2*Math.PI);
  c.fillStyle='#133637';c.fill();c.strokeStyle='#'+color.toString(16).padStart(6,'0');c.lineWidth=9;c.stroke();
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff4d4';c.font='80px "Segoe UI Symbol",serif';c.fillText(icon,72,74);
  const map=new T.CanvasTexture(disc);map.colorSpace=T.SRGBColorSpace;
  const token=new T.Sprite(new T.SpriteMaterial({map,toneMapped:false,transparent:true,depthWrite:false}));
  root.add(token);
  const ring=new T.Mesh(new T.TorusGeometry(.27,.014,6,40),new T.MeshBasicMaterial({color,toneMapped:false}));
  ring.rotation.x=Math.PI/2;root.add(ring);
  return {root,token,ring}
 });
 function next(i){return trails[i]?.stages[stage(i)]}
 function dist(i){
  const d=next(i);
  return d?Math.hypot(player.x-d[0],player.z-d[1]):Infinity
 }
 function tick(t){
  objects.forEach(({root,token,ring},i)=>{
   root.visible=dist(i)<(tracking===i?18:6.5);
   if(!root.visible)return;
   const [x,z]=next(i),y=Math.max(.49,path.surface(x,z)+.065);
   root.position.set(x,y,z);token.position.y=.71+.07*Math.sin(t*2.4+i);
   token.scale.setScalar(.42+Math.min(.26,dist(i)*.032));ring.scale.setScalar(1+.12*Math.sin(t*3+i))
  })
 }
 function near(){
  const i=trails.findIndex((_,i)=>dist(i)<=1.9);
  return i<0?null:['discover'+i,next(i)[3]]
 }
 function hint(person){
  const i=trails.findIndex(q=>q.guides.includes(person));
  if(i<0||done(i))return null;
  tracking=i;return {i,title:trails[i].title,clue:next(i)[2]+(stage(i)===2?' '+endings[i][3]:'')}
 }
 function html(){
  return '<small>海湾探索　'+trails.filter((_,i)=>done(i)).length+' / 5</small><h2>探索手册</h2><p>与岛民聊天，找到发光印记后点它调查。每个故事首次完成得 200 潮币。</p>'+
  trails.map((q,i)=>{
   const d=next(i),j=stage(i);
   return '<section class="questCard"><b>'+q.icon+'　'+q.title+'　'+j+'/3</b><small>'+q.guides.join(' · ')+'</small><p>'+(j?'':q.story+' ')+(d?d[2]:q.end)+'</p>'+
    (d?'<button class="choice" data-action="'+(dist(i)<=1.9?'discover':'trail')+i+'">'+(dist(i)<=1.9?d[3]:'沿线索步行 · '+Math.round(dist(i))+' 米')+'　›</button>':'<strong>已领取 200 潮币</strong>')+'</section>'
  }).join('')
 }
 function follow(i){
  tracking=i;const d=next(i);if(!d)return;
  walkTo({x:d[0],z:d[1]},0,-.32,trails[i].title);ui.note(d[2],5200)
 }
 function puzzle(){
  if(celebrate>=0){
   const q=trails[celebrate];
   return '<small>探索纪念章　'+q.icon+'</small><h2>'+q.title+'</h2><p>'+q.end+'</p><h2>＋200 潮币</h2><p>已存入仓库 · 余额 '+chest.bag().coins+' 潮币</p><button class="choice" data-action="questBook">回到探索手册　›</button>'
  }
  const [question,choices,,clue]=endings[riddle];
  return '<small>最后一条线索　·　'+trails[riddle].guides.join(' 与 ')+'</small><h2>'+trails[riddle].title+'</h2><p>'+question+'</p><div class="choices">'+choices.map((s,n)=>'<button class="choice" data-action="solve'+n+'">'+s+'</button>').join('')+'</div>'+(reveal?'<p>'+clue+'</p>':'<button class="choice" data-action="solveHint">请岛民提示</button>')
 }
 function solve(a){
  if(riddle<0||busy)return;
  if(a==='solveHint'||Number(a.slice(5))!==endings[riddle][2]){reveal=true;ui.open('puzzle');return}
  return discover(riddle,Number(a.slice(5)))
 }
 async function discover(i,answer){
  if(busy||!next(i))return;
  if(dist(i)>1.9)return follow(i);
  if(stage(i)===2&&answer===undefined){
   riddle=i;celebrate=-1;reveal=false;ui.open('puzzle');return
  }
  busy=true;tracking=i;
  try{
   const j=stage(i);
   await chest.handle('quest:'+(i*10+j),{x:player.x,z:player.z,answer});
   if(stage(i)>j){soundscape.ring();if(done(i)){tracking=-1;riddle=-1;celebrate=i;ui.open('puzzle')}}
  }finally{busy=false}
 }
 return {tick,near,hint,html,follow,discover,puzzle,solve}
}
export const expeditions={trails,endings,advance,create};

