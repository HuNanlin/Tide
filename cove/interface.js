import {fashion} from './fashion.js';
const icons={
 box:'M3 8L5 4H19L21 8V19H3ZM3 9H21M9 10V13H15V10',
 calendar:'M3 6Q3 4 5 4H19Q21 4 21 6V19Q21 21 19 21H5Q3 21 3 19ZM3 9H21M8 2V6M16 2V6M8 14H10M14 14H16M8 17H10',
 friends:'M11 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M1.5 20c0-8 12-8 12 0M15 5a3.5 3.5 0 0 1 0 7M16 14q6 0 6 6',
 wave:'M5 14l-2-4q0-3 2-2l4 5-3-8q0-2 2-1l4 7-2-8q1-2 2-1l3 8-1-6q1-2 2 0l3 9q2 6-4 8t-10-7 M19 2q3 2 3 5M2 17q1 4 5 5',
 nod:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M9 11v.6M15 11v.6M10 14q2 2 4 0M1.5 7v8l2-2M1.5 15l-1-2M22 7v8l-2-2',
 heart:'M12 21 3.5 12Q-1 6 5 3.5Q9 2 12 6Q15 2 19 3.5Q25 6 20.5 12Z',
 cheer:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
 bow:'M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M6 20l3-10q1-3 4-2l6 3 2 9M9 11l4 7',
 clap:'M5 19l-2-5q0-3 2-2l2 2 3-8q2-2 2 1l-1 5 5-6q2-1 2 1l-4 7 5-4q2 0 1 2l-6 8q-4 4-9-1zM4 5l2 2M9 1v2M15 1l-1 2',
 sunshade:'M2 11Q5 1 15 4Q22 6 22 16L2 11M14 4L15 2M12 14L10 21M4 21H19M8 12Q9 5 14 4Q17 9 16 14',
 camera:'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 person:'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0 M4 21v-1a8 7 0 0 1 16 0v1H4Z',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
 moon:'M20 16A9 9 0 0 1 8 4a9.4 9.4 0 1 0 12 12Z',
 cloud:'M6 18h12a4 4 0 0 0 0-8 6.5 6.5 0 0 0-12.6.7A3.67 3.67 0 0 0 6 18Z',
 rain:'M6 14a3.5 3.5 0 1 1 0-7 6 6 0 0 1 11.5 1A3.5 3.5 0 0 1 18 15M9 14l-1 3m6-3-2 6m5-2-1 3',
 up:'M6 14l6-6 6 6',down:'M6 10l6 6 6-6',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 eye:'M2 12Q12-3 22 12 12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 expand:'M3 9V4h5M16 4h5v5M3 15v5h5m8 0h5v-5',
 pin:'M19.5 10C19.5 15 12 22 12 22S4.5 15 4.5 10a7.5 7.5 0 1 1 15 0 M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4 3c-1 .6-1 1.2-1 2m0 3v.1',
 tea:'M3 10h14v3c0 4-2 6-5 6H8c-3 0-5-2-5-6zM17 11h2a2.6 2.6 0 1 1 0 5h-2M3 21h16M7 7c2-2-2-3 0-5m5 5c2-2-2-3 0-5',
 fish:'M3 21 16 3l3 1-13 17M17 7v9a3 3 0 0 0 6 0v-3l-2 2M7 15a2.7 2.7 0 1 1 4 3',
 draw:'M5 15 17 3c1-1 4 2 3 3L8 18l-5 2z M14 6l3 3M6 15l2 2M11 21q2-2 5-1t6-1',
 lamp:'M6 6h12l2 11H4zM5 18h14M8 21h8M9 6a3 3 0 1 1 6 0M9 9l1 6m4 0 1-6',
 chair:'M2 5l5 10h14M4 20l6-9m2 4 7 5M3 11h7l8-3M6 4l3 5',
 x:'M6 6l12 12M18 6 6 18'
};
export function hud(options,action,solo=false){
 const $=id=>document.getElementById(id);
 const icon=(id,size=19)=>'<svg viewBox="0 0 24 24" width="'+size+'" height="'+size+'"><path d="'+icons[id]+'"/></svg>';
 document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon,i.closest('nav')?22:['up','down'].includes(i.dataset.icon)?14:19));
 const panel=$('panel'),tip=$('tip'),toast=$('toast');
 const names={tea:'茶壶',cup:'茶杯',bench:'坐长凳',chime:'轻摇风铃',book:'翻开随笔',card:'查看明信片',door:'推拉木门',radio:'开关配乐',lamp:'开关灯',window:'开关窗户',bed:'躺下',lounger:'躺下来',seat:'坐在露台',fish:'垂钓',chair:'坐在栈桥',cat:'摸摸猫',bird:'看看海鸟',crab:'观察螃蟹',shell:'拾起贝壳',castle:'堆沙堡',stone:'投一颗石子',incense:'点香',rock:'拾取石子'};
 let toastTimer,first=true,page='',off=false;
 names.resident='和岛民聊聊';names.shop='潮汐小铺';names.feed='喂海鸥';names.cinema='海边观影';names.club='听潮棋牌室';names.tower='登塔或下塔';names.peer='打招呼';names.board='走近看海湾公告';names.fishseat='走到钓位坐下';
 names.sunbed='使用躺椅或沙垫';
 Object.assign(names,{jar:'书桌赞助罐',bottle:'捡起漂流瓶'});
 names.windowseat='坐在窗边';
 const set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
 function dismiss(){if(first){first=false;$('onboard').style.opacity='0'}}
 function note(s,ms=2250){dismiss();clearTimeout(toastTimer);toast.textContent=s;toast.style.opacity='1';toastTimer=setTimeout(()=>toast.style.opacity='0',ms)}
 function hide(v){off=v;$('ui').classList.toggle('gone',v);$('ui').inert=v;$('shade').classList.toggle('gone',v);$('reveal').hidden=!v;if(v)open('')}
 function grid(items,key='',two=false){return '<div class="choices'+(two?' two':'')+'">'+items.map(([k,t])=>'<button class="choice'+(options[key]===k?' on':'')+'" data-action="'+(key?key+'-':'')+k+'">'+t+'</button>').join('')+'</div>'}
 const safe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const signs=[['wave','挥手'],['nod','点头'],['clap','鼓掌'],['heart','比心'],['cheer','加油'],['bow','鞠躬']];
 let lastSecond=-1,replyTimer,replyId='',peopleKey='',contextKey='';
 function incoming(text,id){
  replyId=id;set('received',text);$('reply').hidden=false;
  clearTimeout(replyTimer);replyTimer=setTimeout(()=>$('reply').hidden=true,7500);
 }
 function social(data){
  const {people,selected,online}=data;
  peopleKey=JSON.stringify([online,selected,...people.map(p=>p.id+p.name+p.kind)]);
  const label=people.find(p=>p.id===selected)?.name;
  return '<h2>打个招呼</h2><p class="recipient">'+(label?'向 '+safe(label):selected?'对方已离开，请重选':online?'向所有人':'单人练习')+'</p>'+
   '<div class="signals">'+signs.map(([k,text])=>'<button class="choice" data-action="'+k+'">'+icon(k,25)+text+'</button>').join('')+'</div>'+
   (people.length?'<h3>伙伴</h3><div class="people">'+[['','所有人'],...people.map(p=>[p.id,p.name,p.kind])].map(([id,name,kind])=>
    '<button data-peer="'+safe(id)+'" aria-pressed="'+(selected===id)+'">'+(kind?'<i class="portrait '+safe(kind)+'"></i>':icon('friends',24))+safe(name)+'</button>').join('')+'</div>':
     '<p>'+(online?'等待伙伴加入':'联机请用 start.bat')+'</p>');
 }
 function agenda(data){
  const {now,current,next,upcoming,time,remaining}=data;
  const headline=(current?'正在进行 · '+current.title+'　'+current.place:'下一场 · '+next.title);
  const rows=upcoming.map(e=>'<div><time>'+((now+28800000)/86400000%1+(e.start-now)/86400000>=1?'明日 ':'')+time(e.start)+'</time><b>'+e.title+'</b><small>'+e.place+'</small></div>').join('');
  return '<h2>海湾公告</h2><div class="showtime"><b>'+headline+'</b><div><small>距'+(current?'下一场「'+next.title+'」':'开场')+'</small><time id="eta">'+remaining(next.start-now)+'</time></div></div>'+
   '<button class="choice" data-action="nightWalk">海湾莲灯会　20:00–21:00 ›</button><p>每天晚上，岛民们在海边聚集。和他们聊聊，或点水面放一盏莲灯。</p>'+
   '<button class="choice" data-action="cinema">海边影院　免费入场 ›</button><p>《工位动一动》晴川原声版，8 期连映，每期 90 秒。入座或点银幕可放大观看。每天 19:00 从第 1 期开始，12 分钟一轮。</p>'+
   '<h3>场次 · 北京时间</h3><div class="lineup">'+rows+'</div>'+
   grid([['watchshow','直达现场'],['board','走到公告牌']],'',true);
 }
 function announce(events,now,program){
  const second=Math.floor(now/1000);if(second===lastSecond)return;lastSecond=second;
  const {current,next}=events,diff=next.start-now,left=program.remaining(diff);
  if(page==='climate')set('weatherNow',action('conditions'));
  if(page==='schedule'){
   const key=(current?.id||'')+next.id+Math.floor((now+28800000)/86400000);
   if(panel.dataset.slot!==key){panel.dataset.slot=key;$('content').innerHTML=agenda(action('scheduleData'))}
   if($('eta'))set('eta',left);
  }
  if(page==='social'){
   const data=action('peers');
   if(peopleKey!==JSON.stringify([data.online,data.selected,...data.people.map(p=>p.id+p.name+p.kind)]))$('content').innerHTML=social(data);
  }
 }
 function context(data){
  const {keys,items,menu}=data,key=JSON.stringify([keys,items,menu]);
  if(contextKey===key)return;
  contextKey=key;
  for(const name of ['fish','draw','lantern','sunbathe'])$('nav_'+name).hidden=!keys.includes(name);
  const box=$('nearby');
  box.hidden=!items.length;
  box.innerHTML=items.map(([id,label,disabled],i)=>'<button '+(disabled?'disabled':'data-action="'+id+'"')+' title="'+safe(label)+'">'+(i===items.findIndex(item=>!item[2])?'<kbd>E</kbd>':'')+safe(label)+'</button>').join('');
  if(items.length)dismiss();
  if(page==='activity')$('content').innerHTML=activity();
 }
 function activity(){
  const nearby=action('localMenu').filter(([id])=>!['shop','cinema','openGrove'].includes(id));
  return '<h2>更多玩法</h2>'+grid([['openGrove','共享纪念林'],['shop','潮汐小铺'],['cinema','海边影院'],['songs','海湾曲单'] ],'',true)+'<h3>就在身边</h3>'+(nearby.length?grid(nearby,'',true):'<p>靠近物品后可以互动。</p>')+
    '<h3>漫游</h3>'+grid([['wander','沿岸散步'],['quiet','静驻'],...action('features').filter(([id])=>id!=='ext:schedule')],'',true);
 }
 function open(p){
  dismiss();page=p;panel.hidden=!p;if(!p)return;
  panel.dataset.page=p;
  let html='';
  if(p==='social'){html=social(action('peers'));$('reply').hidden=true}
  if(p==='schedule'){panel.dataset.slot='';html=agenda(action('scheduleData'))}
  if(p==='songs'){
   const {titles,current,on}=action('playlist');
   html='<small>钢琴与小提琴 · 古典选段</small><h2>海湾曲单</h2><p>'+(on?'播放中 · '+safe(current):'配乐已关闭，选曲即可播放')+'</p><button class="choice" data-action="skipMusic">下一曲　›</button>'+
    titles.map((title,i)=>'<button class="choice" aria-pressed="'+(on&&title===current)+'" data-action="track'+i+'"><b>'+(on&&title===current?'♫':String(i+1).padStart(2,'0'))+'</b>'+safe(title)+'</button>').join('')
  }
  if(p==='puzzle')html=action('puzzleHtml');

  if(p==='groveBook')html=action('groveHtml');
  if(p==='profile'){
   const identity=key=>'<button class="identity" data-action="kind-'+key+'" aria-pressed="'+(options.kind===key)+'"><i class="portrait '+key+'"></i>'+fashion.names[key]+'</button>';
   const rest=fashion.kinds.filter(k=>!fashion.trio.includes(k));
   html='<h2>海边的我</h2><div class="profiles islanders">'+fashion.trio.map(identity).join('')+'</div>'+
    (fashion.trio.includes(options.kind)?'<button class="choice bookLink trioMeet" data-action="isleMeet">去海边看全身　›</button>':'')+
    '<div class="profiles">'+[...rest.slice(-5),...rest.slice(0,-5)].map(identity).join('')+'</div>'+
    (options.accountID?'<button class="accountLink" data-action="passport">我的账号 · '+options.accountID+'<small>改昵称、绑定邮箱、树苗和战绩　›</small></button>':'<h3><label for="nickname">头顶昵称</label></h3><div class="editName"><input id="nickname" autocomplete="off" maxlength="10" placeholder="取一个名字"><button class="choice" data-action="rename">保存</button></div>'+
    '<p>昵称公开，请勿填写个人信息。</p>')+
    (action('closetHtml')||'')+grid([['first','第一人称'],['third','第三人称']],'perspective',true)+'<button data-gift="book" class="choice bookLink">海湾纪念册　›</button>';
  }
  if(p==='activity')html=activity();
  if(p==='places')html='<h2>去哪里</h2><h3>步行</h3>'+grid([['tower',action('atTop')?'走下灯塔':'登上灯塔'],['garden','郁金香田'],['grove','林间野餐地'],['forest','山顶纪念林'],['villa','棋牌别墅'],['board','公告牌'],['toDeck','露台茶桌'],['toPier','海上钓台']],'',true)+
   '<h3>直达</h3>'+grid([['openGrove','共享纪念林'],['windowseat','窗前书桌'],['home','露台'],['room','木屋'],['hall','棋牌大厅'],['pier','海上钓台'],['beachclub','伞滩'],['cinema','海边影院'],['shop','潮汐小铺'],['feed','喂海鸥'],['surf','浅湾'],['pool','潮池'],['meadow','野菊坡'],...action('scenes')]);
  if(p==='views'){
   const saved=action('hasview');
   html='<h2>取景</h2>'+grid([['snap','下载明信片'],['bookmark',saved?'更新机位':'收藏机位'],['quiet','静驻欣赏'],['journal','海边小记']],'',true)+
    (saved?grid([['recall','回到收藏'],['forget','取消收藏']],'',true):'')+
    (action('byFrame')?grid([['mount','挂进相框'],...(action('hasphoto')?[['unmount','还原挂画']]:[])],'',true):'');
  }
  if(p==='climate')html='<h2>海湾天气</h2><div class="weatherNow"><strong id="weatherNow">'+action('conditions')+'</strong><time>北京时间</time></div><p>天气和潮位随北京时间变化，全湾同步。</p>';
  if(p==='guide')html='<h2>设置</h2><h3>画质</h3>'+grid([['auto','自动'],['high','精细'],['low','省电']],'quality')+'<h3>镜头</h3>'+grid([['normal','自然'],['still','减晃']],'motion',true)+
   '<h3>海浪与配乐音量</h3><p>右上角浪形按钮控制海浪，音符控制配乐。靠近影院后，电影伴奏渐强。</p>'+grid([['soft','轻'],['normal','适中'],['full','清晰']],'volume')+
   '<details><summary>操作与快捷键</summary><p>点地行走，拖动环顾，滚轮或双指缩放。<br>写沙时右键或双指转向。</p><p>WASD 行走　空格 跳跃　Q / R 左右转　X 起坐　M 地图　Esc 关闭地图或退出<br>点击地图地标自动走过去，关掉地图也会继续走。<br>I 小仓库　E 附近互动　V 视角　C 角色　G 招呼　B 公告<br>F 全屏　H 隐藏　P 取景　Z 静驻</p></details>';
  if(p==='book')html='<h2>潮汐随笔</h2><p>潮水退了。风吹过花田，灯塔下的小路露了出来。</p>'+grid([['tower','去灯塔'],['journal','小记']],'',true)+'<button class="choice postal" data-post="desk">夹页里的信封</button>';
  if(p==='card')html='<h2>海湾明信片</h2>'+grid([['snap','保存当前风景']]);
  if(p==='journal')html='<h2>海边小记</h2>'+action('notes')+grid([['kept','海湾纪念册']],'',true)+'<button class="choice postal" data-post="box">窗边信匣</button>';
  if(p==='club')html=action('clubHtml');
  if(p==='resident'){
   const d=action('residentData');
   html='<small>海湾居民</small><h2>'+safe(d.name)+'</h2><p>'+safe(d.text)+'</p>'+(d.action?'<button class="choice" data-action="acceptVisit">'+safe(d.label)+'　›</button>':'')

  }
  if(p==='post')html=action('postHtml');
  if(p==='shop')html=action('shopHtml');
  if(p==='chest')html=action('chestHtml');
  if(p==='patron')html=action('patronHtml');
  $('content').innerHTML=html;panel.scrollTop=0;
  if(p==='profile'&&$('nickname'))$('nickname').value=options.nickname;
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;dismiss();
  if(b.dataset.post!==undefined)return action('postCmd',b.dataset.post);
  if(b.dataset.pack!==undefined)return action('chestCmd',b.dataset.pack);
  if(b.dataset.club!==undefined)return action('clubCmd',b.dataset.club);
  if(b.id==='returnClub')return action('club');
  if(b.dataset.gift!==undefined)return action('patronCmd',b.dataset.gift);
  if(b.dataset.peer!==undefined)return action('peer',b.dataset.peer);
  if(b.id==='reply'){$('reply').hidden=true;return action('peer',replyId)}
  if(b.dataset.panel)return open(page===b.dataset.panel?'':b.dataset.panel);
  const a=b.dataset.action||b.id;
  if(a==='close')return page==='club'?action('clubCmd','close'):open('');
  if(a==='reveal'){action('wake');return hide(false)}
  if(a==='hide')return hide(true);
  if(a==='journal')return open('journal');
  if(a==='rename'){action('rename',$('nickname')?.value);return open('')}
  if(a.startsWith('kind-')){
   const pending=$('nickname')?.value;
   options.kind=a.slice(5);action(a);open(page);
   if(pending!==undefined&&$('nickname'))$('nickname').value=pending;
   return;
  }
  if(/^(time|tide|weather)-/.test(a))return;
  if(a.includes('-')){const [key,value]=a.split('-');options[key]=value;action(a);return open(page)}
  open('');action(a);
 });
 setTimeout(dismiss,9500);
 return {$,note,announce,context,incoming,open,dismiss,hide,get page(){return page},get off(){return off},
  presence(count,id){
   $('face').className='portrait '+options.kind;
   set('myName',options.nickname);
   set('online',count?count+' 人 · '+(options.accountID||id).slice(-4).toUpperCase():(solo||location.protocol==='file:')?'单人漫步':'本地漫步');
   $('profile').title='形象与昵称  C'+(count?' · '+count+' 人在线':' · 单人');
  },
  perspective(v){
   const third=v==='third',btn=$('perspective'),next=third?'第一人称':'第三人称';
   set('pov',third?'第三人称':'第一人称');btn.title='切换到'+next+'  V';
   btn.setAttribute('aria-label','切换到'+next);btn.setAttribute('aria-pressed',String(third));
  },
  ready(){ $('load').style.opacity=0;$('load').style.pointerEvents='none';setTimeout(()=>$('load').hidden=true,950) },
  sound(waves,music){
   for(const [id,label,on] of [['sound','海浪',waves],['music','配乐',music]]){
    const el=$(id);el.setAttribute('aria-pressed',String(on));el.title=(on?'关闭':'开启')+label;el.setAttribute('aria-label',el.title)
   }
  },
  hover(k,x,y,title){const s=title||names[k];tip.style.opacity=s&&!page?'1':'0';if(s){set('tip',s);tip.style.left=Math.min(innerWidth-125,x+15)+'px';tip.style.top=Math.max(12,y-42)+'px'}},
  view(time,area,weather,iconKey,mode,caption,rest,desk){
   $('exitdesk').hidden=!desk||!!caption;
   $('nav_fish').title=mode==='fish'?'提竿收线':'在水边或钓位抛竿';
   set('navFishText',mode==='fish'?'收竿':'钓鱼');
   if(desk||caption)dismiss();
   $('finish').title=mode==='fish'?'提竿收线':'停止当前动作';
set('clock',time);set('clockType','北京时间');set('where',area);set('weatherLabel',weather);set('restText',rest);
   const current=$('weather').firstElementChild;if(current.dataset.icon!==iconKey){current.innerHTML=icon(iconKey);current.dataset.icon=iconKey}
   $('modes').hidden=!caption;set('modeTitle',caption);set('finish',mode==='fish'?'收竿':mode==='observe'?'离开':'结束');
   document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',mode===b.dataset.action));
  }};
}
