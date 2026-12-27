// Short instrumental reductions of historical public-domain scores only.
// No modern performance, MIDI file, sample library or network fetch. The
// edition following each title identifies the source of its theme. Tempo,
// accompaniment, repeats and endings are adapted for a quiet outdoor mix.
export function repertoire(){
 const program=[];
 function track(title,edition,bpm,beats,write){
  const notes=[],sec=60/bpm;
  function note(at,n,d,v=.074,bow=false){
   if(!n)return;
   const time=at*sec+.006*Math.sin(at*2.51+n*.36);
   notes.push([Math.max(0,time),n,d*sec,v*(1+.052*Math.cos(.37*at)),bow])
  }
  function line(at,phrase,bow=false,v=.078,step=1){
   for(const item of phrase){
    const [n,d=1]=Array.isArray(item)?item:[item];
    note(at,n,d*step,v,bow);at+=d*step
   }
  }
  function broken(at,chord,span=4,v=.044){
   const [root,...upper]=chord;
   note(at,root,span,.057);
   for(let i=1;i<span*2;i++)note(at+i*.5,upper[(i-1)%upper.length],1.3,v)
  }
  write(note,line,broken);
  notes.sort((a,b)=>a[0]-b[0]);
  program.push({title,edition,notes,duration:Math.max(beats*sec,...notes.map(([t,,d])=>t+d))+2.3})
 }
 track('萨蒂 · 第一号裸体舞曲','Erik Satie, Gymnopédie I, Paris, 1895 (2nd ed., F-Pn)',69,48,(note,line)=>{
  for(let i=0;i<16;i++){
   note(i*3,i%2?38:43,2.9,.071);
   (i%2?[57,61,66]:[59,62,66]).forEach((n,j)=>note(i*3+1+j*.015,n,2.2,.045))
  }
  const opening=[78,81,79,78,73,71,73,74,[69,6]];
  line(12,opening);line(30,opening,false,.062)
 });
 track('帕赫贝尔 · D大调卡农','Canon in D, P.37, Berlin D-B Mus.ms. 16481/8, ca.1838–42',80,52,(note,line)=>{
  const bass=[38,45,47,42,43,38,43,45];
  for(let i=0;i<48;i++){
   const n=bass[i%8];note(i,n,1.6,.068);note(i+.5,n+12,.75,.036)
  }
  const subject=[78,76,74,73,71,69,71,73,74,73,71,69,67,66,67,64];
  const turn=[62,66,69,67,66,62,66,64,62,59,62,69,67,71,69,67,66,62,64,73,74,78,81,69,71,67,69,66,62,74,74,73];
  line(8,subject,true,.063);line(24,turn,true,.054,.5);
  line(16,subject,false,.058);line(32,turn,false,.047,.5);
  line(40,subject.slice(0,8),true,.062);
  [38,50,57,66].forEach(n=>note(48,n,4,.045));note(48,74,4,.054,true)
 });
 track('贝多芬 · 致爱丽丝','WoO 59, Nohl, Neue Briefe Beethovens, Stuttgart, Cotta, 1867, pp.28–33',66,32,(note,line)=>{
  const theme=[76,75, 76,75,76,71,74,72, [69,3],60,64,69, [71,3],64,68,71,
   [72,3],64,76,75, 76,75,76,71,74,72, [69,3],60,64,69, [71,3],64,72,71, [69,4]];
  for(const start of [0,16]){
   line(start,theme,false,start?.066:.079,1/3);
   for(const [i,chord] of [[0,[45,52,57]],[2,[40,52,56]],[4,[45,52,57]],[8,[45,52,57]],[10,[40,52,56]],[12,[45,52,57]]])
    chord.forEach((n,j)=>note(start+8/3+i+j/3,n,1.8-j*.28,.054))
  }
 });
 track('维瓦尔第 · 四季「春」','RV 269, Op.8 No.1, Amsterdam, Michel-Charles Le Cène, 1725',104,48,(note,line)=>{
  const call=[76,[80,2],80,80,78,76,[83,3],83,81,[80,2],80,80,78,76,[83,3],83,81,80,81,83,81,80,78,[76,3]];
  for(const [i,v] of [[0,.059],[16,.043],[32,.053]]){
   line(i,call,true,v,.5);
   [40,40,47,47,40,40,47,40].forEach((n,j)=>{
    note(i+j*2,n,1.5,.057);note(i+j*2+.5,n+19,1,.043);note(i+j*2+1,n+12,1,.04)
   })
  }
 });
 track('巴赫 · C大调前奏曲','BWV 846, BGA XIV, ed. Franz Kroll, Breitkopf und Härtel, 1866',69,48,(note,line)=>{
  const changes=[[48,52,55,60,64],[48,50,57,62,65],[47,50,55,62,65],[48,52,55,60,64],
   [48,52,57,64,69],[48,50,54,57,62],[47,50,55,62,67],[47,48,52,55,60],
   [45,48,52,55,60],[38,45,50,54,60],[43,47,50,55,59]];
  changes.forEach(([a,b,c,d,e],i)=>{
   for(const s of [0,2]){
    note(i*4+s,a,2,.071);note(i*4+s+.25,b,1.75,.062);
    line(i*4+s+.5,[c,d,e,c,d,e],false,.056,.25)
   }
  });
  [43,47,50,55,59].forEach((n,i)=>note(44+i*.06,n,3,.045))
 });
 track('马斯内 · 泰伊思「沉思」','Méditation, arr. M. P. Marsick, Paris, Heugel H. et Cie. 9625, 1894',59,36,(note,line,broken)=>{
  const d=[38,57,62,66,69,66,62],g=[43,55,59,62,67,62,59],a=[45,52,57,61,64,61,57];
  [d,d,d,g,d,d,g,a,d].forEach((c,i)=>broken(i*4,c,4,.039));
  line(7,[[69,.5],[74,.5],[78,3],[76,.5],[74,.5],[78,1.5],[81,.5],[78,1],[76,.5],[74,.5],
   [73,1.5],[71,.5],[69,3]],true,.062);
  line(19,[[69,.5],[74,.5],[78,3],[76,.5],[74,.5],[79,2],78,76,[73,2],71,69,[74,3]],true,.054)
 });
 track('莫扎特 · C大调钢琴奏鸣曲','K.545, Mozarts Werke XX, Breitkopf & Härtel W.A.M. 545, 1878',103,48,(note,line)=>{
  const a=[48,55,52,55],b=[47,55,50,55],c=[48,57,53,57],d=[47,55,53,55];
  for(const s of [0,24]){
   [a,a,b,a,a,c,d,a,a,a,b,a].forEach((ch,j)=>line(s+2*j,ch,false,.048,.5));
   line(s,[[60,2],64,67,[71,1.5],[72,.25],[74,.25],72,[0,1],[69,2],67,72,
    [67,1.5],[65,.25],[64,.25],64,[0,1],[60,2],64,67,[71,1.5],[72,.25],[74,.25],[72,2]],false,s?.066:.08)
  }
 });
 track('莫扎特 · G大调弦乐小夜曲','K.525, Mozarts Werke, Breitkopf & Härtel W.A.M. 525, 1883',109,48,(note,line)=>{
  const opening=[[67,2],0,62,[67,2],0,62,67,62,67,71,[74,2],[0,2],
   [72,2],0,69,[72,2],0,69,72,69,66,69,[62,2],[0,2]];
  for(const start of [0,24]){
   line(start,opening,true,start?.042:.054,.5);
   line(start+16,[67,69,71,72,[74,2],72,71,69,71,69,66,[67,4]],true,.051,.5);
   for(let i=0;i<12;i++){
    const n=(i>=4&&i<8)||i===10?50:43;
    note(start+2*i,n,1.2,.063);note(start+2*i+.04,n+12,1,.047);
    note(start+2*i+1,n+19,.8,.042)
   }
  }
 });
 track('肖邦 · 降E大调夜曲','Op.9 No.2, Leipzig, F. Kistner 995, 1833 (German first edition)',53,33,(note,line)=>{
  const opening=[70,[79,6],77,79,77,75,74,75,[77,6],75,77,75,74,72,74,[75,5],74,75,79,82,80,79,77,[75,8]];
  for(const start of [0,16]){
   line(start,opening,false,start?.064:.074,1/3);
   [39,43,48,43,41,46,41,46,39,43,48,44,46,46,39,39].forEach((n,i)=>{
    note(start+i+1/3,n,1.5,.054);
    for(const j of [1,2])note(start+i+(1+j)/3,n+(j===1?19:12),1,.039)
   })
  }
 });
 track('贝多芬 · 欢乐颂','Op.125 IV, Mainz, Schott, plate 2322, 1826',93,64,(note,line,broken)=>{
  const first=[66,66,67,69,69,67,66,64,62,62,64,66];
  line(0,[...first,[66,1.5],[64,.5],[64,2],...first,[64,1.5],[62,.5],[62,2]],true,.057);
  line(32,[64,64,66,62,64,[66,.5],[67,.5],66,62,64,[66,.5],[67,.5],66,64,62,64,[57,2],
   ...first,[64,1.5],[62,.5],[62,2]],true,.06);
  const d=[38,50,54,57],a=[45,52,57,61],g=[43,50,55,59];
  [d,a,d,a,d,a,d,d,a,d,g,a,d,a,d,d].forEach((c,i)=>broken(i*4,c,4,.039))
 });
 return program
}
