// Both the offline edition and the authenticated server use these rules.
// Personal notes, identifiers and reader receipts never enter the room stream.
const day=86400000,stamp=t=>Math.floor((t+28800000)/day);
const names=['小汐','米粒','团团','阿棋','老舟','栗子','晚棠','青柠','星野','可可','绯羽','冰豆','狮尾','卷卷','铃果','海邮阿澄','潜水阿屿','桃花螈','橡果芽芽','灯塔零号'];
const sounds=['雨落在屋顶','船靠岸的铃声','有人喊我吃饭'];
const sendLines=['最近有些累，想在海边坐一会儿。','有件高兴的事，想分你一半好心情。','做了一个很难的决定，有点忐忑。','今天没等到日落。你那边的天是什么颜色？','刚到这座岛，想听听你最喜欢的地方。','想念一个很久没见的人。','第一次把信交给海浪。很高兴碰见你。'];
const responses=[
 ['我把靠海的躺椅让给你。坐多久都行。','今天就做到这里吧。潮水也会停下来歇一歇。','我也有点累。我们在这儿安静坐一会儿吧。'],
 ['接到了！我也把今天听到的第一声鸟鸣送你。','值得庆祝。替你在海边多留一盏灯。','谢谢你。读到这里，我真的笑了一下。'],
 ['敢迈出这一步已经很不容易。祝你顺利。','有风的时候，船也是一点点离岸的。','不知道答案也没关系。希望你睡个好觉。'],
 ['像一颗剥开的橘子。','是要下雨的灰蓝色，海面倒是很亮。','我这边已经有星星了，分你一颗。'],
 ['木屋靠窗那张桌子，喝茶的时候刚好看见海。','我喜欢栈桥尽头。听一阵，能分清浪和铃。','山顶那排树亮灯的时候，我最喜欢。'],
 ['我懂。今晚有一盏灯是为那个人留的。','有些话写下来就好，哪怕永远不寄。','愿你们在一个平常的日子再见。'],
 ['我也很高兴。原来两个陌生人可以在海上遇见。','读完我把瓶子洗干净了。祝你一路顺风。','愿你下一次来，还能遇见温柔的人。']
];
const writer=['等潮的建造者','守塔人','野餐的旅人','阿岚','小满','花田管理员','栈桥上的朋友'];
const answers=['我终于关掉了桌上的钟。你说的那一分钟，好像比一下午还长。','今天那两片叶子又长大了一点。风一来，它们就互相碰头。','空杯子有人用了。那个人一坐下就说，今天的茶刚好。','鱼还是没来。倒有只海鸥站在我脚背上睡着了。','浪洗掉了字。沙子干了以后，还留着很浅的笔画。','花田又下雨了。我照着你信里的意思，等到最后一滴雨才走。','我在栈桥多坐了一会儿。这次没等船，等到了你的信。'];
const notes=['这边的海很好看，我替你多坐了一会儿。','谢谢你把这件小事写下来。我也想再来一次。','我把信折成了一条小船，祝你一路顺风。'];
const days=[7,30,100,365];
const done=(bag,i)=>bag?.exploration?.[i]===3;
const complete=bag=>[0,1,2,3,4].every(i=>done(bag,i));
function ready(s,bag){return !!(s.opened&&s.stone&&s.film&&complete(bag))}
function allowed(s,bag,cmd){
 if(cmd==='stone')return s.opened&&done(bag,3);
 if(cmd==='film')return s.opened&&done(bag,4);
 if(cmd==='letter')return ready(s,bag);
 return false
}
function valid(v,n){return Number.isInteger(v)&&v>=0&&v<n}
function must(ok,msg='这页信纸还没到。'){if(!ok)throw Object.assign(Error(msg),{status:400})}
function apply(s,bag,m,t){
 const d=stamp(t),{cmd,index}=m;
 if(cmd==='open'){s.opened??=t}
 else if(cmd==='sound'){must(s.opened&&s.sound==null&&valid(index,sounds.length));s.sound=index}
 else if(cmd==='talk'){
  must(valid(index,names.length));s.people??={};
  const p=s.people[index]??={count:0,days:0,first:d};
  if(d!==p.last){p.days++;p.gap=p.last==null?0:d-p.last;p.last=d}
  p.count=Math.min(1000000,p.count+1)
 }else if(cmd==='place'){
  must(['tea','movie','lamp','cast','chess','flower'].includes(m.place));
  s.habits??={};const h=s.habits[m.place]??={count:0};
  h.count=Math.min(h.count+1,100000);h.last=d
 }else if(['stone','film','letter'].includes(cmd)){
  must(allowed(s,bag,cmd));s[cmd]??=t
 }else if(cmd==='seal'){
  must(s.letter&&days.includes(m.days));
  const text=typeof m.text==='string'?m.text.trim():'';
  must(text.length>0&&text.length<=500,'写下 1 至 500 个字符，再封好信。');
  must(!s.future,'抽屉里已经有一封信。');
  s.future={sent:t,due:t+m.days*day,text}
 }else if(cmd==='archive'){
  must(s.future&&s.future.due<=t);s.lastLetter=s.future;delete s.future
 }else if(cmd==='island'){
  must(valid(index,7)&&valid(m.line,notes.length));
  must(!s.island||s.island.due<=t,'这封回信还在路上。');
  const due=(d+1)*day-28800000;
  s.island={index,line:m.line,due}
 }else if(cmd==='float'){
  must(valid(m.line,sendLines.length));
  must(!s.out,'你的小瓶还在海上。');
  must(s.lastFloat!==d,'今天已经寄出一封，明天再来吧。');
  s.lastFloat=d;s.out={line:m.line,at:t}
 }else if(cmd==='withdraw'){
  must(s.out&&s.out.at===m.at,'这封信已经被接走了。');delete s.out
 }else must(false,'无法辨认的信件。')
}
function view(s,t){
 const copy=structuredClone(s||{});
 if(copy.future?.due>t)delete copy.future.text;
 if(copy.out)delete copy.out.key;
 if(copy.island?.due<=t)copy.island.arrived=true;
 return {...copy,now:t}
}
export const tidePost={names,sounds,sendLines,responses,writer,answers,notes,days,stamp,complete,done,ready,allowed,valid,must,apply,view};
