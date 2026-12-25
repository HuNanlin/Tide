// Run from the project directory with node cove/verify.mjs. No external packages.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProgram } from './calendar.mjs';
const source=readFileSync(new URL('./extensions.js',import.meta.url));
const {createExtensions}=await import('data:text/javascript;base64,'+source.toString('base64'));
const a=createProgram(),b=createProgram();
const base=Date.parse('2026-12-25T00:00:00+08:00');
assert.equal(a.time(base-1),'23:59');
assert.equal(a.time(base),'00:00');
assert.equal(a.remaining(59501),'01:00');
const counts={},starts=new Set();
const sun=['flock','dolphins','kites','butterflies','balloons','sails','whale'];
const moon=['fireworks','meteors','aurora','fireflies','glowtide','lanterns','stars'];
for(let d=0;d<14;d++){
 const day=base+86400000*d;
 const seen=new Map(),weather=new Set();
 let prev=day,hidden=0;
 for(let ms=day;ms<day+86400000;ms+=10000){
  const {current:e,next,upcoming}=a.at(ms);
  assert(!next.hidden&&upcoming.length===5&&upcoming.every(x=>!x.hidden&&x.start>ms));
  if(!e||seen.has(e.id))continue;
  assert(e.start>=prev&&e.end>e.start);
  const hour=Math.floor((e.start-day)/3600000);
  assert((hour>=6&&hour<19?sun:moon).includes(e.type));
  if(e.type==='dolphins')starts.add(e.start-day);
  if(e.type==='fireworks')assert.equal((e.start-day)%1200000,0);
  if(e.type==='flock')assert.equal((e.start-day)%900000,0);
  const before=a.at(e.start-1);
  if(e.hidden){hidden++;assert(!JSON.stringify(before).includes(e.title))}
  else assert.equal(before.next.id,e.id);
  assert.equal(a.at(e.end).current,null);
  assert.deepEqual(a.at(e.start),b.at(e.end-1));
  assert.deepEqual(b.at(e.start).current,e);
  prev=e.end;seen.set(e.id,e.type);
  counts[e.type]=(counts[e.type]||0)+1;
 }
 assert.equal(seen.size,342);assert.equal(hidden,2);assert.equal(new Set(seen.values()).size,14);
 for(let ms=day;ms<day+86400000;ms+=300000){
  const frame=a.weather(ms);
  assert.deepEqual(frame,b.weather(ms));
  assert.notEqual(frame.to,frame.from);
  assert.equal(a.weather(ms-1).to,frame.from);
  assert.equal(frame.blend,0);assert.equal(a.weather(ms+17500).blend,.5);assert.equal(a.weather(ms+35000).blend,1);
  weather.add(frame.to);
 }
 assert.equal(weather.size,5);
}
assert(starts.size>52);
assert.equal(counts.flock,728);assert.equal(counts.fireworks,462);
const nav=readFileSync(new URL('./index.html',import.meta.url),'utf8').split('<nav ')[1].split('</nav>')[0];
const buttons=[...nav.matchAll(/<button [^>]+>/g)];
assert.equal(buttons.length,7);assert(buttons.every(([b])=>b.includes('title="')));
let pose,updates=0,disposed=0;
const extensions=createExtensions({allowed:()=>true,go:p=>pose=p});
const remove=extensions.addScene({id:'view',title:'观景点',pose:[1,1,1.59,0,0,'stand'],
 mount:()=>()=>disposed++,frame:()=>updates++});
extensions.frame({});assert.equal(updates,1);
assert(extensions.activate('view'));assert.equal(pose[2],1.59);
assert.throws(()=>extensions.addFeature({id:'view',title:'重名'}));
assert.throws(()=>extensions.addFeature({title:'遗漏 ID'}));
remove();extensions.frame({});assert.equal(updates,1);
const off=extensions.addFeature({id:'view',title:'时刻',activate:()=>updates++});
remove();assert.equal(disposed,1);assert(extensions.activate('view'));assert.equal(updates,2);
off();assert(!extensions.activate('view'));
console.log('OK: 14 days, 4788 events, hidden slots, 4032 weather transitions, late joins, 7 tooltips, extension lifecycle.',counts);

// Location gates must agree for touch, desktop and keyboard. Use a small
// shore model so the checks run in Node without a browser or a WebGL context.
const contextSource=readFileSync(new URL('./context.js',import.meta.url));
const {localInteractions}=await import('data:text/javascript;base64,'+contextSource.toString('base64'));
const player={x:3.76,z:13.35,y:3.42},tasks={},seat={x:-1.65,z:24.15,id:40,kind:'bench'};
let busy=false;
const near=localInteractions({
 T:{Vector3:class{}},player,program:a,tasks,
 path:{deck:(x,z)=>z>=6.6&&z<17.6,pier:()=>false,sand:(x,z)=>z<5},
 cape:{zone:(x,z)=>z>19?'grove':'',benches:[seat]},
 ocean:{coast:()=>-3},hotspots:[],pier:{spots:[],shells:[]},house:{loungers:[]},beachClub:{seats:[]},
 others:{busy:()=>busy,occupied:()=>false}
});
const choices=(now,config={})=>near.available({time:0,now,...config});
assert.deepEqual(choices(0,{desk:true}).items,[]);
for(const tag of ['tea','cup','incense','draw','fish','lantern','sunbathe','bed'])assert(!near.can(tag,null,0),tag);
Object.assign(player,{x:.96,z:9.13});
assert.deepEqual(choices(0).items.map(x=>x[0]),['tea','incense']);
for(const config of [{moving:true},{mode:'fish'},{mode:'ritual'},{seat}]){
 assert.deepEqual(choices(0,config).items,[]);
}
tasks.tea={start:0,end:120000};
assert(choices(119999).items[0][2]);
assert.equal(choices(120000).items[0][0],'cup');
busy=true;assert(choices(120000).items.every(x=>x[2]));busy=false;
Object.assign(player,{x:0,z:21.55});
assert.equal(choices(120000).items[0][0],'sitbench');
assert(!near.can('cup'));
Object.assign(player,{x:1,z:-1});
assert.deepEqual(choices(0).keys.sort(),['draw','fish','lantern']);
assert(!near.can('bench',{userData:{spot:seat}}));
const page=readFileSync(new URL('./index.html',import.meta.url),'utf8');
assert(!/id="(?:post|countdown|nextTitle)"/.test(page));
assert(page.includes('id="nearby"')&&page.includes('data-panel="schedule"'));
console.log('OK: desk, range, disabled actions, two-minute boundary, busy table, picnic bench, coast, silent agenda.');
