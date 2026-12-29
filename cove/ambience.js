import {repertoire} from './repertoire.js';
// All sound is local. The water, stereo image, framing and silent-picture
// accompaniment are mixed continuously against the player's position.
export function shorelineAudio(){
 const clamp=x=>Math.max(0,Math.min(1,x)),hz=n=>440*2**((n-69)/12);
 const program=repertoire(),memory='tide.sound.',wanted={waves:true,music:true};
 let running=false,onChange=()=>{},audio;
 try{
  const old=localStorage.getItem(memory+'enabled');
  for(const key of ['waves','music'])wanted[key]=(localStorage.getItem(memory+key)??old)!=='0'
 }catch{}
 const report=()=>onChange(running&&wanted.waves,running&&wanted.music);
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
  const surf=pan(waves,0),keys=pan(filter(music,'lowpass',2750),-.13),strings=pan(filter(music,'lowpass',2050),.12),screen=pan(movie,0);
  function filter(bus,type,freq,q=.58){
   const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;f.connect(bus);return f
  }
  // A short asymmetric room tail gives space between the two acoustic voices.
  for(const [bus,lag,side] of [[keys,.107,.4],[strings,.149,-.45],[screen,.086,.35]]){
   const d=ac.createDelay(.2);d.delayTime.value=lag;
   const tap=fader(pan(bus===screen?movie:music,side),.065);
   bus.connect(d);d.connect(filter(tap,'lowpass',2400));
   d.connect(fader(d,.14))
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
  const felt=wave([1,.32,.112,.043,.021,.012,.004,.002]),bow=wave([1,.36,.19,.097,.045,.031,.022,.016,.01,.008,.006,.005,.003,.002,.001]);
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
   // Keep the fundamental at concert pitch. Let the upper partials die first.
   const level=v*.84*Math.min(1,2**((72-n)/24));
   voice(bus,t,n,level,felt,len,.018,.048);
   voice(bus,t+.003,n+12,level*.12,null,.36,.016,.009)
  }
  function violin(bus,t,n,length,level,from){
   const attack=Math.min(.112,length*.29),o=voice(bus,t,n,level*.62,bow,length,attack,.58);
   // Start on the written pitch with a subtle delayed vibrato.
   o.detune.setValueAtTime(0,t);
   o.detune.linearRampToValueAtTime(0,t+.078);
   for(let i=1;i*.032+.078<length;i++){
    const d=i*.032,w=clamp((d-.14)*3.1);
    o.detune.linearRampToValueAtTime(w*(3+.6*Math.sin(n+d*2))*Math.sin(33.3*d+.38*Math.sin(d*4)),t+.078+d)
   }
   const friction=ac.createBufferSource(),gain=fader(bus);
   friction.buffer=white;friction.connect(filter(gain,'bandpass',2100,.86));
   gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level*.024,t+.07);
   gain.gain.exponentialRampToValueAtTime(.0001,t+.36);friction.start(t);friction.stop(t+.36)
  }
  function land(wet){
   const t=ac.currentTime,g=fader(master),step=ac.createBufferSource();
   step.buffer=white;step.connect(filter(g,'lowpass',wet?1300:420));
   g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(.12,t+.017);
   g.gain.exponentialRampToValueAtTime(.0001,t+.19);step.start(t,1,.2)
  }
  function pulse(at,strong,metal){
   const p=ac.createBufferSource(),g=fader(screen);
   p.buffer=white;p.connect(filter(g,'bandpass',metal?1800:540,1.34));
   g.gain.setValueAtTime(strong?.041:.022,at);
   g.gain.exponentialRampToValueAtTime(.00001,at+.047);
   p.start(at,.024);p.stop(at+.05)
  }
  return {ac,master,music,movie,waves,keys,strings,screen,surf,roller,foam,depth,air,key,violin,pulse,voice,fader,land}
 }
 // Original silent-film accompaniment, separate from the classical playlist.
 const harbor=[
  [43,50,59,62,69],[42,50,57,62,66],[40,47,55,62,67],[36,43,52,59,62],
  [45,52,60,64,67],[47,54,57,62,66],[36,43,52,55,62],[38,45,54,60,64],
  [43,50,57,59,66],[45,52,55,60,64],[47,54,57,62,69],[40,47,55,59,66],
  [36,43,55,59,64],[35,42,54,57,62],[38,45,55,60,64],[43,50,55,59,62]
 ];
 let track=6,phrase,filmNext=0,filmBeat=0,scene='';
 function skip(index){
  if(phrase){
   for(const bus of [phrase.keys,phrase.strings])target(bus.gain,0,audio.ac.currentTime,.045);
   phrase=null
  }
  track=Number.isInteger(index)&&program[index]?index:(track+1)%program.length;
  return program[track].title
 }
 function score(a,now,film,indoor,reach){
  if(phrase&&now>=phrase.start+program[track].duration)skip();
  if(!phrase)phrase={start:now+.055,index:0,prev:0,keys:a.fader(a.keys,1),strings:a.fader(a.strings,1)};
  const p=phrase,notes=program[track].notes;
  while(p.index<notes.length){
   const [offset,n,duration,v,bow]=notes[p.index],when=p.start+offset;
   if(when>=now+.72)break;
   p.index++;
   if(when<now-.08)continue; // Don't replay a backlog after a hidden tab.
   const t=Math.max(now+.005,when);
   if(bow){
    a.violin(p.strings,t,n,duration+.064,v*(indoor?.68:1-.2*reach),p.prev);p.prev=n
   }else a.key(p.keys,t,n,v*(indoor?.97:1-.13*reach),Math.min(3.85,(indoor?1:.7)+duration*1.14))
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
   a.ac.resume().catch(()=>{running=false;report()})
  }
  return true
 }
 function unlock(e){
  if(!(wanted.waves||wanted.music)||e.target?.closest?.('#sound,#waves,#music,[data-action="sound"],[data-action="radio"],[data-action="music"],[data-action="waves"]'))return;
  if(running&&audio?.ac.state==='running')return;
  try{running=activate()}catch{running=false}
  report()
 }
 function target(param,v,now,lag=.21){param.setTargetAtTime(v,now,lag)}
 return {
  arm(change){
   onChange=change;
   report();
   // Run after the canvas has handled a direct tap on the cabin radio.
   for(const event of ['pointerup','keydown','touchend'])document.addEventListener(event,unlock,{passive:true})
  },
  title:()=>program[track].title,titles:()=>program.map(q=>q.title),skip,
  toggle(channel){
   if(channel==='waves'||channel==='music'){
    if(!running)wanted.waves=wanted.music=false;
    wanted[channel]=!wanted[channel]
   }else wanted.waves=wanted.music=!running;
   running=(wanted.waves||wanted.music)&&activate();
   if(audio){
    const now=audio.ac.currentTime;
    if(!running)target(audio.master.gain,0,now,.028);
    if(!wanted.waves)target(audio.waves.gain,0,now,.065);
    if(!wanted.music){
     target(audio.music.gain,0,now,.065);target(audio.movie.gain,0,now,.065);scene=''
    }
   }
   try{for(const key of ['waves','music'])localStorage.setItem(memory+key,wanted[key]?'1':'0')}catch{}
   report();
   return running&&(!channel||wanted[channel])
  },
  land(wet){if(running&&audio)audio.land(wet)},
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
   const near=wanted.music?clamp(film?.level||0):0;
   target(a.master.gain,Math.min(1.7,volume),now,.107);
   if(wanted.waves)target(a.waves.gain,(.43+.65*reach)*transmit*(1-.56*near),now);
   target(a.roller.gain,.128+.174*crest,now,.24);
   target(a.foam.gain,.048+.155*crest*crest+.04*rain,now,.5);
   target(a.depth.frequency,(590+570*reach+410*crest)*brightness,now);
   target(a.air.frequency,(2550+2590*reach+1250*crest)*brightness,now);
   if(a.surf.pan){
    const side=indoor?Math.atan2(-x*doorWeight,Math.max(.1,z-11.5)):0;
    target(a.surf.pan,(indoor?.46:.21)*Math.sin(side-yaw),now)
   }
   if(!wanted.music)return;
   if(a.screen.pan&&film)target(a.screen.pan,.62*Math.sin(film.angle-yaw),now);
   target(a.music.gain,(1-near)**3*(indoor?1.14:1),now,.36);
   target(a.movie.gain,1.43*near*near,now,.38);
   score(a,now,film,indoor,reach)
  }
 }
}

