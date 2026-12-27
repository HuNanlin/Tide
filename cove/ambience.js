// All sound is local. The water, stereo image, framing and silent-picture
// accompaniment are mixed continuously against the player's position.
export function shorelineAudio(){
 const clamp=x=>Math.max(0,Math.min(1,x)),hz=n=>440*2**((n-69)/12);
 const memory='tide.sound.enabled';
 let wanted=true,running=false,onChange=()=>{},audio;
 try{wanted=localStorage.getItem(memory)!=='0'}catch{}
 function build(ac){
  function fader(bus,level=0){
   const g=ac.createGain();g.gain.value=level;g.connect(bus);return g
  }
  const output=ac.createDynamicsCompressor();
  output.threshold.value=-11;output.knee.value=10;output.ratio.value=4;
  output.attack.value=.005;output.release.value=.3;output.connect(ac.destination);
  const master=fader(output),music=fader(master),movie=fader(master),waves=fader(master);
  function pan(bus,value){
   if(!ac.createStereoPanner)return bus;
   const p=ac.createStereoPanner();p.pan.value=value;p.connect(bus);return p
  }
  const surf=pan(waves,0),keys=pan(music,-.22),strings=pan(music,.21),screen=pan(movie,0);
  function filter(bus,type,freq,q=.58){
   const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;f.connect(bus);return f
  }
  // A short asymmetric room tail gives space between the two acoustic voices.
  for(const [bus,lag,side] of [[keys,.107,.4],[strings,.149,-.45],[screen,.086,.35]]){
   const d=ac.createDelay(.2);d.delayTime.value=lag;
   const tap=fader(pan(bus===screen?movie:music,side),.15);
   bus.connect(d);d.connect(filter(tap,'lowpass',2400));
   d.connect(fader(d,.24))
  }
  let seed=69272;
  function noise(size,brown){
   const n=Math.ceil(ac.sampleRate*size),buffer=ac.createBuffer(1,n,ac.sampleRate),x=buffer.getChannelData(0);
   let y=0;
   for(let i=0;i<n;i++){
    seed=(1664525*seed+1013904223)>>>0;
    const w=seed/2147483648-1;
    y=brown?.982*y+.105*w:w;
    x[i]=y*Math.min(1,i/220,(n-i)/220)
   }
   return buffer
  }
  function loop(buffer,bus){
   const s=ac.createBufferSource();s.buffer=buffer;s.loop=true;s.connect(bus);s.start()
  }
  // The foamy crest follows the low breaker. Independent loops avoid phasing.
  const roller=fader(surf),foam=fader(surf),depth=filter(roller,'lowpass',1100),air=filter(foam,'lowpass',4900);
  const white=noise(5.318,false);
  loop(noise(7.84,true),filter(depth,'highpass',70));
  loop(white,filter(air,'highpass',580));
  const distant=fader(surf,.047);
  loop(noise(3.976,true),filter(distant,'bandpass',235,.96));
  function wave(partials){
   return ac.createPeriodicWave(new Float32Array(partials.length+1),new Float32Array([0,...partials]))
  }
  const felt=wave([1,.51,.235,.084,.093,.036,.015,.01]),bow=wave([1,.57,.31,.19,.15,.235,.13,.105,.057,.061,.037,.025,.021,.013,.01]);
  function voice(bus,t,n,level,shape,length,attack,decay){
   const o=ac.createOscillator(),v=fader(bus);
   if(shape)o.setPeriodicWave(shape);
   o.frequency.value=hz(n);
   v.gain.setValueAtTime(.00001,t);
   v.gain.exponentialRampToValueAtTime(level,t+attack);
   v.gain.exponentialRampToValueAtTime(decay*level,t+length*.74);
   v.gain.exponentialRampToValueAtTime(.00001,t+length);
   o.connect(v);o.start(t);o.stop(t+length+.01);
   return o
  }
  function key(bus,t,n,v,len=2.29){
   const body=voice(bus,t,n,v,felt,len,.012,.051);
   body.detune.setValueAtTime(5,t);body.detune.setTargetAtTime(-1.4,t+.012,.071);
   voice(bus,t+.002,n+.024,v*.39,null,len*1.19,.016,.07);
   voice(bus,t,n+19.07,v*.15,null,.244,.006,.004)
  }
  function violin(t,n,length,level,from){
   const o=voice(strings,t,n,level,bow,length,.126,.76);
   // Small initial bow scoop and a delayed, irregular vibrato.
   o.detune.setValueAtTime(from?Math.max(-70,Math.min(60,31*(from-n))):-15,t);
   o.detune.linearRampToValueAtTime(0,t+.078);
   for(let i=1;i*.032<length;i++){
    const d=i*.032,w=clamp((d-.14)*3.1);
    o.detune.linearRampToValueAtTime(w*(11+2*Math.sin(n+d*2))*Math.sin(33.3*d+.38*Math.sin(d*4)),t+.078+d)
   }
   const friction=ac.createBufferSource(),gain=fader(strings);
   friction.buffer=white;friction.connect(filter(gain,'bandpass',2100,.86));
   gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level*.09,t+.07);
   gain.gain.exponentialRampToValueAtTime(.0001,t+.52);friction.start(t);friction.stop(t+.52)
  }
  function pulse(at,strong,metal){
   const p=ac.createBufferSource(),g=fader(screen);
   p.buffer=white;p.connect(filter(g,'bandpass',metal?1800:540,1.34));
   g.gain.setValueAtTime(strong?.041:.022,at);
   g.gain.exponentialRampToValueAtTime(.00001,at+.047);
   p.start(at,.024);p.stop(at+.05)
  }
  return {ac,master,music,movie,waves,keys,strings,screen,surf,roller,foam,depth,air,key,violin,pulse,voice}
 }
 // Original shore theme, in eight eighth-note subdivisions per bar. The
 // piano changes register each phrase and leaves room for the bow to breathe.
 const harbor=[
  [43,50,59,62,69],[42,50,57,62,66],[40,47,55,62,67],[36,43,52,59,62],
  [45,52,60,64,67],[47,54,57,62,66],[36,43,52,55,62],[38,45,54,60,64],
  [43,50,57,59,66],[45,52,55,60,64],[47,54,57,62,69],[40,47,55,59,66],
  [36,43,55,59,64],[35,42,54,57,62],[38,45,55,60,64],[43,50,55,59,62]
 ];
 const melody=[
  [[4,71,3],[7,69,1]],[[0,66,4],[5,62,3]],[[1,64,3],[4,67,4]],[[0,71,5]],
  [[0,72,4],[4,71,2],[6,69,2]],[[0,66,5],[6,62,2]],[[0,64,7]],[],
  [[0,67,3],[3,69,2],[5,71,3]],[[1,76,5],[6,72,2]],[[0,69,4],[5,66,3]],[[0,67,6]],
  [[1,71,3],[4,72,4]],[[0,74,3],[3,71,2],[5,69,3]],[[0,67,3],[3,66,5]],[[0,67,5]]
 ];
 let next=0,beat=0,lastNote=0,filmNext=0,filmBeat=0,scene='';
 function score(a,now,film){
  const eighth=.412;
  if(next<now)next=now+.045;
  while(next<now+.78){
   const bar=Math.floor(beat/8),i=beat%8,chord=harbor[bar%16];
   const pattern=[[0,1,2,3,-1,2,4,-1],[0,-1,2,3,4,-1,3,2],[0,1,-1,3,2,4,-1,1],[0,-1,2,-1,3,4,-1,-1]][(bar+(bar>=16?2:0))%4];
   if(pattern[i]>=0){
    const n=chord[pattern[i]]+(bar>=16&&i===6?12:0);
    a.key(a.keys,next+(i%2?.019:0),n,i===0?.094:i===4?.066:.053,i===0?3.55:2.36)
   }
   if(!(bar>=16&&bar<20)){
    for(const [step,n,len] of melody[bar%16])if(step===i){
     a.violin(next+.021,n,len*eighth+.082,.065+.011*Math.sin(bar*.87),lastNote);lastNote=n
    }
   }
   beat=(beat+1)%256;next+=eighth
  }
  if(!film?.level){scene='';return}
  if(scene!==film.cue){
   scene=film.cue;filmNext=now+.05;filmBeat=0
  }
  if(filmNext<now)filmNext=now+.04;
  const rail=scene==='express'||scene==='miniature',light=scene==='boardwalk'||scene==='miniature',drift=scene==='return';
  const pace=rail?.213:light?.253:drift?.436:.349;
  const chords=rail?[[40,47,55,59,64],[38,45,54,57,66],[36,43,52,59,67],[35,42,51,57,63]]:light?[[41,48,57,60,65],[38,45,53,60,65],[43,50,58,62,67],[36,43,52,58,64]]:harbor;
  while(filmNext<now+.78){
   const b=Math.floor(filmBeat/8),i=filmBeat%8,c=chords[b%chords.length],when=filmNext;
   if(i===0||i===4)a.key(a.screen,when,c[i===4?1:0],.103,rail?1.04:1.96);
   const j=(rail?[4,2,-1,3,4,-1,2,3]:light?[-1,3,2,4,-1,3,4,2]:[2,-1,3,4,-1,3,2,-1])[i];
   if(j>=0)a.key(a.screen,when+(i%2?.014:0),c[j]+(b%4===2||i===3?12:0),.082,light?1.01:1.91);
   if(rail||light||scene==='setup')a.pulse(when,i%4===0,scene!=='setup'&&i%2===1);
   if(drift&&i===0&&b%4===1){
    a.voice(a.screen,when,67,.036,null,3.3,.07,.041);
    a.voice(a.screen,when+.22,74,.024,null,2.3,.11,.018)
   }
   filmBeat++;filmNext+=pace
  }
 }
 function activate(){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Context)return false;
  if(!audio)audio=build(new Context());
  const a=audio;
  if(a.ac.state!=='running'){
   a.ac.resume().catch(()=>{running=false;onChange(false)})
  }
  return true
 }
 function unlock(e){
  if(!wanted||e.target?.closest?.('#sound,[data-action="sound"],[data-action="radio"]'))return;
  if(running&&audio?.ac.state==='running')return;
  try{running=activate();onChange(running)}catch{onChange(false)}
 }
 function target(param,v,now,lag=.21){param.setTargetAtTime(v,now,lag)}
 return {
  arm(change){
   onChange=change;
   // Run after the canvas has handled a direct tap on the cabin radio.
   for(const event of ['pointerup','keydown','touchend'])document.addEventListener(event,unlock,{passive:true})
  },
  toggle(){
   wanted=!running;running=wanted&&activate();
   if(audio&&!running)target(audio.master.gain,0,audio.ac.currentTime,.028);
   try{localStorage.setItem(memory,wanted?'1':'0')}catch{}
   return running
  },
  ring(){
   if(!running)return;
   const t=audio.ac.currentTime;
   [64,71,78].forEach((n,i)=>audio.voice(audio.master,t+i*.07,n,.049/(1+i),null,3.2,.026,.022))
  },
  set(t,indoor,paused,openness=0,door=0,player,yaw=0,rain=0,ocean,volume=1,film){
   if(!running||!audio)return;
   const a=audio,now=a.ac.currentTime;
   if(paused||!player){
    target(a.master.gain,0,now,.028);return
   }
   const {x,z}=player,coast=ocean.coast(x),distance=Math.abs(z-coast-ocean.tide);
   const reach=1/(1+.061*distance),doorWeight=door/(1+.24*x*x);
   const open=clamp(openness+.68*doorWeight);
   const incoming=clamp(.52+.4*(ocean.shore(x,t)-coast-ocean.tide));
   const crest=clamp(.39+.53*incoming+.19*Math.sin(t*.82)+.093*Math.sin(t*1.18));
   const transmit=indoor?.44+.56*open:1,brightness=indoor?.45+.55*open:1;
   const near=clamp(film?.level||0);
   target(a.master.gain,Math.min(1.7,volume),now,.107);
   target(a.waves.gain,(.43+.65*reach)*transmit*(1-.56*near),now);
   target(a.roller.gain,.128+.174*crest,now,.24);
   target(a.foam.gain,.048+.155*crest*crest+.04*rain,now,.5);
   target(a.depth.frequency,(590+570*reach+410*crest)*brightness,now);
   target(a.air.frequency,(2550+2590*reach+1250*crest)*brightness,now);
   if(a.surf.pan){
    const side=indoor?Math.atan2(-x*doorWeight,Math.max(.1,z-11.5)):0;
    target(a.surf.pan,(indoor?.46:.21)*Math.sin(side-yaw),now)
   }
   if(a.screen.pan&&film)target(a.screen.pan,.62*Math.sin(film.angle-yaw),now);
   target(a.music.gain,(1-near)**3*(indoor?1.14:1),now,.36);
   target(a.movie.gain,1.43*near*near,now,.38);
   score(a,now,film)
  }
 }
}

