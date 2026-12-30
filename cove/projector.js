// All clients follow Beijing time. Only the current and next episodes need decoders.
import {moviePrints} from './prints.js';
export function projector(prints=moviePrints){
 const localFile=location.protocol==='file:';
 const remote=!localFile&&document.querySelector?.('meta[name="tide-film-origin"]')?.content;
 const base=remote?remote+'/':localFile||document.documentElement.hasAttribute('data-solo')?'./films/':'/films/';
 const films=prints.map(f=>({...f,duration:f.seconds,src:base+f.id+'-720.mp4',hd:base+f.id+'-1080.mp4'}));
 const fmt=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':');
 const cycle=films.reduce((n,f)=>n+f.duration,0);
 function clock(now){
  const seconds=(now/1000+28800)%86400,age=(seconds+18000)%86400;
  let seek=age%cycle,slot=0;
  while(slot<films.length-1&&seek>=films[slot].duration)seek-=films[slot++].duration;
  const film=films[slot],remaining=Math.min(film.duration-seek,86400-age);
  const next=films[age+remaining>=86400?0:(slot+1)%films.length];
  const due=Math.round(seconds+remaining)%86400;
  return {age,open:age<39600,setup:seconds>=68280&&seconds<68400,progress:(seconds-68280)/120,
   slot,film,next,seek,remaining,start:fmt(due/60)+':'+String(due%60).padStart(2,'0')};
 }
 let current=null,pending=null,closing=null,active=false,focus=false,sound=true,unlocked=false,level=0,blocked=false;
 let now=0,lowUntil=0,lastSync=0,lastQuality=0,failUntil=0,failedFilm=null;
 const constrained=()=>navigator.connection?.saveData||/^(slow-)?[23]g$/.test(navigator.connection?.effectiveType);
 function buffered(v){
  for(let i=0;i<v.buffered?.length;i++){
   if(v.buffered.start(i)<=v.currentTime&&v.buffered.end(i)>v.currentTime)return v.buffered.end(i)-v.currentTime
  }
  return 0
 }
 function drop(p){
  if(!p)return;
  p.dead=true;
  const v=p.v;
  v.onloadedmetadata=v.onerror=v.onwaiting=v.onplaying=null;
  v.muted=true;v.pause();v.removeAttribute('src');v.load();
 }
 function stop(){
  drop(current);drop(pending);drop(closing);current=pending=closing=null;active=false;level=0;blocked=false;
 }
 function play(p){
  if(p.dead||p.starting||!p.v.paused||p.v.ended)return;
  p.starting=true;
  p.v.play().then(()=>{if(!p.dead)blocked=false}).catch(err=>{
   if(p.dead||err.name==='AbortError')return;
   if(err.name==='NotAllowedError'){blocked=true;unlocked=false;p.v.muted=true}
   else broken(p)
  }).finally(()=>{p.starting=false})
 }
 function broken(p){
  if(p.dead)return;
  if(p.hd)lowUntil=now+90000;
  else{failedFilm=p.f;failUntil=now+20000}
  if(p===current){current=null;level=0}
  if(p===pending)pending=null;
  drop(p)
 }
 function load(f,hd,warm){
  const v=document.createElement('video');
  // WebGL requires a CORS-clean video. Never send game credentials to the media host.
  if(remote)v.crossOrigin='anonymous';
  const p={v,f,hd,warm,created:now,wait:0,dead:false};
  v.defaultMuted=v.muted=v.playsInline=true;v.volume=0;v.preload='auto';
  v.onerror=()=>broken(p);
  v.onloadedmetadata=()=>{
   if(p.dead||p.warm)return;
   const c=clock(now);
   if(c.film!==f)return;
   if(c.seek>.12)v.currentTime=c.seek;
   play(p)
  };
  v.onwaiting=()=>{if(!p.wait)p.wait=now};
  v.onplaying=()=>{p.wait=0;p.playing=true};
  pending=p;v.src=hd?f.hd:f.src;
 }
 function unlock(){
  unlocked=true;blocked=false;
  if(current&&sound&&focus){current.v.muted=false;play(current)}
  if(pending&&!pending.warm&&pending.v.readyState)play(pending)
 }
 function update(time,near,watch,low,gain,dt){
  now=time;focus=watch;
  const c=clock(now),f=c.film;
  if(!near||document.hidden||!f.src){if(active)stop();return c}
  active=true;
  // Keep the last decoded frame until the next print is ready, without audio overlap.
  if(current&&current.f!==f){
   drop(closing);closing=current;closing.until=now+1800;
   closing.v.muted=true;closing.v.pause();current=null;level=0
  }
  if(closing&&now>=closing.until){drop(closing);closing=null}
  if(pending?.warm&&pending.f!==f&&(!current||c.remaining>16)){drop(pending);pending=null}
  if(pending&&pending.warm&&pending.f===f){
   pending.warm=false;pending.created=now;
   if(pending.v.readyState){if(c.seek>.3)pending.v.currentTime=c.seek;play(pending)}
  }
  const hd=!!(f.hd&&watch&&!low&&!constrained()&&now>=lowUntil);
  if(pending&&!pending.warm&&(pending.f!==f||(!hd&&pending.hd))) {drop(pending);pending=null}
  if(pending&&!pending.warm&&now-pending.created>(pending.hd?4500:14000)&&!blocked)broken(pending);
  if(pending&&!pending.warm&&pending.playing&&pending.v.readyState>=3&&!pending.v.seeking&&!pending.v.paused){
   const v=pending.v;
   if(Math.abs(v.currentTime-c.seek)>.55&&c.remaining>1&&!pending.aligned){
    pending.aligned=true;v.currentTime=c.seek
   }else if(!current||!pending.hd||buffered(v)>=1.2||v.readyState===4){
    drop(closing);closing=null;drop(current);current=pending;pending=null;lastSync=lastQuality=now;
    current.sample=v.getVideoPlaybackQuality?.()
   }
  }
  if(!current&&!pending&&(f!==failedFilm||now>=failUntil))load(f,false,false);
  if(!current)return c;
  const p=current,v=p.v;
  if(c.seek+.5<p.seek||v.ended&&c.remaining>1){
   v.currentTime=c.seek;v.playbackRate=1;lastSync=now
  }
  p.seek=c.seek;
  if(v.paused&&!v.ended&&!blocked)play(p);
  if(now-lastQuality>3000){
   const q=v.getVideoPlaybackQuality?.();
   if(q&&p.sample){
    const n=q.totalVideoFrames-p.sample.totalVideoFrames;
    if(p.hd&&n>20&&q.droppedVideoFrames-p.sample.droppedVideoFrames>n*.08)lowUntil=now+90000
   }
   p.sample=q;lastQuality=now
  }
  if(p.wait&&now-p.wait>1600&&p.hd)lowUntil=now+90000;
  if(p.wait&&now-p.wait>11000&&(!p.hd||!pending)){broken(p);return c}
  if(now-lastSync>1800&&!v.seeking&&v.readyState>=3&&!v.ended){
   const error=c.seek-v.currentTime;
   if(Math.abs(error)>1.25&&c.remaining>1.5){v.currentTime=c.seek;v.playbackRate=1}
   else v.playbackRate=Math.abs(error)<.12?1:1+Math.max(-.035,Math.min(.035,error*.06));
   lastSync=now
  }
  if(c.remaining<15&&c.next!==f&&!pending&&!constrained()&&c.next.src&&
     (failedFilm!==c.next||now>=failUntil))load(c.next,!!(hd&&c.next.hd&&now>=lowUntil),true);
  else if(!pending&&c.remaining>16&&(failedFilm!==f||now>=failUntil)){
   if(p.hd&&(!hd||now<lowUntil))load(f,false,false);
   if(!p.hd&&hd&&!p.wait&&buffered(v)>=2)load(f,true,false)
  }
  const target=watch&&sound&&unlocked&&!blocked&&!v.paused&&v.readyState>=2?gain:0;
  level+=(target-level)*(1-Math.exp(-dt*6));
  if(level<.002&&!target)level=0;
  v.volume=Math.min(1,level);
  v.muted=!level;
  return c
 }
 function status(c){
  if(blocked)return '点按继续';
  if(current)return current.wait&&now-current.wait>500?'缓冲中':(current.hd?'1080p':'720p');
  return failedFilm===c.film&&now<failUntil?'片源暂不可用':'准备中'
 }
 function toggle(){sound=!sound;unlock();if(!sound&&current){current.v.muted=true;level=0}}
 return {update,clock,films,fmt,stop,unlock,toggle,status,video:()=>current?.v||closing?.v,
  sound:()=>sound&&unlocked&&!blocked,level:()=>level};
}
