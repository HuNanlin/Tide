// 海边小镇 · 一个不需要任何依赖的本地点对点场景服务器
// 启动：node server.js   （或双击 start.bat）
'use strict';

const http = require('http');
const fs   = require('fs');
const path = require('path');
const os   = require('os');
const {randomUUID}=require('node:crypto');
const { exec } = require('child_process');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const timetable=import('./cove/calendar.mjs').then(m=>m.createProgram());

const SHIRTS = [[196,126,112],[116,142,190],[192,172,132],[132,166,148],[172,134,168],[214,206,192],[150,120,104]];
const HAIRS  = [[44,36,38],[74,50,38],[28,28,34],[122,96,68],[60,58,72]];

const MIME = {
  '.mjs':'text/javascript; charset=utf-8',
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml',
  '.ico':'image/x-icon', '.json':'application/json; charset=utf-8'
};

/** 所有在场的人 */
const players = new Map();   // id -> {id,x,d,state,dir,shirt,hair,style,seen}
/** 所有 SSE 连接 */
const clients = new Set();   // { id, res }

let seq = 0;
const uid = () => 'p' + (++seq).toString(36) + Math.random().toString(36).slice(2, 6);

function send(res, obj){
  try { res.write('data: ' + JSON.stringify(obj) + '\n\n'); } catch (e) {}
}

function broadcast(obj, exceptId){
  const room=obj.scene||obj.player?.scene||players.get(obj.id)?.scene;
  const line = 'data: ' + JSON.stringify(obj) + '\n\n';
  for (const c of clients){
    if (c.id === exceptId || room&&players.get(c.id)?.scene!==room) continue;
    try { c.res.write(line); } catch (e) {}
  }
}

/* ---------------- SSE ---------------- */
const tickets=new Map(),heldSeats=new Map();
// Never put private account fields on player objects, which are broadcast to peers.
const sessions=new Map();
const sandLimit=new Map(),sky=[],writing=[];
function recentScene(now){
 while(writing.length&&writing[0].at<now-90000)writing.shift();
 while(sky.length&&sky[0].at<now-6300)sky.shift();
 return {writing,sky}
}
function shareInk(p,lines,seq){
 const at=Date.now(),last=sandLimit.get(p.id);
 if(Number.isSafeInteger(seq)&&seq===last?.seq)return;
 if(!Array.isArray(lines)||!lines.length||lines.length>48||at-(last?.at||0)<45)return false;
 const valid=lines.filter(v=>Array.isArray(v)&&v.length===4&&v.every(Number.isFinite)&&
  [0,2].every(i=>v[i]>=-74&&v[i]<=61&&v[i+1]>=-12&&v[i+1]<=6.61&&Math.hypot(v[i]-p.x,v[i+1]-p.z)<=4.65));
 if(!valid.length)return;
 sandLimit.set(p.id,{at,seq});
 const event={type:'sand',scene:p.scene,lines:valid,at};
 writing.push(event);if(writing.length>90)writing.shift();
 broadcast(event,p.id)
}
const playerEnv={...process.env};
if(!playerEnv.RENDER&&!playerEnv.SUPABASE_URL&&!playerEnv.SUPABASE_SECRET_KEY&&!playerEnv.TIDE_LOCAL_DB){
 const dir=path.join(os.homedir(),'.tide');
 fs.mkdirSync(dir,{recursive:true});
 playerEnv.TIDE_LOCAL_DB=path.join(dir,'players.sqlite');
 console.log('账号测试模式 · 存档仅保存在本机服务器')
}
const accounts=require('./player-store.cjs').accounts({
 env:playerEnv,
 position(uid){for(const [id,s] of sessions)if(s.uid===uid&&players.has(id))return players.get(id)},
 notify(uid,type,data){
  if(type==='grove'){void shareGrove();return}
  if(type==='fire'){
   const event={type:'fire',scene:'cove5',at:data.at};
   sky.push(event);if(sky.length>6)sky.shift();
   for(const c of clients)if(players.get(c.id)?.scene==='cove5'&&sessions.get(c.id)?.uid!==uid)send(c.res,event);
   return
  }
  for(const [id,s] of sessions){
   if(s.uid!==uid)continue;
   if(type==='replace'){
    send(s.res,{type:'signedOut'});s.res.end();s.end()
   }else if(type==='profile'){
    const p=players.get(id);
    if(p){p.nickname=data.nickname;p.kind=data.prefs.kind;p.wear=data.bag.wear||{};cardRoom?.rename(id);broadcast({type:'move',...p},id)}
   }else if(type==='credit')send(s.res,{type:'coinCredit',...data});
   else if(type==='stats')send(s.res,{type:'accountStats',stats:data})
  }
 }
});
async function shareGrove(client){
 try{
  const trees=await accounts.grove(),event={type:'grove',scene:'cove5',trees};
  if(!client)broadcast(event);
  else if(!client.writableEnded)send(client,event)
 }catch{
  const event={type:'groveUnavailable',scene:'cove5'};
  if(!client)broadcast(event);else if(!client.writableEnded)send(client,event)
 }
}
let cardRoom;
const readyClub=Promise.all([import('./cove/games.mjs'),import('./cove/tables.mjs')]).then(([g,h])=>{
 const {randomInt}=require('node:crypto');
 cardRoom=h.tableHouse(g.bayGames(()=>randomInt(0x100000000)/0x100000000),players,(id,info)=>{
  for(const c of clients)if(c.id===id)send(c.res,info)
 },Date.now,results=>{
  const event=randomUUID();
  for(const entry of results){
   const uid=sessions.get(entry.id)?.uid||heldSeats.get(entry.id)?.uid;
   if(!entry.bot&&uid)void accounts.match(uid,event,entry.hu,entry.points)
  }
 });
 setInterval(()=>cardRoom.tick(),300).unref()
});
async function handleClub(req,res){
 const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store'});res.end(JSON.stringify(data))};
 if(req.method!=='POST')return reply(405,{});
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return reply(415,{});
 let m;
 try{
  const origin=req.headers.origin;
  if(origin&&new URL(origin).host!==req.headers.host)return reply(403,{});
  let body='';req.setEncoding('utf8');
  for await(const chunk of req){body+=chunk;if(body.length>(req.url==='/api/v1/voice'?12000:2048))return reply(413,{})}
  m=JSON.parse(body);
 }catch{return reply(400,{})}
 await readyClub;
 if(!tickets.has(m?.id)||tickets.get(m.id)!==m.token)return reply(403,{error:'请等待重新连线'});
 if(req.url==='/api/v1/voice'){
  const player=players.get(m.id),time=Date.now();
  if(!player||!Number.isInteger(m.serial))return reply(400,{});
  if(m.op==='listen'){
   Object.defineProperty(player,'listenAt',{value:m.enabled===true?m.serial:null,configurable:true});
   return reply(200,{})
  }
  if(player.listenAt!==m.serial||typeof m.audio!=='string'||!/^([A-Za-z0-9+/]{10923})=$/.test(m.audio))return reply(400,{});
  if(time-(player.lastAudio||0)<115)return reply(429,{});
  Object.defineProperty(player,'lastAudio',{value:time,configurable:true});
  const peers=cardRoom.voicePeers(m.id,m.serial);
  for(const c of clients)if(peers.includes(c.id)&&players.get(c.id)?.listenAt===m.serial&&c.res.writableLength<65536)
   send(c.res,{type:'tableAudio',from:m.id,serial:m.serial,audio:m.audio});
  return reply(200,{})
 }
 if(m.op==='restore'){
  const held=heldSeats.get(m.previous);
  if(!held&&!tickets.has(m.previous))return reply(409,{error:'原座位已失效'});
  if(!held||held.uid!==sessions.get(m.id)?.uid||held.until<Date.now()||held.token!==m.proof||!cardRoom.restore(m.previous,m.id))return reply(409,{error:'原座位暂不可用'});
  clearTimeout(held.timer);heldSeats.delete(m.previous);
  return reply(200,cardRoom.snapshot(m.id))
 }
 const p=players.get(m.id),t=Date.now();
 if(!p.clubRate||t-p.clubRate.at>1000)Object.defineProperty(p,'clubRate',{value:{at:t,n:0},configurable:true});
 if(++p.clubRate.n>16)return reply(429,{error:'操作太快了'});
 try{reply(200,cardRoom.request(m.id,m))}catch(e){reply(409,{error:e.message,state:cardRoom.snapshot(m.id)})}
}
const greetings=new Set(['wave','nod','cheer','clap','heart','bow']);
const recent=new Map();
// Only the short hand motion and approach reserve the table. Infusions run independently.
let table=null,tableTimer;
function releaseTable(){
 clearTimeout(tableTimer);table=null;
 broadcast({type:'table',scene:'cove5',id:'',until:0});
}
function handleTable(req,res){
 let raw='';
 req.setEncoding('utf8');
 req.on('data',s=>{if(raw.length<=1024)raw+=s});
 req.on('end',()=>{
  const finish=n=>res.writeHead(n).end();
  if(raw.length>1024)return finish(413);
  let m;try{m=JSON.parse(raw)}catch{return finish(400)}
  const p=players.get(m?.id);
  if(p?.scene!=='cove5'||!tickets.has(p.id)||m.token!==tickets.get(p.id))return finish(403);
  if(!Number.isSafeInteger(m.ticket)||m.ticket<1)return finish(400);
  if(m.release===true){
   if(table?.id===p.id&&m.ticket===table.ticket)releaseTable();
   return finish(204);
  }
  if(Math.hypot(p.x-.96,p.z-7.85)>2.4||p.z<6.6||p.seat!==-1)return finish(422);
  if(table&&Date.now()>=table.until)releaseTable();
  if(table&&table.id!==p.id)return finish(409);
  if(table&&table.ticket>=m.ticket)return finish(table.ticket===m.ticket?204:409);
  clearTimeout(tableTimer);
  table={id:p.id,ticket:m.ticket,until:Date.now()+12000};
  tableTimer=setTimeout(releaseTable,12000);
  broadcast({type:'table',scene:'cove5',id:p.id,until:table.until});
  finish(204);
 });
}
function handleGreet(req,res){
  let data='',tooLong=false;
  req.setEncoding('utf8');
  req.on('data',chunk=>{if(tooLong)return; data+=chunk;tooLong=data.length>2048});
  req.on('end',()=>{
    const finish=code=>res.writeHead(code).end();
    if(tooLong)return finish(413);
    let msg;
    try{msg=JSON.parse(data)}catch{return finish(400)}
    const p=players.get(msg?.id);
    if(p?.scene!=='cove5'||!tickets.has(p.id)||tickets.get(p.id)!==msg.token)return finish(403);
    const target=msg.target??'';
    if(!greetings.has(msg.gesture)||typeof target!=='string'||target===p.id)return finish(400);
    if(target&&players.get(target)?.scene!==p.scene)return finish(404);
    const at=Date.now();
    if(at-(recent.get(p.id)??-Infinity)<750)return finish(429);
    recent.set(p.id,at);
    broadcast({type:'greet',scene:p.scene,id:p.id,gesture:msg.gesture,target,at},p.id);
    finish(204);
  });
}
const outfitCatalog=import('./cove/fashion.js').then(({fashion})=>fashion.kinds);
const gestures=['draw','stone','lantern','castle','cast','fish','reel','observe','brew','drink','light'];
const bounded=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(n)?n:0));
async function handleEvents(req, res,cove){
  const outfits=await outfitCatalog;
  let account;
  if(cove&&accounts.enabled){
    try{account=await accounts.authenticate(req)}catch{return res.writeHead(503).end()}
    if(!account){res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'});send(res,{type:'signedOut'});return res.end()}
    if(res.destroyed)return;
    for(const s of sessions.values())if(s.uid===account.player_id){
      send(s.res,{type:'signedOut'});s.res.end();s.end()
    }
  }
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.write('retry: 2000\n\n');

  const id = uid();
  const player = {
    id,
    x: 0.12 + Math.random() * 0.76,
    d: 0.30 + Math.random() * 0.55,
    state: 'stand',
    nickname: '旅人', scene:cove?'cove5':'classic',seat:-1,
    angle: 0,
    dir: -1,
    shirt: SHIRTS[Math.floor(Math.random() * SHIRTS.length)],
    hair:  HAIRS[Math.floor(Math.random() * HAIRS.length)],
    style: Math.floor(Math.random() * 3),
    seen: Date.now()
  };
  players.set(id, player);
  clients.add({ id, res });

  if(cove){
    // Keep the first 18 arrivals in the shallows. All eight columns are dry, walkable sand.
    const lanes=[0,1,2,3,5,6,-5,-4];
    const used=new Set([...players.values()].map(p=>p.slot));
    let slot=0;while(used.has(slot))slot++;
    const index=slot%(lanes.length*6);
    const column=index<18?index%3:3+Math.floor((index-18)/6);
    const row=index<18?Math.floor(index/3):(index-18)%6;
    const shift=slot>=lanes.length*6?.52:0;
    Object.assign(player,{x:1.3+1.64*lanes[column]+shift,z:-2.55+1.65*row,slot,kind:outfits[slot%4],nickname:'潮客',action:''});
    if(account){player.badge=account.player_id.slice(-4);player.nickname=account.nickname;player.kind=account.state.prefs.kind;player.wear=account.state.bag.wear||{}}
    tickets.set(id,randomUUID());
  }
  send(res,{type:'init',...(cove?recentScene(Date.now()):{}),serverNow:Date.now(),id,token:tickets.get(id),players:[...players.values()].filter(p=>p.scene===player.scene)});
  if(cove&&table)send(res,{type:'table',id:table.id,until:table.until});
  broadcast({ type: 'join', player }, id);

  const beat = setInterval(() => {
    if(account&&account.session_until<=Date.now()){send(res,{type:'signedOut'});res.end();bye();return}
    if(cove)return send(res,{type:'clock',serverNow:Date.now()});
    try { res.write(': ping\n\n'); } catch (e) {}
  }, 20000);

  const bye = () => {
    if(!players.has(id))return;
    if(table?.id===id)releaseTable();
    if(cove&&cardRoom?.has(id)){
      const timer=setTimeout(()=>{heldSeats.delete(id);cardRoom.leave(id)},90000);
      timer.unref();heldSeats.set(id,{uid:account?.player_id,timer,until:Date.now()+90000,token:tickets.get(id)})
    }else if(cove)cardRoom?.leave(id);
    clearInterval(beat);sessions.delete(id);tickets.delete(id);recent.delete(id);
    players.delete(id);
    for (const c of clients) if (c.id === id) clients.delete(c);
    sandLimit.delete(id);broadcast({type:'leave',id,scene:player.scene});
  };
  if(account){sessions.set(id,{uid:account.player_id,res,end:bye});void shareGrove(res)}
  res.on('close', bye);
  req.on('error', bye);
}

/* ---------------- 位置 ---------------- */
function handleMove(req, res){
  let body = '';
  req.setEncoding('utf8');
  req.on('data', c => { body += c; if (body.length > 4096) body = body.slice(0, 4096); });
  req.on('end', async () => {
    const outfits=await outfitCatalog;
    let ok = false;
    try {
      const m = JSON.parse(body);
      const p = players.get(m.id);
      if(p?.scene==='cove5'){
        if(!tickets.has(p.id)||m.token!==tickets.get(p.id))return res.writeHead(403).end();
        const seat=Number.isInteger(m.seat)&&m.seat>=0&&m.seat<68&&m.state===(m.seat>=37&&m.seat<44?'chair':m.seat>=18&&m.seat<32?'angler':'sun')?m.seat:-1;
        if(seat!==-1&&[...players.values()].some(other=>other.id!==m.id&&other.seat===seat))return res.writeHead(409).end();
        const name=typeof m.nickname==='string'?m.nickname.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g,'').trim():'';
        Object.assign(p,{
          state:seat>=0?m.state:['walk','sit','stand','chair','seat','bed','lounger'].includes(m.state)?m.state:'stand',
          kind:accounts.enabled?p.kind:outfits.includes(m.kind)?m.kind:'otter',nickname:accounts.enabled?p.nickname:Array.from(name).slice(0,10).join('')||'潮客',
          x:bounded(m.x,-74,61),z:bounded(m.z,-19.1,47),angle:bounded(m.angle,-Math.PI,Math.PI),
          bite:m.bite===true,caught:m.caught===true,action:gestures.includes(m.action)?m.action:'',progress:bounded(m.progress,0,1),
          jump:bounded(m.jump,0,2.5),aimX:bounded(m.aimX,-74,61),aimZ:bounded(m.aimZ,-46,47),nonce:bounded(m.nonce,0,1e9),seat,seen:Date.now()
        });
        if(m.lines&&shareInk(p,m.lines,m.inkSeq)===false)return res.writeHead(429).end();
        broadcast({type:'move',...p},p.id);
        return res.writeHead(204).end();
      }
      if (p){
        p.x = Math.max(0, Math.min(1, +m.x || 0));
        p.d = Math.max(0, Math.min(1, +m.d || 0));
        p.state = ['walk','sit','stand','pray','lie','bow','drink'].includes(m.state) ? m.state : 'stand';
        p.nickname = typeof m.nickname === 'string' ? m.nickname.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,12) || '旅人' : p.nickname;
        p.angle = Number.isFinite(m.angle) ? Math.atan2(Math.sin(m.angle), Math.cos(m.angle)) : 0;
        p.dir = m.dir < 0 ? -1 : 1;
        p.seen = Date.now();
        ok = true;
        broadcast({ type:'move', id:p.id, x:p.x, d:p.d, state:p.state, dir:p.dir, nickname:p.nickname, angle:p.angle, shirt:p.shirt }, p.id);
      }
    } catch (e) {}
    res.writeHead(ok ? 204 : 400, { 'Access-Control-Allow-Origin': '*' });
    res.end();
  });
}

/* ---------------- 静态 ---------------- */
function serveStatic(req, res, pathname){
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { res.writeHead(400).end('bad path'); return; }
  if (rel.split(/[\\/]/).some(part => part.startsWith('.') || ['backup','node_modules','server.js','start.bat','server.out'].includes(part))) { res.writeHead(403).end('forbidden'); return; }
  // 保留两个旧版本的直接地址。旧岛使用根目录的脚本和样式。
  if (rel === '/' || rel === '' || rel === '/cove' || rel === '/cove/') rel = '/cove/index.html';
  if (rel === '/island') rel = '/index.html';
  // /beach => 沙滩版（同一台服务器，同一批玩家）
  if (rel === '/beach' || rel === '/beach/') rel = '/beach/index.html';
  // Seek to the room clock without reading a whole film into server memory.
  if(/^\/films\/move0[1-8]-(?:720|1080)\.mp4$/.test(rel)){
    const file=path.join(ROOT,rel);
    fs.stat(file,(err,stat)=>{
      if(err||!stat.isFile()||!stat.size)return res.writeHead(404).end();
      const size=stat.size, range=req.headers.range;
      const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Cache-Control':'public, max-age=3600'};
      let start=0,end=size-1;
      if(range){
        const m=/^bytes=(\d*)-(\d*)$/.exec(range);
        if(!m||(!m[1]&&!m[2]))return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
        start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
        if(m[1]&&m[2])end=Math.min(end,Number(m[2]));
        if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
        headers['Content-Range']='bytes '+start+'-'+end+'/'+size
      }
      res.writeHead(range?206:200,{...headers,'Content-Length':end-start+1});
      if(req.method==='HEAD')return res.end();
      const stream=fs.createReadStream(file,{start,end});
      res.once('close',()=>stream.destroy());
      stream.on('error',()=>res.destroy()).pipe(res)
    });
    return
  }
  // Serve only game assets. Private state, tools and local archives stay private.
  if(!/^\/(?:cove\/(?:index\.html|sea\.css|[a-z]+\.js|(?:calendar|games|tables|party)\.mjs)|vendor\/three\.module\.js|beach\/(?:index\.html|app\.js|scene\.js)|index\.html|app\.js|style\.css|Tide\.html)$/.test(rel)){
    res.writeHead(403).end('forbidden');return;
  }
  const file = path.join(ROOT, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(ROOT + path.sep)){ res.writeHead(403).end('forbidden'); return; }

  fs.readFile(file, (err, buf) => {
    if (err){ res.writeHead(404, {'Content-Type':'text/plain; charset=utf-8'}).end('404'); return; }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(buf);
  });
}

const support = require('./support.cjs').createSupport({
  onChange:data=>broadcast({type:'support',scene:'cove5',...data}),
  onRevision:version=>broadcast({type:'support',scene:'cove5',version})
});
const server = http.createServer((req, res) => {
  let u;
  try {u=new URL(req.url, 'http://localhost')} catch {res.writeHead(400).end();return}
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  const p = u.pathname;
  if(p==='/api/v1/version' && req.method==='GET'){
    const sha=process.env.RENDER_GIT_COMMIT || '';
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    return res.end(JSON.stringify({commit:/^[a-f0-9]{40}$/.test(sha)?sha:null}));
  }
  if(p==='/api/v1/account')return accounts.handle(req,res);
  if(p==='/api/v1/club'||p==='/api/v1/voice')return handleClub(req,res);
  if(p==='/api/v1/support')return support.handle(req,res);

  if(p==='/api/v1/events'&&req.method==='GET'){
    return timetable.then(program=>{
      const serverNow=Date.now();
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify({version:1,serverNow,weather:program.weather(serverNow),...program.at(serverNow)}));
    });
  }
  if(p==='/api/v1/table'&&req.method==='POST')return handleTable(req,res);
  if(p==='/greet'&&req.method==='POST')return handleGreet(req,res);
  if (p === '/events') return handleEvents(req,res,u.searchParams.get('scene')==='cove5');
  if (p === '/move' && req.method === 'POST') return handleMove(req, res);
  if (p === '/status'){
    res.writeHead(200, {'Content-Type':'application/json; charset=utf-8'});
    return res.end(JSON.stringify({
      online: players.size,
      players: [...players.values()].map(({id,x,d,z,state,nickname,angle,kind,seat,action}) => ({id,x,d,z,state,nickname,angle,kind,seat,action}))
    }));
  }
  serveStatic(req, res, p);
});

/* 清理掉线的人 */
setInterval(() => {
  const now = Date.now();
  for (const [id, p] of players){
    if (now - p.seen > 120000 && ![...clients].some(c=>c.id===id)){ players.delete(id); tickets.delete(id); recent.delete(id); broadcast({type:'leave',id,scene:p.scene}); }
  }
}, 30000);

function lanIPs(){
  const out = [];
  const nets = os.networkInterfaces();
  for (const k of Object.keys(nets)){
    for (const n of nets[k] || []){
      if (n.family === 'IPv4' && !n.internal &&
          !n.address.startsWith('169.254.') && !n.address.startsWith('198.18.') &&
          !n.address.startsWith('198.19.')) out.push(n.address);
    }
  }
  return out;
}

function openBrowser(){
  if (process.env.NO_OPEN === '1') return;
  const url = 'http://localhost:' + PORT + '/cove/';
  const cmd = process.platform === 'win32' ? `start "" "${url}"`
            : process.platform === 'darwin' ? `open "${url}"`
            : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

server.on('error', err => {
  if (err.code === 'EADDRINUSE'){
    console.log('');
    console.log('  海已经开着了（端口 ' + PORT + ' 有人在用）。');
    console.log('  这就帮你用浏览器打开 ' + 'http://localhost:' + PORT);
    console.log('');
    openBrowser();
    setTimeout(() => process.exit(0), 800);
    return;
  }
  console.error(err);
  process.exit(1);
});

server.listen(PORT, process.env.TIDE_BIND==='127.0.0.1'?'127.0.0.1':'0.0.0.0', () => {
  console.log('');
  console.log('  海  ·  本机已开海');
  console.log('  ────────────────────────────');
  console.log('  自己打开：  http://localhost:' + PORT);
  for (const ip of lanIPs()) console.log('  别人打开：  http://' + ip + ':' + PORT);
  console.log('');
  console.log('  同一个 WiFi 的人输入上面的地址，就能进同一片海滩。');
  console.log('  关掉这个窗口，海就关了。');
  console.log('');
  setTimeout(openBrowser, 700);
});
