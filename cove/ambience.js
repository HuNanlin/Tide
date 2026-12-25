let sound=false,audio=null;function initAudio(){if(audio)return audio;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;const ac=new AC(),buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=buffer.getChannelData(0);let v=0;for(let i=0;i<data.length;i++){v=(v+(Math.random()*2-1)*.018)/1.016;data[i]=v*2.7;}const src=ac.createBufferSource();src.buffer=buffer;src.loop=true;const filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=550;const gain=ac.createGain();gain.gain.value=0;src.connect(filter).connect(gain).connect(ac.destination);src.start();audio={ac,gain,filter};return audio;}
function chime(){if(!sound||!audio)return;const now=audio.ac.currentTime;[220,330,440].forEach((hz,i)=>{const osc=audio.ac.createOscillator(),g=audio.ac.createGain();osc.type='sine';osc.frequency.value=hz;g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.025/(i+1),now+.025);g.gain.exponentialRampToValueAtTime(.0001,now+3.5);osc.connect(g).connect(audio.ac.destination);osc.start(now);osc.stop(now+4);});}
// Kept from the local beach edition, activated only after a gesture.
export function shorelineAudio(){
  return {
    toggle(){
      const a=initAudio(); if(!a)return false;
      a.ac.resume();sound=!sound;
      if(!a.balance&&a.ac.createStereoPanner){
        a.balance=a.ac.createStereoPanner();
        a.gain.disconnect();a.gain.connect(a.balance);a.balance.connect(a.ac.destination);
      }
      if(!sound)a.gain.gain.setTargetAtTime(0,a.ac.currentTime,.08);
      return sound;
    },
    ring(){chime()},
    set(t,indoor,paused,openness=0,door=0,player,yaw=0,rain=0,ocean,volume=1){
      if(!audio || !sound)return;
      const {ac,gain,filter,balance}=audio;
      if(paused||!player){gain.gain.setTargetAtTime(0,ac.currentTime,.06);return}
      // Route the existing surf through the nearest opening. The direct path
      // to the veranda is strongest in front of the open sliding door.
      const {x,z}=player,doorWeight=door/(1+.24*x*x);
      const open=Math.min(1,openness+.68*doorWeight);
      const dist=Math.abs(z-ocean.coast(x)-ocean.tide);
      const reach=1/(1+.058*dist),swell=.5+.46*(ocean.shore(x,t)-ocean.coast(x)-ocean.tide);
      const transmission=indoor?.31+.69*open:1;
      const brightness=indoor?.38+.62*open:1;
      const level=(.028+.033*swell)*(.56+.52*reach)*transmission*volume;
      gain.gain.setTargetAtTime(level,ac.currentTime,.19);
      filter.frequency.setTargetAtTime((340+320*reach+150*swell+48*rain)*brightness,ac.currentTime,.24);
      if(balance){
        const side=indoor?Math.atan2(-x*doorWeight,Math.max(.1,z-11.5)):0;
        balance.pan.setTargetAtTime((indoor?.48:.25)*Math.sin(side-yaw),ac.currentTime,.17);
      }
    }
  };
}
