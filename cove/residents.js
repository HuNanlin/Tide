// Daily walks, performances and lantern releases all follow the room's Beijing
// clock. No timers, simulated users, inventory changes or messages on the wire.
export function residents({T,scene,avatar,ocean,path,pier,register,program}){
 const PI=Math.PI,{cos,sin,hypot}=Math,V=T.Vector3;
 const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=sat(x),x*x*(3-2*x));
 const duties=[
  ['小汐','净滩员','panda',0x33bda7,[-8,1,-4.8,4],'刚扫出一片干净的沙子！要不要在沙滩上画一幅画？','draw','去画画'],
  ['米粒','海鸥饲养员','bunny',0xf18b35,[5,-1,10.5,-.3],'看，小家伙们又在等开饭啦。拿出仓库里的口粮，跟我一起喂吧。','feed','喂海鸥'],
  ['团团','杂耍艺人','cat',0xcd465c,[7,3.8,10,6],'三只彩球都接住了！要不要去看看今天的海湾演出？','watchshow','看演出'],
  ['阿棋','牌局招募员','otter',0x388770,[27,19.6,37,20.8],'凑一桌四川麻将吗？我带你去棋牌大厅找个好位子。','hall','去棋牌大厅'],
  ['老舟','钓友','cat',0x4776bd,[-7,-15.4,2.5,-15.4],'听见水花了吗？栈桥外的鱼正咬钩呢，来一起钓吧。','pier','去钓台'],
  ['栗子','护林员','panda',0x739343,[-50,23,-42,18],'走，去看看山顶的小树！种下树苗，还可以给它取个名字。','forest','去纪念林'],
  ['晚棠','花灯匠','bunny',0xb774c2,[-17,1.2,-32,2],'花田里的海风，吹得花瓣像浪花一样。晚上八点我带大家到栈桥放莲灯。','garden','逛花田'],
  ['青柠','野餐向导','otter',0xc88631,[-7,32,3,36],'散步累了吧？露台茶桌正好空着，去喝杯茶歇歇脚吧。','toDeck','去露台'],
  ['星野','电影迷','cat',0x815ac4,[45,6.7,34,6.8],'陪我去海边看电影吧！晚上银幕亮起来，浪声就是最好的伴奏。','cinema','去影院'],
  ['可可','活动领队','panda',0xf17152,[1,3.6,6,1.6],'今天的活动都排好啦。每天晚上八点到九点，我们还会一起在栈桥放灯。','watchshow','看活动'],
  ['绯羽','双扇舞者','fox',0xe64272,[-22,6.5,-16.5,7.5],'我学花瓣打了个旋，居然把两把扇子都打开了。','garden','赏花'],
  ['冰豆','转碟艺人','penguin',0x36b4d6,[10.8,32,15.3,34],'野餐借来的盘子，得完好无损地还回去呀。','toDeck','去喝茶'],
  ['狮尾','流星舞者','lion',0xeb6738,[32,-2.8,37,-2.2],'我的流星追着海浪转，等开场了，光就全给银幕。','cinema','去影院'],
  ['卷卷','空竹艺人','shiba',0x478488,[42,18,46,20],'线一松一紧，空竹就会唱起来。轮到你去牌桌大显身手啦。','hall','去棋牌大厅'],
  ['铃果','彩环艺人','mouse',0x9a63c8,[-60,21,-55,22],'树有一圈圈的年轮，我有一圈圈的彩虹。','forest','去纪念林']
 ];
 const ball=new T.SphereGeometry(1,10,7),stick=new T.CylinderGeometry(1,1,1,8),box=new T.BoxGeometry();
 const colors=new Map();
 function part(parent,shape,color,x,y,z,w,h,d,lit=false){
  const key=color+(lit?'L':'');
  if(!colors.has(key))colors.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.68}));
  const m=new T.Mesh(shape,colors.get(key));parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);
  return m;
 }
 function style(root,i,col){
  const h=root.getObjectByName('head'),cream=0xffefbf;
  root.traverse(m=>{if(m.isMesh)m.castShadow=false});
  // Share the joint geometry and only swap the colour buffer on the coat.
  // Source colours include the small height-dependent tint in traveler.
  const cloth=new T.Color([0x468571,0xb48cd4,0x3876ad,0x236b89,0x3876ad,0x468571,0xb48cd4,0x236b89,0x3876ad,0x468571,0x407771,0x27828d,0xcf6844,0xc9433d,0xb392cb][i]);
  const dye=new T.Color(col);
  root.traverse(m=>{
   if(!m.isMesh||!['body','arm'].includes(m.name))return;
   const src=m.geometry,{color,position}=src.attributes,paint=color.clone();
   for(let j=0;j<paint.count;j++){
    const f=.94+.11*position.getY(j);
    if(Math.abs(paint.getX(j)-cloth.r*f)+Math.abs(paint.getY(j)-cloth.g*f)+Math.abs(paint.getZ(j)-cloth.b*f)<.001)
     paint.setXYZ(j,dye.r*f,dye.g*f,dye.b*f);
   }
   const geo=new T.BufferGeometry();geo.setIndex(src.index);
   geo.setAttribute('position',position);geo.setAttribute('normal',src.attributes.normal);geo.setAttribute('color',paint);
   m.geometry=geo;
  });
  // Pins, straw brims, frames and headsets follow the articulated head.
  if(i>=10)return;
  if(i===1||i===5){
   part(h,stick,0xe9b256,0,.209,0,.37,.027,.34);
   part(h,new T.CylinderGeometry(.145,.225,.147,20),0xf6cc75,0,.29,0,1,1,1);
   part(h,stick,col,0,.245,0,.216,.04,.214);
  }else if(i===2||i===6){
   const offset=i===6?.07:0;
   part(h,new T.CylinderGeometry(.014,.123,.24,14),col,offset,.389,0,1,1,1).rotation.z=-.13;
   part(h,ball,cream,offset+.018,.514,0,.05,.05,.05);
  }else if(i===3||i===4||i===7){
   for(const side of [-1,1]){
    part(h,new T.TorusGeometry(.086,.01,6,24),col,.117*side,-.008,-.297,1,1,1).rotation.y=-side*.33;
    part(h,stick,col,.252*side,.022,-.151,.009,.255,.009).rotation.x=1.25;
   }
   part(h,box,cream,0,.011,-.321,.082,.014,.014);
  }else if(i===8||i===9){
   part(h,new T.TorusGeometry(.322,.022,6,20,PI),0x413447,0,0,0,1,1,1);
   for(const side of [-1,1]){
    part(h,ball,col,.32*side,0,0,.051,.107,.108);
    part(h,ball,cream,.365*side,0,0,.012,.052,.052);
   }
  }else{
   part(h,ball,col,0,.26,.03,.249,.095,.223);
   part(h,ball,cream,.033,.356,0,.042,.041,.04);
  }
 }
 // Their props stay attached to the animated palms. Keeping the five local
 // acts on their own routes also leaves the pier clear during the lantern hour.
 function stage(root,i,col){
  const prop=new T.Group();root.add(prop);
  prop.name=['双扇','转碟','流星','空竹','彩环'][i-10];
  const gold=0xffcf54,ivory=0xffeed1,rose=0xf75b7e,mint=0x32efd3;
  const sideGroups=[-1,1].map(s=>{
   const fore=root.getObjectByName('fore'+s),arm=fore.parent;
   const g=new T.Group();prop.add(g);
   if(i===10){
    const span=2.24;
    for(let j=0;j<9;j++){
     const angle=PI/2+span*(j/9-.5),a=angle-PI/2;
     part(g,new T.RingGeometry(.11,.367,4,1,angle,span/9+.003),j%2?rose:ivory,0,0,-.003,1,1,1).material.side=T.DoubleSide;
     part(g,stick,gold,-.183*sin(a),.183*cos(a),0,.005,.38,.005).rotation.z=a;
    }
    part(g,new T.TorusGeometry(.32,.01,5,28,span),gold,0,0,-.011,1,1,1,true).rotation.z=PI/2-span/2;
   }else if(i===11){
    part(g,stick,0x8a4328,0,.288,0,.016,.676,.016);
    const plate=new T.Group();g.add(plate);plate.position.y=.629;
    part(plate,new T.CylinderGeometry(.231,.117,.066,28),ivory,0,0,0,1,1,1);
    part(plate,new T.TorusGeometry(.222,.017,5,28),col,0,.035,0,1,1,1).rotation.x=PI/2;
    part(plate,ball,gold,.169,.049,0,.032,.026,.032,true);
   }else if(i===12){
    part(g,stick,gold,0,.194,0,.011,.39,.011,true);
    part(g,ball,gold,0,.39,0,.088,.088,.088,true);
    part(g,ball,rose,0,.39,-.067,.045,.045,.045,true);
    for(let j=1;j<=6;j++){
     const r=.057-.006*j,a=s*.142*j;
     part(g,ball,j<4?0xff8438:rose,-.39*sin(a),.39*cos(a),0,r,r,r,true);
    }
   }else if(i===13){
    part(g,stick,ivory,0,0,-.085,.011,.24,.011).rotation.x=-PI/2;
    part(g,stick,gold,0,0,0,.01,1,.01,true);
   }else{
    for(let j=0;j<3;j++){
     const ring=part(g,new T.TorusGeometry(.285,.015,6,36),[mint,rose,gold][j],0,.285,0,1,1,1,true);
     ring.rotation.y=(j-1)*.78;
    }
   }
   return {s,fore,arm,g};
  });
  const spool=new T.Group();prop.add(spool);
  if(i===13){
   part(spool,stick,gold,0,0,0,.024,.186,.024).rotation.x=PI/2;
   for(const s of [-1,1]){
    part(spool,new T.CylinderGeometry(.121,.021,.089,16),s>0?mint:rose,0,0,s*.052,1,1,1).rotation.x=s*PI/2;
    part(spool,ball,gold,.063,0,s*.099,.021,.021,.01,true);
   }
  }
  const ends=[new V(),new V()],target=new V(),axis=new V(0,1,0),delta=new V();
  prop.userData.play=(f,t)=>{
   const beat=sin(t*3);
   for(const [j,{s,fore,arm,g}] of sideGroups.entries()){
    const swing=sin(3*t+s*1.47);
    arm.rotation.set(i===13?1.2+.32*swing:.67+.24*swing,-s*.17,s*(i===10?1.77+.75*swing:i===13?.35:1.22+.18*swing),'YXZ');
    fore.rotation.set(.43,0,s*.29);
    g.position.copy(hands(f,s>0));
    if(i===10)g.rotation.set(.25*beat,.42*swing,-s*(.89+.72*swing));
    if(i===11){
     g.rotation.z=-s*(.17+.13*swing);
     g.children[1].rotation.set(.21,t*s*9,.22,'YXZ');
    }
    if(i===12)g.rotation.set(.18,.54*s,-s*t*4.66,'YXZ');
    if(i===13){ends[j].copy(g.position);ends[j].z-=.201}
    if(i===14)g.rotation.set(.42*beat,.36*swing,-s*t*3.66,'YXZ');
   }
   if(i===13){
    const u=(t%2.5)/2.5,k=sat((u-.36)/.52),rise=4*k*(1-k);
    const slack=.34*(1-sat((u-.2)/.16)+sat((u-.88)/.12));
    target.lerpVectors(ends[0],ends[1],.5+.27*beat*(1-rise));target.y-=slack;
    spool.position.copy(target);spool.position.y+=1.23*rise;spool.rotation.z=11*t;
    sideGroups.forEach(({g},j)=>{
     const cord=g.children[1];cord.position.lerpVectors(ends[j],target,.5).sub(g.position);
     delta.subVectors(target,ends[j]);cord.scale.y=delta.length();
     cord.quaternion.setFromUnitVectors(axis,delta.normalize());
    });
   }
  };
  return prop;
 }
 function props(root,i,col){
  if(i>=10)return stage(root,i,col);
  const prop=new T.Group();root.add(prop);
  const cream=0xffedc1,wood=0x845630;
  if(i===0){
   part(prop,stick,wood,0,.23,0,.015,1.08,.015);
   part(prop,box,col,0,-.286,0,.39,.07,.11);
   part(prop,box,0xe0ad57,0,-.373,0,.38,.12,.105);
  }else if(i===1){
   for(let j=0;j<10;j++)part(prop,ball,0xffc960,0,0,0,.022,.017,.02);
  }else if(i===2){
   for(const c of [col,0x31d1c9,0xffc13d])part(prop,ball,c,0,0,0,.078,.078,.078,true);
  }else if(i===3){
   part(prop,box,0x15785b,0,0,0,.245,.318,.08);
   part(prop,box,cream,0,0,-.03,.235,.31,.081);
   for(const side of [-1,1])part(prop,ball,side<0?0xdd4545:0x32856b,.043*side,.078*side,-.071,.039,.039,.012);
  }else if(i===4){
   part(prop,stick,0x543932,0,.808,0,.012,2.1,.012);
   part(prop,stick,0xeb9f53,0,0,0,.024,.317,.024);
   part(prop,ball,0x8c7763,.035,.086,0,.034,.052,.052);
  }else if(i===5){
   part(prop,new T.CylinderGeometry(.11,.083,.16,12),0xce7546,0,0,0,1,1,1);
   part(prop,stick,0x528945,0,.17,0,.008,.21,.008);
   for(const side of [-1,1])part(prop,ball,side<0?0x9ac04a:0x5fa840,side*.064,.198+side*.056,0,.099,.033,.054).rotation.z=side*.68;
  }else if(i===6){
   part(prop,ball,0xff975f,0,-.178,0,.144,.128,.144,true);
   for(const y of [-.29,-.066])part(prop,stick,0xad4231,0,y,0,.091,.03,.091);
   part(prop,stick,0xffbb44,0,-.34,0,.022,.108,.022);
  }else if(i===7){
   part(prop,stick,cream,0,0,0,.083,.14,.083);
   part(prop,stick,0x98542a,0,.072,0,.078,.004,.078);
   part(prop,new T.TorusGeometry(.043,.012,6,12),cream,.084,0,0,1,1,1);
  }else{
   part(prop,stick,wood,0,.177,0,.012,.54,.012);
   part(prop,box,col,.139,.362,0,.278,.184,.023);
   part(prop,ball,cream,.142,.36,0,.047,.046,.024);
  }
  return prop;
 }
 // A pair of tame gulls follows the keeper's route, then pecks where
 // the grains land. Share the beach models, excluding their interactive tags.
 const gull=scene.getObjectByName('Tide-line gull');
 const flock=gull?[-1,1].map(side=>{
  const bird=new T.Group();scene.add(bird);
  for(const child of gull.children)if(['Scapula','Webbed foot'].includes(child.name))bird.add(child.clone());
  bird.traverse(m=>{m.castShadow=false});
  bird.scale.setScalar(1.15);
  const breast=bird.getObjectByName('Scapula'),head=bird.getObjectByName('Head');
  const feet=bird.children.filter(m=>m.name==='Webbed foot');
  return {bird,side,breast,head,feet};
 }):[];
 function forage(p,visible,sec){
  for(const {bird,side,breast,head,feet} of flock){
   // Keep the birds on their feeding grounds while everyone attends the fair.
   const feeding=p===folks[1].base||p===folks[1].end;
   const anchor=p.z< -1.1||p.z>-.25?folks[1].base:p;
   bird.visible=visible;
   if(!visible)continue;
   const x=anchor.x+side*.46+.074*sin(sec*3+side),z=anchor.z-1.38+side*.142;
   const step=sin(sec*10),bite=feeding?Math.max(0,cos(sec*5+side))**3:0;
   bird.position.set(x,ocean.ground(x,z)+.008,z);
   bird.rotation.y=feeding?-side*.95+.17*sin(sec*3+side):p.yaw?PI-p.yaw:0;
   breast.position.y=.177-.046*bite;
   breast.rotation.x=bite*.72;
   head.rotation.set(.64*bite,.25*cos(sec*4),0,'YXZ');
   feet.forEach((foot,j)=>foot.position.set((j?1:-1)*.038,.011*(1+step),.027+(j?1:-1)*.041*step));
  }
 }
 // One reusable particle cloud for the leader's hand-held sparkler.
 const embers=new T.BufferGeometry(),specks=new T.BufferAttribute(new Float32Array(3*54),3);
 embers.setAttribute('position',specks);
 const sparks=new T.Points(embers,new T.PointsMaterial({size:.026,color:0xffc964,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 sparks.frustumCulled=false;sparks.visible=false;scene.add(sparks);
 function sparkle(f,sec){
  sparks.visible=true;
  const origin=f.prop.localToWorld(palm.set(0,.46,0));
  sparks.position.copy(origin);
  for(let j=0;j<specks.count;j++){
   const u=(sec*2+j*.179)%1,angle=j*2.399;
   specks.setXYZ(j,.31*u*cos(angle),.51*u*sin(j*7)-.64*u*u,.31*u*sin(angle));
  }
  specks.needsUpdate=true;
 }
 function route(a,b){
  const points=[a,...path.route(a,b)];
  let length=0;
  const legs=points.slice(1).map((q,j)=>{
   const p=points[j],len=hypot(q.x-p.x,q.z-p.z),offset=length;
   length+=len;return {p,q,len,offset};
  }).filter(l=>l.len>0);
  function sample(u,reverse=false){
   const distance=length*sat(u),{p,q,len,offset}=legs.find(l=>l.offset+l.len>=distance)||legs.at(-1);
   const f=(distance-offset)/len;
   return {x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f,yaw:Math.atan2(q.x-p.x,p.z-q.z)+(reverse?PI:0),walking:true};
  }
  return {sample,length};
 }
 const folks=duties.map(([name,job,kind,col,[x,z,X,Z],text,action,label],i)=>{
  const actor=avatar.createGuest(kind,name+' · '+job),{root}=actor;
  root.name='岛民 · '+name;root.userData.name=name;
  if(i>=10)actor.setWear([{scarf:'lemon'},{hat:'beret'},{scarf:'mint'},{hat:'beanie'},{scarf:'coral'}][i-10]);
  style(root,i,col);const prop=props(root,i,col);register(root,'resident');
  const base={x,z},end={x:X,z:Z},walk=route(base,end);
  const side=i%2?1:-1,rank=Math.floor((i===4?0:i===0?4:i)/2),dock={x:-2+side*.702,z:[-12.85,-10.42,-8.57,-7.39,-5.6][rank],yaw:side*PI/2};
  return {i,actor,root,prop,base,end,walk,dock,rank,side,dialog:{name:name+' · '+job,text,action,label}};
 });
 // Use a closed patrol cycle with a long pause on each end. Residents
 // converge by the only walkable entrance and depart in reverse order.
 function location(f,day){
  const {i,base,end,walk,rank,dock}=f;
  const away=day-72000,period=36+4*(i%4),travel=walk.length/1.12;
  const queue=2*(4-rank)+i%2;
  const start=-96,finish=3600+queue*4;
  if(i<10&&away>=start&&away<finish+62){
   if(away>=-1&&away<finish)return dock;
   const toDock=f.approach??=route(base,dock),seconds=toDock.length/1.26;
   const returning=away>=finish;
   const u=returning?1-(away-finish)/seconds:1+(away+3+queue*4)/seconds;
   if(u>0&&u<1)return toDock.sample(u,returning);
   if(u>=1)return dock;
   return base;
  }
  const phase=((away-(i>=10?0:away<start?start:finish+62))%period+period)%period,back=phase>period/2;
  const d=back?period-phase:phase,elapsed=d-(period/2-travel)/2;
  if(elapsed<=0)return base;
  if(elapsed>=travel)return end;
  return walk.sample(elapsed/travel,back);
 }
 const palm=new V(),other=new V(),poses=[];
 const hands=(f,right=true)=>f.root.worldToLocal(f.actor.hand(right?palm:other,right?1:-1));
 function perform(f,sec){
  const {prop,i}=f;
  if(i>=10)return prop.userData.play(f,sec);
  const hand=hands(f);
  const u=sec%3;
  prop.position.copy(hand);
  if(i===0){
   prop.position.z-=.066;
   prop.position.x+=sin(sec*3)*.151;
   prop.rotation.z=.34*cos(sec*3);prop.scale.y=(hand.y-.018)/(.433*cos(prop.rotation.z));
  }else if(i===1){
   prop.position.set(0,0,0);
   prop.children.forEach((m,j)=>{
    const k=sat((u-1.42-j*.021)/1.08);
    m.visible=k>0&&k<1;
    m.position.set(.28+(.53*sin(j*4)-.26)*k,.99*(1-k)+2.25*k*(1-k),-.28-(.86+.32*cos(j*2))*k);
   });
  }else if(i===2){
   prop.position.set(0,0,0);
   const left=hands(f,false);
   prop.children.forEach((m,j)=>{
    const t=(sec*.62+j/3)%1,side=t<.5,u=(t*2)%1;
    m.position.lerpVectors(side?hand:left,side?left:hand,u);
    m.position.z-=.056*sin(u*PI);m.position.y+=.086+3.09*u*(1-u);
   });
  }else if(i===4)prop.rotation.x=-1.02+.078*sin(sec*1.45);
  else if(i===5||i===7)prop.position.y+=.074;
  else if(i>=8)prop.rotation.z=-.2+.26*sin(3*sec);
 }
 // Reconstruct four minutes of drifting lamps for visitors arriving mid-show.
 // Staggered releases keep both banks as well as the walking lane clear.
 function procession(f,second,t,visible){
  const {dock,side,i}=f,interval=45,start=3+i*3.4;
  const offset=second-start;
  const x=-2+side*1.58,z=dock.z;
  for(let n=Math.floor((offset+2.4)/interval);n>=0;n--){
   const released=start+n*interval,age=second-released;
   if(age>205)break;
   if(released>=3600||age< -2.4)continue;
   if(age<0){
    if(!visible)continue;
    const pos=f.actor.hand(palm).lerp(f.actor.hand(other,-1),.5);
    const k=ease((age+1.48)/1.48);pos.y-=.067;
    pos.lerp(other.set(x,ocean.waterHeight(x,z,t)+.025,z),k);
    poses.push({x:pos.x,y:pos.y+.101*sin(PI*k),z:pos.z,yaw:t*.2,tilt:.05,size:ease((age+2.4)*2.4)*.91,held:true});
   }else{
    const dx=age*.138+.11*sin(age*.32),X=x+side*dx;
    const Z=z-.009*age-.18*Math.max(0,dx-9.32)+.18*sin(age*.16);
    poses.push({x:X,y:ocean.waterHeight(X,Z,t)+.027,z:Z,yaw:age*.15+i,tilt:.081*sin(t*1.3+i+X),size:.91*ease((205-age)/15)});
   }
  }
 }
 let calendar,ceremony=false;
 function update(now,t,dt,env,player,eye){
  const day=(now/1000+28800)%86400,second=day-72000;
  calendar=program?.at(now);ceremony=second>=0&&second<3600;
  const event=calendar?.current;
  poses.length=0;sparks.visible=false;
  for(const f of folks){
   const {i,actor,root,prop}=f,p=location(f,day),{x,z,walking}=p;
   const distance=hypot(x-player.x,z-player.z),active=distance<(env.low?23:38)&&distance>.38&&
    (!eye||eye.y-path.surface(x,z)>2.18||hypot(x-eye.x,z-eye.z)>1.18);
   const docked=p===f.dock,sec=day+i*4.3,phase=(second-i*3.4+45)%45;
   if(i===1)forage(p,hypot(player.x-6,player.z+1)<17&&(second< -96||second>3682),sec);
   const moved=walking&&root.visible?hypot(x-root.position.x,z-root.position.z):0;
   root.visible=active;prop.visible=false;
   if(!active){root.position.set(x,path.surface(x,z),z);actor.reset()}
   else{
    let yaw=p.yaw??(i===4||i===1?0:i===3?PI:i===6?-PI/2:.25*sin(sec*.5));
    if(!walking&&!docked&&distance<3.5&&i!==1&&i!==4)yaw=Math.atan2(player.x-x,z-player.z);
    const detail={hideName:distance>(docked?3.2:6)};
    const gesture=(name,phase=sec%5)=>{if(phase<2.35){detail.gesture=name;detail.greetPhase=phase/2.35}};
    if(docked){
     if(ceremony&&phase>=.6&&phase<=4.28){
      detail.action='lantern';detail.progress=(phase-.6)/3.68;
     }else if(ceremony&&phase>4.28&&phase<6.68)gesture('heart',phase-4.28);
     else if(event?.type==='fireworks')gesture('cheer');
     else if(distance<3)gesture('wave',sec%8);
    }else if(!walking){
     if(i===9&&event?.type==='fireworks'){
      prop.visible=true;detail.rigging=true;
     }else if(event&&[2,8,9].includes(i)){
      gesture(i===9?'wave':i===8?'cheer':'clap',sec%3.5);
     }else{
      prop.visible=true;
      if(i===0){detail.action='castle';detail.progress=.5+.16*sin(sec*2.5)}
      else if(i===1){detail.action='stone';detail.progress=sec%3/3}
      else if([2,4,5,6,7].includes(i))detail.action='fish';
      else if(i<10)gesture('wave');
     }
    }
    actor.update(x,path.surface(x,z),z,yaw,'stand',moved,t,dt,detail);
    if(prop.visible)perform(f,sec);
    if(detail.rigging)sparkle(f,sec);
   }
   if(i<10&&second>=0&&second<3805)procession(f,second,t,active);
  }
  pier.floatLotuses(poses);
 }
 function near(player){
  let closest=null,r=2.58;
  for(const {root} of folks){
   const d=hypot(root.position.x-player.x,root.position.z-player.z);
   if(d<r){closest=root;r=d}
  }
  return closest;
 }
 function interact(item){
  const f=folks.find(f=>f.root===item);
  if(!f)return null;
  const {name}=f.dialog;
  if(ceremony&&f.i<10)return {name,text:'今晚的莲灯会开到九点。跟我一起许个愿，再点一下水面，让灯漂向大海吧。',action:'lantern',label:'一起放灯'};
  const event=calendar?.current||calendar?.next;
  if(event&&(f.i===9||f.i===2&&calendar.current)){
   const when=calendar.current?'正在上演':program.time(event.start)+' 开始';
   return {...f.dialog,text:'「'+event.title+'」'+when+'，地点在'+event.place+'。一起去看吗？',label:'去看'+event.title};
  }
  return f.dialog;
 }
 return {update,near,interact};
}

