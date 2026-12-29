// Walkable surfaces and short, obstacle-aware point-and-click routes.
export function shorelinePaths(ocean,house,nature,state,resort,marina,cape){
 const obstacles=house.colliders.concat([[42.1,55.9,-11.3,-6.9]],nature.colliders,resort?.colliders||[],marina?.colliders||[],cape?.furniture||[]);
 // Keep a sparse x index so the larger coastline stays cheap for every footfall.
 const bands=Array.from({length:70},()=>[]);
 for(const a of obstacles)for(let i=0;i<bands.length;i++){
  if(a[0]-.14<(i-37)*2&&a[1]+.14>(i-38)*2)bands[i].push(a);
 }
 const deck=(x,z)=>x>=-5&&x<=5.5&&z>=6.6&&z<=17.5;
 const stairs=(x,z)=>x>=-2.15&&x<=.85&&z>=4.2&&z<6.6;
 const pier=marina?.contains||((x,z,pad=0)=>z>=-19.36+pad&&z<=.8&&Math.abs(x+2)<(z< -16.48?1.87:1.02)-pad);
 function surface(x,z){
  if(x>=25.8&&x<=55.2&&z>=22.3&&z<=38.7&&cape?.clubFloor)return cape.clubFloor;
  if(deck(x,z))return 2.1;
  if(stairs(x,z))return 1.15+(z-4.2)*.95/2.4;
  if(pier(x,z))return .903;
  if(cape&&x< -36.3&&x> -45.7&&z<1.6&&z> -7.6)return cape.height(x,z);
  return ocean.ground(x,z);
 }
 function allowed(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||x< -74||x>61||z< -19.1||z>47)return false;
  // Keep a continuous return route even when a visitor is in shallow water at high tide.
  if(pier(x,z)?!pier(x,z,.23):z<ocean.coast(x)-1.65)return false;
  if(Math.abs(z-11.42)<.32&&Math.abs(x)<1.18&&Math.abs(x)>.89*state.door-.36)return false;
  if(cape&&x< -36.3&&x> -45.7&&z<1.6&&z> -7.6&&!cape.pass(x,z))return false;
  for(const a of bands[38+Math.floor(x/2)])if(x>a[0]-.14&&x<a[1]+.14&&z>a[2]-.14&&z<a[3]+.14)return false;
  return true;
 }
 function connects(x,z,X,Z){
  if(pier(x,z)!==pier(X,Z)){
   if(Math.min(z,Z)<.42)return false;
   // The base of the pier flares into the sand above z=.68. Sample the
   // exact crossing to catch glancing approaches between route probes.
   if(x!==X)for(const edge of [-3.025,-.975]){
    const u=(edge-x)/(X-x);
    if(u>=0&&u<=1&&z+u*(Z-z)<.68)return false;
   }
  }
  if(deck(x,z)!==deck(X,Z)&&!(stairs(x,z)||stairs(X,Z)))return false;
  if(stairs(x,z)!==stairs(X,Z)&&!deck(x,z)&&!deck(X,Z)&&Math.min(z,Z)>4.22)return false;
  return true;
 }
 function step(x,z,X,Z){
  return allowed(X,Z)&&connects(x,z,X,Z)&&Math.abs(surface(x,z)-surface(X,Z))<.29;
 }
 function clear(a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  // The closest point can sit between two regular probes at the round stair.
  // Reject a tangent shortcut there so all frame steps follow the same detour.
  if(cape?.center){
   const x=a.x-cape.center.x,z=a.z-cape.center.z;
   const u=-(x*dx+z*dz)/(dx*dx+dz*dz);
   if(u>0&&u<1&&Math.abs(x+dx*u)<4.7&&Math.abs(z+dz*u)<4.7&&!cape.pass(a.x+dx*u,a.z+dz*u))return false;
  }
  // Exact slab intersections keep the smoothing pass from cutting across
  // a corner between two foot samples, even on a long diagonal approach.
  for(const box of obstacles){
   const l=box[0]-.14,r=box[1]+.14,f=box[2]-.14,h=box[3]+.14;
   if(Math.min(a.x,b.x)>=r||Math.max(a.x,b.x)<=l||Math.min(a.z,b.z)>=h||Math.max(a.z,b.z)<=f)continue;
   const enterX=dx?((dx>0?l:r)-a.x)/dx:-Infinity,exitX=dx?((dx>0?r:l)-a.x)/dx:Infinity;
   const enterZ=dz?((dz>0?f:h)-a.z)/dz:-Infinity,exitZ=dz?((dz>0?h:f)-a.z)/dz:Infinity;
   if(Math.max(0,enterX,enterZ)<Math.min(1,exitX,exitZ))return false;
  }
  // A tangential straightening pass must not graze either front deck
  // corner or hop off the last few inches of the tall stair riser.
  if(dx&&Math.max(a.z,b.z)>4.19&&Math.min(a.z,b.z)<17.5){
   for(const X of [-5,5.5,-2.15,.85]){
    const u=(X-a.x)/dx;if(u<0||u>1)continue;
    const z=a.z+u*dz;
    const upper=p=>stairs(p.x,p.z)||deck(p.x,p.z);
    if(Math.abs(X)>4){
     if(z>=6.6&&z<=17.5&&!(deck(a.x,a.z)&&deck(b.x,b.z)))return false;
    }else if(z>4.2&&z<6.6&&!(upper(a)&&upper(b)))return false;
   }
  }
  let n=Math.ceil(Math.hypot(dx,dz)/.0625),x=a.x,z=a.z;
  for(let i=1;i<=n;i++){let X=a.x+(b.x-a.x)*i/n,Z=a.z+(b.z-a.z)*i/n;if(!step(x,z,X,Z))return false;x=X;z=Z}return true;
 }
 // Octile A* with a reusable heap. The live door and windows are rechecked
 // on each new route. Diagonals cannot squeeze past a chair corner.
 const W=553,L=W*273,pt=i=>({x:(i%W-300)/4,z:(Math.floor(i/W)-80)/4});
 const parent=new Int32Array(L),g=new Float64Array(L),f=new Float64Array(L);
 const heap=new Int32Array(L),order=new Int32Array(L),neighbors=[1,-1,W,-W,1+W,1-W,-1+W,-1-W];
 // On long click routes, a single cell is revisited by up to eight neighbours.
 // Cache static floor heights and passability lazily. The house window bays
 // and sliding doors are live, so never persist their traversability.
 const elevation=new Float32Array(L).fill(NaN),passable=new Int8Array(L);
 function gridHeight(i,x,z){
  if(z>6&&z<18&&x> -5.8&&x<6.3){
   if(!allowed(x,z))return NaN;
  }else{
   if(!passable[i])passable[i]=allowed(x,z)?1:-1;
   if(passable[i]<0)return NaN;
  }
  let y=elevation[i];
  if(y!==y)elevation[i]=y=surface(x,z);
  return y;
 }
 function direct(from,to){
  if(!from||!to||![from.x,from.z,to.x,to.z].every(Number.isFinite))return [];
  if(clear(from,to))return [to];
  const start=(Math.round(from.z*4)+80)*W+Math.round(from.x*4)+300;
  if(start<=W||start>=L-W)return [];
  const blocked=!allowed(to.x,to.z);
  order.fill(0);parent[start]=start;g[start]=0;f[start]=0;
  let count=0,best=start,dist=Infinity;
  function update(i){
   let k=order[i]||++count;
   while(k>1&&f[heap[k>>1]]>f[i]){
    heap[k]=heap[k>>1];order[heap[k]]=k;k>>=1;
   }
   heap[k]=i;order[i]=k;
  }
  function pop(){
   const first=heap[1],last=heap[count--];order[first]=-1;
   if(!count)return first;
   let k=1;
   while(2*k<=count){
    let j=k*2;if(j<count&&f[heap[j+1]]<f[heap[j]])j++;
    if(f[heap[j]]>=f[last])break;
    heap[k]=heap[j];order[heap[k]]=k;k=j;
   }
   heap[k]=last;order[last]=k;return first;
  }
  update(start);
  while(count){
   const i=pop(),p=i===start?from:pt(i),d=(p.x-to.x)**2+(p.z-to.z)**2;
   if(d<dist){best=i;dist=d;if(d<=.034&&clear(p,to))break}
   const floor=i===start?surface(p.x,p.z):elevation[i];
   for(const off of neighbors){
    const j=i+off;if(order[j]<0)continue;
    const diagonal=Math.abs(off)!==1&&Math.abs(off)!==W;
    const cost=g[i]+(diagonal?Math.SQRT2:1);
    if(order[j]&&cost>=g[j])continue;
    const b=pt(j);
    if(!(Math.abs(floor-gridHeight(j,b.x,b.z))<.29)||!connects(p.x,p.z,b.x,b.z))continue;
    if(diagonal){
     if(i===start){
      if(!step(p.x,p.z,p.x,b.z)||!step(p.x,p.z,b.x,p.z))continue;
     }else{
      const col=b.x>p.x?1:-1;
      if(!(Math.abs(floor-gridHeight(i+col,b.x,p.z))<.29&&Math.abs(floor-gridHeight(j-col,p.x,b.z))<.29))continue;
      if(!connects(p.x,p.z,p.x,b.z)||!connects(p.x,p.z,b.x,p.z))continue;
     }
    }
    const dx=Math.abs(to.x-b.x),dz=Math.abs(to.z-b.z);
    parent[j]=i;g[j]=cost;
    f[j]=cost+4*(Math.max(dx,dz)+.41421356*Math.min(dx,dz));update(j);
   }
   // Once close to a blocked goal, stop at the reachable side of the obstacle.
   if(blocked&&dist<2.25&&count&&f[heap[1]]>f[best]+8)break;
  }
  const path=[];for(let i=best;i!==start;i=parent[i])path.push(pt(i));
  path.reverse();
  if(best!==start&&dist<.25&&clear(pt(best),to))path.push(to);
  const result=[];let prev=from;
  for(let i=0;i<path.length;){let j=path.length-1;while(j>i&&!clear(prev,path[j]))j--;prev=path[j];result.push(prev);i=j+1}
  return result;
 }
 function route(from,to){
  if(!cape||!from||!to||!cape.waypoints)return direct(from,to);
  const via=cape.waypoints(from,to);
  // The pier has a single connection to land. Splitting a long trip at
  // that opening avoids exploring thousands of unreachable water cells.
  const offshore=pier(from.x,from.z);
  if(offshore!==pier(to.x,to.z)){
   const dock=offshore?from:to;
   if(dock.z<-.5){
    const landing=[{x:-2,z:.78}];
    if(dock.z< -14.67&&Math.abs(dock.x+2)>1.2)landing.push({x:-2,z:-14.91});
    if(offshore)via.unshift(...landing.reverse());else via.push(...landing);
   }
  }
  if(!via.length)return direct(from,to);
  const path=[];let start=from;
  for(const q of [...via,to]){
   const part=direct(start,q),end=part.at(-1);
   if(!end||Math.hypot(end.x-q.x,end.z-q.z)>.05)return direct(from,to);
   path.push(...part);start=end;
  }
  return path;
 }
 function intersect(ray,t){
  const o=ray.origin,v=ray.direction;
  if(v.y>0.45)return null;
  function sample(d){
   const x=o.x+d*v.x,z=o.z+d*v.z;
   return o.y+d*v.y-(ocean.waterAt(x,z,t)&&!pier(x,z)?ocean.waterHeight(x,z,t):surface(x,z));
  }
  let prior=0;
  for(let d=.04;d<157;d+=Math.max(.06,.027*d)){
   if(sample(d)<=0){
    let l=prior,h=d;
    for(let i=0;i<10;i++){let m=(l+h)/2;if(sample(m)>0)l=m;else h=m}
    const x=o.x+h*v.x,z=o.z+h*v.z;
    return {x,z,distance:h,water:ocean.waterAt(x,z,t)&&!pier(x,z)};
   }
   prior=d;
  }
  return null;
 }
 function sand(x,z,t){
  return !(x< -7.4&&z>Math.min(-1.1,ocean.coast(x)+3.75))&&z<6.6&&z>ocean.shore(x,t)+.018&&!ocean.inPool(x,z)&&!deck(x,z)&&!stairs(x,z)&&!pier(x,z)&&allowed(x,z);
 }
 return {clubFloor:cape?.clubFloor,step,allowed,surface,route,intersect,deck,pier,stairs,sand};
}
