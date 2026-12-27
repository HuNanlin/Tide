export function climate(T,scene,renderer,options){
 const color=x=>new T.Color(x),V=T.Vector3;
 const hemi=new T.HemisphereLight(0xfff6ed,0xd9bfa6,1.7);
 const sun=new T.DirectionalLight(0xffe0af,2.25);
 sun.target.position.set(0,1.4,3.5);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{near:2,far:85,left:-19,right:19,top:16,bottom:-16});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00014;sun.shadow.normalBias=.025;sun.shadow.radius=2;
 scene.add(hemi,sun,sun.target);
 scene.fog=new T.FogExp2(0xf4e4d2,.006);
 const env={daylight:1,dusk:.14,night:0,wind:.72,fog:0,cloud:0,rain:0,sky:color(0xffedda),sun:new V(.32,.22,-.92).normalize(),low:false};
 const positions=new Float32Array(2700*6),drop=new T.BufferGeometry(),attr=new T.BufferAttribute(positions,3);
 drop.setAttribute('position',attr);const drops=new T.LineSegments(drop,new T.LineBasicMaterial({color:0xdaeeff,transparent:true,depthWrite:false}));
 drops.frustumCulled=false;drops.renderOrder=8;scene.add(drops);
 let seed=8574171;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const seeds=Array.from({length:2700},()=>[rand()*44-22,rand()*40-20,rand()*9,.68+.4*rand()]);
 attr.setUsage(T.DynamicDrawUsage);
 // Small clusters run down the drip edge of the front canopy. Casement
 // moisture is part of the pane material (house.js), so openings stay dry.
 const runoffs=Array.from({length:34},(_,i)=>[-5.5+i*.35+rand()*.25,rand(),rand()*.57+.71]);
 const lines=new Float32Array(runoffs.length*3*6),dripGeometry=new T.BufferGeometry();
 const runs=new T.BufferAttribute(lines,3).setUsage(T.DynamicDrawUsage);
 dripGeometry.setAttribute('position',runs);
 const eaves=new T.LineSegments(dripGeometry,new T.LineBasicMaterial({color:0xe5f5ff,transparent:true,depthWrite:false}));
 eaves.frustumCulled=false;eaves.renderOrder=8;scene.add(eaves);
 const presets={dawn:[6.4,-.58,.076,.59,.64,.07],noon:[12,-.45,1.25,1,0,0],pm:[16.5,.32,.22,1,.13,0],gold:[17.82,.265,.058,.55,.96,.015],blue:[18.58,.32,-.051,.105,.36,.77],night:[22,.23,.31,.023,0,1]};
 const weather={sunny:[0,0,0,.72,'晴'],breeze:[.28,0,.014,1.25,'多云'],overcast:[.8,0,.06,1.43,'阴'],drizzle:[.92,.92,.18,1.1,'阵雨'],mist:[.34,0,.54,.44,'薄雾']};
 let clock='--:--',label='',symbol='';
 function daily(hour){
  if(hour<5||hour>19.86)return [hour,.23,.31,.023,0,1];
  let a=[5,-.74,.25,.023,0,1];
  for(const b of [...Object.values(presets).slice(0,5),[19.86,.23,.31,.023,0,1]]){
   if(hour<=b[0])return a.map((v,i)=>v+(b[i]-v)*(hour-a[0])/(b[0]-a[0]));a=b;
  }
 }
 function tick(t,dt,player,instant=false,now=Date.now(),front=null){
  const current=daily((now/3600000+8)%24);
  const minutes=Math.floor((now+28800000)/60000)%1440;
  clock=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
  let w=weather.sunny;
  if(front){
   const before=weather[front.from],after=weather[front.to],u=front.blend;
   w=[0,1,2,3].map(i=>before[i]+(after[i]-before[i])*u);
   w[4]=(u<.5?before:after)[4];
  }
  const a=instant||front?1:1-Math.exp(-dt*1.8);
  label=w[4];symbol=w[1]>.14?'rain':w[0]>.15?'cloud':current[5]>.5?'moon':'sun';
  const values={daylight:current[3],dusk:current[4],night:current[5],cloud:w[0],rain:w[1],fog:w[2],wind:w[3]};
  for(const key in values)env[key]+=(values[key]-env[key])*a;
  env.sun.lerp(new V(current[1],current[2],-.92).normalize(),a).normalize();
  const {night:n,cloud:k,dusk:d,fog:f,daylight:l}=env;
  env.sky.set(0xd2e8e9).lerp(color(0xffb48a),d*.83).lerp(color(0xa7bbc9),k).lerp(color(0x1d355a),n);
  scene.fog.color.copy(env.sky);scene.fog.density=.006+.003*k+.059*f+.002*n;
  // The sun is below the horizon during civil twilight. Keep the remaining
  // indirect light above the sand without lighting the scene from below.
  const focus=Math.max(0,Math.min(1,(Math.abs(player.x)-7)/7));
  sun.target.position.x=Math.round(focus*player.x*2)/2;
  sun.target.position.y=Math.max(1.4,player.y-1.25);
  sun.target.position.z=T.MathUtils.clamp(player.z,-15,25);
  sun.target.updateMatrixWorld();
  sun.position.copy(env.sun);
  sun.position.y=Math.max(.087,sun.position.y);
  sun.position.normalize().multiplyScalar(39).add(sun.target.position);
  sun.color.set(0xfff2d4).lerp(color(0xffa868),Math.min(1,.23+d)).lerp(color(0xabcfff),n);
  sun.intensity=(.31*n+2.27*l+.66*d)*(1-.94*k)*(1-.55*f)*(.35+.65*Math.min(1,Math.max(0,(env.sun.y+.02)/.068)));
  hemi.color.set(0xfff7ed).lerp(color(0xffd9ca),d*.62).lerp(color(0xcbe5ff),k).lerp(color(0xa3c5ff),n);
  hemi.groundColor.set(0xe3c6a8).lerp(color(0xa6bec8),k*.72).lerp(color(0x4b7190),n);
  hemi.intensity=.30+1.54*l+.29*d+.15*k;
  drops.visible=env.rain>.02;
  eaves.visible=drops.visible&&player.z>-3;
  if(drops.visible){
   const count=env.low?1180:2700;drop.setDrawRange(0,count*2);drops.material.opacity=.24*env.rain;
   // Wrap the shower volume around the walker, including the headland.
   const anchorX=Math.floor(player.x/5)*5,anchorZ=Math.floor(player.z/5)*5;
   const y0=Math.max(0,Math.floor(player.y-4));
   const gust=.13+.034*Math.sin(t*.79)+.011*Math.sin(t*1.95);
   for(let i=0;i<count;i++){
    const [x,z,offset,rate]=seeds[i],y=9-((offset+t*8*rate)%9),X=x+1-gust*y+anchorX,Z=z+1.7+anchorZ;
    const under=Z>6.12&&Z<18&&X> -5.56&&X<6.08&&y+y0<5.32||
            Z>11.95&&Z<29.05&&X>11.45&&X<41.55&&y+y0<5.01||Z>1.86&&Z<5.47&&X>36.5&&X<40.9&&y+y0<4.23;
    const len=(.042+.116*rate)*Math.min(1,.28*Math.hypot(X-player.x,Z-player.z));
    const j=i*6;positions[j]=X;positions[j+1]=under?-10:y+y0;positions[j+2]=Z;
    positions[j+3]=X-gust*len;positions[j+4]=positions[j+1]+len;positions[j+5]=Z;
   }
   attr.needsUpdate=true;
  }
  if(eaves.visible){
   for(let i=0;i<runoffs.length;i++)for(let j=0;j<3;j++){
    const [x,offset,rate]=runoffs[i],phase=(t*rate+offset+j*.16)%1;
    const dy=3.3*phase*phase,dx=.035*dy,len=.047+phase*.148;
    const at=(i*3+j)*6;
    lines[at]=x+dx;lines[at+1]=4.35-dy;lines[at+2]=6.116;
    lines[at+3]=x+dx+.035*len;lines[at+4]=4.35-dy-len;lines[at+5]=6.116;
   }
   runs.needsUpdate=true;eaves.material.opacity=.33*env.rain;
  }
  return {clock,label,symbol}
 }
 return {tick,env,sun};
}
