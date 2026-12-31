import {sakura} from './sakura.js';
import {fashion} from './fashion.js';
import {postOffice} from './postoffice.js';
import {expeditions} from './quests.js';
import {memorialGrove} from './grove.js';
import {residents} from './residents.js';
import {playerAccess} from './account.js';
import {beachMarket} from './market.js';
import {beachCinema} from './cinema.js';
import {gameCalls} from './calls.js';
import {villa} from './villa.js';
import {seaChest} from './storage.js';
import {bayGames} from './games.mjs';
import {tableHouse} from './tables.mjs';
import {teaLounge} from './lounge.js';
import {patronCabinet} from './patron.js';
import {keepsakes} from './keepsakes.js';
import {localInteractions} from './context.js';
import {headland} from './headland.js';
import {coastShows} from './shows.js';
import {createProgram} from './calendar.mjs';
import {createExtensions} from './extensions.js';
import {festival} from './festival.js';
import {resort} from './resort.js';
import {activities} from './activities.js';
import * as THREE from '../vendor/three.module.js';
import {createOcean} from './ocean.js';
import {createNature} from './nature.js';
import {createHouse} from './house.js';
import {buildPier} from './pier.js';
import {bayLeap} from './leap.js';
import {bayAtlas} from './atlas.js';
import {visitors} from './visitors.js';
import {hud} from './interface.js';
import {climate} from './climate.js';
import {shorelinePaths} from './walk.js';
import {shorelineAudio} from './ambience.js';
import {traveler} from './traveler.js';

const solo=globalThis.document?.documentElement?.hasAttribute?.('data-solo')===true;
if(solo||!/^https?:$/.test(location.protocol))enterBay(null);else playerAccess(enterBay);
function enterBay(account){
const program=createProgram(solo),clock=program.clock();
const T=THREE, canvas=document.getElementById('world');
const localKey=k=>account?account.player.id+'.'+k:k;
// The direct beach arrival uses the same game, inventory and controls. Keep
// the regular entrance, avatar and favourite view untouched during this visit.
const onBeach=!account&&location.hash==='#islanders';
const saveKey=k=>onBeach&&['cove.prefs','cove.view','cove.arrived'].includes(k)?'trio.'+k:localKey(k);
const read=(k,f)=>{
 if(account){
  if(k==='cove.prefs')return {...account.player.prefs,nickname:account.player.nickname};
  if(k==='cove.view')return structuredClone(account.player.view);
  if(k==='tide.chest.1')return account.player.bag
 }
 try{return JSON.parse(localStorage.getItem(saveKey(k)))??f}catch{return f}
};
const write=(k,v)=>{
 if(account&&(k==='cove.view'||k==='cove.prefs')){
  const view=k==='cove.view';
  account.request(view?'view':'prefs',view?{view:v}:{prefs:{...v}}).then(()=>{
   if(view)ui.note(v?'机位已保存到账号':'收藏已取消')
  }).catch(e=>ui.note(e.message,4800));
  return true
 }
 try{localStorage.setItem(saveKey(k),JSON.stringify(v));return true}catch{return false}
};
const clamp=T.MathUtils.clamp, V=T.Vector3;
const options={time:'live',weather:'auto',tide:'auto',motion:matchMedia('(prefers-reduced-motion: reduce)').matches?'still':'normal',quality:'auto',perspective:'third'};
const prefs=read('cove.prefs',{});
options.volume=['soft','normal','full'].includes(prefs.volume)?prefs.volume:'normal';
function cleanName(s){
 return typeof s==='string'?Array.from(s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g,'').trim()).slice(0,10).join(''):'';
}
const kinds=fashion.kinds;
options.kind=!onBeach&&kinds.includes(prefs.kind)?prefs.kind:'sylph';
options.nickname=cleanName(prefs.nickname)||('潮客'+String(Math.floor(Math.random()*900)+100));
const choices={time:['live'],weather:['auto'],quality:['auto','low','high'],motion:['normal','still'],perspective:['first','third'],tide:['auto']};
for(const [key,list] of Object.entries(choices)){
 if(list.includes(prefs[key]))options[key]=prefs[key];
}
// Every visit starts on UTC+8, even if a prior session ended in a sunset preset.
options.weatherVersion=2;options.time='live';if(account)options.accountID=account.player.id;else write('cove.prefs',options);
const ui=hud(options,action,solo),soundscape=shorelineAudio();
function failure(e){
 console.error(e);
 const load=ui.$('load');load.hidden=false;load.style.opacity='1';load.style.pointerEvents='auto';
 ui.$('loadText').textContent='暂时无法打开海湾。请在支持 WebGL 2 的新版浏览器中启用图形加速后重新加载。';
}
let run;
try{start()}catch(err){failure(err)}
function action(a,item){return run?.(a,item)}
function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,innerWidth/innerHeight,.045,2600);
 camera.rotation.order='YXZ';const player=new V(0,3.22,9.1);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ui.note('图形设备连接中断，正在恢复…',6500)});
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 const state={player,door:1,lamp:false,chime:99,cat:99,crab:99,teaStart:0,pour:0,sip:0,radio:false,incense:false,tasks:read('tide-tasks',{}),fishing:read('cove.fishing',null)};
 if(typeof state.tasks!=='object'||Array.isArray(state.tasks))state.tasks={};
 for(const [key,val] of Object.entries(state.tasks))if(!val||!Number.isFinite(val.start)||!Number.isFinite(val.end))delete state.tasks[key];
 // Migrate five-minute infusions. Rods belong to a live cast only.
 if(state.tasks.tea)state.tasks.tea.end=state.tasks.tea.start+120000;
 state.fishing=null;
 const oldJournal=read('cove.journal',{}),journal={shells:[]};
 if(account)Object.assign(oldJournal,{fish:account.player.fish,released:account.player.released,shells:[]});
 for(const key of ['fish','cups','lamps'])journal[key]=Number.isSafeInteger(oldJournal[key])&&oldJournal[key]>=0?oldJournal[key]:0;
 journal.released=Number.isSafeInteger(oldJournal.released)?oldJournal.released:journal.fish;
 function save(){write('tide-tasks',state.tasks);write('cove.fishing',state.fishing);write('cove.journal',journal)}
 soundscape.arm((waves,music)=>{state.radio=music;ui.sound(waves,music)});
 const tasks=state.tasks,hotspots=[];
 function register(obj,tag){obj.userData.hotspot=tag;hotspots.push(obj)}
 const light=climate(T,scene,renderer,options),env=light.env;
 const ocean=createOcean(T,scene),house=createHouse(T,scene,register),pier=buildPier(T,scene,ocean,register),nature=createNature(T,scene,ocean,register);
 const beachClub=resort(T,scene,ocean,register);
 const cape=headland(T,scene,ocean,register);
 memorialGrove.prepare(cape);
 const club=villa(T,scene,ocean,register,cape);
 const blossom=sakura(T,scene,ocean);
 nature.colliders.push(...blossom.colliders,...festival.colliders,...cape.colliders);
 const path=shorelinePaths(ocean,house,nature,state,beachClub,pier,cape);
 const fx=activities(T,scene,ocean,pier,path);
 const avatar=traveler(T,scene,path,house,nature,env);
 const market=beachMarket(T,scene,ocean,avatar,register,hotspots);
 const cinema=beachCinema(T,scene,ocean,avatar,register,renderer);
 const neighbors=residents({T,scene,avatar,ocean,path,pier,cape,club,register,beachClub,program});
 let conversation;
 const festivalArea=festival(T,scene,ocean,avatar,register,coastShows);
 const relics=keepsakes({T,scene,hotspot:register,path,ocean,cape,player});
 const extensions=createExtensions({
  THREE:T,scene,player,clock,program,ocean,surface:path.surface,allowed:path.allowed,
  note:ui.note,go:pose=>teleport(pose),
  hotspot(obj,id){register(obj,'ext:'+id);return ()=>{const i=hotspots.indexOf(obj);if(i!==-1)hotspots.splice(i,1);delete obj.userData.hotspot}}
 });
 extensions.addScene({id:'watch',title:'浅湾观景',pose:[1.08,1.75,1.59,.14,.045,'stand']});
 extensions.addScene({id:'dolphins',title:'东翼观豚',pose:[4.92,-18.16,1.59,.38,-.045,'stand']});
 extensions.addFeature({id:'schedule',title:'海湾公告',activate:()=>ui.open('schedule'),
  frame:({events,now,quiet})=>festivalArea.update(events,now,env,player,quiet)});
 // Register new trusted features and scene anchors here, before the first frame.
 ui.perspective(options.perspective);
 if(Array.isArray(oldJournal.shells))journal.shells=[...new Set(oldJournal.shells.filter(i=>Number.isInteger(i)&&i>=0&&i<pier.shells.length))];
 for(const [i,obj] of pier.shells.entries())if(journal.shells.includes(i))obj.visible=false;
 const locationPresets={
  beachclub:[12.2,2.64,1.59,1.23,-.16,'stand'],
  home:[0,9.1,1.59,.49,-.33,'stand'],room:[0,14.34,1.59,0,-.095,'stand'],pier:[-2,-13,1.59,0,-.16,'stand'],
  surf:[1.3,-2.55,1.11,.47,-.12,'sit'],reef:[4.5,-2.4,1.59,1.06,-.28,'stand'],
  pine:[-5.74,2.86,1.59,-.113,-.18,'stand'],inlet:[4.95,-2.58,1.59,.22,-.175,'stand'],
  coast:[3.2,-1.55,1.58,-.72,-.16,'stand'],bed:[-3.47,16.27,.96,.2,.15,'bed'],
  meadow:[-59.6,17.6,1.59,.49,-.15,'stand'],
  field:[cape.garden.x,cape.garden.z,1.59,-1.39,.18,'stand'],
  shallows:[10.3,-1.38,1.59,.10,-.34,'stand'],
  windowseat:[3.76,13.35,1.32,-.066,-.167,'chair'],
  pool:[4.74,-2.15,1.11,.265,-.415,'sit'],
  lantern:[-2,-18.79,1.11,.51,-.36,'sit']
 };
 const atlas=bayAtlas(document,cinema.center,club.lobby,cape.garden,(dest,heading,look,name)=>{
  if(!canVisit()||shift||jumpStart!==null)return false;
  return walkTo(dest,heading,look,'前往'+name)
 },()=>route,cape,market.counter);
 let jumpStart=null,jump=0,takeoffY=0;
 let yaw=0,pitch=-.12,yawGoal=0,pitchGoal=-.12,posture='sit',fov=60,zoom=0,mode='',route=[],tour=0;
 let motion=null,nonce=0,arrival=null,seat=null,watch=null,observed=null,returnView=null,shift=null,pan=0,panHeight=0;
 let doorGoal=1,transition=0,snapshot=false,manualLamp=false,stepDist=0,foot=1;
 let priorView=null,lastInk=null,lastDirection=0,pauseUntil=0,quiet=false;
 let t=0,lastT=performance.now(),lastUi=-1,lastSeen=lastT,shadowAt=-1,lastMove=-1,autoLow=false,scale=1;
 let held=new Set(),loaded=false;
 const meeting={x:17.7,z:-5.08};
 let group=null,letter=null;
 const closeup=ui.$('trioZoom');
 const handheld=matchMedia('(pointer:coarse)').matches;
 const row=new T.Raycaster(),pointer=new T.Vector2(),cursor={x:0,y:0,pending:false};
 function resize(){
  camera.aspect=innerWidth/innerHeight;const short=innerWidth<innerHeight;
  fov=short?Math.min(84,63+36*(1-camera.aspect)):63;
  locationPresets.windowseat[3]=-.066-.159*clamp((1-camera.aspect)*2,0,1);
  env.low=options.quality==='low'||(options.quality==='auto'&&(autoLow||handheld));
  const limit=env.low?1100000:options.quality==='high'?3800000:2180000;
  const ratio=Math.min(devicePixelRatio||1,Math.sqrt(limit/(innerWidth*innerHeight)),env.low?1.1:1.65);
  renderer.setPixelRatio(Math.max(.55,ratio*scale));renderer.setSize(innerWidth,innerHeight,false);
  camera.fov=group?.posing?groupLens():fov-zoom;camera.updateProjectionMatrix();
  light.sun.castShadow=options.quality!=='low'&&!autoLow;shadowAt=-1;
 }
 addEventListener('resize',resize);resize();
 // Bookmarked views take precedence over the first visit.
 function savedView(){
  const v=read('cove.view',null),p=v?.pose;
  if(!Array.isArray(p)||p.length!==6||!p.slice(0,5).every(Number.isFinite)||p[0]<-74||p[0]>61||p[1]<-19.1||p[1]>47||p[2]<.4||p[2]>2.5||!['stand','sit','seat','chair','lounger','bed'].includes(p[5]))return null;
  return v;
 }
 let photo=read('cove.photo','');
 if(typeof photo!=='string'||photo.length>850000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo))photo='';
 function usePhoto(data){
  if(!data){house.setPhoto(null);return}
  const image=new Image();image.onload=()=>{if(photo===data)house.setPhoto(image)};
  image.onerror=()=>{if(photo===data)photo=''};image.src=data;
 }
 if(photo)usePhoto(photo);
 const signs={wave:'挥手',nod:'点头',bow:'鞠躬',heart:'比心',clap:'鼓掌',cheer:'加油'};
 let tableTicket=0,tableUse=null,lookout=0;
 let climb=null,walkLook=null,selected='',salutation=null,lastGreet=-Infinity,reading=false,focusBoard=0;
 const firstVisit=!onBeach&&!read('cove.arrived',false)&&!savedView();
 if(firstVisit){
  options.perspective='first';ui.perspective('first');
  house.setWindows([0,0,0,0,1,1]);setPose(locationPresets.windowseat);
 }else setPose(locationPresets.surf);
 // Two guests can pull up chairs alongside the first visitor. Don't force
 // a second arrival onto the beach while the centre desk seat is occupied.
 const original=hotspots.find(o=>o.userData.hotspot==='windowseat');
 const desks=[3.76,2.96,4.56].map((x,i)=>{
  const chair=i?original.clone(true):original;
  if(i){chair.position.x=x;chair.visible=false;scene.add(chair);register(chair,'windowseat')}
  chair.userData.deskIndex=i;
  return {id:37+i,x,z:13.35,kind:'desk',chair,turn:[0,.53,-.50][i]};
 });
 const deskSpot=()=>posture==='chair'&&desks.find(p=>Math.hypot(player.x-p.x,player.z-p.z)<.1);
 const atDesk=()=>!!deskSpot();
 function vacantDesk(preferred=0,blocked=-1){
  const p=[desks[preferred],...desks].find(s=>s&&s.id!==blocked&&!others.occupied(s.id));
  if(!p){
   if(!atDesk()||blocked!==-1)teleport([3.73,14.5,1.59,-.05,-.18,'stand']);
   ui.note('书桌已满');return;
  }
  const view=locationPresets.windowseat.slice();
  view[0]=p.x;view[3]+=p.turn;teleport(view);
 }
 const atRest=()=>!mode&&!route.length&&!motion&&!shift&&!arrival&&!held.size&&!reading&&!seat&&posture!=='bed';
 let viewing=null,framing=0;
 function frameVisit(pose,width=0){
  framing=width;
  if(pose)teleport(pose);
  viewing=player.clone();ui.perspective('first')
 }
 function canVisit(){
  if(seat?.kind==='club'||lounge.atTable()){ui.note('请先在棋牌室确认离桌');return false}
  return true
 }
 function marketAction(cmd,index){
  if(!canVisit())return false;
  if(cmd==='shop'||cmd==='viewShop'){
   frameVisit(market.counter,.92);if(cmd==='shop')chest.openShop();
   else ui.note('点击小满或柜台，买卖海边好物');return true
  }
  if(cmd==='planted'||cmd==='trees'){
   if(!memorial.mine(index))return false;ui.note('山顶纪念林 · '+(chest.trees()[index]?.name||'小树 0'+(index+1))+(cmd==='planted'?' 已种下':''));return true
  }
  if(!market.start(cmd,t)){ui.note('等这次活动结束再使用吧');return false}
  frameVisit(market.shore(cmd==='fire'));ui.note(cmd==='fire'?'海岸烟花 · 抬头看海面':'口粮撒好了，海鸥正在飞来');return true
 }
 const chest=seaChest({ui,read,write,journal,save,shells:pier.shells,clock,offlineGift:!account,remote:account,canUse:()=>canVisit()&&market.available(),canVisit,getPlots:()=>memorial.available(),effect:marketAction,nearShop:()=>market.near(player)});
 const memorial=memorialGrove({chest,options,ui,market,frameVisit,online:!!account,gardenKey:account?.player.gardenKey});
 const quests=expeditions.create({T,scene,path,player,register,chest,ui,soundscape});
 const mail=postOffice({T,scene,avatar,path,player,register,clock,chest,read,write,account,options,ui,quests});
 let lastWear;
 let lounge;
 const gifts=patronCabinet({chest,solo,ui,relics,options,read,write,atRest,
  walk:(p,title)=>{
   const side=p===relics.spots.jar&&options.perspective==='third';
   walkTo(p,side?.27:p.yaw,side?-.54:p.pitch,title);
  },
  capture:data=>{snapshot={...data,limited:true}}
 });
 const others=visitors(T,scene,avatar,options,{seats:[...beachClub.seats,...pier.spots,...house.loungers,...desks,...cape.benches]},fx,(n,id,self)=>{
  ui.presence(n,id);
  if(self&&!savedView()&&t<6&&Math.hypot(player.x-1.3,player.z+2.55)<.02&&path.allowed(self.x,self.z)){
   player.x=self.x;player.z=self.z;player.y=path.surface(self.x,self.z)+1.11;avatar.reset();
  }
 },id=>{
  if(id>=37&&id<=39&&deskSpot()?.id===id){
   vacantDesk(0,id);return;
  }
  if(seat?.id!==id)return;
  stop();stand();ui.note('座位已被占用');
 },{solo,account,clock,onGrove:memorial.receive,onSand:pier.draw,onFire:market.watchFire,onClub:m=>lounge?.receive(m),onSupport:gifts.receive,onGreet(name,m,directed){
  ui.incoming(name+(directed?' 向你':' 向大家')+signs[m.gesture],m.id);
 }});
 const nearClub=()=>club.near(player.x,player.z);
 const clubGuests=new Map(),tableLamp=new T.PointLight(0xffe4bf,4.8,4,2);
 tableLamp.visible=false;scene.add(tableLamp);
 function seatPlayers(r){
  const room=r&&club.rooms[r.room-1];
  tableLamp.visible=!!room;
  if(room){const center=room.baseChairs||room.chairs;tableLamp.position.set(center[0].x,cape.clubFloor+2.24,center[1].z)}
  const bots=new Set();
  if(room)for(const m of r.members)if(m.bot){
   const key=r.serial+':'+m.spot+':'+m.name;bots.add(key);
   if(!clubGuests.has(key))clubGuests.set(key,{p:room.chairs[m.spot],actor:avatar.createGuest(['otter','cat','bunny','panda'][m.spot%4],m.name)})
  }
  for(const [key,v] of clubGuests)if(!bots.has(key)){v.actor.dispose();clubGuests.delete(key)}
  if(!room){if(seat?.kind==='club')stand();ui.perspective(options.perspective);return}
  const p=room.chairs[r.members[r.mine].spot];
  if(seat!==p){stop();held.clear();setPose([p.x,p.z,1.32,p.yaw,p.pitch,'chair']);seat=p}
  ui.perspective('first')
 }
 lounge=teaLounge({gameCalls,seatPlayers,ui,others,clock,solo,club,options,rules:bayGames(),tableHouse,near:nearClub,ready:atRest,
  enter(n,slot){
   const target=n?club.rooms[n-1]:club.lobby;
   const p=target.spots?.[slot]||target;
   if(slot<0){ui.open('');walkTo(target,target.yaw,target.pitch,'前往 '+target.title);return}
   teleport([p.x,p.z,1.59,p.yaw,p.pitch,'stand'])
  }
 });
 const local=localInteractions({T,player,path,ocean,cape,hotspots,house,pier,beachClub,others,tasks,program});
 const relicNames={jar:'看看玻璃罐',bottle:'捡漂流瓶'};
 function nearby(){
  const data=local.available({seat,posture,time:t,now:Date.now(),mode,moving:!!(route.length||shift||motion||held.size),desk:atDesk()});
  if(atRest()){
   const rn=nearClub();
   if(rn>=0){
    const entry=['club',rn?club.rooms[rn-1].title+' · 查看牌桌':'棋牌大厅'];
    data.items.unshift(entry);data.items.length=Math.min(data.items.length,2);data.menu.unshift(entry)
   }
   for(const tag in relicNames)if(relics.near(tag)){
    const item=[tag,relicNames[tag]];
    if(data.items.length<2)data.items.push(item);
    else data.items[1]=item;
    data.menu.unshift(item);break;
   }
  }
  if(atRest()&&market.near(player)){
   const shop=['shop','与小满交易'];data.menu.unshift(shop);data.items.unshift(shop);data.items.length=Math.min(2,data.items.length)
  }else if(atRest()&&player.x>2&&player.x<12&&player.z<3&&player.z> -4){
   const feed=['feed',chest.food()?'喂海鸥 ×'+chest.food():'去买海鸥口粮'];data.menu.unshift(feed);if(data.items.length<2)data.items.push(feed)
  }
  if(Math.abs(player.x-cinema.center[0])<11&&player.z<6&&player.z> -5){
   const film=['cinema','海边观影'];data.menu.unshift(film);if(!cinema.focused()&&data.items.length<2)data.items.push(film)
  }
  if(atRest()&&Math.abs(player.x+50)<22&&player.z>23){
   const item=['openGrove','查看种植席位'];data.menu.unshift(item);data.items.unshift(item)
  }
  data.items.length=Math.min(2,data.items.length);
  const neighbor=atRest()&&neighbors.near(player);
  if(neighbor){
   const hello=['resident','和'+neighbors.interact(neighbor).name+'聊聊'];
   data.menu.unshift(hello);if(data.items.length<2)data.items.push(hello)
  }
  return data;
 }
 const inside=(p)=>path.deck(p.x,p.z)&&p.z>11.52;
 const turnTo=(heading,look,duration=.5)=>{
  const turn=angle(heading-yawGoal);
  walkLook={start:t,yaw:yawGoal,pitch:pitchGoal,turn,look,duration:duration+Math.abs(turn)*.42};
 };
 function greet(gesture){
  const target=others.list().find(p=>p.id===selected);
  if(selected&&!target){selected='';ui.note('对方已离开');return}
  if(motion||mode||shift){ui.note('请先结束当前动作');return}
  const at=clock.now();
  if(at>=lastGreet&&at-lastGreet<790){ui.note('请稍候');return}
  lastGreet=at;
  if(route.length||arrival)stop();
  held.clear();
  reading=false;
  const greeting=salutation={gesture,target:selected,at};
  ui.note((target?'向 '+target.name:others.online()?'向大家':'单人练习')+' · '+signs[gesture],2200);
  others.greet(gesture,selected).then(status=>{
   if(!status||status===204||salutation!==greeting)return;
   if(status===404)selected='';
   salutation=null;ui.note(status===404?'对方已离开海湾。':status===429?'请稍候':'招呼没送到，请稍后再试。');
  });
 }
 function approachBoard(){
  stop();stand();held.clear();
  if(state.door<.75&&inside(player))state.door=doorGoal=1;
  const pos=festivalArea.approach;
  function read(){
   reading=true;zoom=0;turnTo(Math.PI,.01);lastDirection=Math.PI;
   ui.open('schedule');
  }
  if(Math.hypot(player.x-pos.x,player.z-pos.z)<.19)read();
  else if(travelTo(pos,read))arrival.title='前往公告牌';
 }
 function remember(){
  if(seat||shift||route.length||motion||mode||reading){ui.note('请先结束当前动作');return}
  const view={pose:[player.x,player.z,player.y-path.surface(player.x,player.z),yaw,pitch,posture],perspective:options.perspective,zoom};
  if(account){write('cove.view',view);return}
  ui.note(write('cove.view',view)&&savedView()?'机位已收藏':'无法存档，请检查存储权限');
 }
 function recall(startup=false){
  if(startup&&onBeach)return meetTrio(true);
  const v=savedView(),p=v?.pose;
  if(!v){
   if(!startup)ui.note('暂无收藏');return
  }
  stop();held.clear();
  stand();
  if(!(startup&&account)&&choices.perspective.includes(v.perspective))options.perspective=v.perspective;
  ui.perspective(options.perspective);
  if(p[5]==='seat'||p[5]==='lounger'||(!path.allowed(p[0],p[1])&&p[5]!=='bed')){p.splice(0,6,...locationPresets.home)}
  setPose(p);if(atDesk()&&others.occupied(deskSpot().id))vacantDesk();zoom=clamp(Number(v.zoom)||0,-6,30);
  if(!startup)ui.note('已恢复机位');
 }
 function enterQuiet(){
  stop();held.clear();quiet=true;ui.hide(true);ui.$('reveal').title='退出静驻  Esc';
 }
 function leaveQuiet(){
  if(!quiet)return;quiet=false;ui.hide(false);ui.$('reveal').title='显示界面';lastSeen=performance.now();lastUi=-1;
 }
 function setRay(x,y){pointer.set(x/innerWidth*2-1,1-y/innerHeight*2);row.setFromCamera(pointer,camera)}
 function pick(x,y){
  setRay(x,y);row.far=120;
  const hits=row.intersectObjects(hotspots,true);
  const peer=mode==='draw'||mode==='lantern'||mode==='stone'?null:others.pick(row.ray,Math.min(32,hits[0]?.distance??32),path.surface,player);
  if(peer)return {tag:'peer',item:peer};
  for(const hit of hits){
   let p=hit.object,item,visible=true;
   while(p){if(!p.visible){visible=false;break}if(p.userData.hotspot)item=p;p=p.parent}
   if(!item||!visible)continue;
   const tag=item.userData.hotspot;
   if(Object.hasOwn(relicNames,tag)&&(!atRest()||!relics.near(tag)))continue;
   if(tag==='postmark'){if(atRest()&&mail.close(item))return {tag,item};continue}
   if(tag==='discovery'){if(atRest()&&quests.close(item.userData.trail))return {tag,item};continue}
   if(tag==='resident'){
    if(atRest()&&player.distanceTo(hit.point)<4)return {tag,item};
    continue
   }
   if(tag==='shop'||tag==='cinema'&&cinema.active())return {tag,item};
   if(tag==='club'&&(!atRest()||nearClub()<0))continue;
   if(!local.can(tag,item,t))continue;
   if(tag!=='tower'&&tag!=='board'&&player.distanceTo(hit.point)>3.8)continue;
   if(tag!=='tower'&&!(tag==='window'&&hit.point.z<12)&&inside(player)!==inside(hit.point)&&Math.abs(hit.point.z-11.5)>.45&&Math.abs(hit.point.x)>1.12)continue;
   return {tag,item};
  }
  return null
 }
 function stand(){
  if(seat){
   if(posture==='sun'){viewing=null;walkLook=null}
   if(seat.kind==="club"||posture==='sun')ui.perspective(options.perspective);
   if(!shift?.leaving){
    shift={start:t,from:player.clone(),to:seat.approach,leaving:true};
    seat=null;pitchGoal=-.105;
   }
  }
  if(posture==='bed')shift={start:t,from:player.clone(),to:{x:-2,z:16.27},leaving:true};
  if(posture==='lounger')player.x=2.61;
  posture='stand';
 }
 function liftPen(){lastInk=null;pier.draw(null)}
 function stop(){
  reading=false;salutation=null;walkLook=null;
  if(tableUse){
   if(tableUse.online)others.reserve(tableUse.ticket,true);
   tableUse=null;
  }
  if(mode==='draw'&&priorView){turnTo(yawGoal,priorView.pitch,.52);zoom=priorView.zoom;priorView=null}
  if(watch){
   // A bird may leave the observation radius before the normal pull-back.
   // Remember the rendered eye, including any interrupted transition.
   if(watch.weight>.001){
    const span=camera.position.distanceTo(player)+(options.perspective==='third'?3.4:0);
    returnView={eye:camera.position.clone(),rotation:camera.quaternion.clone(),
     elapsed:0,duration:clamp(span*.145,.55,1.14),amount:0,hidden:!avatar.root.visible};
   }
   zoom=watch.zoom;turnTo(watch.yaw,watch.pitch,.49);watch=null;observed=null
  }
  if(mode==='fish'&&state.fishing){state.fishing=null;save()}
  if(motion?.restorePitch!=null&&motion.action!=='observe'&&!motion.freeLook)turnTo(yawGoal,motion.restorePitch,.45);
  if(motion?.action==='castle'&&motion.progress<.73){
   if(motion.previous)tasks.castle=motion.previous;else delete tasks.castle;save();
  }
  motion=null;arrival=null;state.holdingRod=false;fx.goal([],t);
  route=[];mode='';tour=0;pauseUntil=0;liftPen();canvas.classList.remove('ink');ui.hover('',0,0);lastUi=-1
 }
 function writeHere(){
  if(mode==='draw'){stop();return}
  const {x,z}=player;
  if(!path.sand(x,z,t)){
   ui.note('请走到干沙上');return
  }
  stop();stand();held.clear();priorView={pitch:pitchGoal,zoom};
  mode='draw';zoom=0;pitchGoal=-1.18;
  // Aim at a dry patch within reach without moving the player's feet.
  for(const turn of [0,.62,-.62,1.23,-1.23,1.72,-1.72,2.46,-2.46,Math.PI]){
   const a=yawGoal+turn;
   if(path.sand(x+Math.sin(a)*1.18,z-Math.cos(a)*1.18,t)){yawGoal=a;break}
  }
  canvas.classList.add('ink');ui.note(handheld?'拖写 · 双指转向':'左键写字 · 右键转向',3900);
 }
 // Companions are local actors. They do not occupy multiplayer seats or
 // change presence counts. The centre character is the regular player.
 function leaveTrio(){
  if(!group)return;
  for(const slot of group.guests)slot.actor.dispose();
  scene.remove(group.fill);
  if(camera.view?.enabled)camera.clearViewOffset();
  if(group.posing)zoom=0;
  closeup.hidden=true;
  letter.visible=false;group=null;
 }
 function meetTrio(startup=false){
  if(!fashion.trio.includes(options.kind)||!canVisit())return;
  const pose=[meeting.x,meeting.z,1.59,0,-.016,'stand'];
  viewing=null;
  options.perspective='third';ui.perspective('third');
  if(startup)setPose(pose);else teleport(pose);
  if(!letter)letter=avatar.airmail();
  // A warm pool of light on the sand keeps the faces legible after dark.
  // The scene still follows the regular weather, tide and Beijing clock.
  const fill=new T.PointLight(0xffe6c6,0,6.7,2);
  fill.position.set(meeting.x-.62,path.surface(meeting.x,meeting.z)+2.76,meeting.z+2.57);
  scene.add(fill);
  group={guests:[],posing:true,fill,inset:0};
  env.sailEpoch??=t;
  ui.$('toast').style.opacity='0';
  if(startup){
   const hint=ui.$('onboard');
   hint.classList.add('trioHint');
   hint.textContent=handheld?'点左上角换人 · 拖动环顾 · 点地行走':'C 换人 · 拖动环顾 · WASD 行走';
  }
  camera.fov=groupLens();camera.updateProjectionMatrix();
 }
 function groupLens(){
  const aspect=(innerWidth-group.inset)/innerHeight;
  const full=clamp(Math.atan(Math.max(innerHeight<710?.409:.369,.405/aspect))*360/Math.PI,39,111);
  const near=clamp(2*Math.atan(.087/aspect)*180/Math.PI,10.8,32);
  return Math.max(7.6,zoom<=0?full-zoom:zoom<=26?T.MathUtils.lerp(full,near,zoom/26):near-(zoom-26)*.68);
 }
 function poseTrio(detail,third,moved,dt){
  const dist=Math.hypot(player.x-meeting.x,player.z-meeting.z);
  if(dist>14||!fashion.trio.includes(options.kind)){leaveTrio();return}
  if(group.posing&&(moved>1e-5||dist>.04||posture!=='stand'||motion||jumpStart!==null||!third)){
   group.posing=false;zoom=0;
  }
  // Keep the cast centred in the part of the screen beside the closet.
  const drawer=group.posing&&ui.page==='profile'&&innerWidth>=860&&!ui.off?
   Math.min(innerWidth*.46,ui.$('panel').getBoundingClientRect().right+14):0;
  const inset=T.MathUtils.lerp(group.inset,drawer,options.motion==='still'?1:1-Math.exp(-dt*17));
  group.inset=Math.abs(inset-drawer)<.35?drawer:inset;
  if(group.inset)camera.setViewOffset(innerWidth,innerHeight,-group.inset*.5,0,innerWidth,innerHeight);
  else if(camera.view?.enabled)camera.clearViewOffset();
  const near=zoom>=20;
  closeup.hidden=!group.posing||!!ui.page;
  if(group.near!==near){
   group.near=near;closeup.setAttribute('aria-pressed',String(near));
   closeup.querySelector('span').textContent=near?'看合影':'看近景';
  }
  group.fill.intensity=(16.5*env.night+1.4*env.dusk)*(1-T.MathUtils.smoothstep(dist,6,13));
  if(group.posing){
   detail.group=true;detail.yaw=Math.PI;detail.hideName=true;
   const head=options.kind==='reef'?1.522:options.kind==='sylph'?1.445:1.418;
   const mid=camera.aspect<.8?.16:0;
   detail.focus=T.MathUtils.lerp(.878,head-mid,clamp(zoom/26,0,1))+.024*Math.max(0,zoom-26);
   detail.portrait=!detail.gesture;
  }
  let n=0;letter.visible=false;
  for(const kind of fashion.trio){
   if(kind===options.kind)continue;
   const side=n?1:-1,name=fashion.names[kind];
   let slot=group.guests[n];
   if(!slot)slot=group.guests[n]={kind,actor:avatar.createGuest(kind,name)};
   if(slot.kind!==kind){
    slot.kind=kind;slot.actor.setIdentity(kind,name);slot.actor.reset();
   }
   // Isolate the selected traveller in a tight portrait. Keep both companions
   // in memory for the return to the wide shot, without arms at the edges.
   slot.actor.root.visible=!(group.posing&&zoom>=20);
   if(!slot.actor.root.visible){n++;continue}
   const x=meeting.x+.93*side,z=meeting.z-.12,artYaw=.17*side;
   slot.actor.update(x,path.surface(x,z),z,Math.PI+artYaw,'stand',0,t+.46*(n+1),dt,
    {hideName:true,portrait:true,artYaw});
   if(kind==='postie')holdLetter(slot.actor);
   n++;
  }
 }
 // Hide a companion only while they cross the line between the player and
 // the follow camera. A wider exit margin avoids flicker at the shoulder.
 function clearSightline(){
  const dx=camera.position.x-player.x,dz=camera.position.z-player.z;
  const span=dx*dx+dz*dz;
  if(span<.05)return;
  for(const slot of group.guests){
   const p=slot.actor.root.position,ax=p.x-player.x,az=p.z-player.z;
   const u=clamp((ax*dx+az*dz)/span,0,1);
   const radius=(slot.kind==='reef'?.47:.404)+(slot.blocking?.095:0);
   slot.blocking=Math.hypot(ax-u*dx,az-u*dz)<radius;
   if(slot.blocking){
    slot.actor.root.visible=false;
    if(slot.kind==='postie')letter.visible=false;
   }
  }
 }
 function holdLetter(actor){
  actor.hand(letter.position,-1);
  letter.position.x-=.083;letter.position.y+=.056;letter.position.z+=.002;
  letter.rotation.set(.035,-.021,.248);letter.visible=true;
 }
 function setPose([x,z,h,y,p,s]){
  leaveTrio();
  jumpStart=null;jump=0;
  returnView=null;shift=null;seat=null;climb=null;lookout=0;pan=panHeight=focusBoard=0;player.set(x,path.surface(x,z)+h,z);posture=s;
  avatar.reset();lastDirection=y;
  yaw=yawGoal=y;pitch=pitchGoal=p;zoom=0;lastSeen=performance.now();lastMove=t;shadowAt=-1;
 }
 function teleport(name){
  stop();stand();held.clear();ui.open('');
  setPose(Array.isArray(name)?name:locationPresets[name]);
  if(options.motion==='normal'){ui.$('fade').style.transition='none';ui.$('fade').style.opacity='.61';transition=1}
 }
 const msLeft=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+' 分 '+String(s%60).padStart(2,'0')+' 秒'};
 function count(key){const item=tasks[key];return !item?'未开始':item.end<Date.now()?'已完成':msLeft(item.end-Date.now())}
 function timer(k,ms){const start=Date.now();tasks[k]={start,end:start+ms};save()}
 function travelTo(p,onArrival=null){
  route=path.route(shift?.leaving?shift.to:player,p);
  const end=route[route.length-1];
  if(!end||onArrival&&Math.hypot(end.x-p.x,end.z-p.z)>.27){
   arrival=null;route=[];fx.goal([],t);ui.note('无法到达');return false
  }
  fx.goal(route,t);arrival=onArrival?{end,perform:onArrival}:null;
  const high=p=>['stairs','top'].includes(cape.zone(p.x,p.z));
  if(high(player)!==high(end)){
   if(!arrival)arrival={end,perform:()=>{}};
   arrival.dest=climb={dir:high(end)?1:-1,weight:0};
  }
  return true;
 }
 function walkTo(dest,heading,look,title){
  stop();stand();held.clear();
  if(state.door<.75&&inside(player)!==inside(dest))state.door=doorGoal=1;
  const finish=()=>{
   turnTo(heading,look,.62);
   lastDirection=heading;lastUi=-1;
  };
  if(Math.hypot(player.x-dest.x,player.z-dest.z)<.16){finish();return true}
  if(!travelTo(dest,finish))return false;
  arrival.title=title;return true;
 }
 // Keep a third-person follow camera outside the stair rail. A straight
 // backwards camera ray can hit the core during a reverse turn.
 function stairCamera(third,dt){
  if(!climb)return;
  const {x,z}=cape.center;
  const dx=player.x-x,dz=player.z-z,r=Math.hypot(dx,dz);
  if(r>5.4&&!climb.weight&&!arrival){climb=null;return}
  const target=arrival&&third&&arrival.dest===climb?1-T.MathUtils.smoothstep(r,3.95,5.28):0;
  climb.weight=T.MathUtils.clamp(climb.weight+clamp(target-climb.weight,-dt*.52,dt*.66),0,1);
  if(!climb.weight){
   if(!arrival)climb=null;
   return;
  }
  if(!third)return;
  const k=T.MathUtils.smoothstep(climb.weight,0,1);
  const theta=Math.atan2(dz,dx),dir=climb.dir;
  const behind=theta-.80*dir;
  const floor=player.y-1.59,reach=Math.max(4.7,r+.7);
  const aim=new V(x+r*Math.cos(theta+.16*dir),floor+1.06+.29*dir,z+r*Math.sin(theta+.16*dir));
  const where=new V(x+reach*Math.cos(behind),floor+2.61-.64*dir,z+reach*Math.sin(behind));
  const entering=target>=climb.weight&&target>0&&climb.start;
  if(entering){
   // Sweep around the walker instead of crossing through them on a U-turn.
   const a=climb.start,b=where.clone().sub(player),base=Math.atan2(a.z,a.x);
   const turn=angle(Math.atan2(b.z,b.x)-base);
   if(!climb.turn&&Math.abs(turn)>2.70)climb.turn=dir<0?Math.PI:-Math.PI;
   climb.turn+=angle(turn-climb.turn);
   const arm=T.MathUtils.lerp(Math.hypot(a.x,a.z),Math.hypot(b.x,b.z),k);
   camera.position.set(Math.cos(base+k*climb.turn)*arm,T.MathUtils.lerp(a.y,b.y,k),Math.sin(base+k*climb.turn)*arm).add(player);
   camera.lookAt(aim.lerp(climb.aim.clone().add(player),1-k));
  }else{
   const q=camera.quaternion.clone();
   camera.position.lerp(where,k);camera.lookAt(aim);camera.quaternion.slerp(q,1-k);
  }
  if(k>.5)avatar.root.visible=true;
 }
 function tourWest(){
  if(cape.zone(player.x,player.z)==='top')walkTo(cape.base,1.53,-.21,'下塔');
  else walkTo(cape.top,1.51,-.208,'登灯塔');
  if(arrival&&!arrival.dest)arrival.dest=climb={dir:arrival.title==='下塔'?-1:1,weight:0};
 }
 function restAt(s){
  if(!s||others.occupied(s.id)){ui.note('座位已被占用');return}
  stop();stand();held.clear();
  if(s.kind==='chair'&&s.id>=48)cinema.unlock();
  const angler=s.kind==='fishing',bench=s.kind==='bench';
  const lieDown=()=>{
   if(others.occupied(s.id)){ui.note('座位已被占用');return}
   seat=s;posture=angler?'angler':bench?'chair':'sun';shift={start:t,from:player.clone(),to:s,leaving:false};
   const screen=s.kind==='chair'&&s.id>=48;
   if(posture==='sun'){
    viewing=null;ui.perspective('first');zoom=0;
    ui.note('拖动画面环顾四周 · 点起身离开')
   }
   turnTo(screen?Math.atan2(cinema.center[0]-s.x,s.z+.58-cinema.center[1]):s.yaw||0,angler?-.17:bench?-.12:screen?.19:.03,.32);lastMove=t;
   if(angler){ui.note('钓位 '+s.name+' · 点钓鱼抛竿');return}

  };
  if(Math.hypot(player.x-s.approach.x,player.z-s.approach.z)<.12)lieDown();
  else if(travelTo(s.approach,lieDown))arrival.title=angler?'前往钓位 '+s.name:bench?'走向长凳':'前往'+(s.kind==='mat'?'沙垫':'躺椅');
 }
 function angle(d){return Math.atan2(Math.sin(d),Math.cos(d))}
 function aimAt(x,z){return Math.atan2(x-player.x,player.z-z)}
 function begin(action,x,z,extra={}){
  const a=aimAt(x,z);
  walkLook=null;
  motion={action,x,z,progress:0,yaw:a,nonce:++nonce,start:t,restorePitch:motion?.restorePitch??pitchGoal,...extra};
  if(action!=='observe'){
   const look=action==='castle'?-.59:action==='lantern'?-.44:action==='stone'?-.24:mode==='ritual'?-.80:-.18;
   turnTo(a,look,.24);
   if(mode==='ritual')motion.start=t+Math.max(0,walkLook.duration-.23);
  }
 }
 function fish(finish=false){
  if(['base','stairs','top'].includes(cape.zone(player.x,player.z))){ui.note('请到海边垂钓');return}
  if(mode==='fish'&&motion){
   if(motion.action==='reel')return;
   if(motion.action==='cast'){if(finish)stop();return}
   const caught=!!state.fishing&&Date.now()>=state.fishing.end;
   begin('reel',motion.x,motion.z,{caught});state.fishing=null;save();
   ui.note(caught?'咬钩了':'已收线');return;
  }
  if(finish){stop();return}
  stop();if(seat?.kind!=='fishing')stand();held.clear();mode='fish';
  const cast=()=>{
   const jetty=path.pier(player.x,player.z);
   let x=player.x+1.5*Math.sin(yaw),z=Math.min(player.z-6.8,ocean.coast(x)-4);
   if(seat?.aim){({x,z}=seat.aim)}
   else if(jetty&&player.z< -13.48)z=-25;
   else if(jetty){
    x=player.x+(player.x<-2?-5:5);z=Math.min(player.z-3,ocean.coast(x)-3);
    if(z< -14)z=-12.4;
   }
   if(pier.contains(x,z))x=x<-2?-4.45:.45;
   state.holdingRod=true;
   account?.request('cast').catch(e=>ui.note(e.message));begin('cast',x,z);mail.remember('cast');ui.note('浮标下沉时收竿');
  };
  cast();
 }
 function focusOf(o){
  const anchor=o.userData.focus;
  if(anchor?.isObject3D)return anchor.getWorldPosition(new V());
  const p=o.getWorldPosition(new V());
  p.y+=o.userData.hotspot==='cat'?.25:.074;
  return p;
 }
 function observe(item){
  if(!item)item=local.animal();
  if(!item)return;
  stop();stand();held.clear();mode='observe';watch={zoom,pitch:pitchGoal,yaw:yawGoal};observed=item;
  const point=item.getWorldPosition(new V());begin('observe',point.x,point.z);
  const tag=item.userData.hotspot;
  if(tag==='cat')state.cat=0;
 }
 function animateAction(){
  if(!motion)return;
  const m=motion,a=m.action;
  if(a==='observe'&&(!observed?.visible||player.distanceTo(focusOf(observed))>5.2)){stop();return}
  if(a==='fish'){m.bite=!!state.fishing&&Date.now()>=state.fishing.end;return}
  const u=m.progress=clamp((t-m.start)/fx.durations[a],0,1);
  if(a==='observe'&&observed){
   const point=focusOf(observed);
   const distance=Math.max(.24,Math.hypot(point.x-player.x,point.z-player.z));
   m.x=point.x;m.z=point.z;m.yaw=aimAt(m.x,m.z);
   yawGoal+=angle(m.yaw-yawGoal)*.24;
   pitchGoal=Math.atan2(point.y-player.y,distance);
   zoom=watch.zoom+(Math.max(0,fov-(camera.aspect<.85?78:49))-watch.zoom)*T.MathUtils.smoothstep(u,0,.22)*(1-T.MathUtils.smoothstep(u,.84,1));
   if(!m.reacted&&u>.36){observed.userData.react?.();m.reacted=true}
  }
  if(a==='lantern'&&u>=.68&&!m.sent){journal.lamps++;save();mail.remember('lamp');m.sent=true;soundscape.ring()}
  if(u<1)return;
  if(a==='cast'){
   if(!state.fishing){const start=Date.now();state.fishing={start,end:start+8500+Math.round(Math.random()*13500)};save()}
   begin('fish',m.x,m.z,{freeLook:m.freeLook});
  }else if(a==='reel'){
   if(m.caught){if(!account)journal.fish++;chest.add('fish');save();soundscape.ring()}
   stop()
  }else{
   if(a==='brew')timer('tea',120000);
   if(a==='drink'&&tasks.tea?.end<=Date.now()){delete tasks.tea;journal.cups++;save();mail.remember('tea')}
   if(a==='light')timer('incense',600000);
   stop();
  }
 }
 function buildAt(p){
  const turn=aimAt(p.x,p.z);
  const start=()=>{
   const previous=tasks.castle;timer('castle',13500000);Object.assign(tasks.castle,{x:p.x,z:p.z,tideAt:tasks.castle.start+10800000});save();
   begin('castle',p.x,p.z,{previous});
  };
  if(Math.hypot(player.x-p.x,player.z-p.z)<1.33){start();return}
  for(const d of [0,.5,-.5,1,-1,1.6,-1.6,Math.PI]){
   const x=p.x-Math.sin(turn+d)*1.04,z=p.z+Math.cos(turn+d)*1.04;
   if(path.sand(x,z,t)){travelTo({x,z},start);return}
  }
  ui.note('空地不足');
 }
 function releaseAt(x,z){
  if(path.pier(player.x,player.z)){
   if(player.z>ocean.coast(player.x)-1.3){
    travelTo({x:-2,z:ocean.coast(-2)-2.1},()=>releaseAt(x,z));return
   }
   const point=pier.launch(player.x,player.z),drop=()=>begin('lantern',point.x,point.z);
   if(point.approach)travelTo(point.approach,drop);else drop();
   return
  }
  const px=clamp(x,player.x-3.5,player.x+3.5);
  const drop=()=>begin('lantern',px,ocean.shore(px,t)-.24);
  const edge=ocean.shore(px,t);
  if(Math.hypot(px-player.x,edge-player.z)<1.48)drop();
  else{
   const bank={x:px,z:Math.max(ocean.coast(px)-1.23,edge+.35)};
   if(Math.abs(px+2)<1.4||!path.allowed(bank.x,bank.z)||ocean.inPool(bank.x,bank.z)){
    ui.note('请选择开阔水面');return
   }
   travelTo(bank,drop);
  }
 }
 function ritual(tag){
  if(!local.can(tag,null,t)||mode||motion||shift||seat||arrival||route.length||others.busy())return;
  const now=Date.now(),light=tag==='incense';
  if(light&&tasks.incense?.end>now)return;
  if(!light){
   if(!tasks.tea&&tag==='cup'){ui.note('请先泡茶');return}
   if(tasks.tea?.end>now)return;
  }
  const dest=light?{x:.12,z:7.64}:{x:.96,z:8.76};
  const act=light?'light':tasks.tea?'drink':'brew';
  stop();stand();held.clear();mode='ritual';
  const start=()=>{
   if(Math.hypot(player.x-dest.x,player.z-dest.z)>.03||!local.can(tag,null,t)){stop();return}
   begin(act,light?.55:.96,light?7.64:7.85);
  };
  const use=tableUse={online:others.online(),ticket:++tableTicket,until:clock.now()+11600};
  function approach(){
   if(Math.hypot(player.x-dest.x,player.z-dest.z)<.021)start();
   else if(travelTo(dest,start))arrival.title='走到桌边';
   else stop();
  }
  if(!use.online){approach();return}
  others.reserve(use.ticket).then(status=>{
   if(tableUse!==use){if(status===204)others.reserve(use.ticket,true);return}
   if(status!==204){stop();ui.note(status===409?'茶桌使用中':status===422?'请走近茶桌':'联机中断');return}
   approach();
  });
 }
 function lieOnBed(){
  if(posture==='bed'){stop();stand();return}
  stop();stand();held.clear();
  const start=()=>{
   const [x,z]=locationPresets.bed;
   posture='bed';shift={start:t,from:player.clone(),to:{x,z},leaving:false};
   turnTo(.2,.15);
  };
  if(travelTo({x:-2,z:16.27},start))arrival.title='走到床边';
 }
 function tap(a,item){
  if(a==='isleMeet')return meetTrio();
  if(a==='trioZoom'&&group?.posing){zoom=zoom>=20?0:26;return}
  if(a==='postHtml')return mail.html();
  if(a==='postCmd')return mail.handle(item);
  if(a==='postmark'&&atRest())return mail.inspect(item);
  if(a==='songs')return ui.open('songs');
  if(a==='playlist')return {titles:soundscape.titles(),current:soundscape.title(),on:state.radio};
  if(a==='skipMusic'||/^track\d+$/.test(a)){
   try{
    if(!state.radio&&!soundscape.toggle('music'))return ui.note('无法播放配乐');
    ui.note('正在播放 · '+soundscape.skip(a==='skipMusic'?undefined:+a.slice(5)))
   }catch{ui.note('无法播放配乐')}
   return
  }
  if(a==='closetHtml')return fashion.closet(chest.bag());
  if(a==='groveHtml')return memorial.html();
  if(['openGrove','groveVisit','myPlant','openPlantBag'].includes(a)||/^sapling\d+$/.test(a))return canVisit()&&memorial.handle(a);
  if(a==='puzzleHtml')return quests.puzzle(mail.scrap);
  if(a.startsWith('solve'))return quests.solve(a);
  if(a==='discovery'&&canVisit())return quests.discover(item.userData.trail);
  if(a==='residentData')return conversation;
  if(a==='resident'){
   const resident=item||neighbors.near(player);
   conversation=neighbors.interact(resident);
   const aside=conversation&&quests.hint(resident.userData.name);
   if(conversation&&aside)conversation={...conversation,text:conversation.text+'　'+aside};
   if(conversation){conversation=mail.chat(resident.userData.name,conversation);ui.open('resident')}else ui.note('走近一点，和岛民聊聊');
   return
  }
  if(a==='nightWalk'||a==='acceptVisit'){
   if(!canVisit())return;
   a=a==='nightWalk'?'lantern':conversation?.action;if(!a)return;
   if(a==='lantern')teleport([-2,-4.18,1.59,0,-.23,'stand']);
   if(a==='draw')teleport([2.5,1.3,1.59,0,-.38,'stand'])
  }
  if(a==='shopHtml')return chest.shop();
  if(a==='shop'){
   if(!canVisit())return;
   if(market.near(player)){ui.$('toast').style.opacity='0';chest.openShop()}else marketAction('viewShop');return
  }
  if(a==='feed')return chest.food()?chest.handle('use:food'):marketAction('shop');
  if(a==='cinema'){
   if(!canVisit())return;
   cinema.unlock();
   const here=seat?.kind==='chair'&&seat.id>=48&&player.z<6;
   if(!here)teleport([cinema.center[0],-1.46,1.59,0,.29,'stand']);
   else {yawGoal=Math.atan2(cinema.center[0]-player.x,player.z-cinema.center[1]);pitchGoal=.19}
   frameVisit(null,here?0:.627);
   mail.remember('movie');ui.note('海边放映 · '+cinema.title(clock.now()));return
  }
  if(a==='chestHtml')return chest.html();
  if(a==='chestCmd')return chest.handle(item);
  if(a==='clubHtml')return lounge.html();
  if(a==='clubCmd')return lounge.handle(item);
  if(a==='club')return lounge.open(item?.userData?.room,item?.userData?.beacon);
  if(a==='patronHtml')return gifts.html();
  if(a==='patronCmd')return gifts.handle(item);
  if(a==='kept')return gifts.handle('book');
  if(Object.hasOwn(relicNames,a))return gifts.open(a,item?.userData?.keepsakeSlot);
  if(a==='byFrame')return local.byFrame();
  if(a==='localMenu')return nearby().menu;
  if(a==='conditions')return ui.$('weatherLabel').textContent;
  if(a==='atTop')return cape.zone(player.x,player.z)==='top';
  if(a==='capacity')return pier.spots.filter(s=>s!==seat&&!others.occupied(s.id)).length;
  if(a==='peers')return {selected,people:others.list(),online:others.online()};
  if(a==='scheduleData'){const now=clock.now();return {now,...program.at(now),time:program.time,remaining:program.remaining}}
  if(a==='features'||a==='scenes')return extensions.menu(a==='features'?'feature':'scene');
  lastSeen=performance.now();lastUi=-1;
  if(quiet){leaveQuiet();return}
  if(a==='interact'){
   const first=nearby().items.find(item=>!item[2]);if(first)tap(first[0]);return
  }
  if(/^(weather|tide|time)-/.test(a)||a==='rainview'||a==='goldview')return;
  if(a==='collect'){item=local.shell();if(!item)return;a='shell'}
  if(a==='sitbench'){const spot=local.free(cape.benches);if(!spot)return;item={userData:{spot}};a='bench'}
  const physical=['rock','fish','stone','castle','lantern','draw','tea','cup','incense','bed','sunbed','bench','fishseat','sunbathe','observe','cat','crab','bird','shell','findfish'];
  if(physical.includes(a)){
   if(shift||arrival||route.length||mode&&!(mode==='fish'&&a==='fish'||mode==='draw'&&a==='draw'))return;
   if(seat&&!['sunbed','bench','fishseat'].includes(a)&&!(a==='fish'&&seat.kind==='fishing'||a==='sunbathe'&&['chair','mat','terrace'].includes(seat.kind)))return;
  }
  if(!(a==='fish'&&mode==='fish'||a==='draw'&&mode==='draw'||a==='sunbathe'&&seat)&&!local.can(a,item,t))return;
  if(a.startsWith('ext:'))return extensions.activate(a.slice(4),item);
  if(a==='peer'){
   if(item&&!others.list().some(p=>p.id===item)){ui.note('对方已离开');return}
   selected=item||'';ui.open('social');return;
  }
  if(Object.hasOwn(signs,a)){greet(a);return}
  if(a==='passport'&&account){account.card();return}
  if(a==='rename'&&account){account.editName();return}
  if(a==='rename'){
   const name=cleanName(item);if(!name){ui.note('请输入昵称');return}
   options.nickname=name;write('cove.prefs',options);others.identity();ui.note('你好，'+name+'。');return
  }
  if(a.startsWith('kind-')&&kinds.includes(a.slice(5))){
   options.kind=a.slice(5);options.perspective='third';ui.perspective('third');
   write('cove.prefs',options);others.identity();avatar.reset();return
  }
  if(posture==='sun'&&(a==='perspective'||a.startsWith('perspective-'))){ui.note('躺下时可以左右拖动，起身后恢复原视角');return}
  if(seat?.kind==='club'&&(a==='perspective'||a.startsWith('perspective-'))){ui.note('离桌后恢复原视角');return}
  if(viewing&&(a==='perspective'||a.startsWith('perspective-'))){viewing=null;if(a==='perspective')options.perspective='first'}
  if(a==='perspective')options.perspective=options.perspective==='first'?'third':'first';
  if(a==='perspective'||a.startsWith('perspective-')){
   write('cove.prefs',options);ui.perspective(options.perspective);
   avatar.reset();liftPen();shadowAt=-1;
   ui.note(options.perspective==='third'?'第三人称':'第一人称');return;
  }
  if(a.includes('-')){write('cove.prefs',options);if(a.startsWith('quality-')){autoLow=false;scale=1;resize()}return}
  switch(a){
   case 'tower':tourWest();break;
   case 'villa':walkTo(club.lobby,club.lobby.yaw,club.lobby.pitch,'去棋牌别墅');break;
   case 'forest':walkTo({x:-50,z:19.6},Math.PI,.105,'去山顶纪念林');break;
   case 'hall':{const p=club.lobby;teleport([p.x,p.z,1.59,p.yaw,p.pitch,'stand']);break}
   case 'grove':walkTo(cape.grove,Math.PI,-.13,'去林间野餐地');break;
   case 'toDeck':walkTo({x:.96,z:9.13},0,-.63,'去露台茶桌');break;
   case 'toPier':walkTo({x:-2,z:-12.8},0,-.14,'去海上钓台');break;
   case 'garden':walkTo(cape.garden,-1.39,.18,'去花田');break;
   case 'exitdesk':walkTo({x:1.3,z:-2.55},.47,-.1,'去海滩');break;
   case 'watchshow':{
    const calendar=program.at(clock.now()),event=calendar.current||calendar.next;
    const tag=event.type;
    if(tag==='fireflies'||tag==='butterflies')teleport('field');
    else if(tag==='glowtide')teleport('shallows');
    else if(tag==='sails')teleport([-2,-18.79,1.59,0,-.065,'stand']);
    else if(tag==='whale'||tag==='dolphins')extensions.activate('dolphins');
    else {extensions.activate('watch');if(['kites','balloons','aurora','stars','lanterns'].includes(tag))pitchGoal=.23}
    break;
   }
   case 'board':approachBoard();break;
   case 'bench':case 'fishseat':{
    const spot=item?.userData?.spot;
    if(spot&&spot===seat){stop();stand()}else if(spot)restAt(spot);
    break;
   }
   case 'findfish':{
    const spot=local.free(pier.spots);
    if(spot)restAt(spot);else ui.note('钓位已满，可在岸边钓');
    break;
   }
   case 'beachclub':teleport(a);ui.note('点击空椅或沙垫');break;
   case 'sunbed':if(item?.userData?.seat===seat){stop();stand()}else restAt(item?.userData?.seat);break;
   case 'sunbathe':if(seat)stand();else restAt(local.free(local.seats));break;
   case 'windowseat':vacantDesk(item?.userData?.deskIndex);break;
   case 'pool':teleport('pool');break;
   case 'bookmark':if(mode==='draw')ui.note('请先结束写沙');else remember();break;
   case 'recall':recall();break;
   case 'forget':if(account){write('cove.view',null);break}ui.note(write('cove.view',null)?'已取消收藏':'无法取消收藏，请检查浏览器存储权限。');break;
   case 'mount':snapshot='mount';break;
   case 'unmount':photo='';write('cove.photo',null);usePhoto(null);ui.note('已还原挂画');break;
   case 'hasphoto':return !!photo;
   case 'hasview':return !!savedView();
   case 'quiet':enterQuiet();break;
   case 'wake':leaveQuiet();break;
   case 'surf':case 'reef':case 'pine':case 'inlet':
   case 'home':case 'room':case 'coast':case 'meadow':case 'pier':teleport(a);break;
   case 'bed':lieOnBed();break;
   case 'tea':case 'cup':case 'incense':ritual(a);break;
   case 'door':
    if(route.length||shift||motion)break;
    if(doorGoal&&Math.abs(player.z-11.42)<.4&&Math.abs(player.x)<1.15){ui.note('请先离开门口');break}
    doorGoal=1-doorGoal;break;
   case 'lamp':state.lamp=!state.lamp;manualLamp=true;ui.note(state.lamp?'已开灯':'已关灯');break;
   case 'window':if(item)house.toggleWindow(item);break;
   case 'chime':state.chime=0;soundscape.ring();break;
   case 'book':case 'card':ui.open(a);break;
   case 'snap':snapshot=true;break;
   case 'cat':case 'crab':case 'bird':case 'observe':observe(item);break;
   case 'shell':if(item?.visible&&pier.shells.includes(item))chest.add('shell',pier.shells.indexOf(item));break;
   case 'fish':fish();break;
   case 'rock':case 'stone':case 'lantern':{
    if(path.deck(player.x,player.z)||player.z>5||['base','stairs','top'].includes(cape.zone(player.x,player.z))){ui.note('请靠近水边');break}
    stop();stand();held.clear();mode=a==='lantern'?'lantern':'stone';
    ui.note(mode==='lantern'?'点水面放灯':'点水面打漂');break;
   }
   case 'castle':
    if(item&&tasks.castle?.end>Date.now()){ui.note('沙堡还剩 '+count('castle'));break}
    if(!path.sand(player.x,player.z,t)){ui.note('请走到干沙上');break}
    stop();stand();held.clear();mode='castle';pitchGoal=Math.min(pitchGoal,-.46);
    ui.note('点干沙选址');break;
   case 'draw':writeHere();break;
   case 'rest':
    if(shift)break;
    held.clear();stop();if(posture==='stand'){posture='sit';pitchGoal=Math.min(.18,pitchGoal)}else{stand();pitchGoal=-.09}break;
   case 'wander':{
    stop();held.clear();stand();mode='wander';doorGoal=1;
    tour=player.z>5?0:player.x<-3?1:player.x>3?4:3;
    pauseUntil=t+(state.door<.8?.6:.02);ui.note('拖动结束散步');break;
   }
   case 'finish':if(mode==='fish')fish(true);else stop();break;
   case 'full':if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>ui.note('无法全屏'));else ui.note('无法全屏');break;
   case 'radio':case 'music':case 'sound':try{
    const waves=a==='sound',v=soundscape.toggle(waves?'waves':'music');
    ui.note(waves?(v?'海浪已开':'海浪已关'):v?'正在播放 · '+soundscape.title():'配乐已关')
   }catch{ui.note('无法播放环境声')}break;
   case 'notes':return '<p>茶　'+count('tea')+'<br>香　'+count('incense')+'<br>沙堡　'+count('castle')+'<br>钓鱼　'+(state.fishing?state.fishing.end<Date.now()?'咬钩了':'等鱼来':'鱼竿空闲')+'</p><p>拾贝 '+journal.shells.length+' 枚　喝茶 '+journal.cups+' 杯<br>放灯 '+journal.lamps+' 盏　渔获 '+journal.fish+' 条　放生 '+journal.released+' 条</p>';
  }
 }
 if(account)account.onName=name=>{options.nickname=name;others.identity();avatar.reset()};
 run=tap;
 function click(x,y){
  if(mode==='observe'){stop();return}
  if(mode==='ritual'||shift)return;
  if((motion||arrival)&&['stone','castle','lantern'].includes(mode))return;
  if(mode==='castle'){
   setRay(x,y);const p=path.intersect(row.ray,t);
   if(!p||p.water||Math.hypot(p.x-player.x,p.z-player.z)>5.5||Math.hypot(p.x-player.x,p.z-player.z)<.95||
      ![0,1,2,3,4,5,6,7].every(i=>path.sand(p.x+.69*Math.cos(i*Math.PI/4),p.z+.69*Math.sin(i*Math.PI/4),t))){
    ui.note('请选平坦干沙');return
   }
   buildAt(p);return
  }
  const hit=mode==='lantern'||mode==='stone'?null:pick(x,y);
  if(hit){tap(hit.tag,hit.item);return}
  setRay(x,y);const p=path.intersect(row.ray,t);if(!p)return;
  if(p.water){
   const z=Math.max(-40,p.z),X=clamp(p.x,-32,32);
   if((mode==='lantern'||mode==='stone')&&ocean.inPool(X,z)){ui.note('请避开潮池');return}
   if(mode==='stone')begin('stone',X,Math.min(z,ocean.shore(X,t)-.56));
   else if(mode==='lantern')releaseAt(X,z);
   else ocean.ripple(X,z,t);
   return;
  }
  if(p.x< -74||p.x>61||p.z>47||p.z< -19.1)return;
  stop();stand();
  if(inside(p)!==inside(player)&&state.door<.75)doorGoal=state.door=1;
  travelTo(p);
 }
 function ink(x,y){
  setRay(x,y);const p=path.intersect(row.ray,t);
  if(!p||p.water||!path.sand(p.x,p.z,t)||Math.hypot(p.x-player.x,p.z-player.z)>4.6){liftPen();return}
  if(lastInk){
   const n=Math.ceil(Math.hypot(p.x-lastInk.x,p.z-lastInk.z)/.045);
   for(let i=1;i<n;i++){
    if(!path.sand(lastInk.x+(p.x-lastInk.x)*i/n,lastInk.z+(p.z-lastInk.z)*i/n,t)){liftPen();break}
   }
  }
  others.stroke(p,lastInk);pier.draw(p);lastInk=p;
 }
 const touches=new Map();
 let pinch=0,pinchZoom=0,midX=0,midY=0;
 function distance(){const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.addEventListener('contextmenu',e=>{if(mode==='draw')e.preventDefault()});
 canvas.addEventListener('pointerdown',e=>{
  if(quiet){leaveQuiet();return}
  if(e.button!==0&&!(mode==='draw'&&e.button===2))return;
  ui.dismiss();lastSeen=performance.now();if(ui.page){if(ui.page!=='club'||!lounge.atTable())ui.open('');return}
  canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,drag:false,look:e.button===2});
  if(touches.size>=2){
   pinch=distance();pinchZoom=zoom;for(const p of touches.values()){p.drag=true;p.multi=true}
   const [a,b]=[...touches.values()];midX=(a.x+b.x)/2;midY=(a.y+b.y)/2;liftPen()
  }else if(mode==='draw'){route=[];liftPen()}
  ui.hover('',0,0)
 });
 canvas.addEventListener('pointermove',e=>{
  const x=e.clientX,y=e.clientY,p=touches.get(e.pointerId);
  if(!p){if(e.pointerType==='mouse'){cursor.x=x;cursor.y=y;cursor.pending=true}return}
  lastSeen=performance.now();
  const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
  if(touches.size>1){
   zoom=clamp(pinchZoom+(distance()-pinch)*.095,-6,30);
   if(mode==='draw'){
    const [a,b]=[...touches.values()],cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
    yawGoal-=(cx-midX)*.006;pitchGoal=clamp(pitchGoal+(cy-midY)*.004,-1.49,-.34);
    midX=cx;midY=cy;
   }
   return
  }
  if(p.multi)return;
  if(mode==='draw'&&!p.look){
   if(!p.drag&&Math.hypot(x-p.sx,y-p.sy)>3){p.drag=true;ink(p.sx,p.sy)}
   if(p.drag)ink(x,y);
   return;
  }
  if(Math.hypot(x-p.sx,y-p.sy)>4)p.drag=true;
  if(!p.drag)return;
  if(mode==='wander'||mode==='observe')stop();
  reading=false;walkLook=null;
  if(motion)motion.freeLook=true;
  const speed=(group?.posing?camera.fov:fov-zoom)*Math.PI/180/innerHeight*1.24;
  // Mouse directs the gaze. Touch and pen keep their existing grab-and-pan gesture.
  const direction=e.pointerType==='mouse'?1:-1;
  yawGoal+=direction*dx*speed;pitchGoal=clamp(pitchGoal-direction*dy*speed,-1.485,1.49);
 });
 const release=e=>{
  const p=touches.get(e.pointerId);touches.delete(e.pointerId);
  if(!p)return;
  if(mode==='draw'){
   if(!p.look&&!p.multi&&e.type==='pointerup'){
    if(p.drag)ink(e.clientX,e.clientY);
    else{
     setRay(e.clientX,e.clientY);const dest=path.intersect(row.ray,t);
     if(dest&&path.sand(dest.x,dest.z,t)){stand();travelTo(dest)}
    }
   }
   liftPen();return
  }
  if(e.type==='pointerup'&&!p.drag)click(e.clientX,e.clientY)
 };
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release);
 canvas.addEventListener('pointerleave',()=>{cursor.pending=false;ui.hover('',0,0)});
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom-e.deltaY*.026,-6,30);lastSeen=performance.now()},{passive:false});
 const moves=['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'];
 addEventListener('keydown',e=>{
  if(ui.$('olWindow')?.open||cinema.enlarged())return;
  if(e.target?.id==='spyClue'){
   if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();lounge.handle('tell')}
   if(e.key==='Escape')e.target.blur();
   return
  }
  if(e.target?.id==='seedName'||e.target?.name==='seedSpecies'){if(e.key==='Escape')ui.open('');return}
  if(e.target?.id==='patCode'||e.target?.id==='patName'){
   if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();gifts.handle(e.target.id==='patCode'?'redeem':'plant')}
   if(e.key==='Escape')ui.open('');
   return;
  }
  if(e.target?.tagName==='TEXTAREA'){if(e.key==='Escape')ui.open('');return}
  if(e.target?.tagName==='INPUT'){
   if(e.key==='Enter'&&!e.isComposing){tap('rename',e.target.value);ui.open('')}
   if(e.key==='Escape')ui.open('');
   return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.toLowerCase();lastSeen=performance.now();ui.dismiss();
  if(quiet){leaveQuiet();return}
  if(k==='escape'&&atlas.isOpen()&&!ui.page){atlas.toggle();return}
  if(k==='escape'){ui.hide(false);ui.open('');stop();if(seat&&seat.kind!=='club')stand();zoom=0;return}
  if(k==='i'&&!e.repeat){ui.open(ui.page==='chest'?'':'chest');return}
  if(k==='g'&&!e.repeat){ui.open(ui.page==='social'?'':'social');return}
  if(k==='b'&&!e.repeat){ui.open(ui.page==='schedule'?'':'schedule');return}
  if(k==='c'&&!e.repeat){ui.open(ui.page==='profile'?'':'profile');return}
  if(k==='z'&&!e.repeat){enterQuiet();return}
  if(k==='p'&&!e.repeat){ui.open(ui.page==='views'?'':'views');return}
  if(k==='v'&&!e.repeat){tap('perspective');return}
  if(k==='h'&&!e.repeat){ui.hide(!ui.off);return}
  if(k==='f'&&!e.repeat){tap('full');return}
  if(ui.page)return;
  if(k==='e'&&!e.repeat){tap('interact');return}
  if(k==='m'&&!e.repeat){atlas.toggle();return}
  if(k==='x'&&!e.repeat){tap('rest');return}
  if(k==='q'||k==='r'){
   e.preventDefault();if(!e.repeat){walkLook=null;held.add(k);yawGoal+=(k==='r'?1:-1)*.052}return
  }
  if(k===' '){
   e.preventDefault();
   if(!e.repeat&&!shift&&!motion&&jumpStart===null&&mode!=='draw'){
    if(posture!=='stand'){stop();stand()}
    if(!shift){jumpStart=t;takeoffY=path.surface(player.x,player.z)}
   }
   return
  }
  if(moves.includes(k)){
   e.preventDefault();if(e.repeat&&held.has(k))return;if(mode==='draw'){route=[];fx.goal([],t);liftPen()}else stop();stand();held.add(k);
  }
 });
 addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
 addEventListener('blur',()=>{held.clear();touches.clear();liftPen()});
 // Pause at the tree gap and tide pools. Angles point out to sea at stops.
 const stroll=[[0,7.08,0],[-5.74,2.86,-.32],[-8,.18,.5],[1.3,-2.55,.47],[4.74,-2.15,.265],[7.12,-1.15,-.64],[.8,1.45,-.1],[-2,-15.25,0],[0,1.7,.13]];
 function move(dt){
  if(!ui.page&&!quiet)yawGoal+=dt*1.95*(Number(held.has('r'))-Number(held.has('q')));
  if(posture!=='stand'||shift||motion){jumpStart=null;jump=0}
  let dx=0,dz=0,speed=0,moved=0;
  const pressed=(a,b)=>Number(held.has(a)||held.has(b));
  const forward=pressed('w','arrowup')-pressed('s','arrowdown'),right=pressed('d','arrowright')-pressed('a','arrowleft');
  if(shift){
   const q=clamp((t-shift.start)/.62,0,1);
   const r=T.MathUtils.smoothstep(q,shift.leaving?.12:0,shift.leaving?1:.88);
   const x=player.x,z=player.z;
   player.x=shift.from.x+(shift.to.x-shift.from.x)*r;
   player.z=shift.from.z+(shift.to.z-shift.from.z)*r;
   moved=Math.hypot(player.x-x,player.z-z);
   if(q>=1)shift=null;
  }else if(forward||right){
   dx=forward*Math.sin(yaw)+right*Math.cos(yaw);dz=-forward*Math.cos(yaw)+right*Math.sin(yaw);speed=2.36*dt;
  }else if(route.length){
   const p=route[0];dx=p.x-player.x;dz=p.z-player.z;
   const dist=Math.hypot(dx,dz),stairs=cape.zone(player.x,player.z)==='stairs';
   speed=Math.min(dist,(mode==='wander'?.78:stairs?1.53:2.46)*dt);
   if(dist<.005){route.shift();speed=0}
   if(arrival&&dist>.05){
    const turn=angle(Math.atan2(dx,-dz)-yawGoal);
    const limit=dt*(stairs?1.35:2.38);
    yawGoal+=clamp(turn*(1-Math.exp(-dt*4.2)),-limit,limit);
    const rise=path.surface(p.x,p.z)-path.surface(player.x,player.z);
    const incline=stairs?(rise>0?.14:-.39):-.18;
    pitchGoal+=(incline-pitchGoal)*Math.min(1,dt*3);
   }
   if(mode==='wander'&&!arrival)yawGoal+=Math.atan2(Math.sin(Math.atan2(dx,-dz)-yawGoal),Math.cos(Math.atan2(dx,-dz)-yawGoal))*Math.min(1,dt*2.6);
  }else if(mode==='wander'&&t>=pauseUntil){
   const [x,z]=stroll[tour%stroll.length];
   if(['top','stairs'].includes(cape.zone(player.x,player.z))){
    travelTo({x,z},()=>{});
   }else route=path.route(player,{x,z});
   tour++;
   if(!route.length)pauseUntil=t+.3;
  }
  if(mode==='wander'&&!arrival){
   const idx=(tour+stroll.length-1)%stroll.length;
   if(!route.length&&pauseUntil<=t){
    pauseUntil=t+([0,6,8].includes(idx)?.2:idx===4?7:4.4);
   }
   if(!route.length&&tour>0){
    const diff=stroll[idx][2]-yawGoal;
    yawGoal+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*1.6));
   }
   const view=!route.length&&idx===4?-.5:-.125;
   pitchGoal+=(view-pitchGoal)*(1-Math.exp(-dt*1.7));
  }
  if(speed>0){
   const len=Math.hypot(dx,dz)||1,x=player.x,z=player.z;
   const X=x+dx/len*speed,Z=z+dz/len*speed;
   if(path.step(x,z,X,Z)){player.x=X;player.z=Z}
   else if(path.step(x,z,X,z)&&Math.abs(x-X)>.0001)player.x=X;
   else if(path.step(x,z,x,Z)&&Math.abs(z-Z)>.0001)player.z=Z;
   else route=[];
   moved=Math.hypot(x-player.x,z-player.z);stepDist+=moved;
   if(moved>.0001){lastMove=t;lastSeen=performance.now();lastDirection=Math.atan2(player.x-x,z-player.z)}
   if(mode==='draw'&&(path.pier(player.x,player.z)||path.stairs(player.x,player.z)||player.z>6.6))stop();
   if(stepDist>.49&&jumpStart===null){
    if(!path.deck(x,z)&&!path.pier(x,z)&&!path.stairs(x,z)&&Math.abs(x)<33){
     if(ocean.waterAt(x,z,t))ocean.ripple(x,z,t);else pier.foot(x,z,Math.atan2(dx,-dz),t,foot);
    }
    stepDist=0;foot=-foot;
   }
  }
  if(jumpStart!==null){
   const floor=path.surface(player.x,player.z);
   const flight=bayLeap(takeoffY,floor,t-jumpStart);
   jump=flight.height;
   if(flight.landed){
    jumpStart=null;stepDist=0;
    const wet=ocean.waterAt(player.x,player.z,t);
    if(wet)ocean.ripple(player.x,player.z,t);
    soundscape.land(wet)
   }
  }
  if(arrival&&!route.length){
   const done=arrival;arrival=null;
   if(Math.hypot(player.x-done.end.x,player.z-done.end.z)<.12)done.perform();
   else{stop();ui.note('无法到达')}
  }
  if(motion?.action==='lantern'&&motion.progress<.68&&!path.pier(player.x,player.z)){
   motion.z=ocean.shore(motion.x,t)-.24;
  }
  if(walkLook){
   const u=T.MathUtils.smoothstep(t-walkLook.start,0,walkLook.duration);
   yawGoal=walkLook.yaw+walkLook.turn*u;pitchGoal=walkLook.pitch+(walkLook.look-walkLook.pitch)*u;
   if(u>=1)walkLook=null;
  }
  nature.update(t,env,state);
  animateAction();
  const balcony=cape.zone(player.x,player.z)==='top';
  const h={angler:1.17,sun:(seat?.seatY||.03)+(seat?.kind==='mat'?.28:.68),stand:balcony?1.87:1.59,sit:1.11,seat:1.12,chair:seat?.kind==='bench'?1.22:player.z>11.5?1.32:1.17,lounger:.94,bed:.96}[posture];
  const bob=options.motion==='normal'&&t-lastMove<.1&&speed>0?.013*Math.sin((stepDist+Number(foot>0)*.49)*Math.PI*2/.98):0;
  player.y+=(path.surface(player.x,player.z)+h+bob-player.y)*(1-Math.exp(-dt*8));
  if(jump>0)player.y=path.surface(player.x,player.z)+h;
  const a=options.motion==='still'?1:1-Math.exp(-dt*13.5);
  const maxTurn=(walkLook||arrival||shift||motion||mode==='draw')?dt*2.85:Infinity;
  yaw+=clamp((yawGoal-yaw)*a,-maxTurn,maxTurn);pitch+=clamp((pitchGoal-pitch)*a,-maxTurn,maxTurn);
  const detail={...motion,jump,...(seat?{yaw:seat.yaw||0,seatY:seat.seatY,recline:seat.recline}:{})};
  if(salutation){
   const u=clamp((clock.now()-salutation.at)/2400,0,1);
   if(u>=1)salutation=null;
   else{
    detail.gesture=salutation.gesture;detail.greetPhase=u;
    const target=salutation.target&&others.list().find(p=>p.id===salutation.target);
    if(target&&!motion&&!seat&&['stand','sit'].includes(posture))detail.yaw=aimAt(target.x,target.z);
   }
  }
  if(reading)detail.yaw=Math.PI;
  if(shift?.leaving)detail.yaw=0;
  detail.hideName=quiet||!!snapshot;
  // Orbit toward the throwing hand during release. Cast, drift and retrieval
  // share a single angle so the camera never snaps at a phase boundary.
  if(viewing&&(viewing.distanceTo(player)>.48||seat?.kind==='club')){viewing=null;ui.perspective(posture==='sun'||seat?.kind==='club'?'first':options.perspective)}
  const act=motion?.action,third=posture!=='sun'&&posture!=='lounger'&&!viewing&&seat?.kind!=='club'&&options.perspective==='third';
  const active=third&&options.motion!=='still'&&!motion?.freeLook;
  const side=active?({castle:1.08,stone:.75,lantern:1.03,cast:.92,fish:.87,reel:.95})[act]||0:0;
  const follow=1-Math.exp(-dt*(side?5.2:3.8));
  pan+=(side-pan)*follow;
  panHeight+=((side?(act==='castle'?.06:act==='lantern'?.022:.105):0)-panHeight)*follow;
  if(climb&&third&&!climb.weight&&Math.hypot(player.x-cape.center.x,player.z-cape.center.z)<5.28){
   climb.start=camera.position.clone().sub(player);
   climb.aim=new V(0,0,-climb.start.length()).applyQuaternion(camera.quaternion).add(climb.start);
   climb.turn=0;
  }
  if(group)poseTrio(detail,third,moved,dt);
  avatar.follow(camera,player,yaw-pan,pitch+panHeight,posture,moved,lastDirection,t,dt,mode,third,state.door,detail);
  if(group&&!group.posing&&third)clearSightline();
  if(detail.group&&detail.portrait&&options.kind==='postie'&&avatar.root.visible)holdLetter(avatar);
  if(posture==='sun'){
   const angle=seat?.yaw||0;
   camera.position.x-=.58*Math.sin(angle);camera.position.z+=.58*Math.cos(angle)
  }
  stairCamera(third,dt);
  // The gallery widens towards the sea. Frame the bay past the visitor's
  // left shoulder at the landing. A manual turn hands control back smoothly.
  const summit=third&&balcony&&posture==='stand'&&!arrival&&Math.hypot(player.x-cape.top.x,player.z-cape.top.z)<.52;
  const view=summit?(1-T.MathUtils.smoothstep(Math.abs(angle(yaw-1.51)),.025,.5))*
   (1-T.MathUtils.smoothstep(Math.abs(pitch+.208),.025,.36)):0;
  lookout+=clamp(view-lookout,-dt*1.35,dt*.86);
  if(!third||climb&&arrival)lookout=0;
  if(lookout>.001){
   const q=camera.quaternion.clone(),w=T.MathUtils.smoothstep(lookout,0,1)*(1-(climb?.weight||0));
   const floor=player.y-1.87;
   camera.position.lerp(new V(player.x-2.9,floor+3.35,player.z-1.20),w);
   camera.lookAt(new V(player.x+(camera.aspect<.85?.83:1.60),floor+1.33,player.z-.65));
   camera.quaternion.slerp(q,1-w);
  }
  if(pan>.002&&third&&avatar.root.visible){
   const center=new V(player.x,path.surface(player.x,player.z)+.92,player.z);
   const short=act==='castle'||act==='lantern';
   const focus=short?.64:1.07;
   const h=act==='castle'?.51:act==='lantern'?.54:1.13;
   const target=new V(player.x+Math.sin(yaw)*focus,path.surface(player.x,player.z)+h,player.z-Math.cos(yaw)*focus);
   const q=camera.quaternion.clone(),factor=T.MathUtils.smoothstep(pan,0,.83);
   camera.position.lerp(center,.12*factor);
   camera.lookAt(target);camera.quaternion.slerp(q,1-factor);
  }
  if(motion?.action==='observe'&&observed){
   const look=focusOf(observed),tag=observed.userData.hotspot;
   const f=T.MathUtils.smoothstep(motion.progress,0,.23)*(1-T.MathUtils.smoothstep(motion.progress,.78,1));
   const q=camera.quaternion.clone();
   if(!watch.bearing){
    const v=player.clone().sub(look);v.y=0;
    watch.bearing=v.lengthSq()>.01?v.normalize():new V(0,0,1);
   }
   const flight=tag==='bird'&&!observed.userData.focus;
   const radius=(tag==='cat'?.86:flight?1.69:tag==='bird'?.78:.47)*(camera.aspect<.85?1.38:1);
   const bearing=watch.bearing.clone().applyAxisAngle(new V(0,1,0),.32*(motion.progress-.5));
   const eye=look.clone().addScaledVector(bearing,radius);
   eye.y=Math.max(look.y+radius*.24,path.surface(eye.x,eye.z)+.17);
   watch.weight=f;
   camera.position.lerp(eye,f);
   if(third&&f>.32)avatar.root.visible=false;
   camera.lookAt(look);camera.quaternion.slerp(q,1-f);
  }
  // Ease the view past our own shoulders while reading. The same world
  // object stays pickable and the player's perspective preference is preserved.
  focusBoard+=((reading&&!walkLook?1:0)-focusBoard)*(1-Math.exp(-dt*2.65));
  if(focusBoard>.002){
   const focus=T.MathUtils.smoothstep(focusBoard,0,1);
   const b=festivalArea.board.position;
   const target=new V(b.x,b.y+1.34,b.z);
   const span=Math.tan(camera.fov*Math.PI/360);
   const eye=target.clone();eye.z-=Math.max(1.94,1.32/(span*camera.aspect));eye.y+=.09;
   camera.position.lerp(eye,focus);
   const q=camera.quaternion.clone();camera.lookAt(target);camera.quaternion.slerp(q,1-focus);
   if(focus>.18)avatar.root.visible=false;
  }
  if(returnView){
   const v=returnView;
   const amount=T.MathUtils.smoothstep(v.elapsed+=dt,0,v.duration);
   if(amount>=1)returnView=null;
   else{
    // Slerp incrementally to track a moving player even across the ±π seam.
    v.rotation.slerp(camera.quaternion,(amount-v.amount)/(1-v.amount));
    v.amount=amount;
    camera.quaternion.copy(v.rotation);
    camera.position.lerp(v.eye,1-amount);
    if(v.hidden&&(amount<.66||camera.position.distanceTo(player)<1.22))avatar.root.visible=false;
   }
  }
  fx.guide(route,player,t);
  fx.gesture('self',avatar,motion,player,t,true);
  const filmWidth=posture==='sun'&&seat?.kind==='chair'&&seat.id>=48?.46:0;
  const lens=detail.group?groupLens():filmWidth?Math.max(fov,Math.min(110,Math.atan(filmWidth/camera.aspect)*360/Math.PI)):viewing&&framing?Math.max(fov,Math.min(124,Math.atan(framing/camera.aspect)*360/Math.PI)):fov;
  const targetFov=detail.group?lens:lens-zoom;
  if(Math.abs(targetFov-camera.fov)>.012){camera.fov+=(targetFov-camera.fov)*(viewing?1:a);camera.updateProjectionMatrix()}
  camera.updateMatrixWorld();
 }
 function message(now){
  if(arrival)return arrival.title||'前往中';
  if(mode==='ritual')return {brew:'泡茶',drink:'喝茶',light:'点香'}[motion?.action]||'走到桌边';
  if(mode==='observe')return '观察中 · 拖动退出';
  if(mode==='castle')return motion?'正在堆沙堡':'点干沙堆沙堡';
  if(mode==='draw')return '写沙中';
  if(mode==='fish'&&motion?.action==='cast')return '正在抛竿';
  if(mode==='fish'&&motion?.action==='reel')return '提竿收线';
  if(mode==='fish')return now>=state.fishing?.end?'鱼咬钩了！':'等一条鱼';
  if(mode==='wander')return '自动散步中';
  if(mode==='lantern')return motion?'放灯中':'点海面放灯';
  if(mode==='stone')return motion?'打漂中':'点海面打水漂';
  return '';
 }
 function place(){
  const {x,z}=player;
  const rn=nearClub();
  if(market.near(player))return '潮汐小铺';
  if(rn>=0)return rn?club.rooms[rn-1].title+'棋牌室':'棋牌大厅';
  if(Math.abs(x+50)<22&&z>23)return '山顶纪念林';
  const region=cape.zone(x,z);
  if(region)return {grove:'林间野餐地',top:'灯塔观景台',stairs:'灯塔旋梯',base:'灯塔山',garden:'郁金香田'}[region];
  if(seat?.kind==='club')return '棋牌室 · 已入座';
  if(seat?.kind==='terrace')return '露台躺椅';
  if(seat?.kind==='fishing')return '钓位 · '+seat.name;
  if(path.pier(x,z)&&z<-14)return '海上钓台';
  if(seat)return seat.kind==='mat'?'沙垫日光浴':'躺椅日光浴';
  if(Math.abs(x-cinema.center[0])<11&&z<6)return '海边影院';
  if(x>9.2&&z>-3&&z<7)return '东岸伞滩';
  if(Math.hypot(x-5.54,z+4.28)<2.58)return '东岸潮池';
  if(posture==='chair'&&z>11.6)return '窗前书桌';
  if(z<-.9&&x>0&&x<2.6)return '浅湾听潮';
  if(z<-.9&&x>4)return '东岸礁石';
  if(z>1.3&&z<5.5&&x< -4.5)return '松林岸边';
  return path.deck(x,z)?z>11.5?'海边小屋':'木屋露台':path.pier(x,z)?z< -16.48?'栈桥尽头':'木栈桥':z<ocean.shore(x,t)+1?'潮间带':z>6?'海岸草坡':'白沙海湾';
 }
 function snap(){
  if(snapshot?.limited){gifts.postcard(canvas,snapshot,clock.now());return}
  if(snapshot==='mount'){
   const pic=document.createElement('canvas');pic.width=720;pic.height=Math.max(300,Math.min(810,Math.round(720*canvas.height/canvas.width)));
   const k=Math.max(pic.width/canvas.width,pic.height/canvas.height),w=canvas.width*k,h=canvas.height*k;
   pic.getContext('2d').drawImage(canvas,(pic.width-w)/2,(pic.height-h)/2,w,h);
   photo=pic.toDataURL('image/jpeg',.87);house.setPhoto(pic);write('cove.photo',photo);
   ui.note(read('cove.photo',null)===photo?'挂画已更新':'挂画仅本次有效');return
  }
  const shot=document.createElement('canvas');shot.width=canvas.width;shot.height=canvas.height;
  const g=shot.getContext('2d');g.drawImage(canvas,0,0);const d=shot.height/23;
  g.font=d+'px serif';g.fillStyle='#fff8ea';g.shadowColor='#102220';g.shadowBlur=9;g.fillText('等 潮',d,shot.height-d);
  shot.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.download='等潮_'+Date.now()+'.jpg';a.href=URL.createObjectURL(b);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},'image/jpeg',.94);
 }
 let frameHandle=0,sampleFrames=0,sampleMs=0;
 function frame(ms){
  if(document.hidden)return;
  const elapsed=ms-lastT;const idle=ms-lastSeen>35000&&!cinema.watching();
  if(loaded&&elapsed<(quiet&&!cinema.watching()?82:idle&&mode!=='wander'?49:env.low?30:13)){frameHandle=requestAnimationFrame(frame);return}
  lastT=ms;const dt=Math.min(elapsed*.001,.11);t+=dt;
  if(transition){ui.$('fade').style.transition='opacity .44s ease-out';ui.$('fade').style.opacity='0';transition=0}
  const now=Date.now(),roomNow=clock.now();
  const sky=light.tick(t,dt,player,t===dt,roomNow,program.weather(roomNow));
  blossom.update(t,player,env);cape.update(t,env,player,roomNow);relics.update(t,env);club.update(t,env,player);lounge.tick();
  for(const {p,actor} of clubGuests.values())actor.update(p.x,path.surface(p.x,p.z),p.z,p.yaw,'chair',0,t,dt,{yaw:p.yaw,seatY:p.seatY});
  const events=program.at(roomNow);
  ocean.setTide(options.tide,roomNow,dt);
  extensions.frame({t,dt,now:roomNow,events,quiet});ui.announce(events,roomNow,program);
  if(!manualLamp)state.lamp=env.night>.28||env.dusk>.65||env.rain>.5;
  const approach=1-Math.exp(-dt*4);
  state.door+=(doorGoal-state.door)*approach;
  state.chime+=dt;state.cat+=dt;state.crab+=dt;
  if(tableUse?.online&&(!others.online()||roomNow>=tableUse.until)){stop();ui.note('茶桌已释放')}
  if(chest.bag().wear!==lastWear){lastWear=chest.bag().wear;avatar.setWear(lastWear)}
  move(dt);atlas.update(player,yaw,!!ui.page);quests.tick(t);mail.tick(t,dt);
  state.ritual=mode==='ritual'?motion:null;
  state.deskOccupied=!!deskSpot()||others.occupied(37);
  state.teaStart=tasks.tea?.start||0;state.incense=!!tasks.incense&&tasks.incense.end>now;
  neighbors.update(roomNow,t,dt,env,player,camera.position);chest.tick();market.update(t,dt,env,player,memorial.plants(),roomNow);cinema.update(roomNow,t,dt,player,env.low,
   (seat?.kind==='chair'&&seat.id>=48&&player.z<6)||!!(viewing&&Math.abs(player.x-49)<10&&player.z<6),
   {soft:.43,normal:1,full:1.6}[options.volume]);ocean.update(t,env);house.update(t,env,state);pier.update(t,env,state);beachClub.update(t,cinema.active(),env);
  const desk=deskSpot();
  for(let i=1;i<desks.length;i++){
   const d=desks[i];d.chair.visible=d===desk||others.occupied(d.id);
  }fx.tick(t);
  others(t,player,avatar.heading,posture==='stand'&&t-lastMove<.12?'walk':posture,path.surface,mode==="draw"?{action:"draw"}:{...motion,jump},desk||seat);
  if(t-shadowAt>(quiet?1:motion?.action&&motion.action!=='fish'?.052:env.low?.5:.14)){shadowAt=t;renderer.shadowMap.needsUpdate=true}
  if(t-lastUi>.21){
   lastUi=t;ui.view(sky.clock,place(),sky.label+' · '+ocean.phase,sky.symbol,mode,quiet?'':message(now),posture==='stand'?'坐下':'起身',atDesk());
   ui.context(nearby());
   const indoor=inside(player);
   soundscape.set(t,indoor,false,house.windowOpenness(player.x,player.z),state.door,player,yaw,env.rain,ocean,{soft:.43,normal:1,full:1.6}[options.volume],cinema.soundtrack());
  }
  if((t-lastMove<.2||motion||arrival||ui.page)&&!cursor.pending){
   ui.hover('',0,0);canvas.classList.remove('hit');
  }
  if(cursor.pending&&!touches.size&&!ui.page){
   const hit=mode||shift||arrival?null:pick(cursor.x,cursor.y);
   if(hit?.tag==='discovery'||hit?.tag==='postmark'&&!hit.item.userData.mail.startsWith('friend')){ui.hover('',0,0);canvas.classList.remove('hit')}else ui.hover(hit?.tag,cursor.x,cursor.y,local.label(hit?.tag,now));canvas.classList.toggle('hit',!!hit&&hit.tag!=='discovery'&&(hit.tag!=='postmark'||hit.item.userData.mail.startsWith('friend')));cursor.pending=false;
  }
  if(!cinema.enlarged())renderer.render(scene,camera);
  if(snapshot){snap();snapshot=false}
  if(!loaded){loaded=true;ui.ready();if(firstVisit)write('cove.arrived',1)}
  if(options.quality==='auto'&&!quiet&&!idle&&t>2&&scale>.67&&elapsed<250){
   sampleMs+=elapsed;sampleFrames++;
   if(sampleMs>3000){
    if(sampleFrames*1000/sampleMs<(env.low?23:34)){scale=Math.max(.66,scale*.88);autoLow=true;resize()}
    sampleMs=sampleFrames=0;
   }
  }
  frameHandle=requestAnimationFrame(frame);
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)cinema.suspend();
  cancelAnimationFrame(frameHandle);held.clear();soundscape.set(t,false,document.hidden);
  if(!document.hidden){clock.refresh();lastT=lastSeen=performance.now();lastUi=-1;frameHandle=requestAnimationFrame(frame)}
 });
 recall(true);frame(lastT+18);
}

}
