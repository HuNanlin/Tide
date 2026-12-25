// Shared by Node, the module client and the standalone bundle. No browser time zone.
export function createProgram(solo=false){
 const day=86400000,offset=28800000,pad=n=>String(n).padStart(2,'0');
 const info={
  flock:['海鸟巡湾','浅湾上空',55],dolphins:['海豚逐浪','东岸外海',44],
  fireworks:['阿潮的烟花','浅湾沙滩',90],meteors:['流星雨','南面夜空',48],
  kites:['纸鸢乘风','白沙滩',56],sails:['彩帆竞渡','外海',62],
  balloons:['热气球巡游','浅湾上空',64],butterflies:['花田蝶舞','郁金香田',52],
  aurora:['极光帷幕','外海夜空',78],lanterns:['千灯升空','浅湾夜空',74],
  glowtide:['蓝眼泪','东岸潮线',68],fireflies:['萤火小径','郁金香田',64],
  whale:['鲸跃','东岸外海',36],stars:['星图浮现','浅湾夜空',50]
 };
 function mix(n){
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
 }
 const dayShows=['sails','butterflies','kites','balloons'],nightShows=['lanterns','fireflies','glowtide','aurora'];
 function schedule(date){
  const base=date*day-offset,list=[];
  const secretDay=6*60+15*(mix(date+4)%52),secretNight=19*60+20*(mix(date+11)%15);
  const shift=mix(date)%4;
  function add(type,minute,seed,hidden=false){
   const [title,place,duration]=info[type],start=base+Math.round(minute*60000);
   list.push({type,title,place,start,end:start+duration*1000,seed,id:type+'-'+start,...(hidden?{hidden:true}:{})});
  }
  for(let h=0;h<24;h++){
   const light=h>=6&&h<19,step=light?15:20;
   for(let j=0;j<60;j+=step){
    const minute=h*60+j,seed=mix(date*1440+minute),set=light?dayShows:nightShows;
    const ix=shift+2*(minute/step)+(Math.floor(minute/(2*step))%2);
    add(light?'flock':'fireworks',minute,seed);
    add(set[ix%4],minute+(light?3:4),mix(seed+1));
    add(light?'dolphins':'meteors',minute+(light?6+seed%4:8+seed%5),mix(seed+17));
    add(set[(ix+1)%4],minute+(light?12:15),mix(seed+2));
    if(minute===secretDay)add('whale',minute+13.4,mix(seed+71),true);
    if(minute===secretNight)add('stars',minute+17.5,mix(seed+97),true);
   }
  }
  return list;
 }
 let date,events,validFrom,until,last;
 function at(ms){
  if(!Number.isFinite(ms))throw new RangeError('Invalid event time');
  if(last&&ms>=validFrom&&ms<until)return last;
  const d=Math.floor((ms+offset)/day);
  if(date!==d){date=d;events=schedule(d).concat(schedule(d+1))}
  const i=events.findIndex(e=>e.start>ms),before=events[i-1];
  const current=ms<before.end?before:null;
  const upcoming=events.slice(i,i+7).filter(e=>!e.hidden).slice(0,5);
  validFrom=current?current.start:before.end;until=current?current.end:events[i].start;
  return last={current,next:upcoming[0],upcoming};
 }
 // All clients derive the same front. A transition lasts 35 seconds.
 const windows=['sunny','breeze','sunny','overcast','breeze','sunny','mist','breeze','sunny','drizzle','sunny','breeze'];
 function weather(ms){
  const period=300000,slot=Math.floor((ms+offset)/period);
  const preset=n=>{
   const index=(n%windows.length+windows.length)%windows.length;
   const wet=mix(Math.floor(n/windows.length))%3;
   if(index===3||index===6||index===9)return ['overcast','mist','drizzle'][(index/3+wet)%3];
   return windows[index];
  };
  const u=Math.min(1,(ms+offset-slot*period)/35000);
  return {from:preset(slot-1),to:preset(slot),blend:u*u*(3-2*u),until:(slot+1)*period-offset};
 }
 function time(ms){
  const m=Math.floor((ms+offset)/60000)%1440;
  return pad(Math.floor(m/60))+':'+pad(m%60);
 }
 function remaining(ms){
  const s=Math.max(0,Math.ceil(ms/1000));
  return pad(Math.floor(s/60))+':'+pad(s%60);
 }
 function clock(){
  let localAt=0,serverAt=null,sampled=-Infinity,inFlight=false;
  const now=()=>serverAt===null?Date.now():serverAt+(performance.now()-localAt);
  function sync(time,measured=false){
   if(!Number.isFinite(time))return;
   const local=performance.now();
   if(!measured&&local-sampled<65000&&Math.abs(now()-time)<2000)return;
   localAt=local;serverAt=time;
   if(measured)sampled=local;
  }
  async function refresh(){
   if(solo||inFlight||!/^https?:$/.test(globalThis.location?.protocol||''))return;
   const start=performance.now();inFlight=true;
   try{
    const response=await fetch('/api/v1/events',{cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(5000)});
    if(!response.ok)return;
    const data=await response.json(),delay=performance.now()-start;
    if(delay<3000&&data.version===1)sync(data.serverNow+delay*.5,true);
   }catch{}finally{inFlight=false}
  }
  return {now,sync,refresh};
 }
 return {at,time,remaining,clock,weather};
}
