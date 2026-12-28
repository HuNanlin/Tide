import {tidePost} from './tidepost.js';

// The private layer of the bay. Nothing here changes the shared film, grove or clock.
export function postOffice({T,scene,avatar,path,player,register,clock,chest,read,write,account,options,ui,quests}){
 const P=tidePost,key='cove.post.1',bag=()=>chest.bag(),day=86400000;
 const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const date=t=>new Date(t+28800000).toISOString().slice(0,10).replaceAll('-','.');
 const button=(cmd,label)=>'<button class="choice postal" data-post="'+cmd+'">'+label+'</button>';
 const choices=(cmd,lines)=>lines.map((x,i)=>button(cmd+'-'+i,x)).join('');
 const paper=(tag,title,body)=>'<article class="postcard"><small>'+tag+'</small><h2>'+title+'</h2>'+body+'</article>';
 const para=(...lines)=>lines.map(x=>'<p>'+x+'</p>').join('');
 const drawer=()=>button('box','窗边信匣'),back=()=>button('desk','翻回扉页');
 let s=account?{}:P.view(read(key,{}),clock.now()),markup='',bottle=null,busy=false;
 async function send(cmd,extra={}){
  const m={cmd,...extra};
  if(account){
   const response=await account.request('post',m);
   if(!response.post)throw Error('邮局还没有开门。');
   s=response.post;return response
  }
  const now=clock.now(),raw=read(key,{});
  if(cmd!=='read'){
   P.apply(raw,bag(),m,now);
   if(!write(key,raw))throw Error('浏览器未能保存信件，请检查本地存储空间。')
  }
  s=P.view(raw,now);return {post:s}
 }
 if(account)send('read').catch(()=>{});
 const recent={};
 function remember(place){
  const now=clock.now();
  if(now-(recent[place]||0)<60000)return;
  recent[place]=now;send('place',{place}).catch(()=>{delete recent[place]})
 }
 const scraps=[
  '星图的针孔落在木屋那扇窗上。边角写着「雾大时，点一盏灯」。',
  '海鸥送回的半张信纸上只有地址的后半截。「……下一次肯坐下来的人」。',
  '铜铃内侧刻着老船长的暗号。三声，意思是「我回来啦」。',
  '茶单背面粘着合照。一百只杯子挤在桌上，拍照的人还捧着一只。',
  '票根透过光，露出一行小字。「散场后别剪掉最后几格。」'
 ];
 const greetings=[
  '那天雾太大了，船靠岸时，我还在给信盖戳。等我数到一百，桌上还躺着一封。',
  '我潜下去摸过旧船锚。锚链旁有个铜铃，跟栈桥上那几个一个样。',
  '纸沾了海水，墨迹就淡了。可字写得用力，背面摸得出来。你写「明」字也会划破纸吗？',
  '那一年一百个人约好，回不了岛，就托一株小树替自己看海。盆里那五十株也算哦。',
  '守塔记录，雾的第七晚。最后一班船已离港。木屋窗前仍有一人，趴在桌上，睡得很香。'
 ];
 const after=[
  '你来得正好。邮局今天只干一件事，替人把茶续上。',
  '这回我把铃留在了水底。下一艘船经过，它自己会响。',
  '后来我也给自己写了一封。只写了四个字，记得吃饭。',
  '没刻名字的石头上长苔了。我给它浇了点水。',
  '今夜的守塔记录只有一行。窗前有人，灯光很好。'
 ];
 function memory(i){
  const a=s.people?.[i],today=P.stamp(clock.now()),h=s.habits||{};
  if(!a)return '';
  if(today-a.last>=7)return ['好久不见。前几天下雨，我还想着，你来的那天最好放晴。','好久不见，你看，海鸥比上回又胖了一圈。','我还以为今天又得自己看日落了。好久不见！','好久不见。你常坐的地方，我一直给你留着。','好久不见。上回那场潮水来来去去，都过了好几轮了。'][i%5];
  if(today>a.last&&s.future?.due<=clock.now()&&P.stamp(s.future.due)>a.last)return '刚才经过木屋，听见信匣里轻轻响了一下。';
  if(today>a.last&&s.island?.due<=clock.now()&&P.stamp(s.island.due)>a.last)return '你来啦。'+P.writer[s.island.index]+'托我捎的话，已经放在窗边了。';
  const memories=[];
  if(h.tea)memories.push(['还喝上回那种茶吗？我记得你等它慢慢泡开。','你喝茶的时候，小海鸥也在杯沿上照了照自己。','上回那壶茶，配我烤的饼干刚好。','你慢慢喝茶的样子，跟我爷爷一模一样。','钓台上也该放张茶桌。你上回喝的茶，闻着真香。'][i%5]);
  if(h.cast)memories.push('后来那边咬钩了吗？上次看你抛竿，我也跟着盯了半天。');
  if(h.movie)memories.push('你上回看海边电影的时候，有没有发现海鸥也在看？');
  if(h.lamp)memories.push('上回你放的那盏灯，漂得可远了。');
  if(bag().fed)memories.push('你喂过的那群海鸥，好像认得你的脚步声。');
  if(bag().trees?.length)memories.push('你种的那株还在呢。山上昨晚落了场好雨。');
  if(s.sound!=null&&i>=15)memories.push('你喜欢听「'+P.sounds[s.sound]+'」，我记着呢。');
  if(a.days>=3)memories.push('我们都在这儿碰见过好多天了。今天也一起坐会儿吧。');
  return (a.last<today||a.count%2===1)&&memories.length?memories[(Math.floor(a.count/2)+i)%memories.length]:a.last<today?'又见面了，今天也来吹风啊。':''
 }
 function aside(i){
  if(!s.opened)return [0,5,8,15].includes(i)&&!(s.people?.[i]?.count%3)?'木屋以前是邮局。那本潮汐随笔里，还夹着一封没取的信。':'';
  if(s.letter)return i>=15?after[i-15]:'';
  if(P.ready(s,bag())){
   const clues=['那只茶杯底下露出了一截纸角。刚才差点把它当成了杯垫。','还记得那一声船笛吗？有人在窗边等你说一声「我回来啦」。','饼干罐里还有一点茶叶。那个人写完信，就把杯子搁在了信纸上。','今天替邮局擦窗子的时候，看见太阳刚好照在那张桌上。','我没敢挪那只杯子。下面的字，只有你自己能认出来。'];
   return i<15&&(i>=10||s.people?.[i]?.count%2)?'':clues[i%5]
  }
  if([3,7,18].includes(i)&&P.done(bag(),3)&&!s.stone)return '纪念林两排灯之间那块小石头，怎么也数不进那一百个号码。';
  if([2,8,19].includes(i)&&P.done(bag(),4)&&!s.film)return '银幕前那只蓝铁盒，我舍不得扔。里头剩了几格没放完的底片。';
  if(i<15)return '';
  const guide=[['青柠','星野','栗子','小汐','老舟'],['老舟'],['米粒'],['青柠','晚棠'],['星野','栗子']][i-15];
  const hints=guide.map(quests.hint).filter(Boolean);
  const visits=s.people?.[i]?.count||0;
  return hints.length&&visits%2?hints[Math.floor(visits/2)%hints.length]:greetings[i-15]
 }
 function chat(name,conversation){
  const i=P.names.indexOf(name);if(i<0)return conversation;
  const extra=aside(i),hello=memory(i);
  const text=[hello,conversation.text,extra].filter(Boolean).join('　');
  send('talk',{index:i}).catch(()=>{});
  return {...conversation,text}
 }
 function desk(){
  const pieces=scraps.filter((_,i)=>P.done(bag(),i));
  return paper('等潮邮局　·　'+date(s.opened+day),'致 '+esc(options.nickname),
   para('你看到这封信时，茶应该还温着。','起雾的第七天，最后一班船带走了一百封信。邮差说，剩下的这一封，得等收信人自己回来。',s.now&&P.stamp(s.now)===P.stamp(s.opened)?'信纸断在这里。奇怪，邮戳上印的是明天。':'信纸断在这里。邮戳的日期比你第一次拆信晚了一天。')+
   (s.sound==null?para('页边有人用铅笔问，想起家，你先听到什么？'):para('铅笔印旁，你写下「'+P.sounds[s.sound]+'」。')))+
   (s.sound==null?choices('sound',P.sounds):'')+
   (P.ready(s,bag())?button('letter',s.letter?'重读第 101 封信':'茶杯下的那半张纸'):'')+
   (pieces.length?'<details class="scraps"><summary>随笔里夹着的旧物</summary>'+para(...pieces)+'</details>':'')+drawer()
 }
 function ending(){
  const line=['屋顶落了雨。小时候，你总在这样的雨声里睡着。','船靠岸的铃声响了三下。你知道该怎么回答。','窗外有人喊你吃饭。你终于应了一声，来了。'][s.sound]||'三声铃响，你终于肯把笔放下了。';
  return paper('等潮邮局　·　存局候领','第 101 封信',para(
   '两张纸的毛边刚好合在一起。收信人那一栏写着「给下一次肯坐下来的人」。',
   esc(options.nickname)+'，是我。是那年累得连船票都买好了，却在木屋里睡过了开船时间的你。',
   '那天，一百个人把回信托给了船长，把树留在岛上。我也想写一封，想了半宿，才发现我最久没有问过好的人，是我自己。',
   '所以我把邮戳往后拨了一天。那时的我，只敢盼着明天能轻松一点。隔了这么久，你还是来了。',
   line,'你在星图上扎的那个小孔，正对着这扇窗。谢谢你还记得回来的路。','今天过得怎么样？不必急着答。茶凉了就再泡一壶。')+'<div class="signature">雾散以前的你</div>')+
   (s.future?drawer():button('write','我也想给以后写封信'))+back()
 }
 function box(){
  let content='';
  const a=s.island,f=s.future;
  if(a)content+=paper('岛民回信　·　'+date(a.due),P.writer[a.index],para('你写道，「'+P.notes[a.line]+'」',a.arrived?['多谢你替我坐的那一会儿。','好啊，下回还来。','纸船收到了，船头还挺翘。'][a.line]+P.answers[a.index]:'信在路上。明天再来翻翻。'));
  if(f)content+=paper('自己寄来的信　·　'+date(f.due),f.text?'展信安':'封蜡还在',f.text?para(esc(f.text))+'<small>收起后只保留最近一封旧信。</small>':para('到北京时间 '+new Date(f.due+28800000).toISOString().slice(11,16)+'，信封才会打开。'))+(f.text?button('archive','收进旧信夹'):'');
  if(s.lastLetter)content+='<details class="scraps"><summary>旧信　'+date(s.lastLetter.sent)+'</summary>'+para(esc(s.lastLetter.text))+'</details>';
  return '<h2>窗边信匣</h2>'+(content||'<p>信匣里有一粒沙。浅湾偶尔会漂来岛民写的信。</p>')+
   (account?button('sea','旅人的漂流瓶'+(s.inbox?.length?'　·　有回信':'')):'')+
   (s.letter&&!f?button('write','写给以后的我'):'')+(s.opened?back():'')
 }
 function sea(){
  return '<h2>旅人的漂流瓶</h2><p>与其他旅人匿名通信，对方无需同时在线。只投递选好的短句，每天可寄一封，收到一次回复即结束。信匣保留最近 30 封回信。</p>'+
   button('pick','从海里捞一只')+
   (s.out?paper('海上漂流中',date(s.out.at),para(P.sendLines[s.out.line]))+button('withdraw','收回我的瓶子'):s.lastFloat===P.stamp(s.now)?para('今天的瓶子已经寄过了。'):button('compose','写给一位陌生旅人'))+
   (s.inbox||[]).map(m=>paper('旅人回信　·　'+date(m.replied),'潮水带回来一句话',para('你写道，「'+P.sendLines[m.line]+'」',P.responses[m.line][m.answer]))).join('')+drawer()
 }
 function film(frame){
  const shots=[
   ['末班船','雾一层层退去。船上挤满了挥手的人，木屋的窗户还亮着。'],
   ['多出来的茶杯','野餐合照的边缘，有人把相机搁上石头，抱着第一百零一只杯子跑进画面。'],
   ['窗上的倒影','镜头停在窗前。那人把日戳往后拨了一格，写下一个「明」字。最后一笔划破了纸。你低头看了看自己的笔迹。']
  ];
  const [title,caption]=shots[frame];
  const stills=[
   '<path fill="#415056" d="M33 72h130l-19 15H49zM61 69V49h62v20zM89 49V26h5v23z"/><path fill="#f2be74" d="M69 54h14v8H69zm22 0h14v8H91z"/><path fill="#31404a" d="M196 70V36l34-24 35 24v34z"/><path fill="#ffdb87" d="M213 37h21v20h-21z"/>',
   '<path fill="#5b4643" d="M0 69h280v41H0z"/>'+[13,63,113,163,213].map(x=>'<g transform="translate('+x+' 57)"><circle cx="31" cy="9" r="9" fill="none" stroke="#eeddb2" stroke-width="5"/><path fill="#f8eac6" d="M0 0h31l-4 22H5z"/><ellipse cx="15" rx="15" ry="4" fill="#b16c3b"/></g>').join('')+'<path fill="#38464a" d="M172 110q15-91 64-80l44 19v61z"/><circle cx="216" cy="26" r="23" fill="#38464a"/>',
   '<path fill="#533d33" d="M0 0h42v110H0zM130 0h7v110h-7zM0 45h280v6H0z"/><g transform="translate(105 5) rotate(9)"><rect width="131" height="102" fill="#fbefcd"/><text x="25" y="73" font-size="66" font-family="serif" fill="#453625">明</text><path d="M77 65l-7 24" stroke="#8e6849" stroke-width="2"/><circle cx="109" cy="24" r="15" stroke="#ac5143" stroke-width="3" fill="none"/></g>'
  ];
  return paper('海边放映室　·　无声底片',title,'<svg class="negative" viewBox="0 0 280 110" aria-hidden="true"><rect width="280" height="110" fill="#aac2bd"/><circle cx="66" cy="26" r="20" fill="#fee1aa"/><path fill="#607f85" d="M0 65Q77 52 180 67T280 54V110H0z"/>'+stills[frame]+'</svg>'+para(caption))+
   (frame<2?button(frame?'film':'second','转动卷轴'):button('reel','再看一遍'))
 }
 function render(cmd,n){
  switch(cmd){
   case 'desk':case 'sound':return desk();
   case 'letter':return ending();
   case 'box':case 'archive':case 'seal':case 'islandSend':return box();
   case 'stone':return paper('纪念林　·　旧石','没有编号的石头',para('一边是五十棵树，另一边是五十盆盆景。石头背面刻着一百个信封。','摸到最底下，还有一只歪歪扭扭的小茶杯。','「他们的信跟船走了。我的留在窗边，压在杯底。等我认出自己的字再拆。」'));
   case 'reel':return film(0);
   case 'second':return film(1);
   case 'film':return film(2);
   case 'write':return '<h2>写给以后的我</h2><p>仅自己可见。'+(account?'随账号保存。':'仅存于本浏览器，清除数据会丢失。')+'到期回到信匣拆封。选好时间就会封存，期间无法修改。</p><textarea id="postDraft" aria-label="写给未来自己的信" placeholder="最近过得怎么样？" maxlength="500"></textarea><div class="choices two">'+P.days.map(d=>button('seal-'+d,d+' 天后拆')).join('')+'</div>'+drawer();
   case 'island':return s.island?.due>s.now?box():paper('岛民通信','回给'+P.writer[chest.letterIndex()],para('选一句放进瓶子。明天起，回信会留在小记的信匣里。'+(s.island?'寄出后将替换上一封岛民回信。':'')))+choices('islandSend',P.notes)+drawer();
   case 'sea':case 'float':case 'withdraw':return sea();
   case 'compose':return '<h2>选一句交给海浪</h2>'+choices('float',P.sendLines)+button('sea','先不寄了');
   case 'reply':return paper('回程','瓶子已经漂回去了',para('下次打开信匣，那位旅人就会读到你的话。'))+button('sea','回到岸上');
   case 'pick':case 'skip':return (bottle?paper('海上来信','一位陌生旅人',para(P.sendLines[bottle.line]))+choices('reply',P.responses[bottle.line])+button('skip','让它漂走，看看别的'):para('这一片海暂时没有别的瓶子，晚些时候再来吧。'))+button('sea','回到岸上');
   case 'friend':{
    const name=P.names[n],text=chat(name,{text:''}).text;
    return paper('海湾居民',name,para(text))+
     (n===18&&P.allowed(s,bag(),'stone')?button('stone','看看身旁的石头'):n===19&&P.allowed(s,bag(),'film')?button('reel','打开脚边的铁盒'):n===15?drawer():'')
   }
  }
 }
 async function handle(value){
  if(busy)return;
  const [cmd,arg]=value.split('-'),n=Number(arg);
  const text=cmd==='seal'?ui.$('postDraft')?.value:'';
  const ops={
   desk:['open'],sound:['sound',{index:n}],stone:['stone'],film:['film'],letter:['letter'],
   seal:['seal',{days:n,text}],archive:['archive'],islandSend:['island',{index:chest.letterIndex(),line:n}],
   float:['float',{line:n}],withdraw:['withdraw',{at:s.out?.at}],pick:['pick'],skip:['pick',{skip:bottle?.receipt}],reply:['reply',{line:n,receipt:bottle?.receipt}],
   box:['read'],island:['read'],sea:['read']
  };
  if(!Object.hasOwn(ops,cmd)){markup=render(cmd,n);ui.open('post');return}
  if(cmd==='desk'&&s.opened)ops.desk=['read'];
  busy=true;markup=para('海风吹过信纸……');ui.open('post');
  try{
   const response=await send(...ops[cmd]);
   if(cmd==='pick'||cmd==='skip')bottle=response.bottle;
   if(cmd==='reply')bottle=null;
   markup=render(cmd,n)
  }catch(e){
   markup=para(esc(e.message||'请稍后再来。'))+(cmd==='seal'?render('write'):drawer())
  }finally{
   busy=false;
   if(ui.page==='post'){
    ui.open('post');
    if(text&&ui.$('postDraft'))ui.$('postDraft').value=text
   }
  }
 }

 // Props are ordinary ray targets, without labels, beacons or proximity triggers.
 function prop(cmd,x,z,y=path.surface(x,z)){
  const a=new T.Group();scene.add(a);a.position.set(x,y,z);a.userData.mail=cmd;register(a,'postmark');return a
 }
 function mesh(root,g,color,x,y,z){
  const v=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.76}));
  root.add(v);v.position.set(x,y,z);return v
 }
 const slip=prop('letter',3.316,12.605,2.874);
 slip.rotation.y=-.29;slip.visible=false;
 mesh(slip,new T.BoxGeometry(.25,.002,.173),0xffefd2,0,0,0);
 for(let i=0;i<4;i++)mesh(slip,new T.BoxGeometry(.101+i*.012,.001,.003),0x8d7556,-.02,.0017,.012+i*.015);
 mesh(slip,new T.CylinderGeometry(.018,.018,.002,12),0xc46949,.081,.002,.051);
 const env=prop('desk',4.105,12.546,2.874),stone=prop('stone',-50,29),tin=prop('reel',35,0);
 env.rotation.y=-.21;
 mesh(env,new T.BoxGeometry(.274,.012,.175),0xffefd0,0,.006,0);
 for(const side of [-1,1])mesh(env,new T.BoxGeometry(.15,.002,.004),0xbba47a,side*.066,.013,-.043).rotation.y=side*.58;
 const seal=mesh(env,new T.CylinderGeometry(.025,.026,.008,16),0xb83d2a,0,.017,0);
 mesh(stone,new T.DodecahedronGeometry(.34,1),0x998c7b,0,.14,0).scale.set(1,.96,.68);
 mesh(stone,new T.CylinderGeometry(.073,.055,.09,12),0xffe5b5,0,.499,0);
 mesh(stone,new T.TorusGeometry(.031,.009,6,12),0xffe5b5,.073,.505,0);
 mesh(stone,new T.CylinderGeometry(.064,.064,.005,12),0x91582f,0,.544,0);
 mesh(tin,new T.CylinderGeometry(.23,.23,.115,24),0x275370,0,.058,0);
 mesh(tin,new T.CylinderGeometry(.24,.24,.028,24),0x75aeba,0,.13,0);
 for(let j=0;j<5;j++)mesh(tin,new T.CylinderGeometry(.045,.045,.008,12),0x203b4e,.139*Math.cos(j*1.257),.145,.139*Math.sin(j*1.257));
 stone.visible=tin.visible=false;
 const stations=[['courier',1.7,4],['diver',-4,-1],['newt',6,-1],['bud',-49,29],['beacon',33,0]];
 const friends=[];
 function tick(t,dt){
  seal.visible=!s.letter;slip.visible=!!(!s.letter&&P.ready(s,bag()));
  stone.visible=!!P.allowed(s,bag(),'stone');tin.visible=!!P.allowed(s,bag(),'film');
  if(!s.opened)return;
  stations.forEach(([kind,x,z],j)=>{
   const distance=Math.hypot(player.x-x,player.z-z);
   if(distance>24){if(friends[j])friends[j].root.visible=false;return}
   if(!friends[j]){
    const a=friends[j]=avatar.createGuest(kind,P.names[15+j]);
    a.root.userData.mail='friend-'+(15+j);register(a.root,'postmark')
   }
   const guest=friends[j];guest.root.visible=true;
   guest.update(x,path.surface(x,z),z,distance<4?Math.atan2(player.x-x,z-player.z):Math.PI*.9,'stand',0,t,dt,{hideName:distance>5})
  })
 }
 const close=a=>Math.hypot(player.x-a.position.x,player.z-a.position.z)<(a.userData.mail.startsWith('friend')?3.8:2.5);
 const scrap=i=>s.opened&&!s.letter?para(scraps[i]+(i===3?'　照片里那块石头就在纪念林两排灯之间。':i===4?'　银幕前的蓝铁盒上也有同样的字。':'')):'';
 return {tick,remember,chat,handle,scrap,close,inspect:a=>handle(a.userData.mail),html:()=>markup}
}
