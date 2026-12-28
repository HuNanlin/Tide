'use strict';
// PostgREST is called only by the multiplayer server. No key goes into either web bundle.
const {createHash,randomBytes,scrypt,timingSafeEqual}=require('node:crypto');
const {promisify}=require('node:util');
const hash=text=>createHash('sha256').update(text).digest('hex');
const derive=promisify(scrypt),random=n=>randomBytes(n).toString('hex');
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const collision=()=>fail(409,'昵称或邮箱已被使用，请更换后重试');
const columns=new Set(['player_id','nick_key','email_key']);
function database(env,request=fetch){
 const base=(env.SUPABASE_URL||'').replace(/\/$/,'');
 const secret=env.SUPABASE_SECRET_KEY;
 if(!base&&!secret&&!env.RENDER){
  // Explicit local rehearsal. Never use a temporary file on Render.
  if(!env.TIDE_LOCAL_DB)throw Error('缺少账号数据库配置');
  const {DatabaseSync}=require('node:sqlite'),db=new DatabaseSync(env.TIDE_LOCAL_DB);
  db.exec('CREATE TABLE IF NOT EXISTS tide_players (player_id TEXT PRIMARY KEY,nick_key TEXT UNIQUE,email_key TEXT UNIQUE,rev INTEGER,doc TEXT NOT NULL)');
  return {local:true,close:()=>db.close(),
   async bottles(id){
    return db.prepare("SELECT player_id,json_extract(doc,'$.state.post.out') AS letter FROM tide_players WHERE player_id<>? AND json_extract(doc,'$.state.post.out.key') IS NOT NULL ORDER BY json_extract(doc,'$.state.post.out.at'),player_id LIMIT 200").all(id).map(r=>({player_id:r.player_id,out:JSON.parse(r.letter)}))
   },
   async grove(){
    return db.prepare("SELECT player_id,json_extract(doc,'$.nickname') AS nickname,json_extract(doc,'$.state.bag.trees') AS trees FROM tide_players WHERE json_array_length(doc,'$.state.bag.trees')>0 ORDER BY player_id").all().map(r=>({...r,trees:JSON.parse(r.trees)}))
   },
   async find(field,value){
    if(!columns.has(field))throw Error('field');
    const row=db.prepare('SELECT doc FROM tide_players WHERE '+field+'=?').get(value);
    return row?JSON.parse(row.doc):null
   },
   async put(row,expected){
    const args=[row.nick_key,row.email_key,row.rev,JSON.stringify(row),row.player_id];
    try{
     if(expected==null)return !!db.prepare('INSERT INTO tide_players (nick_key,email_key,rev,doc,player_id) VALUES(?,?,?,?,?)').run(...args).changes;
     return !!db.prepare('UPDATE tide_players SET nick_key=?,email_key=?,rev=?,doc=? WHERE player_id=? AND rev=?').run(...args,expected).changes
    }catch(e){if(/UNIQUE constraint/.test(e.message))collision();throw e}
   }
  }
 }
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base)||!secret?.startsWith('sb_secret_'))throw Error('请先在多人服务配置 SUPABASE_URL 和 SUPABASE_SECRET_KEY');
 const api=async(path,method,body,auth=false)=>{
  const response=await request(base+path,{method,redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{apikey:secret,'Content-Type':'application/json',...(!auth?{Prefer:'return=representation'}:{})},
   body:body?JSON.stringify(body):undefined});
  if(response.status===409&&!auth)collision();
  if(response.status===429)fail(429,'请求过于频繁，请稍后重试');
  if(!response.ok)fail(auth?400:503,auth?'邮箱验证失败，请检查验证码、邮件模板或发信设置':'云存档暂时不可用，请检查项目与数据表');
  return response.json()
 };
 const table='/rest/v1/tide_players';
 return {
  async bottles(id){
   return api(table+'?select=player_id,out:state->post->out&player_id=neq.'+id+'&state->post->out->>key=not.is.null&order=state->post->out->>at.asc,player_id.asc&limit=200','GET')
  },
  async grove(){
   const rows=[];
   for(;;){
    const page=await api(table+'?select=player_id,nickname,trees:state->bag->trees&state->bag->trees->0=not.is.null&order=player_id.asc&limit=200&offset='+rows.length,'GET');
    rows.push(...page);if(page.length<200)return rows
   }
  },
  async find(field,value){
   if(!columns.has(field))throw Error('field');
   const rows=await api(table+'?'+field+'=eq.'+encodeURIComponent(value)+'&limit=1','GET');
   return rows[0]||null
  },
  async put(row,expected){
   const create=expected==null;
   const rows=await api(table+(create?'?select=player_id':'?player_id=eq.'+row.player_id+'&rev=eq.'+expected+'&select=player_id'),create?'POST':'PATCH',row);
   return rows.length===1
  },
  async send(email){await api('/auth/v1/otp','POST',{email,create_user:true},true)},
  async verify(email,token){
   const result=await api('/auth/v1/verify','POST',{email,token,type:'email'},true);
   return result?.user?.email?.toLowerCase()===email&&!!result.user.email_confirmed_at
  }
 }
}
const shells=[[-4.177,-1.037],[10.661,-2.256],[0.979,-3.488],[-3.442,-0.559],[3.705,0.128],[9.354,-1.252],[-9.938,2.912],[-5.341,1.853],[-4.426,-0.923],[-5.648,-3.144],[-10.888,0.022],[5.986,0.349],[-6.335,1.449],[1.55,2.545],[-10.877,2.11],[-4.799,-2.667],[1.863,0.388],[-10.363,-2.256],[0.348,-0.578],[6.397,2.6],[7.355,-1.51],[-0.554,-0.374],[-6.875,0.124],[-9.56,1.306],[5.921,2.655]];
function clean(text){
 const name=typeof text==='string'?text.normalize('NFKC').trim().replace(/ +/g,' '):'';
 if(!/^[\p{L}\p{N} _·-]{1,10}$/u.test(name)||!/[\p{L}\p{N}]/u.test(name))fail(400,'名称限 1 至 10 个字，可使用文字、数字、空格、点号或短横线');
 return name
}
const mail=s=>{
 const v=typeof s==='string'?s.trim().toLowerCase():'';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)||v.length>254)fail(400,'请填写有效邮箱');
 return v
};
function prefs(p,kinds){
 const result={};
 for(const [k,list] of Object.entries({kind:kinds,volume:['soft','normal','full'],perspective:['first','third'],motion:['normal','still'],quality:['auto','high','low']}))
  if(list.includes(p?.[k]))result[k]=p[k];
 return result
}
function bookmark(v){
 if(v===null)return null;
 const a=v?.pose;
 if(!Array.isArray(a)||a.length!==6||!a.slice(0,5).every(Number.isFinite)||a[0]<-74||a[0]>61||a[1]<-19.1||a[1]>47||a[2]<.4||a[2]>2.5||!['sit','stand','chair','bed','seat','lounger'].includes(a[5])||!['first','third'].includes(v.perspective)||!Number.isFinite(v.zoom))fail(400,'机位数据无效');
 return {pose:a,perspective:v.perspective,zoom:Math.min(30,Math.max(-6,v.zoom))}
}
const welcomeAmount=1000;
function welcome(row,now){
 const s=row.state;
 if(s.welcomeAt!=null)return false;
 s.welcomeAt=now;s.bag.coins+=welcomeAmount;s.bag.rev++;
 return true
}
const fresh=now=>({welcomeAt:now,bag:{rev:0,slots:Array(20).fill(null),coins:welcomeAmount,food:3,fire:0,codes:[],trees:[],sold:{},fed:0},
 prefs:{kind:'otter',volume:'normal',perspective:'third'},view:null,fish:0,released:0,mahjong:{rounds:0,hu:0,points:0,recent:[]}});
const gardenKey=id=>hash("courtyard/"+id).slice(0,20);
const snapshot=row=>({id:row.player_id,nickname:row.nickname,email:row.email,registered:row.registered_at,
 bag:row.state.bag,prefs:row.state.prefs,view:row.state.view,fish:row.state.fish,released:row.state.released,mahjong:row.state.mahjong});
const ttl=30*86400000;
function accounts({env=process.env,db=database(env),time=Date.now,notify=()=>{},position=()=>null}={}){
 const adminID=(env.TIDE_ADMIN_ID||'').trim().toUpperCase();
 const project=row=>({...snapshot(row),gardenKey:gardenKey(row.player_id),admin:row.player_id===adminID,
  credits:(row.state.coinGrants||[]).slice(0,10).map(({at,amount,reason})=>({at,amount,reason}))});
 // Share a projection of planted items, never the bag, voucher or player ID.
 let groveCache=null,groveGeneration=0;
 async function grove(){
  if(!db?.grove)return [];
  if(!groveCache){
   const version=groveGeneration;
   groveCache=db.grove().then(async rows=>(await import('./cove/grove.js')).memorialGrove.allocate(rows.flatMap(({player_id,nickname,trees})=>
    (trees||[]).slice(0,6).map((tree,i)=>({
     gardenKey:gardenKey(player_id),nickname,number:i+1,name:tree.name||'小树 0'+(i+1),at:tree.at,
     slot:tree.slot,species:tree.species??i,bonsai:tree.bonsai===true
    }))
    )).filter(Boolean)).catch(e=>{if(version===groveGeneration)groveCache=null;throw e})
  }
  const generation=groveGeneration,data=await groveCache;
  return generation===groveGeneration?data:grove()
 }
 function gardenChanged(id){
  groveGeneration++;groveCache=null;notify(id,'grove')
 }
 const grants=new Map();
 const emailEnabled=!!db?.send&&env.TIDE_EMAIL_OTP==='1';
 const queue=new Map(),limits=new Map(),pending=new Map(),casts=new Map();
 const serial=(id,fn)=>{
  const next=(queue.get(id)||Promise.resolve()).catch(()=>{}).then(fn);queue.set(id,next);
  return next.finally(()=>{if(queue.get(id)===next)queue.delete(id)})
 };
 function limit(key,max,ms){
  const t=time();let cell=limits.get(key);
  if(!cell||cell.until<=t){cell={n:0,until:t+ms};limits.set(key,cell)}
  if(++cell.n>max)fail(429,'尝试次数过多，请稍后再试')
 }
 const sweep=setInterval(()=>{for(const map of [limits,pending,casts,grants,pickups])for(const [key,v] of map)if(v.until<=time())map.delete(key)},60000);sweep.unref();
 let work=0;
 async function password(p,salt=random(16)){
  if(typeof p!=='string'||p.length<8||p.length>128)fail(400,'密码长度为 8 至 128 位');
  if(work>=3)fail(429,'登录繁忙，请稍后再试');
  work++;
  try{return salt+':'+(await derive(p,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})).toString('hex')}finally{work--}
 }
 function issue(row){
  const key=random(32);row.session_hash=hash(key);row.session_until=time()+ttl;
  return row.player_id+'.'+key
 }
 function cookie(req){
  const name=env.RENDER?'__Host-tide':'tide_login';
  return (req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)||''
 }
 function setCookie(res,value){
  const secure=!!env.RENDER||!!env.SUPABASE_URL;
  res.setHeader('Set-Cookie',(env.RENDER?'__Host-tide':'tide_login')+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+(value?ttl/1000:0)+(secure?'; Secure':''))
 }
 async function resolve(token){
  if(!/^TIDE-[0-9A-F]{12}\.[0-9a-f]{64}$/.test(token))return null;
  const [id,key]=token.split('.'),r=await db.find('player_id',id);
  if(!r||r.session_until<=time()||r.session_hash!==hash(key))return null;
  if(welcome(r,time()))await save(r);
  return r
 }
 async function save(r){
  const prev=r.rev++;if(!await db.put(r,prev))fail(409,'存档已变化，请刷新后重试')
 }
 async function inventory(row,m){
  const state=row.state,b=state.bag;
  if(m.rev!==b.rev)fail(409,'仓库已变化，请刷新后重试');
  const {seaChest}=await import('./cove/storage.js');
  const journal={shells:[],released:state.released},now=time();
  let result,notice='';
  const chest=seaChest({read:()=>b,write:(_,v)=>{result=v;return true},clock:{now:()=>now},shells:shells.map(()=>({})),journal,save(){},ui:{open(){},note(v){notice=v}},effect:()=>true,nearShop:()=>true});
  const {cmd,arg}=m;
  const spot=position(row.player_id);
  if(cmd==='quest'&&Number.isInteger(arg)){
   if(!spot)fail(409,'请先连接海湾');
   chest.handle('quest:'+arg,{x:spot.x,z:spot.z,answer:m.answer})
  }else if(cmd==='wear'&&typeof arg==='string'&&b.owned?.includes(arg)){
   chest.handle('wear:'+arg)
  }else if(cmd==='shell'){
   const point=Number.isInteger(arg)&&shells[arg];
   if(!spot||!point||Math.hypot(spot.x-point[0],spot.z-point[1])>4.5)fail(409,'请靠近贝壳再拾取');
   chest.add('shell',arg)
  }else if(cmd==='fish'){
   const cast=casts.get(row.player_id);
   if(!cast||cast.ready>now||cast.until<now||cast.session!==row.session_hash)fail(409,'请先抛竿并等待鱼咬钩');
   chest.add('fish');state.fish++;
   if(!result&&journal.released>state.released)result={...b,rev:b.rev+1}
  }else if(cmd==='letter')chest.add('letter');
  else if(cmd==='discard'&&Number.isInteger(arg)&&b.slots[arg]){
   chest.handle('slot:'+arg);chest.handle('remove');chest.handle('discard')
  }else if(cmd==='buy'||cmd==='sell'){
   if(!spot||Math.hypot(spot.x-38.7,spot.z-2.2)>4.35||spot.z>2.7)fail(409,'请在柜台前交易');
   if(cmd==='buy'?typeof arg!=='string'||!(['food','seed','bonsai','fire'].includes(arg)||Object.hasOwn((await import('./cove/fashion.js')).fashion.goods,arg)):!Number.isInteger(arg))fail(400,'无效交易');
   if(cmd==='buy'&&['seed','bonsai'].includes(arg)){
    if(b.trees.length||b.codes.length)fail(409,'每人共一席，请先查看仓库');
    if((await grove()).filter(a=>a.bonsai===(arg==='bonsai')).length>=50)fail(409,'该区域已满')
   }
   chest.handle(cmd+':'+arg);chest.handle('commit')
  }else if(cmd==='refund'&&typeof arg==='string'&&b.codes.includes(arg)){
   chest.handle('refund:'+arg)
  }else if(cmd==='redeem'&&typeof arg==='string'&&b.codes.includes(arg)){
   if(m.species!==undefined&&(!Number.isInteger(m.species)||m.species<0||m.species>5))fail(400,'请重新选择树种');
   if(b.trees.length)fail(409,'你已有种植席位，多余的认领码可退回潮币');
   if(!Number.isInteger(m.slot)||m.slot<0||m.slot>=100||(m.slot>=50)!==!!b.bonsaiCodes?.includes(arg))fail(400,'请先选好对应的种植席位');
   if((await grove()).some(a=>a.slot===m.slot))fail(409,'这个位置已经有人了，请另选空席');
   chest.handle('redeem:'+arg,{slot:m.slot,species:m.species??0,name:m.name?clean(m.name):''});
  }else if(cmd==='use'&&['food','fire'].includes(arg)){
   if(state.busyUntil>now)fail(409,'请等待上次活动结束');
   chest.handle('use:'+arg);state.busyUntil=now+(arg==='food'?11600:6300)
  }else if(cmd==='tree'&&Number.isInteger(arg)&&b.trees[arg]){
   b.trees[arg].name=clean(m.name);b.rev++;result=b
  }
  if(!result)fail(409,notice||'没有可用物品或潮币不足');
  state.bag=result;state.released=journal.released;
  await save(row);
  if(cmd==='wear')notify(row.player_id,'profile',project(row));
  if(cmd==='redeem'||cmd==='tree')gardenChanged(row.player_id);
  if(cmd==='use'&&arg==='fire')notify(row.player_id,'fire',{at:time()});
  if(cmd==='fish')casts.delete(row.player_id);
  return {player:project(row),notice}
 }
 // The preview pins the recipient to a permanent identity. Never re-resolve a nickname on confirmation.
 async function grant(admin,m){
  if(admin.player_id!==adminID)fail(403,'仅管理员可发放潮币');
  limit('grant:'+adminID,60,60000);
  if(m.op==='grantPreview'){
   const text=String(m.target||'').trim(),byId=/^TIDE-[0-9A-F]{12}$/i.test(text);
   if(!Number.isSafeInteger(m.amount)||m.amount<=0||m.amount>1000000)fail(400,'每次请输入 1 至 1000000 的整数');
   const reason=String(m.reason||'').trim()||'海湾奖励';
   if(reason.length>40||/[<>\p{C}]/u.test(reason))fail(400,'请填写 40 字以内的奖励说明');
   const target=await db.find(byId?'player_id':'nick_key',byId?text.toUpperCase():clean(text).toLowerCase());
   if(!target)fail(404,'没有找到这位玩家，请核对当前昵称或完整 ID');
   welcome(target,time());
   const before=target.state.bag.coins,after=before+m.amount;
   if(!Number.isSafeInteger(after))fail(409,'余额超出范围');
   const ticket=random(18);
   const preview={ticket,id:target.player_id,nickname:target.nickname,amount:m.amount,reason,before,after};
   grants.set(adminID,{...preview,until:time()+120000,session:admin.session_hash});
   return {preview}
  }
  const q=grants.get(adminID);
  if(!q||q.ticket!==m.ticket||q.until<=time()||q.session!==admin.session_hash)fail(409,'确认已失效，请核对发放记录后重新查询');
  grants.delete(adminID);
  async function credit(){
   const target=await db.find('player_id',q.id);
   if(!target||target.nickname!==q.nickname)fail(409,'玩家资料有变动，请重新查询');
   welcome(target,time());
   const state=target.state;
   if(state.bag.coins!==q.before)fail(409,'玩家余额有变动，请重新查询');
   const entry={at:time(),amount:q.amount,reason:q.reason,by:adminID,after:q.after,receipt:q.ticket};
   state.coinGrants=[entry,...(state.coinGrants||[])].slice(0,50);
   state.bag.coins=q.after;state.bag.rev++;
   await save(target);
   const updated=project(target);
   notify(q.id,'credit',{bag:updated.bag,credits:updated.credits});
   return {receipt:{id:q.id,nickname:q.nickname,amount:q.amount,after:q.after},...(q.id===adminID?{player:updated}:{})}
  }
  return q.id===adminID?credit():serial(q.id,credit)
 }
 // Only the author's own record is changed when a reply is accepted. The
 // receipt lives on the server, expires, and is bound to one login session.
 const pickups=new Map();
 async function post(row,m){
  const {tidePost:p}=await import('./cove/tidepost.js');
  const now=time(),s=row.state.post??={},id=row.player_id;
  const result=()=>({post:p.view(s,now)});
  if(m.cmd==='read')return result();
  if(m.cmd==='pick'){
   limit('pick:'+id,15,60000);
   const old=pickups.get(id);
   if(old?.until>now&&old.session===row.session_hash&&m.skip!==old.receipt){
    const current=await db.find('player_id',old.owner);
    if(current?.state.post?.out?.key===old.key)return {...result(),bottle:{line:old.line,receipt:old.receipt}}
   }
   const choices=(await db.bottles(id)).filter(v=>v.player_id!==id&&p.valid(v.out?.line,p.sendLines.length)&&v.out.key&&(!old||m.skip!==old.receipt||v.out.key!==old.key));
   pickups.delete(id);
   if(!choices.length)return {...result(),bottle:null};
   const {player_id:owner,out}=choices[Math.floor(Math.random()*choices.length)],receipt=random(16);
   pickups.set(id,{owner,line:out.line,key:out.key,receipt,session:row.session_hash,until:now+30*60000});
   return {...result(),bottle:{line:out.line,receipt}}
  }
  if(m.cmd==='reply'){
   const rec=pickups.get(id);
   p.must(rec&&rec.session===row.session_hash&&rec.until>now&&rec.receipt===m.receipt&&rec.owner!==id,'这只瓶子已随潮水漂远。');
   p.must(p.valid(m.line,p.responses[rec.line].length));
   limit('reply:'+id,12,60000);
   // Optimistic row revision protects a simultaneous withdrawal or reply.
   // Do not lock two accounts, even if they pick each other's messages.
   const owner=await db.find('player_id',rec.owner),box=owner?.state.post;
   if(box?.out?.key!==rec.key){pickups.delete(id);fail(409,'已经有人先回了信。')}
   const received={line:box.out.line,at:box.out.at,answer:m.line,replied:time()};
   box.inbox=[received,...(box.inbox||[])].slice(0,30);
   delete box.out;await save(owner);pickups.delete(id);
   return {...result(),sent:true}
  }
  p.apply(s,row.state.bag,m,now);
  if(m.cmd==='float')s.out.key=random(16);
  await save(row);return result()
 }
 async function execute(m,token,ip,res){
  if(!db)fail(503,'账号存储未配置');
  const op=m.op;
  if(op==='session'){
   const row=await resolve(token);
   return {player:row?project(row):null,emailEnabled,local:!!db.local}
  }
  if(op==='register'||op==='login'){
   limit('ip:'+ip,25,600000);
   if(op==='register'){
    limit('register:'+ip,8,3600000);
    const name=clean(m.nickname);
    const row={player_id:'TIDE-'+random(6).toUpperCase(),nickname:name,nick_key:name.toLowerCase(),email:null,email_key:null,
     password_hash:await password(m.password),registered_at:new Date(time()).toISOString(),rev:0,state:fresh(time())};
    const value=issue(row);await db.put(row,null);setCookie(res,value);return {player:project(row)}
   }
   const login=String(m.login||'').trim(),isMail=login.includes('@');
   if(!isMail&&/^TIDE-[0-9A-F]{12}$/i.test(login))fail(400,'请使用当前昵称或已绑定邮箱登录');
   const lookup=isMail?hash(mail(login)):clean(login).toLowerCase();
   limit('login:'+lookup,12,600000);
   const row=await db.find(isMail?'email_key':'nick_key',lookup);
   const actual=await password(m.password,row?.password_hash.split(':')[0]);
   if(!row||!timingSafeEqual(Buffer.from(row.password_hash),Buffer.from(actual)))fail(401,'账号或密码不正确');
   welcome(row,time());const value=issue(row);await save(row);notify(row.player_id,'replace');setCookie(res,value);
   return {player:project(row)}
  }
  return serial(token.split('.')[0],async()=>{
   const row=await resolve(token);
   if(!row||row.player_id!==m.id)fail(401,'登录已失效，请重新登录');
   const id=row.player_id;
   if(op==='post')return post(row,m);
   if(op==='grantPreview'||op==='grantConfirm')return grant(row,m);
   if(op==='logout'){
    row.session_hash=null;row.session_until=0;await save(row);setCookie(res,'');notify(id,'replace');return {}
   }
   if(op==='nickname'){
    row.nickname=clean(m.nickname);row.nick_key=row.nickname.toLowerCase()
   }else if(op==='prefs')Object.assign(row.state.prefs,prefs(m.prefs,(await import('./cove/fashion.js')).fashion.kinds));
   else if(op==='view')row.state.view=bookmark(m.view);
   else if(op==='cast'){
    const t=time();casts.set(id,{ready:t+8000,until:t+1800000,session:row.session_hash});return {}
   }else if(op==='inventory')return m.cmd==='redeem'||(m.cmd==='buy'&&['seed','bonsai'].includes(m.arg))?serial('shared-grove',()=>inventory(row,m)):inventory(row,m);
   else if(op==='send'||op==='verify'){
    if(!emailEnabled||row.email)fail(400,'未启用邮箱验证或已经绑定');
    const email=mail(m.email),key=hash(email);
    if(op==='send'){
     limit('send:'+id,1,60000);limit('to:'+key,3,3600000);limit('smtp:'+ip,10,3600000);
     await db.send(email);pending.set(id,{email,session:row.session_hash,until:time()+600000});return {}
    }
    const q=pending.get(id);
    if(!q||q.email!==email||q.until<=time()||q.session!==row.session_hash||!/^\d{6,10}$/.test(m.code))fail(400,'请重新获取验证码');
    limit('verify:'+id,8,600000);
    if(!await db.verify(email,m.code))fail(400,'验证码无效');
    pending.delete(id);row.email=email;row.email_key=key
   }else fail(400,'未知操作');
   await save(row);if(op==='nickname'&&row.state.bag.trees.length)gardenChanged(id);if(op==='nickname'||op==='prefs')notify(id,'profile',project(row));return {player:project(row)}
  })
 }
 async function handle(req,res){
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store'});res.end(JSON.stringify(data))};
  try{
   if(req.method!=='POST'||req.headers['x-tide']!=='1'||!/^application\/json\b/i.test(req.headers['content-type']||''))fail(403,'无效请求');
   if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)fail(403,'请求来源无效');
   const ip=env.RENDER?(req.headers['x-forwarded-for']||'').split(',').at(-1).trim()||req.socket.remoteAddress:req.socket.remoteAddress;
   limit('api:'+ip,180,60000);
   let raw='';req.setEncoding('utf8');for await(const s of req){raw+=s;if(raw.length>4096)fail(413,'请求过大')}
   let m;try{m=JSON.parse(raw)}catch{fail(400,'请求格式错误')}
   if(!m||typeof m.op!=='string')fail(400,'操作无效');
   reply(200,await execute(m,cookie(req),ip,res))
  }catch(e){reply(e.status||503,{error:e.status?e.message:'云存档未确认，请刷新核对后重试'})}
 }
 async function match(id,event,hu,points){
  for(let i=0;i<4;i++){
   try{
    return await serial(id,async()=>{
     const row=await db.find('player_id',id);if(!row)return;
     const stats=row.state.mahjong;
     if(stats.recent.some(a=>a.event===event))return;
     stats.rounds++;stats.hu+=Number(hu);stats.points+=points;
     stats.recent.unshift({event,at:time(),hu,points});stats.recent.length=Math.min(stats.recent.length,20);
     await save(row);notify(id,'stats',stats)
    })
   }catch{await new Promise(r=>setTimeout(r,500*(i+1)))}
  }
  console.warn('未能保存麻将战绩',event)
 }
 return {enabled:!!db,grove,handle,match,authenticate:req=>resolve(cookie(req)),close(){clearInterval(sweep);db?.close?.()}}
}
module.exports={accounts,database,shells};
