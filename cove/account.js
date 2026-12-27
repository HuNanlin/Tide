// In the multiplayer build only the game server talks to Supabase.
export async function playerAccess(ready){
 let player,local=false,emailEnabled=false,api,chain=Promise.resolve(),locked=false;
 const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
 const box=document.createElement('dialog');box.id='passport';
 document.body.append(box);
 const id=k=>box.querySelector('#'+k);
 const format=t=>new Date(new Date(t).getTime()+28800000).toISOString().slice(0,10);
 const field=(title,key,attrs='')=>'<label>'+title+'<input required name="'+key+'" '+attrs+'></label>';
 const button=(label,op,style='')=>'<button type="button" data-user="'+op+'" class="'+style+'">'+label+'</button>';
 const submit=label=>'<button type="submit" class="go">'+label+'</button>';
 function display(title,html,op='',close=false){
  box.innerHTML='<div class="tideBanner"><small>等 潮　 /　 T I D E</small><h1>'+title+'</h1>'+(close?button('关闭','close','dismiss'):'')+'</div><form data-op="'+op+'">'+html+'<output role="status"></output></form>';
  if(!box.open)box.showModal();
  box.scrollTop=0
 }
 function message(msg){const out=box.querySelector('output');if(out)out.textContent=msg}
 const expired=()=>{
  if(locked)return;locked=true;
  display('登录已结束','<p>账号已在其他页面打开，或本次登录已到期。重新进入会从服务器读取最新存档。</p>'+button('重新进入','reload','go'))
 };
 async function call(op,payload={}){
  let r,data;
  try{
   r=await fetch('/api/v1/account',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-Tide':'1'},
    body:JSON.stringify({...payload,op,id:player?.id}),signal:AbortSignal.timeout(20000)});
   data=await r.json()
  }catch{throw Error('连接中断，操作尚未确认，请刷新核对')}
  if(!r.ok){
   if(r.status===401&&player)expired();
   throw Error(data.error||'连接暂不可用')
  }
  if(op==='session'&&player&&!data.player){expired();throw Error('请重新登录')}
  if(player&&data.offline)throw Error('服务器未连接云存档');
  if(data.player){
   if(player&&data.player.id!==player.id){expired();throw Error('登录已变更')}
   if(player&&data.player.mahjong.rounds<player.mahjong.rounds)data.player.mahjong=player.mahjong;
   player=data.player
  }
  return data
 }
 function request(op,payload){
  const next=chain.then(()=>{if(locked)throw Error('请重新登录');return call(op,payload)});
  chain=next.catch(()=>{});return next
 }
 function gate(newUser){
  const pwd=field('密码','password','type="password" minlength="8" maxlength="128" autocomplete="'+(newUser?'new':'current')+'-password" placeholder="至少 8 位"');
  display(newUser?'给自己取个名字':'欢迎回到海湾',
   '<div class="userTabs">'+button('新玩家','new',newUser?'selected':'')+button('已有账号','login',newUser?'':'selected')+'</div>'+
   (newUser?field('全服唯一昵称','nickname','maxlength="10" autocomplete="nickname" placeholder="1 至 10 个字，以后可以更改"'):
    field('玩家 ID 或已绑定邮箱','login','autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="TIDE-… 或邮箱"'))+
    pwd+(newUser?field('确认密码','repeat','type="password" autocomplete="new-password"'):'')+
    '<p>'+(newUser?'注册后会获得永久 ID。邮箱可稍后在个人资料中绑定。':'请使用注册时的密码。新设备登录会结束上一台设备的会话。')+'</p>'+
    submit(newUser?'领取我的 ID':'登录海湾')+
    (local?'<p>本机测试服务 · 存档保存在这台服务器</p>':''),newUser?'register':'login')
 }
 function card(){
  const m=player.mahjong;
  const trees=player.bag.trees.map((v,i)=>'<div class="sapling"><div><b>第 '+v.number+' 棵 · '+esc(v.name)+'</b><small>'+format(v.at)+' 认领</small></div>'+button('改树名','tree'+i)+'</div>').join('');
  display('我的海湾通行证',
   '<div class="playerID"><b>'+esc(player.nickname)+'</b><code>'+player.id+'</code><small>'+format(player.registered)+' 加入</small></div>'+
   '<div class="accountPair">'+button('修改昵称','rename')+button('复制 ID','copy')+'</div>'+
   '<p>'+(player.email?'已绑定 '+esc(player.email):emailEnabled?'可选绑定邮箱，以后也能用邮箱和原密码登录。':'尚未开放邮箱验证，请保存好 ID 和密码。')+'</p>'+
   (!player.email&&emailEnabled?button('绑定邮箱','bind'):'')+
   '<h2>海湾足迹</h2><div class="userCounts">'+[['潮币',player.bag.coins],['钓获',player.fish],['喂海鸥',player.bag.fed],['麻将局数',m.rounds],['胡牌局数',m.hu],['麻将净分',m.points]].map(([k,v])=>'<div><strong>'+v+'</strong><small>'+k+'</small></div>').join('')+'</div>'+
   (m.recent.length?'<details><summary>近期麻将战绩</summary>'+m.recent.map(a=>'<p>'+format(a.at)+'　'+(a.hu?'已胡':'未胡')+'　'+(a.points>0?'+':'')+a.points+' 分</p>').join('')+'</details>':'')+
   '<h2>我的树苗</h2>'+(trees||'<p>可在潮汐小铺购买认领码，去仓库种下第一棵小树。</p>')+
   '<p>'+(local?'本机测试存档':'云端存档 · 日期按北京时间显示')+'</p>'+button('退出账号','leave','secondary'),'',true)
 }
 function editName(i){
  const tree=i!==undefined;
  display(tree?'给小树取名':'修改昵称',field(tree?'树木名称':'全服唯一昵称','newName','maxlength="10" value="'+esc(tree?player.bag.trees[i].name:player.nickname)+'"')+
    '<p>'+(tree?'编号与认领日期保持不变。':'更改昵称后，原昵称可以被其他人使用。玩家 ID 保持不变。')+'</p>'+submit('保存')+button('返回','card'),tree?'tree'+i:'rename',true)
 }
 function bind(email){
  display('绑定邮箱',field('电子邮箱','email','type="email" autocomplete="email" value="'+esc(email)+'" '+(email?'readonly':''))+
   (email?field('邮件验证码','code','inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}"')+'<p>验证码在 10 分钟内有效，请检查垃圾邮件。</p>':'<p>验证后，可用邮箱和同一密码登录。</p>')+
   submit(email?'确认绑定':'发送验证码')+button(email?'换邮箱或重发':'返回',email?'bind':'card'),email?'verify':'send',true)
 }
 function enter(){
  box.close();api={get player(){return player},local,request,expired,card,editName,stats(value){player.mahjong=value}};
  ready(api)
 }
 box.addEventListener('cancel',e=>{if(!api||locked||busy)e.preventDefault()});
 for(const k of ['keydown','keyup','pointerdown','pointermove','pointerup','wheel'])box.addEventListener(k,e=>e.stopPropagation());
 box.addEventListener('click',async e=>{
  e.stopPropagation();const op=e.target.closest('button')?.dataset.user;
  if(!op||busy)return;
  if(op==='reload')location.reload();
  if(op==='close')box.close();
  if(op==='new'||op==='login')gate(op==='new');
  if(op==='card')card();
  if(op==='bind')bind('');
  if(op==='rename')editName();
  if(op.startsWith('tree'))editName(+op.slice(4));
  if(op==='copy'){
   try{await navigator.clipboard.writeText(player.id);message('已复制玩家 ID')}catch{message('请长按或选中 ID 复制')}
  }
  if(op==='enter')enter();
  if(op==='leave')display('退出当前账号','<p>请记好 '+player.id+' 和密码，下次可在任何设备登录。</p>'+submit('确认退出')+button('取消','card'),'logout',true)
 });
 let busy=false;
 box.addEventListener('submit',async e=>{
  e.preventDefault();e.stopPropagation();if(busy)return;
  const f=e.target,op=f.dataset.op,data=Object.fromEntries(new FormData(f));
  if(!op)return;
  busy=true;f.querySelector('[type=submit]').disabled=true;message('正在处理…');
  try{
   if(op==='register'){
    if(data.password!==data.repeat)throw Error('两次输入的密码不一致');
    await request(op,{nickname:data.nickname,password:data.password});
    display('请保存玩家 ID','<div class="playerID"><b>'+esc(player.nickname)+'</b><code>'+player.id+'</code></div><p>换设备后用 ID 和密码登录。请妥善保存，昵称无法用来登录。</p>'+button('复制 ID','copy')+button('进入海湾','enter','go'))
   }else if(op==='login'){await request(op,data);enter()}
   else if(op==='logout'){await request(op);location.reload()}
   else if(op==='send'){await request(op,data);bind(data.email)}
   else if(op==='verify'){await request(op,data);card();message('邮箱已验证')}
   else if(op==='rename'){await request('nickname',{nickname:data.newName});api.onName?.(player.nickname);card();message('昵称已保存')}
   else if(op.startsWith('tree')){
    await request('inventory',{cmd:'tree',arg:+op.slice(4),rev:player.bag.rev,name:data.newName});
    api.onTrees?.();card();message('树名已保存')
   }
  }catch(err){if(!locked)message(err.message)}
  finally{busy=false;f.querySelector('[type=submit]').disabled=false}
 });
 try{
  const s=await call('session');
  if(!s.player&&typeof s.local!=='boolean')throw Error('请检查多人版账号配置');
  local=s.local;emailEnabled=s.emailEnabled;
  if(player)enter();else gate(true)
 }catch(e){
  display('暂时无法读取存档','<p>'+esc(e.message)+'</p>'+button('重新连接','reload','go'))
 }
}
