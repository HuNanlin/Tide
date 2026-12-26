(() => {
  "use strict";

  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d', { alpha: false });
  const TAU = Math.PI * 2;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;

  let W = 0, H = 0, DPR = 1, horizon = 0, shoreBase = 0;
  const storage={
    get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},
    set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
  };
  let nickname=storage.get('tide-name','旅人'+Math.floor(100+Math.random()*900));

  /* ================= 色板（按太阳高度插值） ================= */
  const PAL = {
    night: { sky:['#07101d','#111a2c','#2b3042'], sea:['#25394c','#09131d'], sand:['#675a49','#332c24'],
             sun:'#eef3ff', glow:'#9fb8e8', stars:1,   amb:.42 },
    dawn : { sky:['#2a3350','#7a6a8a','#e8a878'], sea:['#4a5570','#141a24'], sand:['#8a7a62','#4a4034'],
             sun:'#ffd9b8', glow:'#e8a06a', stars:.25, amb:.55 },
    day  : { sky:['#4a7fb5','#8fb8d8','#d5e6ee'], sea:['#5a8fae','#123a4c'], sand:['#d8c49a','#a89468'],
             sun:'#fff8e8', glow:'#f2e7cf', stars:0,   amb:1 },
    dusk : { sky:['#2a2a48','#6a4a62','#e8946a'], sea:['#4a4058','#141020'], sand:['#6a5a4a','#3a3028'],
             sun:'#ffd0a4', glow:'#d8845c', stars:.15, amb:.5 }
  };
  // 关键点：0=深夜 1=日出前后 2=正午 3=黄昏 4=夜 — 太阳高度角映射
  const STOPS = [
    { h:-0.35, k:'night' }, { h:-0.08, k:'dawn'  }, { h:0.10, k:'dawn' },
    { h:0.55, k:'day'   }, { h:1.00, k:'day'    }, { h:0.10, k:'dusk' },
    { h:-0.10, k:'dusk' }, { h:-0.35, k:'night' }
  ];
  const hex2rgb = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
  const PALS = Object.fromEntries(Object.entries(PAL).map(([k,v]) => [k, {
    sky:v.sky.map(hex2rgb), sea:v.sea.map(hex2rgb), sand:v.sand.map(hex2rgb),
    sun:hex2rgb(v.sun), glow:hex2rgb(v.glow), stars:v.stars, amb:v.amb
  }]));
  const mixN=(a,b,t)=>a+(b-a)*t;
  const mixC=(a,b,t)=>[Math.round(a[0]+(b[0]-a[0])*t),Math.round(a[1]+(b[1]-a[1])*t),Math.round(a[2]+(b[2]-a[2])*t)];
  const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const shade=(c,k)=>[Math.min(255,c[0]*k)|0,Math.min(255,c[1]*k)|0,Math.min(255,c[2]*k)|0];

  function paletteAt(sunH){
    // STOPS 里的 h 是先降后升的折线，找区间插值
    for(let i=0;i<STOPS.length-1;i++){
      const a=STOPS[i], b=STOPS[i+1];
      if((sunH>=a.h&&sunH<=b.h)||(sunH<=a.h&&sunH>=b.h)){
        const f=(sunH-a.h)/(b.h-a.h||1e-6);
        const A=PALS[a.k],B=PALS[b.k];
        return {
          sky:[mixC(A.sky[0],B.sky[0],f),mixC(A.sky[1],B.sky[1],f),mixC(A.sky[2],B.sky[2],f)],
          sea:[mixC(A.sea[0],B.sea[0],f),mixC(A.sea[1],B.sea[1],f)],
          sand:[mixC(A.sand[0],B.sand[0],f),mixC(A.sand[1],B.sand[1],f)],
          sun:mixC(A.sun,B.sun,f), glow:mixC(A.glow,B.glow,f),
          stars:mixN(A.stars,B.stars,f), amb:mixN(A.amb,B.amb,f)
        };
      }
    }
    return PALS.night;
  }

  const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};

  /* ================= 北京时间 & 天体 ================= */
  function beijingNow(){
    return new Date(Date.now() + (new Date().getTimezoneOffset()*60000) + 8*3600*1000);
  }
  function sunAngle(d){ // 0h => 太阳在最低点; 12h => 最高；返回太阳高度因子 -1..1 和弧线位置 0..1
    const h=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600;
    const isDay=h>=6&&h<18;
    const dayFrac=(h-6)/12;              // 6点升起 18点落下
    const elev=Math.sin(Math.max(0,Math.min(1,dayFrac))*Math.PI); // 白天高度 0..1
    const nh=h<6?h+24:h;                 // 夜间小时数
    const nightFrac=(nh-18)/12;          // 18点月升 6点月落
    const night=Math.sin(Math.max(0,Math.min(1,nightFrac))*Math.PI);
    return { h, dayFrac, elev, night, nightFrac, isDay, frac: isDay?dayFrac:nightFrac };
  }

  /* ================= 场景状态 ================= */
  let stars=[], lanterns=[], ripples=[], motes=[], birds=[];
  let t0=performance.now(), last=0;
  let manualPhase=-1;              // -1=跟北京时间；0..3 手动
  const ORDER=['dawn','day','dusk','night'];

  const SHIRTS=[[196,126,112],[116,142,190],[192,172,132],[132,166,148],[172,134,168],[214,206,192],[150,120,104]];
  const HAIRS=[[44,36,38],[74,50,38],[28,28,34],[122,96,68],[60,58,72]];

  const me={ id:null,x:.42,d:.72,state:'sit',dir:-1,phase:0,target:null,autoSit:0,nickname,
    shirt:SHIRTS[0].slice(),hair:HAIRS[0].slice(),style:1,tx:.42,td:.72,npc:false,isMe:true };
  const others=new Map();
  const keys=Object.create(null);
  const pointer={x:-999,y:-999,inside:false,down:false,sx:0,sy:0,t:0,moved:0};
  let camX=0,camTarget=0;

  /* ---- 世界坐标：x 0..1 横向，d 0..1 由海往岸边（0=水边，1=最远） ---- */
  const shoreY=(x,time)=>shoreBase+Math.sin(x*.0032+1.15)*Math.min(7,H*.008)
    +Math.sin(x*.0113+.4)*2.2+Math.sin(time*.5)*2.6;
  function depthY(x,d,time){const sy=shoreY(x*W,time);return sy+d*(H-sy-2);}

  /* ================= 初始化 ================= */
  function makeStars(){
    stars=[];const n=Math.round(W*H/11000);
    for(let i=0;i<n;i++)stars.push({x:Math.random()*W,y:Math.random()*horizon*.95,
      r:Math.random()*1.05+.2,ph:Math.random()*TAU,sp:.4+Math.random()*1.3});
  }
  function makeBirds(){
    birds=[];for(let i=0;i<5;i++)birds.push({ph:Math.random()*TAU,sp:.5+Math.random()*.4,r:60+Math.random()*160});
  }
  function resize(){
    DPR=Math.min(window.devicePixelRatio||1,2);
    W=window.innerWidth;H=window.innerHeight;
    cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
    cv.style.width=W+'px';cv.style.height=H+'px';
    ctx.setTransform(DPR,0,0,DPR,0,0);
    horizon=Math.round(H*.36);           // 留足海面，同时让沙滩占近半屏
    shoreBase=Math.round(H*.56);         // 更靠上的水线，沙地更开阔
    makeStars();makeBirds();
  }

  /* ================= 画天空/天体 ================= */
  function drawSky(p,time,cel){
    const g=ctx.createLinearGradient(0,0,0,horizon);
    g.addColorStop(0,rgba(p.sky[0],1));g.addColorStop(.56,rgba(p.sky[1],1));g.addColorStop(1,rgba(p.sky[2],1));
    ctx.fillStyle=g;ctx.fillRect(0,0,W,horizon+2);
    if(p.stars>.02)for(const s of stars){
      const a=p.stars*(.25+.6*Math.abs(Math.sin(time*s.sp+s.ph)));
      ctx.fillStyle=`rgba(226,235,255,${a*.9})`;
      ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill();
    }
    // 东升西落弧线
    const arcY=horizon*.92, cx=W*.5, R=W*.40;
    const bodyX=cx+Math.cos(Math.PI*(1-cel.frac))*R*(cel.isDay?1:1);
    const bodyY=arcY-Math.sin(Math.PI*cel.frac)*(horizon*.86);
    return {x:bodyX,y:bodyY,frac:cel.frac,isDay:cel.isDay};
  }

  function drawSunMoon(p,cel,time){
    if(!Number.isFinite(cel.x)||!Number.isFinite(cel.y))return {x:W*.5,y:horizon*.2,r:0};
    const r=cel.isDay?H*.032:H*.026;
    const isMoon=!cel.isDay;
    const col=isMoon?p.sun:p.sun;
    const g=ctx.createRadialGradient(cel.x,cel.y,r*.2,cel.x,cel.y,r*(isMoon?9:14));
    g.addColorStop(0,rgba(p.glow,.32));g.addColorStop(.4,rgba(p.glow,.10));g.addColorStop(1,rgba(p.glow,0));
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cel.x,cel.y,r*(isMoon?9:14),0,TAU);ctx.fill();
    ctx.fillStyle=rgba(col,.94);
    ctx.beginPath();ctx.arc(cel.x,cel.y,r,0,TAU);ctx.fill();
    if(isMoon){ // 月牙
      ctx.fillStyle=rgba(p.sky[0],.92);
      ctx.beginPath();ctx.arc(cel.x+r*.42,cel.y-r*.18,r*.86,0,TAU);ctx.fill();
    }
    return {x:cel.x,y:cel.y,r};
  }

  function drawFarLand(p){
    const base=shade(mixC(p.sea[0],p.sky[2],.30),.72);
    ctx.fillStyle=rgba(base,.85);
    ctx.beginPath();
    ctx.moveTo(W*.58,shoreY(W*.58,0)+2);
    ctx.quadraticCurveTo(W*.66,shoreY(W*.66,0)-H*.014,W*.74,shoreY(W*.74,0)-H*.005);
    ctx.quadraticCurveTo(W*.79,shoreY(W*.79,0)-H*.001,W*.83,shoreY(W*.83,0)+2);
    ctx.closePath();ctx.fill();
  }

  /* ================= 海面 ================= */
  function drawSea(p,time,cel){
    const BANDS=90,bottom=shoreBase+H*.02;
    const topCol=mixC(p.sky[2],p.sea[0],.62),botCol=p.sea[1];
    const wg=ctx.createLinearGradient(0,horizon,0,bottom);
    wg.addColorStop(0,rgba(topCol,1));
    wg.addColorStop(.16,rgba(mixC(topCol,botCol,.28),1));
    wg.addColorStop(.55,rgba(mixC(topCol,botCol,.70),1));
    wg.addColorStop(1,rgba(botCol,1));
    ctx.fillStyle=wg;ctx.fillRect(0,horizon-1,W,bottom-horizon+8);

    for(let i=0;i<BANDS;i++){
      const t=i/(BANDS-1),e=Math.pow(t,1.6);
      const y=horizon+(bottom-horizon)*e;
      const amp=.26+5.2*Math.pow(e,1.7);
      const wl=30+120*e,spd=.40+1.5*e;
      const base=mixC(topCol,botCol,Math.pow(t,.55));
      const k=.93+.12*Math.sin(i*1.73+time*.16);
      ctx.strokeStyle=rgba(shade(base,k),.5+.3*e);
      ctx.lineWidth=.8+2.0*e;
      ctx.beginPath();
      for(let x=-24;x<=W+24;x+=16){
        const yy=y+Math.sin((x-camX)*TAU/wl+time*spd+i*.62)*amp
                   +Math.sin((x-camX)*TAU/(wl*.44)-time*spd*.65+i*1.3)*amp*.28;
        if(x===-24)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);
      }
      ctx.stroke();
    }
    // 太阳/月亮在水面的碎光
    const step=Math.floor(time*5);
    for(let i=1;i<BANDS;i+=2){
      const t=i/(BANDS-1),e=Math.pow(t,1.6);
      const y=horizon+(bottom-horizon)*e;
      const half=12+(W*.10)*Math.pow(t,1.2);
      const n=1+Math.round(3*t);
      for(let j=0;j<n;j++){
        const r1=hash(i*31.7+j*7.3+step*.913),r2=hash(i*11.3+j*19.1+step*1.771);
        const dx=(r1-.5)*2*half;
        const a=(1-Math.abs(dx)/half)*(.05+.30*Math.pow(t,1.3))*p.amb;
        if(a<.01)continue;
        const len=(3+26*t)*(.6+r2);
        ctx.strokeStyle=rgba(p.sun,a);
        ctx.lineWidth=.7+1.5*t;
        ctx.beginPath();ctx.moveTo(cel.x+dx-len*.5,y);ctx.lineTo(cel.x+dx+len*.5,y);ctx.stroke();
      }
    }
  }

  /* ================= 沙滩 ================= */
  function drawSand(p,time){
    const wet=mixC(p.sand[0],p.sea[1],.35);
    const g=ctx.createLinearGradient(0,shoreBase-8,0,H);
    g.addColorStop(0,rgba(wet,1));               // 湿沙贴近水线
    g.addColorStop(.16,rgba(p.sand[0],1));       // 干沙
    g.addColorStop(1,rgba(p.sand[1],1));
    ctx.fillStyle=g;
    ctx.beginPath();
    ctx.moveTo(-10,H+10);
    for(let x=-10;x<=W+10;x+=10)ctx.lineTo(x,shoreY(x,time));
    ctx.lineTo(W+10,H+10);ctx.closePath();ctx.fill();

    // 湿沙反光带（随浪呼吸）
    const breathe=.5+.5*Math.sin(time*.9);
    ctx.beginPath();
    for(let x=-10;x<=W+10;x+=8){
      const y=shoreY(x,time)+2+breathe*5;
      if(x===-10)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.strokeStyle=rgba(p.sky[2],.12+breathe*.10);
    ctx.lineWidth=10+breathe*6;ctx.stroke();

    // 泡沫线
    for(let k=0;k<2;k++){
      const off=k===0?0:7+Math.sin(time*.7+k)*3;
      const a=(k===0?.26:.13)*(.7+.3*Math.sin(time*.8+k*1.7));
      ctx.beginPath();
      for(let x=-10;x<=W+10;x+=8){
        const y=shoreY(x,time)+off+Math.sin(x*.028+time*1.3+k*2.1)*1.6
                  +Math.sin(x*.006-time*.8+k)*2.1;
        if(x===-10)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.strokeStyle=`rgba(240,244,250,${a})`;
      ctx.lineWidth=k===0?1.9:1.1;ctx.stroke();
    }
  }

  /* ================= 小人 ================= */
  function rr(x,y,w,h,r){
    if(ctx.roundRect){ctx.beginPath();ctx.roundRect(x,y,w,h,r);return;}
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  function darken(c,k){const d=1-p.ambNow*.7;return shade(c,d*(k||1));}
  let pNow=null;
  function drawAvatar(pl,time,isMe){
    const sx=pl.x*W,sy=depthY(pl.x,pl.d,time);
    const k=(0.55+0.55*pl.d)*(H/900)*1.15;
    const d=1-pNow.amb*.66;
    const skin=rgba(shade([246,206,176],d),1);
    const shirt=rgba(shade(pl.shirt,d*.96),1);
    const hairC=rgba(shade(pl.hair,d*.9),1);
    const pants=rgba(shade([62,70,96],d*.9),1);

    ctx.save();ctx.translate(sx,sy);
    if(isMe){
      const g=ctx.createRadialGradient(0,0,0,0,0,26*k);
      g.addColorStop(0,'rgba(255,214,170,.15)');g.addColorStop(1,'rgba(255,214,170,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,1,26*k,9*k,0,0,TAU);ctx.fill();
    }
    ctx.fillStyle='rgba(8,8,14,.4)';
    ctx.beginPath();ctx.ellipse(0,1,11*k,3.2*k,0,0,TAU);ctx.fill();
    ctx.lineCap='round';

    const walking=pl.state==='walk',sit=pl.state==='sit';
    const swing=walking?Math.sin(pl.phase*9):0;
    const bob=walking?Math.abs(Math.sin(pl.phase*9))*1.4*k:Math.sin(time*1.3+pl.phase)*.35*k;
    const dl=pl.dir>=0?1:-1;

    if(sit){
      ctx.fillStyle=pants;
      rr(-8.5*k,-7*k,9*k,6*k,3*k);ctx.fill();
      rr(-.5*k,-6.6*k,9*k,6*k,3*k);ctx.fill();
      ctx.fillStyle=shirt;
      rr(-7*k,-26*k,14*k,20*k,6.5*k);ctx.fill();
      ctx.strokeStyle=shirt;ctx.lineWidth=4.4*k;
      ctx.beginPath();ctx.moveTo(-6*k,-22*k);ctx.lineTo(-9*k,-10*k);ctx.stroke();
      ctx.beginPath();ctx.moveTo(6*k,-22*k);ctx.lineTo(9*k,-10*k);ctx.stroke();
      ctx.fillStyle=skin;ctx.beginPath();ctx.arc(0,-33*k,4.2*k,0,TAU);ctx.fill();
      ctx.fillStyle=hairC;ctx.beginPath();ctx.arc(0,-35.5*k,8.8*k,0,TAU);ctx.fill();
      if(pl.style===2){ctx.beginPath();ctx.arc(0,-43*k,4*k,0,TAU);ctx.fill();}
    }else{
      const hipY=-10*k-bob,footY=-.5*k;
      ctx.strokeStyle=pants;ctx.lineWidth=4.6*k;
      ctx.beginPath();ctx.moveTo(-2.6*k,hipY);ctx.lineTo(-2.6*k+swing*5*k*dl,footY);ctx.stroke();
      ctx.beginPath();ctx.moveTo(2.6*k,hipY);ctx.lineTo(2.6*k-swing*5*k*dl,footY);ctx.stroke();
      ctx.strokeStyle=shirt;ctx.lineWidth=4.4*k;
      ctx.beginPath();ctx.moveTo(-6*k,-24*k-bob);ctx.lineTo(-7.4*k-swing*4.5*k,-11*k-bob);ctx.stroke();
      ctx.beginPath();ctx.moveTo(6*k,-24*k-bob);ctx.lineTo(7.4*k+swing*4.5*k,-11*k-bob);ctx.stroke();
      ctx.fillStyle=shirt;rr(-7*k,-29*k-bob,14*k,20*k,6.5*k);ctx.fill();
      ctx.fillStyle=skin;ctx.beginPath();ctx.arc(0,-32*k-bob,3.6*k,0,TAU);ctx.fill();
      const hx=0,hy=-38*k-bob;
      ctx.fillStyle=skin;ctx.beginPath();ctx.arc(hx,hy,8.6*k,0,TAU);ctx.fill();
      ctx.fillStyle=hairC;
      ctx.beginPath();ctx.arc(hx,hy-1.6*k,8.8*k,Math.PI*1.02,Math.PI*1.98);ctx.fill();
      ctx.beginPath();ctx.arc(hx-7.4*k*dl,hy+1.2*k,3.4*k,0,TAU);ctx.fill();
      if(pl.style===2){ctx.beginPath();ctx.arc(hx,hy-10.5*k,4*k,0,TAU);ctx.fill();}
      ctx.fillStyle='rgba(20,22,34,.85)';
      ctx.beginPath();ctx.arc(hx-2.6*k*dl,hy+1.6*k,1.05*k,0,TAU);ctx.fill();
      ctx.beginPath();ctx.arc(hx+2.4*k*dl,hy+1.6*k,1.05*k,0,TAU);ctx.fill();
    }
    ctx.restore();
    const name=(pl.nickname||'旅人').slice(0,12);
    ctx.save();
    ctx.font=`${Math.max(9,10*k)}px "Noto Serif SC",serif`;
    ctx.textAlign='center';ctx.textBaseline='bottom';
    const tw=ctx.measureText(name).width;
    ctx.fillStyle=isMe?'rgba(26,42,43,.72)':'rgba(10,18,24,.52)';
    rr(sx-tw/2-7,sy-58*k,tw+14,17,8);ctx.fill();
    ctx.fillStyle=isMe?'rgba(255,246,218,.95)':'rgba(242,240,224,.78)';
    ctx.fillText(name,sx,sy-45*k);ctx.restore();
  }

  /* ================= 物件：木桥 / 茶炉 / 香龛 / 草丛 / 沙堡 ================= */
  // 木桥：从沙滩伸向水面，桥尾是煮茶的小平台
  function drawPier(p,time){
    const x0=W*.76,y0=depthY(.76,.48,time);
    const x1=W*.91,y1=depthY(.91,-.10,time)+5;
    const planks=12;
    ctx.save();
    ctx.strokeStyle=rgba(shade([122,96,68],1-pNow.amb*.5),.95);
    ctx.lineWidth=13;
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
    ctx.strokeStyle=rgba(shade([178,148,105],1-pNow.amb*.45),.94);ctx.lineWidth=10;
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
    ctx.strokeStyle=rgba(shade([103,79,57],1-pNow.amb*.5),.9);ctx.lineWidth=1.5;
    for(let i=0;i<=planks;i++){
      const u=i/planks,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u;
      const px=(y1-y0),len=Math.hypot(x1-x0,y1-y0);
      const nx=-px/len*6,ny=(x1-x0)/len*6;
      ctx.beginPath();ctx.moveTo(x+nx,y+ny);ctx.lineTo(x-nx,y-ny);ctx.stroke();
    }
    // 临水平台、栏杆和茶席
    ctx.fillStyle=rgba(shade([166,134,94],1-pNow.amb*.45),.96);
    ctx.beginPath();ctx.ellipse(x1-3,y1+2,24,10,-.12,0,TAU);ctx.fill();
    ctx.strokeStyle=rgba(shade([100,77,56],1-pNow.amb*.5),.9);ctx.lineWidth=2;
    for(const side of [-1,1]){
      const ox=side*8;ctx.beginPath();ctx.moveTo(x0+ox,y0-2);ctx.lineTo(x1+ox,y1-4);ctx.stroke();
      for(let i=2;i<10;i+=3){const u=i/12;ctx.beginPath();ctx.moveTo(x0+(x1-x0)*u+ox,y0+(y1-y0)*u);ctx.lineTo(x0+(x1-x0)*u+ox,y0+(y1-y0)*u-10);ctx.stroke();}
    }
    const tx=x1-3,ty=y1-3;
    ctx.fillStyle=rgba(shade([120,96,72],1-pNow.amb*.5),1);
    ctx.beginPath();ctx.ellipse(tx,ty-1,9,3,0,0,TAU);ctx.fill();
    ctx.fillStyle=rgba(shade([84,123,112],1-pNow.amb*.4),1);
    ctx.beginPath();ctx.ellipse(tx,ty-6,4.5,3,0,0,TAU);ctx.fill();
    ctx.fillRect(tx-3,ty-6,6,4);
    ctx.fillStyle=rgba(shade([210,194,155],1-pNow.amb*.35),.9);
    ctx.beginPath();ctx.ellipse(tx-11,ty+2,5,2,0,0,TAU);ctx.fill();
    ctx.beginPath();ctx.ellipse(tx+11,ty+2,5,2,0,0,TAU);ctx.fill();
    // 蒸汽（茶进行中才画）
    if(tasks.tea&&Date.now()<tasks.tea.end){
      for(let i=0;i<5;i++){
        const a=((time*.3+i*.19)%1);
        ctx.fillStyle=`rgba(245,238,214,${(1-a)*.30})`;
        ctx.beginPath();ctx.arc(tx+Math.sin(time+i)*2*a,ty-8-a*12,1.2+a*2.4,0,TAU);ctx.fill();
      }
    }
    ctx.restore();
  }
  // 礁石香龛
  function drawShrine(p,time){
    const x=W*.18,y=depthY(.18,.28,time),dark=1-pNow.amb*.38;
    // 石阶、台座和一座很小的遮雨龛
    ctx.fillStyle=rgba(shade([145,157,148],dark),.98);
    ctx.beginPath();ctx.ellipse(x,y+4,34,10,0,0,TAU);ctx.fill();
    ctx.fillStyle=rgba(shade([119,135,127],dark),.98);ctx.fillRect(x-22,y-12,44,14);
    ctx.fillStyle=rgba(shade([92,111,103],dark),.98);ctx.fillRect(x-18,y-32,36,20);
    ctx.fillStyle=rgba(shade([65,82,77],dark),1);
    ctx.beginPath();ctx.moveTo(x-25,y-31);ctx.lineTo(x,y-47);ctx.lineTo(x+25,y-31);ctx.closePath();ctx.fill();
    ctx.fillStyle=rgba(shade([185,169,127],dark),1);
    ctx.beginPath();ctx.arc(x,y-25,6,0,TAU);ctx.fill();ctx.fillRect(x-7,y-19,14,8);
    // 两盏低矮石灯，让夜间香台也能被看见
    for(const side of [-1,1]){
      const lx=x+side*31;ctx.fillStyle=rgba(shade([126,139,132],dark),1);ctx.fillRect(lx-2,y-14,4,13);ctx.fillRect(lx-6,y-16,12,3);
      ctx.fillStyle=`rgba(255,205,135,${.28+.12*Math.sin(time*2+side)})`;ctx.beginPath();ctx.arc(lx,y-18,3,0,TAU);ctx.fill();
    }
    if(tasks.incense&&Date.now()<tasks.incense.end){
      const burn=1-(tasks.incense.end-Date.now())/(tasks.incense.end-tasks.incense.start);
      const stick=18*(1-burn*.8);
      ctx.strokeStyle=rgba(shade([177,126,88],1-pNow.amb*.4),1);
      ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(x+4,y-8);ctx.lineTo(x+6,y-8-stick);ctx.stroke();
      const tip=y-8-stick;
      ctx.fillStyle=`rgba(255,170,90,${.5+.3*Math.sin(time*7)})`;
      ctx.beginPath();ctx.arc(x+6,tip,1.3,0,TAU);ctx.fill();
      for(let i=0;i<4;i++){
        const a=((time*.2+i*.23)%1);
        ctx.fillStyle=`rgba(240,235,215,${(1-a)*.25})`;
        ctx.beginPath();ctx.arc(x+6+Math.sin(time*1.2+i)*3*a,tip-2-a*10,1+a*2,0,TAU);ctx.fill();
      }
    }
  }
  // 围出来的一小块沙丘，沙堡会在这里等潮水
  function drawDunePaddock(p,time){
    const x=W*.54,y=depthY(.54,.20,time),rx=Math.max(62,W*.075),ry=Math.max(24,H*.035);
    const dune=mixC(p.sand[0],[231,208,159],.25);
    ctx.fillStyle=rgba(shade(dune,.98),.86);
    ctx.beginPath();ctx.ellipse(x,y+3,rx,ry,-.05,0,TAU);ctx.fill();
    ctx.strokeStyle=rgba(shade([132,104,72],1-pNow.amb*.5),.72);ctx.lineWidth=1.4;
    ctx.setLineDash([5,5]);ctx.beginPath();ctx.ellipse(x,y+3,rx+8,ry+6,-.05,Math.PI*.12,Math.PI*1.88);ctx.stroke();ctx.setLineDash([]);
    for(let i=0;i<12;i++){
      const a=(i/12)*TAU+.25,px=x+Math.cos(a)*(rx+8),py=y+3+Math.sin(a)*(ry+6);
      ctx.beginPath();ctx.moveTo(px,py+2);ctx.lineTo(px,py-7);ctx.stroke();
    }
    ctx.fillStyle=rgba(shade([122,96,68],1-pNow.amb*.5),.75);ctx.font='9px "Noto Serif SC",serif';ctx.textAlign='center';ctx.fillText('等潮沙丘',x,y+ry+18);
  }
  // 背风草坡（种草）
  let grassPlot=null;
  function drawGrass(p,time){
    const x=W*.24,y=depthY(.24,.88,time);
    if(!grassPlot){
      grassPlot={x,y};
    }
    const t=tasks.grass;
    const prog=t?Math.min(1,(Date.now()-t.start)/(t.end-t.start)):.18;
    const hMax=16+prog*30;
    for(let i=0;i<7;i++){
      const bx=x+(i-3)*7,bh=hMax*(0.55+hash(i)*.5);
      ctx.strokeStyle=rgba(shade([124,148,100],1-pNow.amb*.3),.9);
      ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(bx,y+2);
      ctx.quadraticCurveTo(bx+Math.sin(time*.8+i)*3,y-bh*.6,bx+Math.sin(time*.6+i)*4,y-bh);
      ctx.stroke();
    }
    if(t&&Date.now()<t.end){
      ctx.fillStyle=`rgba(240,238,220,${.25+.1*Math.sin(time*2)})`;
      ctx.font='11px "Noto Serif SC",serif';ctx.textAlign='center';
      ctx.fillText('正在长大…',x,y-40);
    }
  }
  // 沙堡：3 小时潮水侵蚀
  function castleProgress(){
    const t=tasks.castle;if(!t)return null;
    const tideAt=t.tideAt||t.start+3*3600e3;
    const goneAt=t.end||tideAt+45*60e3;
    const now=Date.now();
    return {age:Math.max(0,(now-t.start)/(tideAt-t.start)),erode:Math.max(0,Math.min(1,(now-tideAt)/(goneAt-tideAt))),tideAt,goneAt};
  }
  function drawCastle(p,time){
    const phase=castleProgress();
    if(phase===null)return;
    if(phase.erode>=1){ // 已经被海收走
      ctx.fillStyle=`rgba(240,238,225,${.18+.08*Math.sin(time*1.7)})`;
      ctx.font='11px "Noto Serif SC",serif';ctx.textAlign='center';
      const x=W*.54,y=depthY(.54,.20,time);
      ctx.fillText('沙堡已经还给海了',x,y-14);
      return;
    }
    const x=W*.54,y=depthY(.54,.20,time);
    const s=(H/900)*1.15;
    // 三小时后潮线抵达，随后 45 分钟逐步侵蚀
    const u=phase.erode,keep=1-u;
    const towerH=34*keep*s+6*s, wallH=14*keep*s+3*s;
    const castleSand=mixC(p.sand[0],[222,194,143],.58);
    ctx.fillStyle=rgba(shade(castleSand,.94),.98);
    // 主堡
    ctx.beginPath();
    ctx.moveTo(x-26*s,y);ctx.lineTo(x-22*s,y-towerH*.7);ctx.lineTo(x+22*s,y-towerH*.7);ctx.lineTo(x+26*s,y);
    ctx.closePath();ctx.fill();
    // 两座塔
    for(const tx of [x-20*s,x+20*s]){
      ctx.beginPath();
      ctx.moveTo(tx-7*s,y);ctx.lineTo(tx-6*s,y-towerH);ctx.lineTo(tx+6*s,y-towerH);ctx.lineTo(tx+7*s,y);
      ctx.closePath();ctx.fill();
      // 齿
      for(let i=0;i<3;i++){
        ctx.fillRect(tx-5*s+i*4*s,y-towerH-3*s,3*s,3*s);
      }
    }
    // 城墙
    if(keep>.45){
      ctx.fillRect(x-34*s,y-wallH,10*s,wallH);
      ctx.fillRect(x+24*s,y-wallH,10*s,wallH);
    }
    // 被啃的缺口：后期浪线咬到主体
    if(u>.6){
      ctx.fillStyle=rgba(p.sea[0],.35);
      ctx.beginPath();ctx.ellipse(x-26*s,y-2,12*s*(u-.6)*3,4*s,0,0,TAU);ctx.fill();
    }
    if(phase.age>.05&&u<1){
      ctx.fillStyle=`rgba(240,238,225,${.20+.06*Math.sin(time*1.3)})`;
      ctx.font='11px "Noto Serif SC",serif';ctx.textAlign='center';
      const left=phase.tideAt-Date.now();
      const message=u>0?(u>.78?'只剩一点轮廓了…':'浪正在一点点啃它'):`潮水还有 ${fmtRemain(left)} 到`;
      ctx.fillText(message,x,y-52*s);
      if(u>0){
        const wash=Math.sin(time*1.5)*3;
        ctx.strokeStyle=`rgba(238,244,239,${.16+u*.25})`;ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(x-8+wash,y+2,34+u*20,5+u*3,0,0,TAU);ctx.stroke();
      }
    }
  }

  /* ================= 特效 ================= */
  function drawLanterns(time){
    for(let i=lanterns.length-1;i>=0;i--){
      const L=lanterns[i];
      L.age+=1/60;L.y-=L.vy;L.x+=L.vx;
      const a=Math.min(1,L.age/2.2)*Math.min(1,Math.max(0,(L.life-L.age)/6));
      if(a<=.002||L.y<horizon-6||L.y>H*1.05){lanterns.splice(i,1);continue;}
      const size=L.size*(.6+.4*a);
      const g=ctx.createRadialGradient(L.x,L.y,0,L.x,L.y,size*9);
      g.addColorStop(0,`rgba(255,226,186,${.95*a})`);g.addColorStop(.18,`rgba(255,196,140,${.42*a})`);
      g.addColorStop(.55,`rgba(255,170,110,${.13*a})`);g.addColorStop(1,'rgba(255,160,100,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(L.x,L.y,size*9,0,TAU);ctx.fill();
      ctx.fillStyle=`rgba(255,246,226,${.9*a})`;
      ctx.beginPath();ctx.arc(L.x,L.y,size*.9,0,TAU);ctx.fill();
      const refl=ctx.createLinearGradient(0,L.y+1,0,L.y+4+size*14);
      refl.addColorStop(0,`rgba(255,205,155,${.26*a})`);refl.addColorStop(1,'rgba(255,190,140,0)');
      ctx.fillStyle=refl;ctx.fillRect(L.x-1.6,L.y+1,3.2,4+size*14);
    }
  }
  function drawRipples(){
    for(let i=ripples.length-1;i>=0;i--){
      const r=ripples[i];
      r.r+=(14+r.r*.05)*.016;r.a-=.0045;
      if(r.a<=0){ripples.splice(i,1);continue;}
      for(let k=0;k<3;k++){
        ctx.beginPath();
        ctx.ellipse(r.x,r.y,r.r*(1+k*.6),r.r*(1+k*.6)*.24,0,0,TAU);
        ctx.strokeStyle=`rgba(224,236,255,${r.a*.42/(k+1)})`;ctx.lineWidth=1;ctx.stroke();
      }
    }
  }
  function drawMotes(){
    for(let i=motes.length-1;i>=0;i--){
      const m=motes[i];
      m.life-=.008;m.y-=.12;m.x+=Math.sin(m.life*6+m.ph)*.16;
      if(m.life<=0){motes.splice(i,1);continue;}
      ctx.fillStyle=`rgba(255,226,190,${m.life*.5})`;
      ctx.beginPath();ctx.arc(m.x,m.y,m.r*m.life,0,TAU);ctx.fill();
    }
  }
  function drawBirds(p,time){
    if(pNow.amb<.35)return;
    for(const b of birds){
      const cx=((time*b.sp*8+b.ph)%(W+400))-200;
      const y=horizon*.4+Math.sin(time*.7+b.ph)*14;
      const s=b.r/90;
      ctx.strokeStyle=rgba(shade(p.sea[1],.5),.4);
      ctx.lineWidth=1.4;ctx.lineCap='round';
      const flap=Math.sin(time*6+b.ph);
      ctx.beginPath();
      ctx.moveTo(cx-8*s,y+flap*4*s);
      ctx.quadraticCurveTo(cx-3*s,y-4*s,cx,y);
      ctx.quadraticCurveTo(cx+3*s,y-4*s,cx+8*s,y+flap*4*s);
      ctx.stroke();
    }
  }
  function drawCursor(time){
    if(!pointer.inside||coarse)return;
    const g=ctx.createRadialGradient(pointer.x,pointer.y,0,pointer.x,pointer.y,54);
    g.addColorStop(0,`rgba(255,228,196,${.10*(pointer.down?1:.55)})`);
    g.addColorStop(.5,`rgba(255,228,196,${.035*(pointer.down?1:.55)})`);
    g.addColorStop(1,'rgba(255,228,196,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(pointer.x,pointer.y,54,0,TAU);ctx.fill();
    ctx.fillStyle=`rgba(255,240,220,${.42+.3*Math.sin(time*1.6)})`;
    ctx.beginPath();ctx.arc(pointer.x,pointer.y,1.7,0,TAU);ctx.fill();
  }
  function drawVignette(){
    const g=ctx.createRadialGradient(W*.5,H*.5,Math.min(W,H)*.36,W*.5,H*.5,Math.max(W,H)*.85);
    g.addColorStop(0,'rgba(0,0,0,0)');
    g.addColorStop(1,`rgba(0,0,0,${.34-pNow.amb*.08})`);
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  }

  /* ================= 任务系统 ================= */
  let tasks=storage.get('tide-tasks',{});
  for(const[k,v]of Object.entries(tasks)){
    if(!v||!Number.isFinite(v.start)||!Number.isFinite(v.end)||v.end<=v.start)delete tasks[k];
  }
  delete tasks.grass;
  if(tasks.castle&&!tasks.castle.tideAt){tasks.castle.tideAt=tasks.castle.start+3*3600e3;tasks.castle.end=tasks.castle.tideAt+45*60e3;}
  storage.set('tide-tasks',tasks);
  const PLACES={
    tea:{name:'煮一壶茶',spot:'木桥尽头',ms:[5*6e4,15*6e4,25*6e4],
      desc:'水慢慢热，茶慢慢舒展。你去做别的也可以。',
      active:'茶正在慢慢舒展…',ready:'茶好了，随时回来喝一杯。',done:'茶是温的。今天也可以慢慢来。'},
    incense:{name:'等一炷香',spot:'礁石小龛',ms:[10*6e4,20*6e4,30*6e4],
      desc:'合掌，点一炷香。无需许愿，也可以只停留片刻。',
      active:'香正在安静地燃着…',ready:'香已燃尽，留下一会儿安静。',done:'一炷香的时间，留给自己。'},
    castle:{name:'堆一座沙堡',spot:'围栏沙丘',ms:[3*3600e3,45*60e3],
      desc:'堆好就走。三小时后潮线抵达，再用约四十五分钟一点点带走它。',
      active:'沙堡还在，潮水正慢慢靠近。',ready:'沙堡已经还给海了。',done:'海收下了它。'}
  };
  function fmtRemain(ms){
    const s=Math.max(0,Math.ceil(ms/1000));
    if(s<3600)return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
    return `${Math.floor(s/3600)}小时${String(Math.floor(s%3600/60)).padStart(2,'0')}分`;
  }
  const tasksEl=document.getElementById('tasks');
  function renderTasks(){
    tasksEl.replaceChildren();
    for(const[k,p]of Object.entries(PLACES)){
      const t=tasks[k];
      const b=document.createElement('button');
      if(!t){
        b.innerHTML=`<strong>${p.name}</strong><small>${p.spot} · 点一下开始</small>`;
        b.onclick=()=>startTask(k);
      }else if(Date.now()>=(t.end||0)){
        b.innerHTML=`<strong>${p.name}</strong><small>完成 · 去看看</small>`;
        b.classList.add('busy');
        b.onclick=()=>claimTask(k);
      }else{
        let status=fmtRemain(t.end-Date.now());
        if(k==='castle')status=Date.now()<(t.tideAt||t.start+3*3600e3)?`潮来 ${fmtRemain((t.tideAt||t.start+3*3600e3)-Date.now())}`:'正在被浪侵蚀';
        b.innerHTML=`<strong>${p.name}</strong><small>${status}</small>`;
        b.classList.add('busy');
        b.style.setProperty('--progress',`${Math.min(100,(Date.now()-t.start)/(t.end-t.start)*100)}%`);
        b.onclick=()=>toast(p.active);
      }
      tasksEl.append(b);
    }
  }
  function startTask(k){
    const p=PLACES[k];
    const now=Date.now(),ms=p.ms[0];
    tasks[k]=k==='castle'?{start:now,tideAt:now+ms,end:now+ms+p.ms[1]}:{start:now,end:now+ms};
    storage.set('tide-tasks',tasks);
    if(k==='castle'){ // 沙堡就直接出现在沙地上
      toast('沙堡堆好了。三小时后潮线抵达，之后会慢慢带走它。');
    }else{
      toast(p.active+' 不用守在这里。');
    }
    renderTasks();
  }
  function claimTask(k){
    const p=PLACES[k];
    delete tasks[k];storage.set('tide-tasks',tasks);
    toast(p.done);
    chime();
    renderTasks();
  }
  setInterval(renderTasks,1000);

  /* ================= 提示 / 文字 ================= */
  const toastEl=document.getElementById('badge');
  let toastT=0;
  function toast(txt){
    toastEl.textContent=txt;toastEl.classList.add('on');
    clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),5200);
  }
  /* ================= 主循环 ================= */
  function frame(now){
    const time=(now-t0)/1000;
    const dt=Math.min(.05,(now-last)/1000||.016);last=now;

    camX+=(camTarget-camX)*.03;

    const bj=beijingNow(),cel=sunAngle(bj);
    // 手动换时辰时，覆盖太阳高度
    let sunH;
    if(manualPhase>=0){
      sunH=[-.2,.2,.65,-.05][manualPhase];
      cel.frac=[.08,.5,.5,.92][manualPhase];
      cel.isDay=manualPhase===1||manualPhase===2;
    }else{
      sunH=cel.isDay?(-.1+cel.elev*1.1):(-.55+cel.night*.5);
    }
    if(!Number.isFinite(cel.frac))cel.frac=cel.isDay?Math.max(0,Math.min(1,cel.dayFrac)):.5;
    pNow=paletteAt(sunH);

    const celestial=drawSky(pNow,time,cel);
    const body=drawSunMoon(pNow,celestial,time);
    drawFarLand(pNow);
    drawSea(pNow,time,body);
    drawSand(pNow,time);
    drawPier(pNow,time);
    drawShrine(pNow,time);
    drawDunePaddock(pNow,time);
    drawCastle(pNow,time);
    drawLanterns(time);
    drawRipples();
    drawMotes();
    drawBirds(pNow,time);

    const list=[{...me,isMe:true}];
    for(const o of others.values())list.push(o);
    list.sort((a,b)=>a.d-b.d);
    for(const pl of list)drawAvatar(pl,time,!!pl.isMe);

    // 点击目的地标记
    if(me.target){
      const tx=me.target.x*W,ty=depthY(me.target.x,me.target.d,time);
      ctx.strokeStyle='rgba(255,226,190,.35)';ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(tx,ty,9,3.2,0,0,TAU);ctx.stroke();
    }

    drawCursor(time);
    drawVignette();

    updateMe(dt);
    updateOthers(dt);
    sendIfNeeded();
    if(!reduceMotion)requestAnimationFrame(frame);
  }

  /* ================= 移动 ================= */
  function clampWorld(){
    me.x=Math.max(.03,Math.min(.97,me.x));
    me.d=Math.max(.06,Math.min(.99,me.d));
  }
  function updateMe(dt){
    let vx=0,vd=0;
    if(keys['a']||keys['arrowleft'])vx-=1;
    if(keys['d']||keys['arrowright'])vx+=1;
    if(keys['w']||keys['arrowup'])vd-=1;
    if(keys['s']||keys['arrowdown'])vd+=1;
    if(vx||vd){
      const sp=.17;
      me.target=null;me.state='walk';
      if(vx)me.dir=vx>0?1:-1;
      me.x+=vx*sp*dt;me.d+=vd*sp*.62*dt;
      me.phase+=dt;clampWorld();markDirty();return;
    }
    if(me.state==='walk')me.state='stand';
    if(me.target){
      const dx=me.target.x-me.x,dd=me.target.d-me.d;
      const dist=Math.hypot(dx,dd*.7),step=.20*dt;
      me.phase+=dt;me.state='walk';
      if(Math.abs(dx)>.002)me.dir=dx>0?1:-1;
      if(dist<=step){
        me.x=me.target.x;me.d=me.target.d;me.target=null;
        me.state='stand';me.autoSit=.55;
      }else{me.x+=dx/dist*step;me.d+=dd/dist*step;}
      clampWorld();markDirty();
    }
    if(me.autoSit>0){me.autoSit-=dt;if(me.autoSit<=0){me.state='sit';markDirty();}}
  }
  function updateOthers(dt){
    for(const o of others.values()){
      o.x+=(o.tx-o.x)*Math.min(1,dt*9);
      o.d+=(o.td-o.d)*Math.min(1,dt*9);
      o.phase+=dt*(o.state==='walk'?1:.5);
    }
  }

  /* ================= 输入 ================= */
  window.addEventListener('resize',resize);
  cv.addEventListener('pointerdown',e=>{
    pointer.down=true;pointer.t=performance.now();
    pointer.sx=e.clientX;pointer.sy=e.clientY;pointer.moved=0;
    pointer.x=e.clientX;pointer.y=e.clientY;pointer.inside=true;
    if(e.clientY<=shoreY(e.clientX,(performance.now()-t0)/1000)+4)
      ripples.push({x:e.clientX,y:e.clientY,r:5,a:.5});
    startOceanOnce();
  });
  cv.addEventListener('pointermove',e=>{
    pointer.x=e.clientX;pointer.y=e.clientY;pointer.inside=true;
    camTarget=(e.clientX/W-.5)*-20;
    if(pointer.down)pointer.moved=Math.max(pointer.moved,Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy));
  },{passive:true});
  function endPointer(e){
    if(!pointer.down)return;
    const held=performance.now()-pointer.t;
    const x=e.clientX??pointer.x,y=e.clientY??pointer.y;
    pointer.down=false;
    const time=(performance.now()-t0)/1000;
    const sy=shoreY(x,time);
    if(held>800&&pointer.moved<26&&y<=sy+4){releaseLantern(x,y);return;}
    if(pointer.moved<26&&y>sy+6){
      const d=Math.min(.99,Math.max(.06,(y-sy)/(H-sy-2)));
      me.target={x:Math.max(.03,Math.min(.97,x/W)),d};
      me.autoSit=0;
      if(me.state==='sit')me.state='stand';
      markDirty();
    }
  }
  cv.addEventListener('pointerup',endPointer);
  cv.addEventListener('pointercancel',endPointer);
  cv.addEventListener('pointerleave',()=>{pointer.inside=false;endPointer({});});
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
    keys[k]=true;
    if(k===' '){
      if(me.state==='sit')me.state='stand';else{me.state='sit';me.target=null;}
      markDirty();
    }
  });
  window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});

  function releaseLantern(x,y){
    lanterns.push({x,y,vx:(Math.random()-.5)*.10,vy:.28+Math.random()*.18,
      size:2.6+Math.random()*.9,age:0,life:24+Math.random()*14});
    for(let i=0;i<9;i++)motes.push({x:x+(Math.random()-.5)*14,y:y+(Math.random()-.5)*8,
      life:.4+Math.random()*.5,r:1.2+Math.random()*1.4,ph:Math.random()*TAU});
    chime();
  }

  /* ================= 声音 ================= */
  let soundOn=false,audio=null;
  function buildAudio(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return null;
    const ac=new AC();
    const len=Math.floor(ac.sampleRate*4);
    const buf=ac.createBuffer(1,len,ac.sampleRate);
    const data=buf.getChannelData(0);
    let lv=0;
    for(let i=0;i<len;i++){const w=Math.random()*2-1;lv=(lv+.0215*w)/1.0215;data[i]=lv*3.4;}
    const src=ac.createBufferSource();src.buffer=buf;src.loop=true;
    const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=90;
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=620;lp.Q.value=.5;
    const g=ac.createGain();g.gain.value=0;
    const lfo=ac.createOscillator();lfo.type='sine';lfo.frequency.value=.07;
    const lg=ac.createGain();lg.gain.value=.022;
    lfo.connect(lg).connect(g.gain);lfo.start();
    src.connect(hp).connect(lp).connect(g).connect(ac.destination);
    src.start();
    return {ac,g};
  }
  function startOceanOnce(){
    if(!audio)audio=buildAudio();
    if(!audio)return;
    if(audio.ac.state==='suspended')audio.ac.resume();
    const now=audio.ac.currentTime;
    audio.g.gain.cancelScheduledValues(now);
    audio.g.gain.setValueAtTime(audio.g.gain.value,now);
    audio.g.gain.linearRampToValueAtTime(soundOn?.055:0,now+2.5);
  }
  function chime(){
    if(!audio||!soundOn)return;
    const ac=audio.ac,now=ac.currentTime;
    [1,2.76,5.4].forEach((m,i)=>{
      const o=ac.createOscillator(),g=ac.createGain();
      o.type='sine';o.frequency.value=196*m;
      g.gain.setValueAtTime(0,now);
      g.gain.linearRampToValueAtTime(.09/(i*2.2+1),now+.02);
      g.gain.exponentialRampToValueAtTime(.0001,now+6.5-i*1.4);
      o.connect(g).connect(ac.destination);
      o.start(now);o.stop(now+7);
    });
  }
  document.getElementById('snd').addEventListener('click',e=>{
    e.stopPropagation();
    if(!audio)audio=buildAudio();
    if(!audio)return;
    if(audio.ac.state==='suspended')audio.ac.resume();
    soundOn=!soundOn;
    const now=audio.ac.currentTime;
    audio.g.gain.cancelScheduledValues(now);
    audio.g.gain.setValueAtTime(audio.g.gain.value,now);
    audio.g.gain.linearRampToValueAtTime(soundOn?.055:0,now+(soundOn?2.2:.8));
    e.currentTarget.setAttribute('aria-pressed',String(soundOn));
  });

  /* ================= 时钟 ================= */
  const clockEl=document.getElementById('clock');
  function updateClock(){
    const d=beijingNow();
    const hh=String(d.getHours()).padStart(2,'0'),mm=String(d.getMinutes()).padStart(2,'0');
    const period=d.getHours()<5?'深夜':d.getHours()<7?'日出前后':d.getHours()<17?'白昼':d.getHours()<19?'日落时分':'月夜';
    clockEl.innerHTML=`北京时间 ${hh}:${mm}<small>${period} · 天光实时同步</small>`;
  }
  updateClock();setInterval(updateClock,1000);

  const profile=document.getElementById('profile'),profileDialog=document.getElementById('profile-dialog');
  const nicknameInput=document.getElementById('nickname');
  function showName(){me.nickname=nickname;profile.title=`当前昵称：${nickname}（点击修改）`;}
  showName();
  profile.onclick=()=>{nicknameInput.value=nickname;profileDialog.showModal();nicknameInput.focus();};
  profileDialog.querySelector('.close').onclick=()=>profileDialog.close();
  document.getElementById('name-form').onsubmit=e=>{
    e.preventDefault();nickname=nicknameInput.value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,12)||'旅人';
    storage.set('tide-name',nickname);showName();profileDialog.close();markDirty();toast(`海边记住了：${nickname}`);
  };

  /* ================= 联机（SSE，跟之前同一套） ================= */
  let net={ready:false,id:null,dirty:false,lastSend:0};
  const ONLINE=location.protocol!=='file:';
  function markDirty(){net.dirty=true;}
  function sendIfNeeded(){
    if(!net.ready||!net.id)return;
    const now=performance.now();
    if(!net.dirty&&now-net.lastSend<900)return;
    net.dirty=false;net.lastSend=now;
    fetch('/move',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:net.id,x:+me.x.toFixed(4),d:+me.d.toFixed(4),state:me.state,dir:me.dir,nickname})
    }).catch(()=>{});
  }
  function applyPlayer(src){
    const o=others.get(src.id);
    if(!o){
      others.set(src.id,{id:src.id,x:src.x,d:src.d,tx:src.x,td:src.d,
        state:src.state||'sit',dir:src.dir||1,phase:Math.random()*8,
        shirt:src.shirt||SHIRTS[Math.floor(Math.random()*SHIRTS.length)],
        hair:src.hair||HAIRS[Math.floor(Math.random()*HAIRS.length)],
        style:src.style??0,nickname:src.nickname||'旅人',npc:false});
    }else{
      o.tx=src.x;o.td=src.d;
      if(src.state)o.state=src.state;
      if(src.dir)o.dir=src.dir;
      if(src.nickname)o.nickname=src.nickname;
    }
  }
  function soloMode(){
    if(others.size)return;
    for(let i=0;i<3;i++){
      const id='npc'+i;
      others.set(id,{id,x:.1+Math.random()*.8,d:.2+Math.random()*.7,tx:0,td:0,
        state:'sit',dir:-1,phase:Math.random()*10,nickname:['听浪','拾贝','晚风'][i],
        shirt:SHIRTS[(i*3+1)%SHIRTS.length],hair:HAIRS[i%HAIRS.length],
        style:i%3,npc:true,wait:2+Math.random()*6});
      const o=others.get(id);o.tx=o.x;o.td=o.d;
    }
    toast('此刻只有你和海');
  }
  function updateNPC(o,dt){
    if(o.state==='walk'&&Math.hypot(o.tx-o.x,o.td-o.d)<.01){o.state='sit';o.wait=8+Math.random()*22;}
    if(o.state==='sit'){
      o.wait-=dt;
      if(o.wait<=0){o.tx=.06+Math.random()*.88;o.td=.15+Math.random()*.75;
        o.dir=o.tx>o.x?1:-1;o.state='walk';}
    }
  }
  function connect(){
    if(!ONLINE){soloMode();return;}
    let es;
    try{es=new EventSource('/events');}catch(e){soloMode();return;}
    es.addEventListener('message',ev=>{
      let m;try{m=JSON.parse(ev.data);}catch(e){return;}
      if(m.type==='init'){
        net.ready=true;net.id=m.id;
        const mine=(m.players||[]).find(x=>x.id===m.id);
        if(mine){
          me.shirt=mine.shirt||me.shirt;me.hair=mine.hair||me.hair;me.style=mine.style??1;
          if(mine.x!=null){me.x=mine.x;me.d=mine.d;}
        }
        others.clear();
        (m.players||[]).forEach(x=>{if(x.id!==m.id)applyPlayer(x);});
        badge(others.size?`此刻 ${others.size+1} 个人在海边`:'此刻只有你');
        net.dirty=true;
      }else if(m.type==='join'){
        if(m.player&&m.player.id!==net.id)applyPlayer(m.player);
      }else if(m.type==='move'){
        if(m.id===net.id)return;
        const o=others.get(m.id);
        if(o){o.tx=m.x;o.td=m.d;o.state=m.state;o.dir=m.dir;if(m.nickname)o.nickname=m.nickname;}
        else applyPlayer(m);
      }else if(m.type==='leave'){others.delete(m.id);}
    });
    es.addEventListener('error',()=>{
      if(!net.ready){try{es.close();}catch(e){}soloMode();}
    });
  }
  function badge(txt){toast(txt);}

  // NPC 走动挂在主循环里
  const _updateOthers=updateOthers;
  updateOthers=function(dt){
    _updateOthers(dt);
    for(const o of others.values())if(o.npc)updateNPC(o,dt);
  };

  /* ================= 起飞 ================= */
  let veilEl=document.getElementById('veil');
  requestAnimationFrame(()=>{if(veilEl)veilEl.style.opacity='0';});
  setTimeout(()=>{if(veilEl){veilEl.remove();veilEl=null;}},2300);

  resize();
  renderTasks();
  connect();
  requestAnimationFrame(frame);
})();
