// The single-file edition is a labelled, separate sandbox. On the network
// every entitlement and every shared change comes from the room server.
export function patronCabinet({solo=false,ui,relics,options,read,write,walk,capture,atRest,chest}){
 const offline=solo||location.protocol==='file:',secure=location.protocol==='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const key='tide.support.session',demoKey='tide.keepsake.preview.1';
 const choices=['雪山木屋','草原星夜','雨巷书房'],colors=['珊瑚','杏黄','月白','樱粉'];
 const ids=['shell','card','flower','tree','vote'],labels=['潮纹纪念贝','限定海湾明信片','认领郁金香','种下署名树','下一站投票'];
 const sites={jar:'书桌玻璃罐',bottle:'浅湾漂流瓶',tulips:'花田认领牌',trees:'山顶纪念林'};
 const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const num=n=>String(n+1).padStart(2,'0'),slot=n=>Number.isInteger(n)&&n>=0&&n<12;
 const nameOK=s=>typeof s==='string'&&/^[\p{L}\p{N}·_-]{1,8}$/u.test(s)&&/[\p{L}\p{N}]/u.test(s);
 const empty=()=>({flowers:[],trees:[],votes:[0,0,0],version:-1});
 const preview=()=>({shell:false,card:false,flower:null,tree:null,vote:null,serial:'PREVIEW'});
 let room=empty(),me=null,code='',url='',page='book',notice='',busy=false,unavailable=false,selection=null,typed='',memoryOnly=false;
 let changeId=0,refreshAgain=false,myVersion=-1,wanted=-1,checking=false;
 const active=()=>ui.page==='patron';
 const refresh=()=>{if(active())ui.open('patron')};
 const has=k=>me&&me[k]!==null&&me[k]!==false;
 const btn=(cmd,title,cls='',disabled=false)=>'<button type="button" class="patBtn '+cls+'" data-gift="'+cmd+'"'+(disabled||busy?' disabled':'')+'>'+title+'</button>';
 const line=t=>'<p class="patCopy">'+t+'</p>';
 function show(next,msg=''){
  notice=msg;page=next;changeId++;ui.open('patron');
 }
 function session(value){
  code=value;
  try{if(value)sessionStorage.setItem(key,value);else sessionStorage.removeItem(key)}
  catch{if(value)memoryOnly=true}
 }
 function merge(data){
  if(!data||!Number.isSafeInteger(data.version)||!Array.isArray(data.flowers)||!Array.isArray(data.trees)||!Array.isArray(data.votes)||data.votes.length!==3)return false;
  if(data.version<=room.version)return true;
  const good=row=>row&&slot(row.slot)&&nameOK(row.name);
  room={flowers:data.flowers.filter(good),trees:data.trees.filter(good),votes:data.votes.map(n=>Number.isSafeInteger(n)&&n>=0?n:0),version:data.version};
  relics.apply(room);return true;
 }
 function readSample(){
  const stored=read(demoKey,null);
  if(!stored||!stored.me)return;
  me=preview();
  me.shell=stored.me.shell===true;me.card=stored.me.card===true;
  for(const k of ['tree','flower']){
   const row=stored[k+'s']?.[0];
   if(row&&slot(row.slot)&&nameOK(row.name)){
    room[k+'s']=[{slot:row.slot,name:row.name}];me[k]=row.slot;
   }
  }
  if([0,1,2].includes(stored.me.vote)){me.vote=stored.me.vote;room.votes[me.vote]=1}
  relics.apply(room);
 }
 function saveSample(){
  memoryOnly=!write(demoKey,me?{...room,me}:null);
  relics.apply(room);
 }
 function simulate(body){
  const {action:k,slot:i,name}=body;
  if(k==='shell'||k==='card')me[k]=true;
  else if(k==='vote'){
   me.vote=i;room.votes=choices.map((_,j)=>Number(i===j));
  }else{
   if(me[k]!==null)return;
   me[k]=i;room[k+'s']=[{slot:i,name}];
  }
  saveSample();
 }
 const messages={invalid_code:'领取码无效或已停用。',taken:'这里已有主人，请重新选位。',claimed:'你已经认领过了。',invalid_name:'限 1–8 字，至少一个文字或数字，可加 · _ -',invalid_slot:'请重新选位。',rate_limited:'操作太快，请稍后再试。',busy:'正在保存，请稍后重试。',unavailable:'暂时连不上纪念册，稍后可重试。'};
 async function request(body,token=code,passive=false){
  const headers={};
  if(token){
   if(!secure||!/^tide_[\w-]{32}$/.test(token))throw Error('invalid_code');
   headers.Authorization='Bearer '+token;
  }
  if(body)headers['Content-Type']='application/json';
  const result=await fetch('/api/v1/support',{method:body?'POST':'GET',headers,
   ...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
   signal:globalThis.AbortSignal?.timeout?.(8500)});
  const data=await result.json();
  if(passive&&(token!==code||busy||data.version<myVersion))return;
  if(!result.ok)throw Error(data?.error||'unavailable');
  if(!merge(data))throw Error('unavailable');
  url=typeof data.url==='string'&&/^https:\/\/afdian\.com\/a\/[A-Za-z0-9_-]+\/?$/.test(data.url)?data.url:'';
  if(token&&(!data.me||!/^[A-F0-9]{8}$/.test(data.me.serial)))throw Error('invalid_code');
  me=token?data.me:null;myVersion=data.version;unavailable=false;
 }
 function fail(e){
  const id=e.message;
  if(id==='invalid_code'){session('');me=null}
  if(!Object.hasOwn(messages,id)||id==='unavailable'){unavailable=true;url=''}
  notice=Object.hasOwn(messages,id)?messages[id]:messages.unavailable;
 }
 async function sync(){
  if(offline)return;
  if(busy){refreshAgain=true;return}
  busy=true;
  try{await request();if(unavailable===false&&notice===messages.unavailable)notice=''}
  catch(e){
   fail(e);
   if(e.message==='invalid_code'){
    try{await request()}catch(err){fail(err)}
    if(active())page='book';
   }
  }finally{finish()}
 }
 function finish(){
  busy=false;
  if(refreshAgain){refreshAgain=false;sync();return}
  if(active()){
   if(page==='code'||page==='flower'||page==='tree'){
    const value=ui.$('patName')?.value;
    if(value!=null)typed=value;
    if(page==='code'&&ui.$('patCode')?.value)return;
   }
   refresh();
   checkOtherDevice();
  }
 }
 // Re-fetch only our own private flags. Do not replace a focused text field
 // in response to another player's vote, or let an old response log us in.
 function checkOtherDevice(){
  if(offline||!code||busy||checking||!active()||wanted<=myVersion)return;
  checking=true;
  setTimeout(async()=>{
   const current=code;
   if(!current||busy||!active()){checking=false;return}
   const seen=wanted,before=JSON.stringify(me);
   try{
    await request(null,current,true);
    if(current===code&&!busy&&active()&&before!==JSON.stringify(me)){
     if((page==='tree'||page==='flower')&&has(page)){selection=null;typed='';notice='已在另一设备挂牌。'}
     if(document.activeElement?.id!=='patName'||has(page))refresh();
    }
   }catch(e){
    if(current===code&&!busy){
     fail(e);
     if(!code){page='book';selection=null;typed=''}
     refresh();
    }
   }finally{
    checking=false;
    if(wanted>seen)checkOtherDevice();
   }
  },32);
 }
 function receive(data){
  if(offline)return;
  if(!data){sync();return}
  if(!Number.isSafeInteger(data.version))return;
  wanted=Math.max(wanted,data.version);
  checkOtherDevice();
  if(data.version<=room.version||!merge(data))return;
  if(page==='flower'||page==='tree'){
   const conflict=room[page+'s'].some(r=>r.slot===selection);
   if(!busy&&conflict){
    typed=ui.$('patName')?.value||typed;selection=null;notice=messages.taken;refresh()
   }else if(!busy&&active()&&document.activeElement!==ui.$('patName')){
    typed=ui.$('patName')?.value||typed;refresh()
   }
  }else if(!busy&&page!=='code')refresh();
 }
 function open(tag,i){
  if(!Object.hasOwn(sites,tag)||!relics.near(tag)||!atRest())return;
  const dest={jar:'jar',bottle:'letter',tulips:'flower',trees:'tree'}[tag];
  if(tag==='trees'||tag==='tulips'){
   const taken=room[dest+'s'].find(row=>row.slot===i);
   selection=me&&!has(dest)&&slot(i)&&!taken?i:null;typed='';
   show(dest,taken?num(i)+' 号 · '+taken.name:'');
  }
  else {if(tag==='bottle')chest.openLetter();show(dest)}
  if(!offline&&!busy){sync();refresh()}
 }
 function choose(k){
  selection=null;typed='';show(k);
 }
 function go(tag,i){
  const p=slot(i)?relics.spotFor(tag,i):relics.spots[tag];
  if(!p||!atRest()){notice='先结束当前动作，再动身。';refresh();return}
  ui.open('');walk(p,sites[tag]);
 }
 async function submit(body,token=code){
  if(busy)return;
  const stamp=changeId;
  busy=true;notice='';refresh();
  try{
   if(offline)simulate(body);
   else {await request(body,token);if(!body)session(token)}
   if(stamp!==changeId||!active())return;
   if(!body){page='book';notice='纪念册已打开。'}
   else if(body.action==='card'){
    capture({serial:me.serial,sample:offline});
    notice=offline?'已制作体验样张。':'已制作明信片，可换个景色再印。';
   }else if(body.action==='vote')notice=offline?'体验票已记录，仅本机可见。':'选票已保存，可以改选。';
   else if(body.action==='shell')notice='已收入纪念册。';
   else {notice=body.action==='flower'?'郁金香已挂牌。':'幼树已种下。';selection=null;typed=''}
  }catch(e){
   fail(e);
   if(!me&&page!=='code')page='book';
   if(e.message==='taken'||e.message==='claimed'){selection=null;refreshAgain=true}
  }finally{finish()}
 }
 function handle(cmd){
  if(cmd==='saveLetter'&&page==='letter'&&relics.near('bottle')){chest.keepLetter();return}
  if(cmd==='close'){ui.open('');return}
  if(cmd==='book'){show('book');if(!offline&&!busy){sync();refresh()}return}
  if(busy)return;
  const [key,arg]=cmd.split(':');
  if(key==='walk'&&Object.hasOwn(sites,arg))return go(arg);
  if(key==='retry')return sync();
  if(key==='back')return show('book');
  if(key==='jar'||key==='letter')return show(key);
  if(key==='code'&&!offline&&secure)return show('code');
  if(key==='redeem'&&!offline&&page==='code'&&secure){
   const value=ui.$('patCode').value.trim();
   if(!value){notice='请填写作者发来的领取码。';refresh();return}
   return submit(null,value);
  }
  if(key==='try'&&offline){
   if(!me)me=preview();saveSample();return show('book');
  }
  if(key==='logout'){
   if(offline)return show('clear');
   session('');me=null;return show('book','已退出。可用原码恢复。');
  }
  if(key==='clear'&&offline&&page==='clear'){
   room=empty();me=null;saveSample();return show('book','本机体验已清空。');
  }
  if(ids.includes(key))return choose(key);
  if(!me)return;
  if(key==='claim'&&['shell','card'].includes(page))return submit({action:page});
  if(key==='pick'&&page==='vote'&&[0,1,2].includes(+arg))return submit({action:'vote',slot:+arg});
  if(page!=='flower'&&page!=='tree')return;
  const tag=page==='flower'?'tulips':'trees';
  if(key==='visit')return go(tag,me[page]);
  if(!relics.near(tag)||!atRest()||has(page)){notice='请走到挂牌处。';refresh();return}
  typed=ui.$('patName')?.value.trim()??typed;
  if(key==='plot'&&slot(+arg)&&!room[page+'s'].some(r=>r.slot===+arg)){
   selection=+arg;notice='';refresh();ui.$('patName')?.focus();return
  }
  if(key==='plant'&&slot(selection)){
   typed=(ui.$('patName')?.value.trim()||'').normalize('NFC');
   if(!nameOK(typed)){notice=messages.invalid_name;refresh();return}
   return submit({action:page,slot:selection,name:typed});
  }
 }
 const waves='<svg aria-hidden="true" width="57" height="28" viewBox="0 0 60 28"><circle cx="29" cy="11" r="8"/><path d="M2 18q7-5 14 0t14 0t14 0t14 0M4 24q7-5 14 0t14 0t14 0t12-1"/></svg>';
 const shellArt=()=>{
  let fan='';
  for(let i=-7;i<=7;i++){
   const h=85-24*Math.pow(i/7,2);
   fan+='<path d="M 0 0 Q-8 -27 -8 -'+h+' q8 -13 16 0 Q8 -31 0 0" fill="url(#pearl)" stroke="#a065502f" stroke-width=".8" transform="rotate('+(i*9)+')"/>';
  }
  return '<svg viewBox="0 0 280 136" class="scallop" aria-hidden="true"><defs><linearGradient id="pearl"><stop stop-color="#cc7961"/><stop offset=".48" stop-color="#fff1c8"/><stop offset=".7" stop-color="#ffd4b0"/><stop offset="1" stop-color="#c37e76"/></linearGradient></defs><circle cx="140" cy="66" r="60" fill="#639c9317" stroke="#706b472e" stroke-dasharray="2 4"/><g transform="translate(140 110)"><path fill="#d78472" d="M-31 -14Q-29 13 -15 5L0 1L16 5Q32 8 29 -14Z"/>'+fan+'<path d="M-13 -4 Q0 10 13 -4" stroke="#fce7b7"/></g></svg>';
 };
 function entry(){
  if(me)return btn('book','打开我的纪念册','primary');
  if(offline)return btn('try','体验五份纪念','primary')+line('仅存本机。这里不会付款或占用联机名额。');
  const atSource=page==='jar'&&(relics.near('jar')||relics.near('bottle'))&&atRest();
  let result=!atSource?line('在木屋打开玻璃罐，或到浅湾拾起漂流瓶。'):url?'<a class="patBtn primary" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="'+esc(url)+'">前往爱发电 ↗</a>'+line('自愿支持，所有玩法免费。核实后私信发码。花位和树位各 12 个，领完为止。'):'<div class="patClosed">'+(unavailable?'纪念册暂未连接':busy?'正在连接海湾…':'爱发电尚未开放')+'</div>';
  result+=secure?btn('code','已有领取码','bare'):line('请使用 HTTPS 或本机 localhost 输入领取码。');
  return result;
 }
 function render(k){
  const flower=k==='flower',tag=flower?'tulips':'trees',rows=room[k+'s'];
  const mine=me?.[k],who=rows.find(r=>r.slot===mine);
  let html=line(flower?'沿着西坡向海走，选一株喜欢的花。':'在山顶纪念林种下一棵树，给它取个名字。');
  if(who)return '<div class="plate"><strong>'+num(mine)+' · '+esc(who.name)+'</strong><small>'+(flower?colors[mine%4]+'郁金香':'山顶 · 纪念树')+'</small></div>'+btn('visit','走去看看','primary');
  const close=me&&relics.near(tag)&&atRest();
  html+='<div class="plots">'+Array.from({length:12},(_,i)=>{
   const taken=rows.find(r=>r.slot===i);
   return btn('plot:'+i,'<b>'+num(i)+'</b><small>'+esc(taken?.name||(flower?colors[i%4]:'空地'))+'</small>','plot '+(taken?'taken':selection===i?'picked':''),!close||!!taken);
  }).join('')+'</div>';
  if(rows.length===12)return html+line('这一片已经认领完了。');
  if(!me)return html+line((offline?'开启体验':'验证领取码')+'后可在现场挂牌。')+entry();
  if(!close)return html+btn('visit','步行到'+sites[tag],'primary');
  if(!slot(selection))return html+line('请选择一个空位。');
  return html+'<label class="patField">'+num(selection)+' 号 · '+(flower?'花牌署名':'小树名字')+'<input id="patName" aria-label="挂牌名字" value="'+esc(typed)+'" placeholder="1–8 字，建议用昵称" maxlength="16" autocomplete="off"></label>'+
   line(offline?'仅在本机展示。':'名字将公开展示，确认后不能自行修改。')+
   btn('plant',flower?'确认认领':'确认种下','primary');
 }
 function html(){
  let title='',inner='',back=true;
  if(page==='letter'){
   title='漂流瓶里的一封信';
   inner=chest.letter()+btn('saveLetter','收藏这封信','primary')+
    btn('jar','给海湾添一点暖意','bare')+btn('close','放回海里','bare');back=false;
  }else if(page==='jar'){
   title='木屋的赞助罐';
   inner=line('喜欢这片海，可以请作者喝杯茶。你的支持会用于维护海湾和建造新地图。')+entry()+
    (!me?btn('book','看看五份纪念','bare'):'');back=false;
  }else if(page==='book'){
   title='海湾纪念册';back=false;
   inner='<div class="giftList">'+ids.map((k,i)=>{
    const mark=has(k)?k==='flower'||k==='tree'?num(me[k])+' 号':k==='vote'?'已投票':'已收藏':'';
    return btn(k,'<em>0'+(i+1)+'</em><span>'+labels[i]+'</span><small>'+mark+'</small>›','item');
   }).join('')+'</div>';
   if(!me)inner+=entry();
   else inner+=btn('logout',offline?'清空本机体验':'退出纪念册','bare');
   inner+='<div class="patTrail">'+btn('walk:jar','去书桌')+btn('walk:bottle','找漂流瓶')+'</div>';
  }else if(page==='code'){
   title='打开纪念册';
   inner='<label class="patField">赞助领取码<input type="password" id="patCode" maxlength="64" placeholder="粘贴作者私信中的领取码" autocomplete="off" spellcheck="false"></label>'+
    line('领取码只保留在当前标签页。换设备可凭原码恢复，请妥善保管。')+btn('redeem','验证领取码','primary');
  }else if(page==='clear'){
   title='清空体验记录？';
   inner=line('将移除本机体验的纪念品、挂牌与选票，其他游戏记录保留。')+btn('clear','确认清空','primary');
  }else{
   title=labels[ids.indexOf(page)];
   if(page==='flower'||page==='tree')inner=render(page);
   if(page==='shell')inner='<div class="plate">'+shellArt()+'<strong>月 白 · 潮 纹 贝</strong><small>'+(has(page)?'Nº '+esc(me.serial):'北纬之外 · 海湾珍藏')+'</small></div>'+
    (has(page)?line('这枚贝壳已经收入你的纪念册。'):me?btn('claim','收藏这枚贝壳','primary'):entry());
   if(page==='card')inner='<div class="patPrint"><div>等 潮 <small>COASTAL POST</small></div>'+waves+'</div>'+
    line('把此刻的取景、北京时间和纪念编号印成一张明信片。可以随时换景重印。')+
    (me?btn('claim',offline?'下载体验样张':has(page)?'用当前风景重印':'领取并下载','primary'):entry());
   if(page==='vote'){
    const total=room.votes.reduce((s,n)=>s+n,0);
    inner=line('下一张地图，你想去哪里？每码一票，可随时改选。')+
     '<div class="ballot">'+choices.map((title,i)=>btn('pick:'+i,'<i style="width:'+Math.round(room.votes[i]*100/Math.max(1,total))+'%"></i><span>'+title+(mineVote(i)?' ✓':'')+'</span><small>'+room.votes[i]+' 票</small>',mineVote(i)?'selected':'',!me||mineVote(i))).join('')+'</div>'+(me?'':entry());
   }
  }
  const badge=offline?'本机体验':me?'Nº '+esc(me.serial):'海湾来信';
  return '<div class="tidePaper"><div class="patMark">'+waves+'<span>WAIT FOR THE TIDE<br>'+badge+'</span></div><h2>'+title+'</h2>'+inner+
   '<div class="patStatus" role="status" aria-live="polite">'+esc(busy?'正在连接…':notice)+'</div>'+
   (memoryOnly?line('无法写入存储，记录仅当前页面有效。'):'')+
   (unavailable&&!offline?btn('retry','重新连接','bare'):'')+(back?btn('back','‹  纪念册','bare'):'')+'</div>';
 }
 function mineVote(i){return me?.vote===i}
 if(offline)readSample();
 else {
  if(secure)try{code=sessionStorage.getItem(key)||''}catch{}
  sync();
 }
 // Use the just-rendered WebGL frame so the print needs no remote texture.
 // Keep portrait views uncropped. The mark never contains an access code.
 function postcard(source,{sample,serial},now){
  try{
   const img=document.createElement('canvas');
   const w=img.width=source.width<source.height?1080:1800;
   const border=Math.round(w*.031),dw=w-2*border;
   const dh=Math.round(dw*Math.min(2.25,Math.max(.41,source.height/source.width)));
   const h=img.height=dh+border+Math.round(w*.173);
   const g=img.getContext('2d');
   g.fillStyle='#fff8e7';g.fillRect(0,0,w,h);
   const scale=Math.max(dw/source.width,dh/source.height);
   const sw=dw/scale,sh=dh/scale;
   g.drawImage(source,(source.width-sw)/2,(source.height-sh)/2,sw,sh,border,border,dw,dh);
   g.translate(0,dh+border);g.scale(w/1800,w/1800);
   const stamp=new Date(now+28800000).toISOString(),date=stamp.slice(0,10).replaceAll('-','.'),time=stamp.slice(11,16);
   g.textAlign='left';g.fillStyle='#164944';g.font='bold 66px "SimSun",serif';
   g.fillText('等 潮',62,120);g.font='23px Georgia,serif';g.fillText('WAIT FOR THE TIDE',65,174);
   g.strokeStyle='#bfbea7';g.lineWidth=2;g.beginPath();g.moveTo(380,64);g.lineTo(380,215);g.stroke();
   g.font='38px "SimSun",serif';g.fillText('把这片海，寄给远方的你。',440,121);
   g.font='25px "Microsoft YaHei",sans-serif';g.fillStyle='#627978';
   g.fillText('北京时刻   '+date+'   '+time,444,183);
   g.fillText(sample?'本 机 体 验   /   样 张':'赞 助 限 定   /   Nº '+serial,1110,183);
   g.translate(1606,134);g.rotate(-.16);
   g.strokeStyle=g.fillStyle='#b46349';g.lineWidth=3;
   for(const r of [99,90]){g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke()}
   g.textAlign='center';g.font='bold 21px Georgia, serif';g.fillText('T I D E',0,-45);
   g.font='18px Georgia, serif';g.fillText(sample?'SAMPLE':'COVE   01',0,59);
   g.beginPath();g.arc(0,0,24,Math.PI,0);g.stroke();
   for(let j=0;j<2;j++){
    g.beginPath();g.moveTo(-60,7+j*14);
    for(let x=-60;x<=60;x+=3)g.lineTo(x,7+j*14+Math.sin(x*.104)*4);g.stroke();
   }
   img.toBlob(blob=>{
    if(!blob){ui.note('明信片生成失败，请重试');return}
    const link=document.createElement('a');
    link.download='等潮_'+(sample?'体验样张':'限定海湾_'+serial)+'_'+date+'.jpg';
    link.href=URL.createObjectURL(blob);link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
   },'image/jpeg',.95);
  }catch{ui.note('明信片生成失败，请重试')}
 }
 return {handle,open,html,receive,postcard};
}
