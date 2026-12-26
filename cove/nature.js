// Plants, rocks and the animals that live along the cove.
// World scale is metres. Reproducible placement keeps landmarks shared across visits.
export function createNature(T, scene, ocean, register) {
  const land = new T.Group();
  land.name = 'Coastal ecosystem';
  scene.add(land);
  const colliders = [], TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const clamp = x => Math.min(Math.max(0,x),1);
  const smooth = (a,b,x) => { const s = clamp((x-a)/(b-a)); return s*s*(3-2*s); };
  let seed = 14922;
  const rnd = () => ((seed = (Math.imul(seed, 1664525)+1013904223)>>>0) / 4294967296);
  const r = (a,b) => a+(b-a)*rnd(), pick = a => a[Math.floor(rnd()*a.length)];
  const color = (c,k=1) => new T.Color(c).multiplyScalar(k);
  const mixColor = (a,b,t) => color(a).lerp(color(b),t);
  const {ground,waterHeight} = ocean;
  const group = (name,parent=land) => {const g=new T.Group();g.name=name;parent.add(g);return g;};
  const matte = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const oneSided = new T.MeshLambertMaterial({vertexColors:true});
  const shape = new T.Object3D(), p=v(), n=v(), normalMatrix=new T.Matrix3(), up=v(0,1,0);
  const pebble = new T.IcosahedronGeometry(1,0);
  const ball = new T.SphereGeometry(1,12,8);
  const drum = new T.CylinderGeometry(.64,1,1,6);
  const pin = new T.ConeGeometry(1,1,7);
  const box = new T.BoxGeometry(1,1,1);
  const needle = new T.CylinderGeometry(.24,1,1,4);
  const tilt = (x=0,y=0,z=0) => new T.Euler(x,y,z);
  function locate(a,b,c,sx,sy,sz,rotation) {
    shape.position.set(a,b,c);shape.scale.set(sx,sy,sz);
    if(rotation?.isQuaternion)shape.quaternion.copy(rotation);
    else if(rotation)shape.rotation.copy(rotation);
    else shape.quaternion.identity();
    shape.updateMatrix();return shape.matrix;
  }

  // Merge all rigid parts with their own local transforms and per-vertex tints.
  class Batch {
    constructor(){this.pos=[];this.col=[];this.nor=[];this.idx=[];}
    vertex(x,y,z,c,nx=0,ny=1,nz=0) {
      this.pos.push(x,y,z);this.col.push(c.r,c.g,c.b);this.nor.push(nx,ny,nz);
      return this.pos.length/3-1;
    }
    part(g,c,x,y,z,sx,sy,sz,rotation) {
      const mat=locate(x,y,z,sx,sy,sz,rotation), start=this.pos.length/3;
      const attr=g.attributes, idx=g.index, tint=c.isColor?c:color(c);
      normalMatrix.getNormalMatrix(mat);
      for(let i=0;i<attr.position.count;i++) {
        p.fromBufferAttribute(attr.position,i).applyMatrix4(mat);
        n.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normalMatrix);
        this.vertex(p.x,p.y,p.z,tint,n.x,n.y,n.z);
      }
      if(idx){for(let j=0;j<idx.count;j++)this.idx.push(start+idx.array[j]);}
      else for(let j=0;j<attr.position.count;j++)this.idx.push(start+j);
    }
    rod(a,b,rad,c,g=drum) {
      const d=b.clone().sub(a),len=d.length();if(len<.00001)return;
      this.part(g,c,(a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5,rad,len,rad,new T.Quaternion().setFromUnitVectors(up,d.divideScalar(len)));
    }
    triangle(a,b,d,c) {
      const tint=c.isColor?c:color(c);
      const normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      for(const pt of [a,b,d])this.idx.push(this.vertex(pt.x,pt.y,pt.z,tint,normal.x,normal.y,normal.z));
    }
    geometry() {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.col,3));
      g.setIndex(this.idx);return g;
    }
    mesh(parent,name,shadow=false,mat=matte) {
      const o=new T.Mesh(this.geometry(),mat);o.name=name;o.castShadow=shadow;o.receiveShadow=true;
      parent.add(o);return o;
    }
  }
  const densityGroups=[];
  function batchInstances(name,g,mat,items,shadow=false,parent=land){
    // Keep the hills behind the viewer out of the rasterizer. Close, densely
    // packed alpha-tested foliage benefits especially from smaller culling cells.
    const cellSize={'Canopy along ridgelines':45,'Black pine needles':14,'Olive thickets':18,'Dune grasses':8,'Meadow':18}[name];
    if(cellSize && items.length>500){
      const cells=new Map(),set=group(name,parent);
      for(const it of items){
        const x=Math.floor(it[0]/cellSize),z=Math.floor(it[2]/cellSize);
        const key=x+','+z;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(it);
      }
      for(const bucket of cells.values()){
        // Shuffle so thinning a cluster preserves its coverage and silhouette.
        let chunkSeed=5331;
        for(let i=bucket.length-1;i>0;i--){
          chunkSeed=(Math.imul(chunkSeed,1664525)+1013904223)>>>0;
          const j=chunkSeed%(i+1);
          [bucket[i],bucket[j]]=[bucket[j],bucket[i]];
        }
        const mesh=pack(name,g,mat,bucket,shadow,set);
        mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.75;
        densityGroups.push({mesh,n:bucket.length,low:Math.ceil(bucket.length*(name==='Dune grasses'?.58:.71))});
      }
      return set;
    }
    return pack(name,g,mat,items,shadow,parent);
  }
  function pack(name,g,mat,items,shadow,parent){
    const mesh=new T.InstancedMesh(g,mat,items.length);
    for(let i=0;i<items.length;i++){
      const a=items[i];mesh.setMatrixAt(i,locate(a[0],a[1],a[2],a[3],a[4],a[5],a[6]));
      if(a[7])mesh.setColorAt(i,a[7]);
    }
    mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.name=name;parent.add(mesh);
    return mesh;
  }
  const time={value:0}, wind={value:1}, feet={value:v(0,3,9)};
  const shared={uNTime:time,uNWind:wind,uNFeet:feet};

  // Shared fine grain for the bark and the larger, more distant headlands.
  // A repeatable, mipmapped noise field keeps the skyline stable during pans.
  function textureFrom(pixels,size,tile=false) {
    const texture=new T.DataTexture(pixels,size,size,T.RGBAFormat);
    texture.generateMipmaps=true;
    texture.minFilter=T.LinearMipmapLinearFilter;
    texture.magFilter=T.LinearFilter;
    if(tile)texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.needsUpdate=true;
    return texture;
  }
  function woodlandField() {
    const n=256,buf=new Uint8Array(n*n*4);
    const lattice=new Float32Array(n*n);
    const channel=new Float32Array(n*n);
    const keep=seed;
    for(let layer=0;layer<3;layer++) {
      channel.fill(0);
      for(let side=4;side<=n;side*=2){
        const gain=Math.pow(4/side,[.46,.16,.02][layer]);
        for(let k=0;k<side*side;k++)lattice[k]=rnd()-.5;
        for(let j=0;j<n;j++){
          const v=j*side/n,b=v|0,d=(b+1)%side,fy=smooth(0,1,v-b);
          for(let i=0;i<n;i++){
            const u=i*side/n,a=u|0,c=(a+1)%side,fx=smooth(0,1,u-a);
            const p=lattice[a+b*side]*(1-fx)+lattice[c+b*side]*fx;
            const q=lattice[a+d*side]*(1-fx)+lattice[c+d*side]*fx;
            channel[j*n+i]+=(p*(1-fy)+q*fy)*gain;
          }
        }
      }
      for(let i=0;i<channel.length;i++){
        buf[4*i+layer]=Math.round(255*clamp(.5+[.57,.42,.34][layer]*channel[i]));
        buf[4*i+3]=255;
      }
    }
    seed=keep;
    return textureFrom(buf,n,true);
  }
  const woodland=woodlandField();
  function reliefMaterial(code) {
    const mat=new T.MeshLambertMaterial({vertexColors:true});
    mat.customProgramCacheKey=()=>code;
    mat.onBeforeCompile=s=>{
      s.uniforms.uGrove={value:woodland};
      s.vertexShader='varying vec3 vGroves;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vGroves = position;');
      s.fragmentShader='varying vec3 vGroves; uniform sampler2D uGrove;\n'+s.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n'+code);
    };
    return mat;
  }
  // A crown is made up of many uneven overlapping sprays, each of which
  // contains separately lit small leaves. The texture includes canopy shade.
  function leafAtlas(){
    const size=256,buf=new Uint8Array(size*size*4),keep=seed;
    function fleck(cx,cy,sx,sy,k,angle){
      const ca=cos(angle),sa=sin(angle),extent=Math.ceil(Math.max(sx,sy));
      const left=Math.max(0,Math.floor(cx-extent)),right=Math.min(size-1,cx+extent);
      const bottom=Math.max(0,Math.floor(cy-extent)),top=Math.min(size-1,cy+extent);
      for(let y=bottom;y<=top;y++)for(let x=left;x<=right;x++){
        const u=x-cx,w=y-cy,a=(u*ca+w*sa)/sx,b=(w*ca-u*sa)/sy;
        const d=a*a+b*b;
        if(d>1)continue;
        const offset=4*(y*size+x),val=Math.min(239,k*(.88+.08*w/extent+.1*(1-d)));
        buf[offset]=Math.min(255,val*(1+.09*w/extent));
        buf[offset+1]=val;buf[offset+2]=Math.min(255,val*1.05);
        buf[offset+3]=Math.max(buf[offset+3],Math.round(clamp((1-d)*3)*255));
      }
    }
    const clumps=[];
    for(let i=0;i<63;i++){
      const a=i*2.4,d=Math.sqrt(rnd()),x=129+d*80*cos(a),y=120+79*d*sin(a)+r(-8,7);
      clumps.push({x,y,scale:r(.6,1.1),luma:r(.74,1.18)});
    }
    clumps.sort((a,b)=>a.y-b.y);
    for(const {x,y,scale,luma} of clumps){
      const sun=46+136*Math.max(0,(y-10)/216);
      for(let j=0;j<13;j++){
        const a=r(.05,3.12),extent=r(8,34)*scale,dx=cos(a)*extent,dy=sin(a)*extent;
        const k=luma*sun*r(.64,1.18);
        fleck(x+dx*.47,y+dy*.47,extent*.57,5*scale,k*.71,a);
        for(let l=0;l<22;l++){
          const u=l/22,side=l%2?-1:1,wiggle=r(1,7)*scale*side;
          const px=x+dx*u-sin(a)*wiggle,py=y+dy*u+cos(a)*wiggle;
          fleck(px,py,r(2.1,5.4)*scale,r(1.05,2.3)*scale,k*r(.62,1.38)*(.7+u*.66),a+side*r(.35,1.21));
        }
      }
    }
    seed=keep;
    return textureFrom(buf,size);
  }
  const leafMap=leafAtlas();

  // Receding ridgelines with folded spurs, rocky skirts and shadowed gullies.
  // Draw tree cover all the way to the skyline; leave the sea channel open.
  function ridges(){
    const ridge=new Batch(),crowns=[];
    // Azimuth, range, depth and an irregular coastal profile. The open 71°
    // sector belongs to the ocean, including when viewed from the veranda.
    const layers=[
      [38,71,161,31,13,[0,.15,.29,.24,.41,.52,.46,.56,.78,.86,.67,.81,.63,.38,.43,.28,.11,0]],
      [-33,-69,155,29,10,[0,.29,.43,.36,.46,.55,.66,.95,.74,.88,.61,.69,.47,.23,.14,0]],
      [47,86,96,29,14,[0,.12,.13,.21,.205,.47,.40,.52,.58,.75,1,.88,.57,.49,.36,.41,.16,0]],
      [-40,-83,99,28,12,[0,.06,.23,.225,.38,.55,.62,.48,.52,.74,.71,.88,.72,.57,.36,.48,.24,.06,0]],
      [59,103,62,21,6.2,[0,.16,.17,.30,.28,.37,.42,.57,.61,.52,.56,.77,.89,.76,.82,.58,.53,.28,0]],
      [-55,-99,69,22,6.8,[0,.12,.14,.23,.4,.47,.42,.49,.60,.8,.81,.68,.7,.86,.62,.49,.4,.28,.15,0]],
      [80,153,74,31,14,[0,.34,.49,.87,.82,.65,.58,.69,.91,.47,.52,.47,.23,0]],
      [-82,-161,82,39,17,[0,.29,.49,.64,.53,.42,.76,.64,.94,.67,.57,.41,.26,0]],
      [138,230,85,36,18,[0,.27,.32,.49,.44,.63,.81,.66,.57,.7,.93,.78,.49,.23,0]]
    ];
    for(const [start,end,range,span,peak,profile] of layers){
      const off=ridge.pos.length/3,distant=range>130,close=range<65;
      const nx=distant?133:close?126:102,nz=distant?11:close?24:18;
      const phase=r(0,40),sign=end>start?1:-1,step=nx+1;
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
        const u=i/nx,w=j/nz,theta=(start+u*(end-start))*Math.PI/180;
        const t=u*(profile.length-1),a=Math.min(t|0,profile.length-2),b=t-a;
        const spine=profile[a]+(profile[a+1]-profile[a])*(.46*b+.54*smooth(0,1,b));
        const shift=.51+.107*sin(11*u+phase)+.057*sin(24*u+phase);
        const s=(w-shift)/(w<shift?shift:1-shift);
        const toe=clamp(1-s*s);
        const channel=sin(23*u+phase+w*2.9)+.31*sin(61*u+phase*.71-w*8.8)+.19*sin(111*u+w*4);
        const fold=.059*channel+.025*cos(94*u+phase+7*w)+.017*sin(182*u+phase+w*12);
        const crest=spine+smooth(0,.21,spine)*(fold+r(-.011,.011));
        const coastal=.12*cos(17*u+phase)+.065*sin(39*u+phase*.62)+.15*sin(5*u+phase);
        const dist=range+span*(w-.5+coastal+channel*.022);
        const y=peak*crest*Math.pow(toe,.78)-.34;
        const x=dist*sin(theta),z=-dist*cos(theta);
        const tint=mixColor(0x6c6656,0x314435,smooth(.38,1.12,y));
        tint.lerp(color(0x627e89),.78*smooth(30,145,dist));
        tint.multiplyScalar(.89+.12*channel+r(-.055,.055)+.12*toe);
        const idx=ridge.vertex(x,y,z,tint);
        if(i&&j){
          if(sign>0)ridge.idx.push(idx-step-1,idx-step,idx-1,idx-1,idx-step,idx);
          else ridge.idx.push(idx-step-1,idx-1,idx-step,idx-1,idx,idx-step);
        }
      }
      if(distant)continue;
      // Barycentric samples of the actual visible slope anchor the treeline.
      // Opposite flanks are left bare below the viewing horizon.
      const count=close?4300:range>90?3100:2450;
      for(let i=0;i<count;i++){
        const a=rnd()*nx,b=rnd()*nz*.68,du=a%1,dw=b%1;
        const base=off+(a|0)+(b|0)*step;
        const evalAt=k=>{
          const p=3*base+k,s=ridge.pos;
          return du+dw<1?s[p]*(1-du-dw)+s[p+3]*du+s[p+3*step]*dw:
            s[p+3]*(1-dw)+s[p+3*step]*(1-du)+s[p+3*step+3]*(du+dw-1);
        };
        const y=evalAt(1);
        if(y<r(.26,.69))continue;
        const x=evalAt(0),z=evalAt(2),d=Math.hypot(x,z);
        // Broad oak shoulders, narrow evergreen outcrops and lee-side gaps.
        // Sample the same number of random values to preserve the ridge mesh.
        const size=range*.028*r(.53,1.27)*(.64+.36*smooth(.2,2,y));
        const variation=r(-.19,.19),luma=r(.85,1.29),shape=r(.61,.93),turn=r(-.61,.61),lean=r(-.44,.44);
        const grove=sin(.42*x+.25*z)+.48*sin(.75*z-.32*x)+.31*cos(.95*x+.56*z);
        const spine=sin(.23*x-.34*z)+.39*cos(1.31*x+.67*z);
        if(grove< -1.05&&turn<.33)continue;
        const tall=smooth(.38,1.29,spine+variation*1.6);
        const crownY=size*shape*(.93+.16*grove+.57*tall);
        const crownX=size*(1.23-.48*tall+.28*lean);
        const c=mixColor(0x2e584d,0x889453,clamp(.48+.24*grove-.18*tall+variation));
        c.lerp(color(0x647a82),smooth(22,120,d)*.77).multiplyScalar(luma*(.97+.094*spine));
        crowns.push([x,y+crownY*.16,z,crownX,crownY,size,tilt(.23*lean,Math.atan2(-x,-z)+turn,lean*(1-.54*tall)),c]);
      }
    }
    // On the inland slopes, maintain a varied crown line all the way to the
    // skyline. Reuse the same atlas and culling cells as the offshore ridges.
    for(let i=0;i<2310;i++){
      const x=r(-62,76),z=r(33.5,75.5);
      const patch=.61+.21*sin(.26*x+.09*z)+.16*cos(.36*z-.13*x)+r(-.12,.12);
      if(patch<.43)continue;
      const y=ground(x,z),size=r(1.85,4.1)*patch+r(.3,1),head=Math.atan2(-x,-z);
      const conifer=smooth(.06,1.1,sin(x*.18-z*.28)+.46*cos(x*.94+z*.41));
      const height=size*(.87+.49*conifer),width=size*(1.48-.59*conifer);
      const col=mixColor(0x244f44,0x98a14e,clamp(.44+.21*cos(.35*x-.32*z)-.16*conifer+r(-.14,.15)))
        .lerp(color(0x74868a),smooth(27,100,z)*.46).multiplyScalar(r(.76,1.16));
      // Keep the second card slightly lower and downwind to break the
      // perfectly round edge of an isolated crown without adding instances.
      for(let q=0;q<2;q++)crowns.push([x+q*width*.17,y+height*(.219-.075*q),z,width*(1-.17*q),height*r(.78,1.18),size,
        tilt(r(-.18,.28),head+q*1.46+r(-.51,.51),r(-.36,.38)),col]);
    }
    const relief=reliefMaterial(`
      vec2 q=vGroves.xz+vGroves.y*vec2(.28,.59);
      vec3 a=texture2D(uGrove,q*.039).rgb;
      vec3 b=texture2D(uGrove,q*.219+a.xy*.065).rgb;
      vec3 g=texture2D(uGrove,q*.82+b.yz*.042).rgb;
      float depth=smoothstep(55.,167.,length(vGroves.xz));
      float vegetation=smoothstep(.23,1.24,vGroves.y+.56*(b.r-.5)+.32*(a.g-.5));
      vec3 base=diffuseColor.rgb;
      float foliage=smoothstep(.26,.68,g.r*.41+b.g*.52+.07*a.g);
      vec3 dense=base*(.12+.34*a.r+.27*b.g+.19*g.b+.59*foliage);
      vec3 damp=vec3(.075,.066,.049)*(.30+.52*b.r+.47*g.b+.73*a.g)*smoothstep(-.3,.52,vGroves.y);
      diffuseColor.rgb=mix(mix(damp,dense,vegetation),base,depth*.82);
    `);
    ridge.mesh(land,'Forested headlands',false,relief).geometry.computeVertexNormals();
    const forest=foliageMotion(new T.MeshLambertMaterial({map:leafMap,alphaTest:.43,side:T.DoubleSide}),false);
    batchInstances('Canopy along ridgelines',new T.PlaneGeometry(1,1),forest,crowns);
    seed=4077780695;
  }
  // Noise in world space makes neighbouring basalt fragments feel related,
  // while large shapes, angles and surface strata vary from stone to stone.
  const poolRim=[];
  const beachStrip=(x,z)=>x>9.38&&x<31.8&&z>-3.65&&z<6.54;
  function rocks(){
    seed=4077780695;
    // Bake one seamless relief atlas for all three world-space projections.
    // R mineral clouds, G joint depth, B fracture facets, A fine granules.
    const edge=256, data=new Uint8Array(edge*edge*4);
    const lattice=Float32Array.from({length:edge*edge},rnd);
    function field(x,y,w){
      const i=Math.floor(x),j=Math.floor(y),k=w-1;
      const u=smooth(0,1,x-i),v=smooth(0,1,y-j);
      const a=((j&k)<<8), b=(((j+1)&k)<<8);
      return (lattice[a+(i&k)]*(1-u)+lattice[a+((i+1)&k)]*u)*(1-v)+
          (lattice[b+(i&k)]*(1-u)+lattice[b+((i+1)&k)]*u)*v;
    }
    for(let y=0;y<edge;y++)for(let x=0;x<edge;x++){
      const i=y*edge+x,grain=lattice[i],streak=field(x/2,y/2,128);
      const details=.51*field(x/8,y/8,32)+.32*field(x/4,y/4,64)+.17*streak-.5;
      const base=.48*field(x/64,y/64,4)+.32*field(x/16,y/16,16)+.2*field(x/32,y/32,8);
      const u=x/32+base*.43+details*.22,v=y/32+field(x/32,y/32,8)*.39+details*.17;
      let d=9,e=9,l=0;
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        const m=Math.floor(u)+a,n=Math.floor(v)+b,j=(m&7)+((n&7)<<8);
        const dx=m+.08+lattice[j]*.84-u,dy=n+.08+lattice[j+16]*.84-v;
        const h=dx*dx+dy*dy;
        if(h<d){e=d;d=h;l=lattice[j+29]}else if(h<e)e=h;
      }
      const border=Math.sqrt(e)-Math.sqrt(d);
      data[4*i]=255*clamp(base+.61*details+.11*(grain-.5));
      data[4*i+1]=255*(1-smooth(.005,.114,border));
      data[4*i+2]=255*clamp(.26*l+.32*Math.min(1,border*2.9)+.42*(.5+details));
      data[4*i+3]=255*(grain*.71+streak*.29);
    }
    const relief=new T.DataTexture(data,edge,edge);
    relief.wrapS=relief.wrapT=T.RepeatWrapping;relief.generateMipmaps=true;
    relief.magFilter=T.LinearFilter;relief.minFilter=T.LinearMipmapLinearFilter;relief.needsUpdate=true;
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
    mat.onBeforeCompile=s=>{
      s.uniforms.uCliff={value:relief};
      s.uniforms.uCliffTime=time;
      s.vertexShader='varying vec3 vReefPos,vReefNormal;\n'+s.vertexShader.replace('#include <project_vertex>',`
        vReefPos=transformed;vReefNormal=normal;
        #include <project_vertex>`);
      s.fragmentShader=`varying vec3 vReefPos,vReefNormal;
        uniform sampler2D uCliff;
        uniform float uCliffTime;
        vec4 cliffField(vec3 p,vec3 w){
          return w.x*texture2D(uCliff,p.zy)+w.y*texture2D(uCliff,p.xz)+w.z*texture2D(uCliff,p.xy);
        }
      `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 ws=normalize(vReefNormal);
        vec3 w=pow(abs(ws),vec3(4.)); w/=max(.001,dot(w,vec3(1.)));
        vec3 p=vReefPos;
        vec3 bed=p+.066*sin(p.zxy*vec3(3.3,2.8,2.6)+p.yzx*.86);
        vec4 broad=cliffField(bed*.216,w);
        vec3 q=p+vec3(.146,-.096,.09)*(broad.rbr-.5);
        q.y+=dot(p.xz,vec2(.159,-.29))+.066*sin(p.x*2.45-.6*p.z)+.053*sin(p.z*3.17+p.y);
        vec4 mid=cliffField(q*vec3(.73,1.96,.86),w);
        vec4 fine=cliffField(p*3.24,w);
        float band=q.y+.062*mid.b+.047*fine.r;
        float seam=abs(fract(band*3.1+.35*broad.b+.13*sin(q.x*3.+q.y*5.))-.5);
        float parting=1.-smoothstep(.007,.104,seam);
        float fracture=clamp(broad.g*(.99-broad.r)+mid.g*.21+parting*(.07+.64*broad.r),0.,1.);
        float mineral=(broad.r-.5)*1.05+(mid.r-.5)*.85+(fine.r-.5)*.92;
        float grit=fine.b+.48*fine.a+.51*mid.a-.995;
        float outcrop=(broad.b-.5)*.67+(mid.b-.5)*.72;
        vec3 rock=diffuseColor.rgb*max(.175,1.03+mineral+.96*grit+outcrop);
        rock*=mix(vec3(.81,.94,1.14),vec3(1.12,1.024,.90),smoothstep(.24,.76,broad.g*.17+.56*broad.r+mid.b*.27));
        float salt=smoothstep(.63,.87,fine.a*.44+fine.r*.26+mid.a*.3);
        float joint=abs(fract(.91*band+.19*mid.r+.13*p.x+.15*p.z)-.5);
        float feldspar=(1.-smoothstep(.003,.023,joint))*smoothstep(.28,.59,broad.r);
        float strata=sin(56.*band+2.1*broad.b)+.49*sin(107.*band+1.61*p.z);
        rock*=1.+strata*.15;
        rock+=vec3(.235,.226,.208)*(.68*feldspar+.99*salt);
        float water=.050*sin(.926*uCliffTime+.15*p.x+.55*sin(.42*p.x))+.027*sin(1.36*uCliffTime-.31*p.x);
        float h=p.y+.13*(broad.r-.5)+.10*(fine.r-.5)-water;
        float wet=1.-smoothstep(.065,.454,h);
        float intertidal=(1.-smoothstep(.09,.27,abs(h-.23)))*smoothstep(.45,.76,mid.r+.17*fine.a);
        float lichen=smoothstep(.61,.73,.53*broad.r+.24*mid.a+.23*fine.r+.07*max(0.,ws.y));
        rock=mix(rock,vec3(.095,.105,.041)*(.34+grit+fine.b),.81*intertidal);
        rock=mix(rock,vec3(.18,.17,.105)*(.82+grit),lichen*.48*(1.-wet));
        float barnacles=smoothstep(.67,.81,.66*fine.a+.18*fine.g+.16*mid.r)*(1.-smoothstep(.12,.22,abs(h-.207)));
        rock*=mix(1.,.36,wet)*(1.-.85*fracture);
        rock+=vec3(.3,.275,.24)*barnacles;
        diffuseColor.rgb=max(vec3(.003),rock);
        float reliefH=.043*broad.b+.016*mid.b+.0052*fine.b+.0037*fine.a-.0091*fracture+.0023*salt+.0038*barnacles+.00175*strata;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(.82-.55*wet+.21*fracture+.26*grit,.21,1.);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 ax=cross(dy,normal),ay=cross(normal,dx);
        float jac=dot(dx,ax);
        vec3 grad=(dFdx(reliefH)*ax+dFdy(reliefH)*ay)*sign(jac)/max(1.e-9,abs(jac));
        normal=normalize(normal-grad*(1.-.36*wet)/max(1.,length(grad)*1.24));
      `).replace('#include <opaque_fragment>',`
        vec3 viewDir=normalize(vViewPosition);
        float fresnel=pow(1.-max(0.,dot(normal,viewDir)),3.);
        outgoingLight+=vec3(.094,.128,.14)*wet*(.047+.82*fresnel)*min(1.,length(irradiance));
        #include <opaque_fragment>`);
    };
    // Weld geodesic vertices once per detail level, then carve each outcrop
    // with its own fracture planes, erosion noise and inclined bedding.
    const levels=new Map(),basalt=new Batch(),shades=new Batch();
    function sphere(detail){
      if(levels.has(detail))return levels.get(detail);
      const mesh=new T.IcosahedronGeometry(1,detail),positions=mesh.attributes.position;
      const map=new Map(),coords=[],idx=[];
      for(let i=0;i<positions.count;i++){
        const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
        const id=Math.round(x*1000)+2048*(Math.round(y*1000)+2048*Math.round(z*1000));
        if(!map.has(id)){map.set(id,coords.length);coords.push([x,y,z])}
        idx.push(map.get(id));
      }
      mesh.dispose();
      const fan=Array.from(coords,()=>[]);
      for(let k=0;k<idx.length;k+=3){
        fan[idx[k]].push(idx[k+1]);fan[idx[k+1]].push(idx[k+2]);fan[idx[k+2]].push(idx[k]);
      }
      const level={coords,idx,fan};levels.set(detail,level);return level;
    }
    function shade(x,z,sx,sz,strength,angle){
      const large=sx>.37,sides=large?14:6,base=shades.pos.length/3;
      const knots=large?[0,.4,.63,.79,.96,1.13]:[0,.68,1];
      const rings=knots.length;
      const cx=cos(angle),cz=sin(angle);
      for(let i=0;i<sides;i++){
        const a=TAU*i/sides,dx=cos(a)*sx,dz=sin(a)*sz;
        for(const k of knots){
          const px=x+k*(dx*cx-dz*cz),pz=z+k*(dz*cx+dx*cz);
          const ao=large?1-smooth(.39,1.12,k):k===1?0:k===0?1:.47;
          shades.vertex(px,ground(px,pz)+(large?.007:.004),pz,{r:strength*ao,g:0,b:0});
        }
        const l=base+rings*i,m=base+rings*((i+1)%sides);
        shades.idx.push(l,l+1,m+1);
        for(let j=1;j<rings-1;j++)shades.idx.push(l+j,l+j+1,m+j+1,l+j,m+j+1,m+j);
      }
    }
    function block(x,z,sx,sy,sz,detail,tint,angle,major){
      const {coords,idx,fan}=sphere(detail),off=basalt.pos.length/3;
      const planes=[],phase=r(0,23),a=cos(angle),b=sin(angle),floor=ground(x,z);
      const tiltX=r(-.35,.18),tiltZ=r(-.35,.29),skew=r(-.34,.19);
      const crown=r(.55,.88),height=floor+sy*r(-.05,.15);
      // Each exposed rib is bounded by a group of steep joints and two
      // oblique weathering planes. The leading lip breaks off at the surf.
      for(let i=0;i<5;i++){
        const h=i*TAU/5+r(-.27,.27),nx=cos(h),nz=sin(h);
        planes.push([nx,r(-.26,.38),nz,r(.62,1.02)]);
        planes.push([nx,r(.51,1.4),nz,r(.9,1.35)]);
      }
      const darkBand=r(.11,.42),cutAngle=r(.35,1.21);
      for(const [u,v,w] of coords){
        let rad=Math.max(.91,(v+tiltX*u+tiltZ*w)/crown);
        for(const f of planes)rad=Math.max(rad,(u*f[0]+v*f[1]+w*f[2])/f[3]);
        const grain=sin(9*u+5*w+phase)*cos(11*w+4*v+phase)-.42*sin(13*w+23*u-11*v+phase);
        const chip=sin(4.9*w+phase+5*v)*cos(5*u+phase)+.63*grain;
        const shear=w*cos(cutAngle)+u*sin(cutAngle)-.28*v+.067*chip;
        const split=major?Math.max(0,1-6.85*Math.abs(shear-.44*sin(phase))):0;
        const notch=Math.max(0,1-10.6*Math.abs(v/rad+.09*u-.18*w+.063*grain-darkBand));
        const k=(1+.104*chip-.206*split-.101*notch)/rad;
        const X=(u+v*skew)*k*sx,Z=w*k*sz;
        const px=x+a*X-b*Z,pz=z+b*X+a*Z;
        // Flare the buried skirt. Even a sloping shelf should meet the beach.
        const skirt=smooth(.14,-.32,v);
        const py=height+sy*(v*k+.027*grain)-.073*(px-x)+.201*(pz-z)-skirt*(.14*sy+.04);
        const base=clamp((py-floor)/Math.min(.86*sy,.69));
        const c=tint.clone().multiplyScalar((.36+.73*base)*(.97+.129*chip-.49*split-.235*notch));
        basalt.vertex(px,py,pz,c);
      }
      // Smooth isolated needle tips more than the broad planar facets.
      if(detail>2){
        const P=basalt.pos,local=P.slice(3*off),factor=floor<-.13?.54:.38;
        for(let i=0;i<fan.length;i++)for(let k=0;k<3;k++){
          let sum=0;
          for(const j of fan[i])sum+=local[3*j+k];
          P[3*(off+i)+k]+=factor*(sum/fan[i].length-local[3*i+k]);
        }
      }
      for(const j of idx)basalt.idx.push(off+j);
      if(floor>-.19&&sx<3.1)shade(x,z,sx*1.43,sz*1.48,.76,angle);
    }
    const tints=[0x626464,0x666665,0x7f766b,0x636664,0x65625e,0x736e64,0x67675f];
    const pebbles=[],chips=[];
    function rubble(x,z,s){
      const floor=ground(x,z);
      if(beachStrip(x,z))return;
      if(floor<-.22||floor>1.3||Math.abs(x+2)<1.22)return;
      const sx=s*r(.89,1.58),sy=s*r(.42,.87),a=r(-3,3);
      (s<.045?chips:pebbles).push([x,floor-.14*sy,z,sx,sy,s,tilt(-.13,-a,r(-.25,.25)),color(pick([0x6c6963,0xaa9b88,0x958779,0x8b7f71,0x565652,0x64584b]),r(.57,1.15)*(floor<.26?.60:1))]);
      if(s>.043)shade(x,z,sx*1.45,s*1.45,.75,a);
    }
    function cluster(x,z,size,num,reach){
      const dominant=pick(tints),near=Math.abs(x)<13&&z<6,tidal=z<-2.2;
      // Clusters share a geological strike. Low rock platforms alternate
      // with taller projecting spines and narrow channels in between.
      const strike=x>0?r(.5,1.23):r(1.61,2.43);
      const bank=tidal?smooth(9,17,Math.abs(x)):0;
      const offshore=ground(x,z)<-.19;
      const baseColor=tidal?mixColor(0x685f50,0x565952,r(.21,.83)):color(dominant);
      for(let i=0;i<num;i++){
        const a=i*2.4+r(-.53,.53),d=i===0?0:r(.45,1.08)*reach;
        const px=x+cos(a)*d;
        // The west beach trail passes just inland of the outcrop.
        const pz=z+sin(a)*d*(x===-10.4?.51:.79);
        if(beachStrip(px,pz)||px>9&&px<32&&pz>-4.5&&pz<6.8)continue;
        const radius=size*(i===0?1:i<=2?r(.50,.79):r(.11,.56));
        const sx=radius*r(.91,1.58),sz=radius*r(.47,.82);
        const lip=i%5===1||i%6===0;
        const sy=radius*(offshore?r(.86,1.32):lip?r(.78,1.19):r(.34,.69))*(1-.55*bank);
        const tint=baseColor.clone().lerp(color(pick(tints)),.26).multiplyScalar(r(.72,1.25));
        const detail=near?(radius>.64?7:radius>.27?4:1):(radius>.88?(Math.abs(px)>17||Math.abs(pz)>9?2:3):1);
        const yaw=strike+r(-.39,.39)+(i%7===3?1.1:0);
        block(px,pz,sx,sy,sz,detail,tint,yaw,radius>.43);
        const ax=.64*(Math.abs(cos(yaw))*sx+Math.abs(sin(yaw))*sz);
        const az=.64*(Math.abs(sin(yaw))*sx+Math.abs(cos(yaw))*sz);
        if(ground(px,pz)+sy>.52&&radius>.64&&Math.abs(px)<51&&pz>-18)colliders.push([px-ax,px+ax,pz-az,pz+az]);
        if(near&&tidal&&radius>.4){
          const k=i%2===0?-1:1,dx=k*sz*sin(yaw),dz=-k*sz*cos(yaw);
          const ss=r(.46,.82);
          block(px+dx,pz+dz,sx*ss,sy*r(.25,.76),sz*.49,3,tint.clone().multiplyScalar(.84),yaw+r(-.12,.12),false);
        }
      }
      if(Math.abs(x)<17&&z<5)for(let i=0;i<105;i++){
        const a=r(0,TAU),d=r(.49,1.48)*reach;
        rubble(x+d*cos(a),z+d*sin(a),.009+.148*Math.pow(rnd(),3.6));
      }
    }
    // Bare sand on both sides of the jetty. Retain small ledges at the
    // tidal pool and a single weathered outcrop under the distant bluff.
    for(const pars of [[8.12,-6.62,.74,5,1.08],[-31,-13.5,1.45,7,1.92],[9.2,14,1.06,6,1.42],[-15,20,1.14,5,1.35],[45.6,17.9,1.34,7,2.2]])cluster(...pars);
    // Low broken sills share the grain, strata and contact shadows of the headland.
    const previousSeed=seed;
    for(const [cx,cz,n,scale] of [[4.64,-4.56,11,.21],[5.12,-4.92,8,.12],[5.93,-4.88,10,.21],[6.55,-4.43,16,.27],[6.47,-3.88,6,.11],[5.92,-3.69,6,.067],[4.98,-3.79,9,.073]]){
      for(let i=0;i<n;i++){
        const a=i*2.4,d=i===0?0:r(.12,.40),x=cx+cos(a)*d,z=cz+sin(a)*d*.57;
        const m=scale*(i===0?1:r(.16,.76)),y=ground(x,z);
        const sy=m*r(.53,1.14);
        block(x,z,m*1.47,sy,m*.87,m>.14?4:m>.08?2:1,color(pick(tints),r(.67,1.09)),r(.28,.89),m>.16);
        if(m>.055)poolRim.push([x,y,z,m,sy]);
      }
    }
    seed=previousSeed;
    basalt.mesh(land,'Jointed coastal basalt',true,mat).geometry.computeVertexNormals();
    for(let i=0;i<92;i++){
      const x=r(-14,14),z=r(-5,3.76);
      if((x>1&&x<6&&z>-.25)||Math.abs(x+2)<1.2)continue;
      const s=.014+.072*Math.pow(rnd(),4);
      rubble(x,z,s);
      if(s>.052)for(let j=0;j<5;j++)rubble(x+r(-.26,.26),z+r(-.16,.16),r(.011,.031));
    }
    // Rounded tops and a buried skirt on each sea-polished pebble.
    const cobble=new T.SphereGeometry(1,9,3,0,TAU,0,2.19);
    const cv=cobble.attributes.position;
    for(let i=0;i<cv.count;i++){
      const x=cv.getX(i),y=cv.getY(i),z=cv.getZ(i),k=.97+.086*sin(x*3.41+z*2.04)*cos(y*3.07+z*5.4);
      cv.setXYZ(i,x*k+.115*y,y*k*(.78+.13*x),z*k);
    }
    const polished=new T.MeshStandardMaterial({roughness:.61});
    polished.onBeforeCompile=s=>{
      s.uniforms.uFleck={value:relief};
      s.vertexShader='varying vec3 vCobble;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCobble=position;');
      s.fragmentShader='uniform sampler2D uFleck;varying vec3 vCobble;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec4 grain=texture2D(uFleck,vCobble.xz*.324+vCobble.y*vec2(.13,.22));
        diffuseColor.rgb*=clamp(.72+.33*grain.r+.39*grain.a-.21*grain.g,.45,1.27)
          *(.44+.57*smoothstep(.03,.47,vCobble.y));
      `);
    };
    batchInstances('Tumbled stones',cobble,polished,pebbles);
    batchInstances('Gravel',new T.SphereGeometry(1,7,2,0,TAU,0,2.02),polished,chips);
    const occlusion=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
    occlusion.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      diffuseColor=vec4(.012,.009,.006,vColor.r);`)};
    // Sun-bleached limbs. The fibres follow the centreline into split ends.
    const wood=new Batch(),fibres=[];
    function drift(points,radius,tint,startEnd){
      const curve=new T.CatmullRomCurve3(points),len=curve.getLength(),sides=radius>.032?14:8;
      const rows=Math.max(5,Math.ceil(len*12)),offset=wood.pos.length/3,phase=r(0,17);
      const ends=Array.from({length:sides},()=>[r(-.31,.55),r(-.73,.86),r(.73,1.07)]);
      for(let i=0;i<=rows;i++){
        const f=i/rows,q=curve.getPoint(f),forward=curve.getTangent(f);
        const side=forward.clone().cross(up).normalize(),vert=side.clone().cross(forward);
        for(let j=0;j<=sides;j++){
          const u=j/sides,a=u*TAU+.15*sin(f*4+phase),[l,h,g]=ends[j%sides];
          const thick=radius*(1-.52*f)*(.98+.14*sin(a*3+phase)+.14*sin(11*f+a)+.19*cos(23*f-a*2.4));
          const p=q.clone().addScaledVector(side,thick*cos(a)).addScaledVector(vert,.87*thick*sin(a));
          p.addScaledVector(forward,radius*(i===0&&startEnd?l:i===rows?h:0));
          const c=color(tint,g*(.51+.59*smooth(-.52,.63,sin(a)))*(.89+.11*cos(18*f+a))*(i===rows?1.19:1));
          const k=wood.vertex(p.x,p.y,p.z,c);fibres.push(u,f*len);
          if(j&&i)wood.idx.push(k-1,k,k-1-sides,k-1-sides,k-sides-2,k-1);
        }
      }
      for(const end of [0,1]){
        const base=offset+end*rows*(sides+1);
        for(let i=1;i<sides-1;i++)wood.idx.push(base,base+i+end,base+i+1-end);
      }
    }
    for(const [x,z,a,len,rad,tint] of [[-5.55,-1.98,.77,1.18,.072,0x9f8874],[5.86,-1.76,-.45,.91,.048,0xb29c87],[10,-2,1.5,1.68,.112,0x998973],[-9,-2,.2,.96,.067,0x8c7966]]) {
      const pt=(f,s,h)=>{
        const px=x+cos(a)*f*len-sin(a)*s,pz=z+sin(a)*f*len+cos(a)*s;
        return v(px,ground(px,pz)+rad*h,pz);
      };
      const d=r(-.12,.09),k=pick([1,-1]);
      const spine=[pt(-.58,d,.34),pt(-.44,.045,.52),pt(-.22,-.04,.41),pt(.03,.01,1.04),pt(.34,-.043,.47),pt(.51,-.08,.12)];
      drift(spine,rad,tint,true);
      drift([spine[1],pt(-.47,-.065*k,1.35),pt(-.55,-.15*k,1.24),pt(-.68,-.19*k,.57)],rad*.56,tint,false);
      drift([spine[3],pt(.095,.08*k,1.56),pt(.16,.13*k,1.93),pt(r(.17,.23),.18*k,2.05)],rad*.38,tint,false);
      drift([spine[4],pt(.43,-.035,.91),pt(.45,.01,1.12)],rad*.28,tint,false);
      for(const q of spine)shade(q.x,q.z,len*.19,rad*1.4,.46,a);
    }
    const driftMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    driftMat.onBeforeCompile=s=>{
      s.uniforms.uFibres={value:relief};
      s.vertexShader='attribute vec2 fibre;varying vec2 vFibre;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFibre=fibre;');
      s.fragmentShader='uniform sampler2D uFibres;varying vec2 vFibre;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec4 rays=texture2D(uFibres,vFibre*vec2(1.,.29));
        vec4 stripes=texture2D(uFibres,vFibre*vec2(2.,.83));
        diffuseColor.rgb*=max(.14,.3+.93*rays.r+.79*stripes.a-.38*rays.g-.29*stripes.g);
      `);
    };
    const log=wood.mesh(land,'Driftwood',true,driftMat);
    log.geometry.computeVertexNormals();
    log.geometry.setAttribute('fibre',new T.Float32BufferAttribute(fibres,2));
    shades.mesh(land,'Soft stone contact shadows',false,occlusion);
    seed=3991638483;
  }

  // Two-dimensional sprays are drawn from many twiglets instead of a solid
  // cone. Several small planes overlap around each three-dimensional branch.
  function pineSpray() {
    const size=256,pixels=new Uint8Array(size*size*4);
    function line(x,y,u,w,radius,luma,cold=.89) {
      const steps=Math.max(1,Math.ceil(Math.hypot(u-x,w-y)*1.2));
      for(let i=0;i<=steps;i++) {
        const f=i/steps,a=x+(u-x)*f,b=y+(w-y)*f,h=radius*(1-.51*f);
        const height=h+.51;
        for(let j=Math.max(0,Math.floor(b-height));j<=Math.min(size-1,b+height);j++)
          for(let k=Math.max(0,Math.floor(a-height));k<=Math.min(size-1,a+height);k++) {
            const d=(k-a)**2+(j-b)**2;
            if(d>height*height)continue;
            const alpha=clamp(h+.51-Math.sqrt(d)),q=(j*size+k)*4;
            const g=luma*(.67+.32*f),gr=pixels[q+3]?.84*alpha:1;
            pixels[q]=pixels[q]*(1-gr)+Math.min(255,g*(.91+.12*f))*gr;
            pixels[q+1]=pixels[q+1]*(1-gr)+g*gr;
            pixels[q+2]=pixels[q+2]*(1-gr)+g*cold*gr;
            pixels[q+3]=Math.min(255,pixels[q+3]+255*alpha);
          }
      }
    }
    function bundle(x,y,theta,extent,value){
      const dx=sin(theta),dy=cos(theta),tip=x+dx*extent,cap=y+dy*extent;
      line(x,y,tip,cap,2.1,value*.6);
      for(let k=0;k<70;k++){
        const t=r(0,1),a=theta+r(-1.42,1.42)*(1.22-.67*t),l=r(6,18)*(1-.21*t);
        const px=x+dx*extent*t,py=y+dy*extent*t;
        line(px,py,px+sin(a)*l,py+cos(a)*l,r(.57,1.35),Math.min(255,value*r(.77,1.48)*(.78+.43*t)),r(.69,1.03));
      }
    }
    for(let i=0;i<7;i++){
      const a=r(-1.28,1.28),dx=sin(a),dy=cos(a),len=80+90*dy*dy;
      const x=121+dx*len,y=31+dy*len;
      line(121,31,x,y,2.7,76);
      for(let j=0;j<8;j++){
        const f=.24+j*.097,s=(j%2?-1:1),phi=a+s*r(.65,1.24),sz=r(15,33);
        const px=121+dx*len*f,py=31+dy*len*f,ex=px+sin(phi)*sz,ey=py+cos(phi)*sz;
        line(px,py,ex,ey,1.6,112);
        bundle(ex,ey,phi*.66,r(9,21),r(89,181)+29*f);
        bundle((px+ex)/2,(py+ey)/2,a+r(-.56,.56),r(8,17),r(73,172));
      }
      bundle(x,y,a,r(10,23),172);
    }
    return textureFrom(pixels,size);
  }
  function foliageMotion(mat,grass){
    mat.customProgramCacheKey=()=>grass?'dune':'black-pine';
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,shared);
      s.vertexShader=`uniform float uNTime,uNWind; uniform vec3 uNFeet;
        `+s.vertexShader.replace('#include <project_vertex>',`
        vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
        vec3 b=instanceMatrix[3].xyz;
        float lean=sin(b.x*.88-b.z*.61+uNTime*1.27)*.52+sin(b.x*2.1+b.z*.72-uNTime*1.8)*.27+sin(b.z*4.+uNTime*2.63)*.13;
        ${grass?`
          float a=clamp((mvPosition.y-b.y)*1.46,0.,1.);
          vec2 d=b.xz-uNFeet.xz;
          float push=(1.-smoothstep(.0,.68,length(d)))*(1.-smoothstep(1.9,2.6,abs(b.y-uNFeet.y)));
          mvPosition.xz+=a*a*(vec2(.134,.108)*uNWind*(lean+.33)+d*push*1.6);
          mvPosition.y-=a*a*(.052*abs(lean)+.21*push);
        `:`
          mvPosition.xz+=vec2(.032,.042)*lean*uNWind*uv.y;
        `}
        mvPosition=modelViewMatrix*mvPosition;
        gl_Position=projectionMatrix*mvPosition;
        `);
      // Wind-swept leaves transmit light to both sides.
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal = normalize(normal*faceDirection*.33+(viewMatrix*vec4(.0,1.,.0,.0)).xyz);
      `);
    };
    return mat;
  }

  function pines(){
    const trunk=new Batch(),sprays=[],brush=[];
    // At this thickness the rounded profile is subpixel. Two crossed strips
    // share the tip and retain the twig silhouette at grazing angles.
    function twig(a,b,radius) {
      const c=color(0x6a563c),axis=b.clone().sub(a).normalize();
      const side=v().crossVectors(axis,Math.abs(axis.y)>.95?v(1,0,0):up).normalize().multiplyScalar(radius);
      const binormal=v().crossVectors(axis,side);
      for(const s of [side,binormal]){
        trunk.triangle(a.clone().add(s),a.clone().sub(s),b,c);
        trunk.triangle(a.clone().sub(s),a.clone().add(s),b,c);
      }
    }
    // A continuous bark sleeve follows the curved spine. The base flares at
    // the roots and each ring shares normals with the next.
    function limb(spine,radius,tint,rings,sides) {
      const pts=Array.from({length:rings+1},(_,i)=>spine(i/rings));
      let ref=v(0,0,1);
      for(let j=0;j<=rings;j++){
        const axis=pts[Math.min(rings,j+1)].clone().sub(pts[Math.max(0,j-1)]).normalize();
        if(Math.abs(ref.dot(axis))>.995)ref=v(1,0,0);
        const u=v().crossVectors(axis,ref).normalize(),w=v().crossVectors(axis,u).normalize();
        ref=w.clone().negate();
        const rad=radius(j/rings);
        for(let k=0;k<sides;k++){
          const angle=TAU*k/sides;
          const outward=u.clone().multiplyScalar(cos(angle)).addScaledVector(w,sin(angle));
          const point=pts[j].clone().addScaledVector(outward,rad*(1+.11*sin(k*7.9+.41*j)));
          const c=color(tint,1+.22*sin(k*4+.21*j)+.11*sin(k*6.6-.74*j));
          const q=trunk.vertex(point.x,point.y,point.z,c,outward.x,outward.y,outward.z);
          const next=k===sides-1?q-sides+1:q+1;
          if(j)trunk.idx.push(q-sides,next-sides,q,q,next-sides,next);
        }
      }
    }
    function crown(pos,d,shade,yaw,near){
      const pitch=r(-.29,.19),roll=r(-.25,.25),base=color(shade,r(.94,1.26));
      const count=near?38:10;
      for(let i=0;i<count;i++){
        const a=i*2.4,m=r(.07,.92),x=pos.x+cos(a)*m*d,z=pos.z+sin(a)*m*d*.84;
        const level=.24*(1-m)+r(-.23,.14)+cos(a)*m*roll-sin(a)*m*pitch;
        const y=pos.y+d*level;
        const tint=base.clone().lerp(color(0xa3ab66),r(.025,.19)).multiplyScalar(1.07+level*1.26);
        if(near&&i<10){
          const split=pos.clone().add(v((x-pos.x)*.6,(y-pos.y)*.67-.04*d,(z-pos.z)*.6));
          twig(pos,split,.018*d);
          twig(split,v(x,y,z),.009*d);
        }
        sprays.push([x,y,z,d*r(.7,1.21),d*r(.59,.93),d,tilt(r(-.8,.84),r(0,TAU),r(-1.35,1.35)),tint]);
      }
    }
    function tree(x,z,h,bend,near=true) {
      // Preserve a clear ring for the picnic seats and both camera arms.
      if(!near&&z>20&&z<30&&Math.abs(x)<6.2){
        x=Math.sign(x||1)*(6.5+.56*sin(z));z+=3.3;
      }
      // Preserve the procedural grove's other trees and random sequence.
      // Move only those in the new club or orchard to their outer shelter belts.
      if(x>9.8&&x<43&&z>9.2&&z<31.6)z=32.4+.28*(z-9);
      if(x>20&&x<28&&z>5.6&&z<9.3)x=18.4+.45*sin(z);
      if(x> -36.6&&x< -27.7&&z>8.75&&z<22.48)z=23.4+.29*(z-8);
      const foot=v(x,ground(x,z)-.16,z),phase=r(0,6.28),bark=pick([0x675d50,0x584a3f,0x705b49,0x584d43]);
      const tint=pick([0x445634,0x405a46,0x4c603e,0x3e553e,0x344d38]);
      const path=f=>foot.clone().add(v(h*(bend*f+.067*sin(f*7+phase)*f),h*f,h*(.15*f+.04*sin(f*9))));
      const steps=near?7:4;
      if(Math.abs(x)<51&&z<31){
        const mid=path(Math.min(.44,1.48/h)),pad=near?.236:.028*h+.05;
        colliders.push([Math.min(x,mid.x)-pad,Math.max(x,mid.x)+pad,Math.min(z,mid.z)-pad,Math.max(z,mid.z)+pad]);
      }
      if(near){
        for(let i=0;i<5;i++){
          const dx=x+cos(phase+i*1.25)*h*.114,dz=z+sin(phase+i*1.25)*h*.114;
          trunk.rod(path(.092),v(dx,ground(dx,dz)-.069,dz),h*.025,bark,needle);
        }
      }
      if(near)limb(path,f=>h*(.034*(1-f)+.019*Math.exp(-f*30)+.0045),bark,18,10);
      for(let i=0;i<steps;i++) {
        const f=i/steps,a=path(f),b=path(f+1/steps);
        const tint=color(bark,r(.84,1.07));
        if(!near)trunk.rod(a,b.clone().lerp(a,-.075),h*(.037-.029*f),tint);
      }
      const branches=near?8:5;
      for(let i=0;i<branches;i++) {
        const f=.29+.56*i/(branches-1),angle=phase+2.4*i;
        const a=path(f),d=h*(1.25-f)*r(.34,.55);
        const b=a.clone().add(v(d*cos(angle)*.64,h*r(.015,.093),d*sin(angle)*.55));
        const tip=b.clone().add(v(d*cos(angle)*.32,.106*h,d*sin(angle)*.41));
        let forkBase=b;
        if(near) {
          const branchAt=k=>a.clone().multiplyScalar((1-k)**2).addScaledVector(b,2*k*(1-k)).addScaledVector(tip,k*k)
            .add(v(.032*sin(k*9),-.04*sin(k*5),.025*sin(k*4)));
          limb(branchAt,k=>h*(.017-.009*f)*(1-.91*k),bark,8,6);
          forkBase=branchAt(.5);
          // Irregular secondary shoots along the older branches fill the
          // gaps that would otherwise turn a pine into a set of bare spokes.
          if(i<6){
            const save=seed;
            for(let shoot=0;shoot<(i%3===0?3:2);shoot++){
              const root=branchAt(.34+shoot*.19+r(-.05,.05)),side=shoot%2?-1:1;
              const endpoint=root.clone().add(v(d*.18*cos(angle+side*1.37),h*r(.037,.114),d*.21*sin(angle+side*1.37)));
              const elbow=root.clone().lerp(endpoint,.56).add(v(.052,-.053,.02));
              twig(root,elbow,h*.0046);twig(elbow,endpoint,h*.0035);
              for(let q=0;q<14;q++){
                const dx=r(-.221,.221),dz=r(-.244,.244),k=h*r(.074,.124);
                sprays.push([endpoint.x+dx,endpoint.y+r(-.094,.091),endpoint.z+dz,
                  k,k*r(.73,1.02),k,tilt(r(-.67,.64),r(0,TAU),r(-1.26,1.26)),
                  color(tint,r(.72,1.29))]);
              }
            }
            seed=save;
          }
        }else{
          trunk.rod(a,b,h*(.017-.009*f),bark);
          trunk.rod(b,tip,h*.009,bark,needle);
        }
        crown(tip,h*r(.119,.209),tint,angle,near);
        if(near&&i%2===0){
          const fork=b.clone().add(v(d*cos(angle+1.3)*.5,.081*h,d*sin(angle+1.3)*.51));
          trunk.rod(forkBase,fork,h*.007,bark,needle);
          crown(fork,h*.12,tint,angle+1.3,true);
        }
      }
      crown(path(1),h*.215,tint,phase,near);
    }
    // The two closest trees lean over the frame, not over the central view.
    for(const a of [[7.79,2.62,5.25,-.28],[-20.85,13.12,4.96,.02],[16,7.96,5.49,-.12],[-13.42,12.54,6.3,.12],[10.5,7,7.7,-.2],[-8.5,13,5.3,-.17],[8.6,16.8,5.4,.07],[-4.8,22.7,8.42,.03],[4.92,21.83,7.84,-.06],[1.8,29.75,7.15,.06]])tree(...a);
    for(let i=0;i<48;i++){
      const side=i%2?1:-1,x=i<32?r(12.6,33)*side:r(-24,24),z=i<32?r(2,25):r(25.5,38);
      if(x>=-6.1||z>15.8)tree(x,beachStrip(x,z)?z+6.4:z,r(3.44,8.3),r(-.15,.16),false);
    }
    // The dunes turn inland east of the last parasol. Keep the downwind
    // silhouettes low at the foreshore and graduate to the inland pines.
    const priorGrove=seed;
    seed=86943;
    tree(35.5,-1.5,3.1,-.17,false);
    tree(34.93,3.31,4.82,-.16,false);
    tree(36.32,6.42,4.28,.14,false);
    tree(32.46,8.6,3.96,-.11,false);
    // Taper the windward pines into broken stands. Keep the path and
    // panorama clear on the seaward side of the lantern gallery.
    for(const a of [[-30.5,7.15,4.6,.08],[-33.38,5.7,6.8,.13],[-35.9,8.54,5.8,.08],[-27.3,10.86,3.73,.12],
      [-45.4,5.8,4.12,.16],[-48.96,3.9,4.5,.17],[-46.45,13.38,4.92,.12],[-48.5,15.1,6.82,.09],
      [-35.7,16.9,6.5,.1],[-38.7,16.44,5.1,.12],[-23.4,14.7,5.1,.06],[-27.4,18.28,4.53,.11],
      [-2.98,29.7,7.4,.05],[-5.65,27.47,6.27,.03],[5.95,28.1,7.4,-.17],[4.78,30.3,6.81,-.01],
      [7.83,29.78,7.3,.04],[-8.8,26.64,6.5,.1],[-7.54,30.08,7.6,.1],[-.4,32.6,8.54,.11]])tree(...a,false);
    seed=priorGrove;
    // Scattered glossy understory shrubs under the tree canopies.
    for(let i=0;i<170;i++){
      const x=r(-26,26),z=r(0,26);
      if(Math.abs(x)<8.95&&z<20||beachStrip(x,z)||x< -6.9&&z<11.25)continue;
      const size=r(.34,1.38);
      for(let j=0;j<4;j++){
        const dx=x+r(-.77,.77),dz=z+r(-.78,.78),s=size*r(.67,1.17);
        const clump=[dx,ground(dx,dz)+s*.27,dz,s,s*r(.51,.79),s*r(.64,1.2),tilt(0,r(0,6),r(-.2,.2)),color(pick([0x6a793f,0x3d5737,0x677845,0x536237]),r(.6,1.06))];
        if(!(Math.abs(dx)<6.5&&dz>16.8||dx< -7.5&&dz<12.7||dx>10.3&&dz>10.8||Math.abs(dx-24)<3.28&&dz>6))brush.push(clump);
      }
    }
    const barkMat=reliefMaterial(`
      vec2 bark=vGroves.xz+vGroves.y*vec2(-.062,.089);
      vec2 axis=vec2(bark.x+.73*bark.y,vGroves.y-.12*bark.x+.11*bark.y);
      vec3 knots=texture2D(uGrove,axis*vec2(2.13,1.22)).rgb;
      vec2 grain=axis*vec2(4.9,1.21)+.041*knots.gr;
      vec3 plate=texture2D(uGrove,grain).rgb;
      vec3 dust=texture2D(uGrove,grain*vec2(2.36,3.9)+.043*plate.bb).rgb;
      float crack=smoothstep(.29,.54,plate.g+.11*dust.b);
      float rind=(.54+.46*crack)*(.36+.53*knots.r+.34*plate.g+.49*dust.b);
      rind*=.74+.49*texture2D(uGrove,vec2(vGroves.z-.23*vGroves.x,vGroves.y)*vec2(7.2,2.1)).b;
      float lime=smoothstep(.64,.79,.56*knots.r+.28*dust.b+.16*plate.r);
      diffuseColor.rgb=mix(diffuseColor.rgb*rind,vec3(.228,.228,.14),lime*.38);
    `);
    trunk.mesh(land,'Wind-shaped pine trunks',true,barkMat);
    // Lower evergreen thickets share the needle atlas, breaking up their edges.
    // Keep this detail pass independent of the meadow distribution.
    const beforeScrub=seed, thickets=[];
    // Evergreen hedges and the densely vegetated shoulders above the coves.
    // On the steepest slopes these extend all the way down to the tidal rock.
    for(const side of [-1,1])for(let i=0;i<1290;i++){
      const x=side*r(11.61,38),z=r(-9.1,5.3),y=ground(x,z);
      if(side<0||beachStrip(x,z)||y<.41||Math.abs(x)<16&&z>1.5)continue;
      const height=r(.55,1.73)*smooth(.1,2.3,y),width=height*r(1.19,1.85);
      const tint=mixColor(0x3c5741,0x7c8543,r(.05,.86)).multiplyScalar(r(.92,1.26));
      for(let j=0;j<2;j++){
        thickets.push([x,y+height*.22,z,width,height,width,tilt(r(-.29,.29),.85*side+j*1.61+r(-.27,.39),r(-.45,.45)),tint]);
      }
    }
    // Follow the local bank beyond the last outcrop. The narrowing strip of
    // rock on the headlands stays visible even from the lowest tide viewpoint.
    for(const side of [-1,1])for(let i=0;i<2070;i++){
      const x=side*r(15.2,43),z=r(-10.1,-4.45),y=ground(x,z);
      if(y<.38||side<0)continue;
      const h=r(.54,1.34)*smooth(.1,1.75,y),w=h*r(1.29,1.88);
      thickets.push([x,y+h*.18,z,w,h,w,tilt(r(-.36,.3),Math.atan2(-x,-z)+r(-.56,.56),r(-.51,.46)),
        mixColor(0x354b34,0x777f4a,r(.09,.93)).multiplyScalar(r(.87,1.24))]);
    }
    for(const bush of brush) {
      const [x,y,z,a,b,d,rot,c]=bush;
      for(let j=0;j<16;j++){
        const angle=j*2.4,ds=r(.16,1);
        thickets.push([x+cos(angle)*ds*a,y+b*(.76-.81*ds*ds),z+sin(angle)*ds*d,
          a*r(.84,1.17),a*r(.78,1.13),a,tilt(r(-.65,.65),r(-3.14,3.14),r(-.91,.91)),
          c.clone().lerp(color(0x96a467),.23*(1-ds)).multiplyScalar(1.27)]);
      }
    }
    // Stagger small evergreen stands along the curved edge of the sand.
    // No root or overhanging spray enters the aisle or a mat's exit point.
    seed=926131;
    for(let i=0;i<138;i++){
      const x=r(31.58,37.6),z=r(-4.5,10.55),y=ground(x,z);
      if(y<.21||x<32.1+.46*cos(1.66*z)&&z<5.5)continue;
      const extent=r(.63,1.41)*(.58+.42*smooth(31.3,34.5,x));
      const hue=mixColor(0x334f40,0x97a05b,r(.04,.87));
      for(let j=0;j<11;j++){
        const angle=j*2.4,ds=Math.sqrt(rnd()),u=x+cos(angle)*ds*extent,v=z+.78*sin(angle)*ds*extent;
        const h=extent*r(.66,1.06),w=h*r(.93,1.67);
        if(u-.6*w<31.1&&v<6.5)continue;
        const b=ground(u,v);
        thickets.push([u,b+.29*h,v,w,h,w,tilt(r(-.44,.44),angle,r(-.64,.64)),
          hue.clone().multiplyScalar((.68+.49*smooth(.71,3,b))*r(.87,1.2))]);
      }
    }
    // Clusters of rosemary and sea buckthorn trace the contour instead of
    // dotting the bluff with evenly spaced, identical tussocks.
    seed=29105;
    for(let i=0;i<289;i++){
      const forest=i<50,behind=i%3===0;
      const cx=forest?r(-7.6,7.6):r(-54.8,-21.6);
      const cz=forest?behind?r(27.8,32):r(20.8,29.5):behind?r(5,26):r(-14,5.2);
      const radius=r(.64,2.54),H=forest?r(.68,1.66):r(.33,.97);
      const tint=mixColor(forest?0x335541:0x37653e,forest?0x799642:0xa89d52,r(.02,.86));
      for(let j=0;j<13;j++){
        const a=j*2.4+.14,b=radius*Math.sqrt(rnd()),x=cx+b*cos(a),z=cz+b*.63*sin(a);
        if(forest){
          if(Math.abs(x)<3.9&&z<28.12||Math.abs(x)>5.52&&z<21.1)continue;
        }else{
          const p=3.1+1.25*sin((x+8)*.32),trail=p+(-3-p)*smooth(23,37,-x);
          if(Math.abs(x+32)<3.93&&z>7.98&&z<21.75)continue;
          if(Math.abs(z-trail)<1.94||Math.hypot(x+41,z+3)<4.68||x> -30.5&&z> -2.9&&z<11.8)continue;
        }
        const y=ground(x,z);
        if(y<1.47)continue;
        const h=H*(1-.42*b/radius)*r(.78,1.27),w=h*r(1.33,2.28);
        thickets.push([x,y+.25*h,z,w,h,w,tilt(r(-.65,.63),a,r(-.61,.42)),tint.clone().multiplyScalar(r(.68,1.26))]);
      }
    }
    seed=beforeScrub;
    const shrub=foliageMotion(new T.MeshLambertMaterial({map:leafMap,alphaTest:.42,side:T.DoubleSide}),false);
    batchInstances('Olive thickets',new T.PlaneGeometry(1,1),shrub,thickets,false);
    const frond=foliageMotion(new T.MeshLambertMaterial({map:pineSpray(),alphaTest:.26,side:T.DoubleSide}),false);
    batchInstances('Black pine needles',new T.PlaneGeometry(1,1),frond,sprays,true);
    seed=3094279301;
  }

  // A patch has flexible tapered ribbon blades with different resting angles.
  // Their shared root is also the pivot for wind and the player's footfall.
  function meadow(){
    const blades=new Batch(),blooms=new Batch(),tufts=[],flowers=[];
    for(let i=0;i<13;i++) {
      const angle=i*2.4,root=r(.015,.176),h=r(.32,.87)-root*1.14;
      const dir=angle+r(-.92,.92),side=dir+r(-1.35,1.35),width=r(.006,.015);
      const lean=r(.062,.34)+root*.68,baseTint=r(.63,1.19);
      const segment=(f,d)=>{
        const a=lean*f*f+.03*f,b=width*d*(1-f*.68);
        const x=root*cos(angle)+cos(dir)*a+b*sin(side),z=root*sin(angle)+sin(dir)*a-b*cos(side);
        const c=mixColor(0x393f33,0xfefde4,Math.pow(f,.93)).multiplyScalar(baseTint);
        return blades.vertex(x,h*f,z,c,.3*cos(side),1,.3*sin(side));
      };
      const i0=segment(0,-1),i1=segment(0,1),i2=segment(.43,-1),i3=segment(.43,1),i4=segment(.76,-.76),i5=segment(.76,.76),i6=segment(1,0);
      blades.idx.push(i0,i1,i2,i2,i1,i3,i2,i3,i4,i4,i3,i5,i4,i5,i6);
    }
    const stem=color(0x738245);
    blooms.rod(v(),v(.053,.63,.027),.006,stem);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      blooms.triangle(v(.053,.63,.027),v(.053+.046*cos(a-.41),.651,.027+.046*sin(a-.41)),v(.053+.047*cos(a+.41),.646,.027+.047*sin(a+.41)),0xfffdeb);
    }
    blooms.part(pebble,0xffb833,.053,.643,.027,.015,.013,.016);
    function tuft(x,z,h,flowersProb){
      if(x>11.05&&z>11.46||Math.abs(x-24)<2.12&&z>6||Math.abs(x+32)<3.46&&z>8.45&&z<21.55)return;
      if(beachStrip(x,z)||x>7.6&&z>-.95&&z<.72||x< -7.16&&z<11.3) return;
      if(Math.abs(x)<4.55&&z>19.8&&z<28.4||Math.abs(x)<6.76&&z>17.7&&z<20.9||Math.abs(Math.abs(x)-6.31)<.56&&z>4&&z<19.3)return;
      const y=ground(x,z)-.034,a=r(0,TAU),stretch=r(.71,1.39);
      const dry=.19+.15*sin(x*1.14+z*.66)+r(-.12,.13)+.18*smooth(2,-2,z);
      const tint=mixColor(pick([0x778c46,0x466948,0x718349,0x456a4b,0x7a925a]),0xc4ac62,clamp(dry)).multiplyScalar(r(.75,1.23));
      tufts.push([x,y,z,h*stretch,h,h*stretch,tilt(0,a,0),tint]);
      if(rnd()<flowersProb){
        const pale=pick([0xfff3ca,0xffefed,0xffbd58,0xfedcd1]);
        flowers.push([x,y,z,h,h*r(.84,1.36),h,tilt(r(-.23,.23),a,r(-.21,.21)),color(pale,1.28)]);
      }
    }
    for(let i=0;i<2100;i++){
      let x=r(-21,21),z=r(0,24);
      if(z<18.6&&Math.abs(x)<6.15)continue;
      if(z+sin(x)<1.1)continue;
      tuft(x,z,r(.51,1.15),.042);
    }
    for(const [x,z,rx,rz,scale,count] of [[-4.15,4.86,1.99,1.42,1.48,194],[3.97,5.53,2.66,1.04,1.34,189],[-5.47,2.04,1.41,1.59,1.21,101],[7.15,1.75,1.03,2.33,.94,118],[-7.47,-1.63,1.62,.83,.76,73],[10.06,-2,1.83,.93,.77,68],[-7,11.1,1.21,3.47,1.38,156],[7.33,11.1,1.4,4.05,1.26,148],[-.56,19.25,4.26,.87,1.17,110]]){
      for(let i=0;i<count;i++){
        const a=r(0,TAU),rad=Math.sqrt(rnd()),px=x+cos(a)*rx*rad,pz=z+sin(a)*rz*rad;
        if(px>1&&px<6&&pz<4.12)continue;
        if(px>-2.42&&px<1.18&&pz>3.5&&pz<6.7)continue;
        tuft(px,pz,scale*r(.48,1.23)*(1-.39*rad*rad),.156);
      }
    }
    const meadowSeed=seed;
    seed=474199;
    for(let i=0;i<237;i++){
      const z=r(-4.09,7.3),x=r(31.94,33.62)+.26*sin(1.34*z);
      tuft(x,z,r(.32,.84),.08);
    }
    seed=meadowSeed;
    const grassMat=foliageMotion(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),true);
    const grassGeo=blades.geometry();
    // Single-segment blades in the distance, curved ribbon blades near the house.
    const near=[],far=[];
    for(const t of tufts) (Math.abs(t[0])<10&&t[2]<8?near:far).push(t);
    batchInstances('Dune grasses',grassGeo,grassMat,near);
    const simple=new Batch();
    for(let k=0;k<13;k++){
      const theta=k*2.4,dx=cos(theta),dz=sin(theta),h=r(.27,.68);
      const root=color(0x444637),tip=color(0xffffbe);
      const q=simple.vertex(.12*dx-.026*dz,0,.12*dz+.026*dx,root);
      simple.vertex(.12*dx+.026*dz,0,.12*dz-.026*dx,root);
      simple.vertex(.28*dx,h,.28*dz,tip);simple.idx.push(q,q+1,q+2);
    }
    const distant=batchInstances('Meadow',simple.geometry(),grassMat,far);
    batchInstances('Seaside asters',blooms.geometry(),grassMat,flowers);
    // Sea oats and low leaf rosettes break the uniform upper edge of the dune.
    const panicle=new Batch(),stems=[],lowLeaves=[];
    const stemCol=color(0xbdb678);
    for(let i=0;i<2;i++){
      const s=i*2-1;
      const q=panicle.vertex(s*.0019,0,-.0013,stemCol);
      panicle.vertex(-s*.0019,0,.0013,stemCol);
      panicle.vertex(s*.036,.52,.021,stemCol);
      panicle.vertex(s*.04,.52,.021,stemCol);
      panicle.vertex(s*.102,.928,.069,stemCol);panicle.idx.push(q,q+1,q+2,q+1,q+3,q+2,q+2,q+3,q+4);
      for(let j=0;j<6;j++){
        const y=.735+.033*j,side=j%2?1:-1,x=s*(.069+j*.005);
        const h=color(0xffedd1,.62+rnd()*.4);
        const off=panicle.vertex(x,y,.036+j*.006,h);
        panicle.vertex(x+side*.024,y+.037,.046+j*.006,h);
        panicle.vertex(x+side*.007,y+.028,.027+j*.006,h);
        panicle.idx.push(off,off+1,off+2);
      }
    }
    for(const [x,y,z,w,h] of near){
      if(rnd()<.16)stems.push([x,y,z,w,h*r(.75,1.13),w,tilt(r(-.3,.3),r(-3.15,3.15),r(-.25,.25)),color(pick([0xedd8b0,0xd8c58e,0xd3b980]))]);
      if(rnd()<.78){
        const a=r(.13,.32),tint=color(pick([0x75925d,0x647a47,0x4d774e,0xa3a75b]),r(.89,1.23));
        for(let j=0;j<3;j++)lowLeaves.push([x,y+.063,z,a*r(1.26,2.06),a,a,tilt(-.77,j*2.09+r(-.25,.25),r(-.46,.46)),tint]);
      }
    }
    batchInstances('Sea oat seeds',panicle.geometry(),grassMat,stems);
    const scrubMat=foliageMotion(new T.MeshLambertMaterial({map:leafMap,alphaTest:.33,side:T.DoubleSide}),false);
    batchInstances('Ground rosettes',new T.PlaneGeometry(1,1),scrubMat,lowLeaves);
    seed=3034017930;
    return distant;
  }

  function makeCat(){
    // A porch shorthair with a flexible spine, articulated paws and a ringed, curling tail. Coordinates are in metres, muzzle points along local +Z.
    const cat=group('Mikan'),back=new Batch(),skull=new Batch(),irises=new Batch(),lids=new Batch(),tail=new Batch(),paws=new Batch();
    cat.position.set(-1.24,2.105,6.99);cat.rotation.y=1.28;
    const cream=color(0xfff2de),amber=color(0xd17b38),honey=color(0xf3bc78),russet=color(0x753a24);
    const fur=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    // A directional, high frequency coat with no faceted hair cards or independent speckles.
    fur.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 vCoat;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCoat=position;');
      shader.fragmentShader=`
        varying vec3 vCoat;
        float fiber(vec2 uv) {
          vec3 k=fract(uv.xyx*vec3(.1031,.1073,.1099));
          k+=dot(k,k.yzx+33.33);
          return fract((k.x+k.y)*k.z);
        }
        float tuft(vec2 uv) {
          vec2 p=floor(uv),a=fract(uv);
          a=a*a*(3.-2.*a);
          return mix(mix(fiber(p),fiber(p+vec2(1,0)),a.x),
                     mix(fiber(p+vec2(0,1)),fiber(p+vec2(1)),a.x),a.y)-.5;
        }
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 q=vCoat;
        vec2 f=vec2(q.x*.52+q.y*.82+.017*sin(25.*q.z+q.y*8.),q.z+.25*q.x-.42*q.y);
        f+=.0008*sin(vec2(413.,97.)*f.yx)+.00057*sin(vec2(171.,326.)*f);
        f.x+=.003*tuft(114.*f)+.002*sin(f.y*53.+f.x*57.);
        float a=tuft(f*vec2(1720.,272.)),b=tuft(f*vec2(762.,109.));
        float clump=tuft(f*vec2(218.,76.));
        diffuseColor.rgb*=1.+.71*a/(1.+1300.*fwidth(f.x))+.35*b/(1.+630.*fwidth(f.x))+.14*clump;
      `);
    };
    const pad=new T.Mesh(new T.PlaneGeometry(.66,1.07),new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{contact:{value:1}},
      vertexShader:`varying vec2 xy;void main(){xy=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 xy;uniform float contact;
        float shade(vec2 center,vec2 spread){vec2 q=(xy-center)/spread;return exp(-dot(q,q));}
        void main(){
          float base=shade(vec2(0.,-.03),vec2(.154,.233));
          float paws=shade(vec2(-.066,.218),vec2(.061,.102))+shade(vec2(.066,.189),vec2(.061,.102));
          gl_FragColor=vec4(.049,.028,.014,min(.91,(.51+.38*contact)*base+.58*contact*paws));
        }`
    }));
    pad.rotation.x=-Math.PI/2;pad.raycast=()=>{};cat.add(pad);
    const capsule=new T.SphereGeometry(1,20,12);
    function mantle(b,cols,rows,point){
      const base=b.pos.length/3;
      for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
        const q=point(j/cols,i/rows);
        const k=b.vertex(q[0],q[1],q[2],q[3]);
        if(i&&j)b.idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
      }
      // Area-weighted normals only on this surface, preserving the fine facial details.
      const u=v(),w=v(),a=v(),surface=new Float32Array((b.pos.length/3-base)*3);
      const count=b.idx.length;
      for(let i=count-cols*rows*6;i<count;i+=3){
        const [i0,i1,i2]=[b.idx[i],b.idx[i+1],b.idx[i+2]];
        a.fromArray(b.pos,3*i0);
        u.fromArray(b.pos,3*i1).sub(a).cross(w.fromArray(b.pos,3*i2).sub(a));
        for(const k of [i0,i1,i2]){const h=3*(k-base);surface[h]+=u.x;surface[h+1]+=u.y;surface[h+2]+=u.z}
      }
      for(let i=0;i<=rows;i++){
        const j=i*(cols+1);
        u.fromArray(surface,3*j).add(w.fromArray(surface,3*(j+cols)));
        u.toArray(surface,3*j);u.toArray(surface,3*(j+cols));
      }
      for(let j=0;j<surface.length;j+=3)u.fromArray(surface,j).normalize().toArray(b.nor,base*3+j);
    }
    // Taper at the waist and shoulder; follow the rib cage with broken tabby bands.
    mantle(back,38,58,(u,f)=>{
      const a=u*TAU,rad=Math.pow(Math.max(0,sin(f*Math.PI)),.49),s=sin(a),h=cos(a);
      const hip=Math.exp(-((f-.25)**2)*22),neck=Math.exp(-((f-.83)**2)*52);
      const x=s*(.101+.035*hip+.041*neck)*rad+.023*sin(4.65*f)-.009;
      const y=.097+.013*hip+.025*neck+(.116+.013*hip)*rad*h;
      const z=f*.496-.311;
      const bands=sin(f*44+1.46*sin(4*h+f*6)+.59*cos(9*a+f*4)+.24*sin(83*f+4*h));
      const patch=smooth(-.71,.12,h)*(.51+.49*smooth(.16,.84,Math.abs(s)));
      const gold=honey.clone().lerp(amber,smooth(-.6,.75,h)).lerp(russet,.79*patch*smooth(.37,.96,bands));
      return [x,Math.max(.003,y),z,gold.lerp(cream,smooth(.04,-.72,h)).multiplyScalar(.45+.55*smooth(0,.145,y))];
    });
    for(const s of [-1,1]){
      back.part(capsule,cream,s*.045,.089,.119,.041,.069,.055,tilt(.25,0,0));
      const l=s>0?.203:.239;
      // The shoulder and long ivory forearm meet under the ruff.
      paws.part(capsule,cream,s*.057,.071,.128,.044,.055,.072,tilt(.61,s*.043,0));
      paws.part(capsule,cream,s*.064,.036,l-.044,.04,.034,.088,tilt(-.047,s*.096,0));
      paws.part(capsule,cream,s*.066,.034,l+.028,.041,.032,.041);
      for(let j=-1;j<=1;j++)paws.part(ball,cream,s*.067+j*.016,.028,l+.053,.015,.021,.019);
    }
    back.part(capsule,cream,0,.132,.124,.084,.097,.074,tilt(.31,0,0));
    // Rounded cheekbones, small chin and a cream blaze, narrow at the brow.
    mantle(skull,68,40,(u,f)=>{
      const a=u*TAU,b=(f-.5)*Math.PI,h=sin(b),s=sin(a)*cos(b),d=cos(a)*cos(b);
      const cheek=Math.exp(-((h+.26)**2)*6);
      const x=.101*s*(.96+.104*cheek),y=.085*h,z=d*.081-.002*h;
      const ax=Math.abs(x);
      const tab=cos(202*ax-1.26*h+.21*sin(110*ax+12*h));
      let c=honey.clone().lerp(amber,smooth(.02,.58,h));
      c.lerp(russet,.88*smooth(.21,.92,tab)*smooth(.146,.51,h));
      const bars=cos(225*y+14*ax+4.7*d);
      c.lerp(russet,.55*smooth(.42,.99,bars)*smooth(.053,.088,ax));
      const chin=smooth(.008,-.016,y-Math.exp(-ax*59)*.041+.014);
      const blaze=(1-smooth(.001,.014,ax-.009+.16*y))*smooth(.084,.024,y);
      const eye=Math.exp(-(((ax-.039)/.026)**2+((y-.008)/.019)**2));
      c.lerp(cream,Math.max(smooth(-.55,-.82,h),Math.max(chin,blaze)*smooth(.02,.61,d)));
      c.lerp(cream,.63*eye).multiplyScalar(.81+.19*smooth(-.93,.46,h));
      return [x,y,z,c];
    });
    const earMeshes=[];
    for(const s of [-1,1]){
      const ear=new Batch();
      mantle(ear,28,16,(u,f)=>{
        const a=TAU*u,width=.035*(1-f)*Math.pow(1-f,.01)+.0025;
        const x=sin(a)*width*1.26,y=.094*f+.009*Math.abs(sin(a))*(1-f);
        const forward=cos(a),pit=smooth(.37,.89,forward)*smooth(.1,.39,f)*(1-smooth(.73,.99,f));
        const z=.021*(1-f)*forward-.012*f+.01*sin(f*Math.PI)-pit*.009;
        const c=amber.clone().lerp(color(0xffdfba),smooth(.08,.62,forward)).lerp(color(0xd4867c),pit*.97);
        return [x,y,z,c];
      });
      const earObj=ear.mesh(cat,'Furred ear',false,fur);
      earObj.position.set(s*.058,.042,.004);earObj.rotation.set(-.01,s*.24,-s*.295);
      earMeshes.push(earObj);
      // Each ivory pad contributes half the muzzle. The short dark philtrum
      // meets both corners of the mouth; whiskers grow out in a gentle arc.
      skull.part(capsule,cream,s*.017,-.025,.073,.027,.021,.021);
      for(let i=0;i<4;i++){
        const a=v(s*(.02+.003*i),-.022-.003*i,.093-i*.001);
        const middle=v(s*.071,-.015-.005*i,.11);
        const end=v(s*(.118+.005*i),-.018-.012*i,.093);
        skull.rod(a,middle,.00057,cream,needle);skull.rod(middle,end,.00038,cream,needle);
        skull.part(pebble,0xbc9c7e,a.x,a.y,a.z,.001,.00076,.0008);
      }
      skull.rod(v(0,-.033,.092),v(s*.008,-.037,.092),.00135,0x4a3024);
      skull.rod(v(s*.008,-.037,.092),v(s*.016,-.035,.092),.0011,0x503627);
      // Recessed almond eyes have a warm dark rim and deep green irises.
      const facing=tilt(0,s*.37,s*.17);
      irises.part(capsule,0x38281f,s*.041,.003,.073,.0204,.0175,.0075,facing);
      irises.part(capsule,0x6b8956,s*.0418,.002,.0743,.0183,.0157,.0072,facing);
      irises.part(capsule,0xc3c170,s*.0423,-.002,.0751,.0168,.0116,.0071,facing);
      irises.part(capsule,0x17201a,s*.0412,.0024,.0779,.0119,.0151,.0068,facing);
      irises.part(ball,0xffffff,s*.041-.0051,.009,.084,.0037,.0035,.0027);
      irises.part(ball,0xdbefd5,s*.041+.0035,-.004,.0841,.0014,.0015,.0013);
      for(let i=0;i<3;i++){
        const x=.027+.012*i;
        skull.rod(v(s*x,.024+.002*i,.075-.004*i),v(s*(x+.009),.04+.005*i,.091-.002*i),.00073,cream,needle);
      }
      const lidPt=q=>v(s*(.022+.035*q),.003+.004*q-.0039*sin(q*Math.PI),.0798-.015*q+.0014*sin(q*Math.PI));
      for(let i=0;i<8;i++)lids.rod(lidPt(i/8),lidPt((i+1)/8),.00165,0x4a3024);
    }
    skull.part(capsule,cream,0,-.045,.065,.028,.014,.017);
    skull.part(capsule,0xc16966,0,-.017,.093,.011,.006,.005);
    skull.part(ball,0xffb6a8,-.002,-.015,.097,.0021,.0012,.0014);
    for(const s of [-1,1])skull.part(ball,0x7b423c,s*.006,-.017,.097,.002,.001,.0011);
    skull.rod(v(0,-.021,.094),v(0,-.034,.092),.0014,0x593627);
    const chest=back.mesh(cat,'Breathing coat',true,fur),face=skull.mesh(cat,'Mikan face',true,fur);
    const forepaws=paws.mesh(cat,'Front paws',true,fur);
    for(const obj of earMeshes)face.add(obj);
    const gaze=irises.mesh(face,'Green eyes'),closed=lids.mesh(face,'Sleeping eyes');
    face.scale.set(1.04,1.055,1.03);
    gaze.position.y=.003;
    // Each leg consists of a muscular upper section, thin lower section and padded foot.
    // Interpolating the foot path through stance and swing keeps the paw near ground
    // while the two-bone solver folds the elbow or stifle in the appropriate direction.
    const legs=[],round=new T.SphereGeometry(1,12,10),up=v(0,1,0),vec=v(),knee=v(),foot=v(),joint=v();
    for(const front of [true,false])for(const sign of [-1,1]){
      const limb=group('Shoulder and paw',cat),haunch=new Batch(),shin=new Batch(),pads=new Batch();
      haunch.part(round,front?honey:amber,0,.47,0,front?.037:.052,.69,front?.036:.056);
      shin.part(round,cream,0,.43,0,.023,.67,.024);
      pads.part(round,cream,0,0,.007,.029,.022,.039);
      for(let i=-1;i<=1;i++)pads.part(ball,cream,i*.013,-.004,.035,.011,.015,.019);
      legs.push({front,sign,limb,top:haunch.mesh(limb,'Haunch',true,fur),lower:shin.mesh(limb,'Sock',true,fur),
       pad:pads.mesh(limb,'Paw',true,fur)});
    }
    function segment(o,a,b){
      vec.subVectors(b,a);o.position.copy(a);o.scale.y=Math.max(.001,vec.length());
      o.quaternion.setFromUnitVectors(up,vec.normalize());
    }
    const count=28,segments=9;
    for(let i=0;i<=count;i++)for(let j=0;j<=segments;j++){
      const f=i/count;
      const c=amber.clone().lerp(russet,.72*smooth(.04,.97,sin(37*f))).lerp(cream,smooth(.84,.95,f));
      const k=tail.vertex(0,0,0,c);
      if(i&&j)tail.idx.push(k-segments-2,k-segments-1,k,k-segments-2,k,k-1);
    }
    const plume=tail.mesh(cat,'Tail',true,fur),tailGeo=plume.geometry;
    tailGeo.boundingSphere=new T.Sphere(v(),.90);
    const ring=tailGeo.attributes.position,knots=Array.from({length:count+1},()=>v()),normal=v(),side=v(),delta=v();
    const curled=new T.CatmullRomCurve3([v(0,.074,-.248),v(-.077,.064,-.293),v(-.153,.039,-.194),v(-.151,.027,-.041),v(-.132,.026,.048),v(-.148,.025,.104)]);
    const base=knots.map((_,i)=>curled.getPointAt(i/count));
    function tailPose(t,h,b,leap){
      for(let i=0;i<=count;i++){
        const f=i/count,ang=f*3;
        knots[i].set(.06*f*sin(4*t-ang),h+.089+.43*f-.05*f*f-.064*f*leap+.026*f*sin(6*t-ang),-.243-.18*sin(ang)+.08*leap*f);
        knots[i].lerp(base[i],1-b);
        knots[i].z+=.02*f*f*sin(3.07*t);
      }
      side.set(1,0,0);
      for(let i=0;i<=count;i++){
        delta.subVectors(knots[Math.min(count,i+1)],knots[Math.max(i-1,0)]).normalize();
        normal.crossVectors(delta,side).normalize();side.crossVectors(normal,delta).normalize();
        const r=i===count?.002:i===count-1?.018:.026-i*.00012;
        for(let j=0;j<=segments;j++){
          const a=TAU*j/segments;
          vec.copy(knots[i]).addScaledVector(side,cos(a)*r).addScaledVector(normal,sin(a)*r);
          ring.setXYZ(i*(segments+1)+j,vec.x,vec.y,vec.z);
        }
      }
      ring.needsUpdate=true;tailGeo.computeVertexNormals();
    }
    // The centre aisle and strip along the house are clear of tea, cushions and pots.
    const stops=[[-1.24,6.99],[-1.12,10.22],[3.93,10.26],[-3.92,10.31]];
    let from=0,to=1,rest=10.3,elapsed=0,duration=1,dist=0,leapAt=0,run=false,stand=0;
    let look=-.65,raise=0,interest=0,pace=0,nonce=677;
    const random=()=>((nonce=(Math.imul(nonce,1664525)+1013904223)>>>0)/4294967296);
    cat.userData.focus=face;register(cat,'cat');
    return (t,env,state,dt)=>{
      const dx=feet.value.x-cat.position.x,dz=feet.value.z-cat.position.z,d=Math.hypot(dx,dz);
      const pet=state.cat>=0?smooth(0,.35,state.cat)*(1-smooth(2.65,3.9,state.cat)):0;
      if(!run){
        rest-=dt;
        if(rest<=0&&!pet){
          to=from===1?[0,2,3][Math.floor(random()*3)]:1;
          const a=stops[from],b=stops[to];
          dist=Math.hypot(b[0]-a[0],b[1]-a[1]);duration=dist/(1.24+.62*random())+.92;
          leapAt=duration*(.41+.24*random());elapsed=0;run=true;
        }
      }
      let leap=0,speed=0,lean=0,bearing;
      if(run){
        const a=stops[from],b=stops[to],frame=Math.min(duration,elapsed+dt);elapsed=frame;
        const u=clamp((frame-.42)/(duration-.84)),ease=u*u*(3-2*u);
        cat.position.x=a[0]+(b[0]-a[0])*ease;cat.position.z=a[1]+(b[1]-a[1])*ease;
        bearing=Math.atan2(b[0]-a[0],b[1]-a[1]);
        speed=6*u*(1-u)*dist/(duration-.84);
        const p=clamp(.5+(frame-leapAt)/.53);
        leap=4*p*(1-p);lean=(2*p-1)*leap;
        if(frame>=duration){from=to;run=false;rest=5+random()*13}
      }else bearing=from===0?1.28:from===3?2.13:-2.4;
      if(!run&&pet>.05)bearing=Math.atan2(dx,dz);
      cat.rotation.y+=Math.atan2(sin(bearing-cat.rotation.y),cos(bearing-cat.rotation.y))*(1-Math.exp(-dt*6.9));
      cat.position.y=2.105+.347*leap;
      cat.userData.state=leap>.01?'jump':run?'run':'rest';
      pad.position.y=-.347*leap-.002;pad.scale.setScalar(1-.18*leap);
      pad.material.uniforms.contact.value=1-stand;
      stand+=((run?1:0)-stand)*(1-Math.exp(-dt*8.4));
      const gazeTo=Math.atan2(dx,dz)-cat.rotation.y;
      const target=Math.max(-1.03,Math.min(1.03,Math.atan2(sin(gazeTo),cos(gazeTo))));
      const alert=Math.max(.3+.47*(1-env.night),1-smooth(.6,2.17,d),stand,pet);
      interest+=(alert-interest)*(1-Math.exp(-dt*6.1));
      const watch=Math.max(pet,1-smooth(1.4,3.2,d))*(1-stand);
      const yawTo=target*watch+(.14*sin(t*1.16)-.19*cos(t*.41))*(1-watch);
      const tiltTo=Math.min(.274,Math.atan2(Math.max(0,feet.value.y-cat.position.y-.21),d))*(.22+.78*watch);
      look+=(yawTo-look)*(1-Math.exp(-dt*7));raise+=(tiltTo-raise)*(1-Math.exp(-dt*5.5));
      pace+=speed*TAU/.73;
      const moving=smooth(.02,.87,speed);
      const breath=.004*sin(t*1.9+.21*sin(.33*t));
      const h=stand*(.119+.012*moving*sin(pace*2))+.011*leap;
      const hunch=.26*lean+.036*moving*sin(pace);
      chest.position.y=h;chest.rotation.x=hunch;
      chest.scale.set(1-.107*stand,1+breath*3,1+.04*leap);
      forepaws.position.y=-.009;forepaws.visible=stand<.38;forepaws.scale.z=1-.39*stand;
      for(const {front,sign,limb,top,lower,pad} of legs){
        limb.visible=stand>.06;
        if(!limb.visible)continue;
        const f=front?1:-1,z=front?.117:-.177;
        const phase=pace+(front?0:Math.PI*.67)+(sign<0?Math.PI:0);
        const lift=Math.max(0,sin(phase))*moving;
        const step=.127*moving*cos(phase)*(1-leap)+f*.073*leap;
        joint.set(.061*sign,.09+h-(z*hunch),z);
        foot.set(.066*sign,.017+.071*lift+.061*leap,z+step);
        knee.copy(joint).lerp(foot,.49);
        knee.z-=f*Math.sqrt(Math.max(.0001,.122**2-.25*foot.distanceToSquared(joint)));
        segment(top,joint,knee);segment(lower,knee,foot);pad.position.copy(foot);pad.rotation.x=.43*lift;
      }
      const blink=1-smooth(.013,.087,Math.abs(sin(.73*t+.17*sin(1.35*t))));
      const aperture=interest*(1-blink)*(1-.53*pet*smooth(.1,.9,sin(4.1*t)));
      gaze.visible=aperture>.28;closed.visible=!gaze.visible;
      gaze.scale.y=.34+.77*aperture;
      face.position.set(-.009+.013*watch*sin(2.1*t),h+.174+.055*interest+breath-.15*hunch,.173+.015*stand+.014*pet);
      face.rotation.set(-raise+.09*hunch+.055*sin(.9*t),look+.048*sin(2.1*t),-.048+.105*pet*sin(3.54*t)+.057*sin(.89*t),'YXZ');
      for(let i=0;i<2;i++)earMeshes[i].rotation.x=-.03-.26*Math.pow(Math.max(0,sin(1.65*t+i*3)),39)-.075*pet;
      tailPose(t,h,stand,leap);
    };
  }

  function sailing(){
    const craft=new Batch();
    function hull(u,f,s){
      const sheer=.394+.127*u*u+.023*u;
      return v(1.91*u+.21*f,.012+f*sheer-.13,(.33+f*.25)*s*(1-Math.pow(Math.abs(u),u>0?1.5:3.5)));
    }
    for(const s of [-1,1]){
      for(let i=0;i<22;i++){
        const u=i/11-1,w=(i+1)/11-1;
        const strake=(a,b,c)=>{
          craft.triangle(hull(u,a,s),hull(w,a,s),hull(w,b,s),c);
          craft.triangle(hull(u,a,s),hull(w,b,s),hull(u,b,s),c);
        };
        strake(0,.43,0x243237);strake(.43,.86,0xd9d8ca);
        strake(.86,.952,0x395362);strake(.952,1,0x997450);
        craft.triangle(hull(u,1,s),hull(w,1,s),v(.21,.278,0),0x9c836f);
      }
      for(let i=-3;i<4;i++){
        const a=hull(i*.23,1,s),q=a.clone();q.y+=.192;
        craft.rod(a,q,.01,0x655a4c);
        if(i<3){const b=hull((i+1)*.23,1,s);b.y+=.192;craft.rod(q,b,.007,0x4b443c)}
      }
      craft.rod(v(.11,5.44,0),v(s<0?-1.73:2.1,.46,0),.011,0x574f46);
      craft.rod(v(.11,4.47,0),v(-.19,.38,.48*s),.009,0x55524f);
    }
    craft.part(box,0xdad8c8,-.29,.462,0,1.15,.31,.63);
    for(let i=-1;i<=1;i++)craft.part(box,0x263846,-.31+i*.314,.499,0,.228,.138,.65);
    craft.part(box,0xded5c4,-.29,.624,0,1.29,.034,.74);
    craft.rod(v(.11,.28,0),v(.11,5.57,0),.029,0x846d57);
    craft.rod(v(-1.68,.89,0),v(.11,.87,0),.024,0x60564b);
    craft.triangle(v(.1,5.52,0),v(.1,5.34,0),v(-.43,5.39,.07),0x98443a);
    function sail(start,end,y0,y1,c) {
      const edge=(f,s)=>v(.11+(start-.11)*(1-f)+(end-start)*(1-f)*s,y0+(y1-y0)*f,(1-f)*sin(s*Math.PI)*.49);
      for(let i=0;i<13;i++) {
        const f=i/13,g=(i+1)/13;
        craft.triangle(edge(0,f),edge(0,g),edge(1,0),color(c,(.95+.24*sin(f*6))*(i===0||i===12?.72:1)));
        for(let j=1;j<7;j++){
          const h=j/7;
          craft.rod(edge(h,f),edge(h,g),.008,0xbaac97);
        }
      }
    }
    sail(-1.66,.034,.92,5.25,0xf4efe6);sail(.305,1.88,.62,4.57,0xe8e5d8);
    const boat=craft.mesh(land,'Passing daysailer');
    return t=>{
      const x=9.5+sin(t*.012)*29,z=-39+4*cos(t*.015);
      boat.position.set(x,waterHeight(x,z,t),z);
      boat.rotation.set(sin(.84*t)*.036,.26+sin(.012*t)*.34,Math.atan((waterHeight(x+1,z,t)-waterHeight(x-1,z,t))*.5));
    };
  }
  // Interpolate the same two triangles used to draw each beach cell. The
  // continuous coast function can miss the rendered sand by a toe's width.
  const surfaceGeo=ocean.beach?.geometry;
  function sandHeight(x,z){
    if(!surfaceGeo?.parameters)return ground(x,z);
    const {widthSegments:cols,heightSegments:rows}=surfaceGeo.parameters,points=surfaceGeo.attributes.position;
    const width=cols+1;
    let i=0,h=cols,j=0,k=rows;
    while(h-i>1){const mid=(i+h)>>1;if(points.getX(mid)>x)h=mid;else i=mid}
    while(k-j>1){const mid=(j+k)>>1;if(points.getZ(width*mid)>z)k=mid;else j=mid}
    const a=i+j*width,b=a+1,c=a+width,d=c+1;
    const u=(x-points.getX(a))/(points.getX(b)-points.getX(a)),w=(z-points.getZ(a))/(points.getZ(c)-points.getZ(a));
    return u+w<1?points.getY(a)*(1-u-w)+u*points.getY(b)+w*points.getY(c):
      points.getY(d)*(u+w-1)+points.getY(b)*(1-w)+points.getY(c)*(1-u);
  }
  function shoreContact(bird,legs,size){
    const geometry=new T.PlaneGeometry(.52*size,.7*size,8,10);geometry.rotateX(-Math.PI/2);
    const uniforms={left:{value:v()},right:{value:v()},radius:{value:size}};
    const contact=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
      vertexShader:`varying vec2 uvp;void main(){uvp=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 uvp;uniform vec3 left,right;uniform float radius;
      float spot(vec3 foot){
        vec2 q=((uvp-foot.xz)/radius-vec2(0.,.02))/vec2(.035,.057);
        return exp(-dot(q,q))*foot.y;
      }
      void main(){
        vec2 p=uvp/(radius*vec2(.138,.187));
        gl_FragColor=vec4(.048,.032,.018,.39*exp(-dot(p,p))+.54*(spot(left)+spot(right)));
      }`
    }));
    contact.raycast=()=>{};bird.add(contact);
    const a=geometry.attributes.position; a.setUsage(T.DynamicDrawUsage);
    return (air)=>{
      contact.visible=air<.01;
      if(!contact.visible)return;
      const phi=bird.rotation.y,c=cos(phi)*bird.scale.x,s=sin(phi)*bird.scale.x,p=bird.position;
      const level=(x,z)=>(sandHeight(p.x+c*x+s*z,p.z+c*z-s*x)-p.y)/bird.scale.y;
      for(let i=0;i<2;i++){
        const q=legs[i].position;
        (i?uniforms.right:uniforms.left).value.set(q.x,1-smooth(.001,.041,q.y),q.z);
        q.y+=level(q.x,q.z+.017*size);
      }
      for(let j=0;j<a.count;j++)a.setY(j,level(a.getX(j),a.getZ(j))+.002);
      a.needsUpdate=true;
    };
  }
  function birds(){
    const core=new Batch(),wing=new Batch(),bone=new T.SphereGeometry(1,20,14);
    core.part(ball,0xf3f1e7,0,-.006,.015,.077,.071,.182,tilt(-.077,0,0));
    core.part(ball,0xbfc4c6,0,.017,-.028,.071,.061,.165);
    core.part(ball,0xf7f5ea,0,.033,.133,.059,.061,.101,tilt(-.38,0,0));
    core.part(bone,0xf8f6ed,0,.067,.178,.057,.056,.063);
    core.rod(v(0,.068,.223),v(0,.059,.302),.017,0xe2ad57,needle);
    core.rod(v(0,.058,.293),v(0,.05,.296),.006,0x8f3925,needle);
    for(let j=-4;j<=4;j++){
      const x=j*.022;
      core.triangle(v(0,.012,-.097),v(x-.015,.013,-.29+.03*Math.abs(j)/4),v(x+.015,.013,-.29+.03*Math.abs(j)/4),0xe7e7e3);
    }
    for(const s of [-1,1]){
      core.part(ball,0xc89337,.053*s,.079,.193,.007,.008,.008);
      core.part(ball,0x241e17,.057*s,.079,.194,.005,.005,.005);
      core.part(ball,0xf7f3e9,.061*s,.081,.196,.0019,.0019,.0019);
      // Bent gull wing: leading edge, trailing edge, inner coverts, black primaries.
      const ribs=[[.027,.122,-.131],[.14,.125,-.133],[.266,.11,-.112],[.326,.101,-.083],[.414,.069,-.063],[.493,.01,-.095],[.586,-.076,-.15],[.641,-.163,-.199],[.658,-.215,-.222]];
      for(let j=0;j<ribs.length-1;j++){
        const pt=(i,d)=>{const [x,f,b]=ribs[i];return v(s*x,.018+.018*sin(Math.PI*d),f*(1-d)+b*d)};
        for(let k=0;k<3;k++){
          const u=k/3,w=(k+1)/3;
          const c=j>5?0x454b52:j===5?0x747b81:[0xc0c7cb,0xcbd0d0,0xe4e6df][k];
          wing.triangle(pt(j,u),pt(j+1,u),pt(j,w),c);wing.triangle(pt(j+1,u),pt(j+1,w),pt(j,w),c);
        }
        for(let k=0;k<3;k++){
          const a=pt(j,.86).lerp(pt(j+1,.86),k/3),b=pt(j,.86).lerp(pt(j+1,.86),(k+1)/3);
          const c=a.clone().lerp(b,.5).add(v(s*(j>4?.029:.013),-.004,j>4?-.051:-.037));
          wing.triangle(a,b,c,j>4?0x485057:0xefeee7);
        }
      }
    }
    const birdBody=core.geometry(),rest=new Float32Array(wing.pos);
    const flock=Array.from({length:5},(_,i)=>{
      const root=group('Black-tailed gull'),body=new T.Mesh(birdBody,matte);
      root.add(body);
      const wings=wing.mesh(root,'Articulated wings');
      wings.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
      wings.geometry.boundingSphere=new T.Sphere(v(),.79);
      root.scale.setScalar([1,.89,.96,.83,.93][i]);
      register(root,'bird');
      const bird={root,wings,alarm:15};
      root.userData.react=()=>{bird.alarm=0};
      return bird;
    });
    // A resident at the wrack line. The mantle follows the curve of the breast;
    // dark tips and coverts belong to the wing joint, separate from the body.
    const walker=group('Tide-line gull'),breast=group('Scapula',walker),head=group('Head',breast);
    const belly=new Batch(),mask=new Batch(),eyes=new Batch(),jaw=new Batch(),wingPair=[],feetPair=[];
    const pearl=0xfffdf0,slate=0x414b55;
    belly.part(bone,pearl,0,0,.009,.089,.084,.159,tilt(-.07,0,0));
    belly.part(bone,0xa8b8c0,0,.03,-.025,.087,.064,.151,tilt(.045,0,0));
    belly.part(bone,pearl,0,.05,.107,.074,.091,.083,tilt(-.13,0,0));
    for(let j=-5;j<=5;j++){
      const s=j/5;
      belly.part(ball,0xdde2de,s*.037,.048,-.188,.014,.005,.104,tilt(.23,-s*.153,0));
      belly.part(ball,0x434954,s*.046,.063,-.257,.012,.005,.023,tilt(.23,-s*.153,0));
    }
    belly.mesh(breast,'White breast',true);
    head.position.set(0,.117,.129);
    mask.part(new T.SphereGeometry(1,36,26),pearl,0,.021,.008,.064,.063,.069,tilt(-.22,0,0));
    mask.part(bone,0xf8f7ef,0,-.014,.01,.058,.057,.058);
    // Two-piece, slightly hooked bill with a black subterminal band.
    mask.part(bone,0xe9a62d,0,.015,.093,.017,.014,.053,tilt(.051,0,0));
    mask.part(bone,0x393832,0,.014,.122,.015,.013,.012,tilt(.19,0,0));
    mask.part(bone,0xdc5a33,0,.009,.135,.010,.013,.013,tilt(.31,0,0));
    jaw.part(bone,0xc98a2c,0,.003,.096,.013,.009,.041);
    jaw.part(bone,0x6b4822,0,.006,.097,.014,.003,.046);
    jaw.part(bone,0xca5028,0,.002,.124,.010,.009,.009);
    for(const s of [-1,1]){
      mask.part(ball,0x84602f,s*.0155,.019,.087,.002,.0019,.009);
      mask.part(ball,0xd59354,s*.058,.03,.031,.008,.012,.012);
      eyes.part(bone,0xf8c95a,s*.059,0,.031,.008,.0106,.0106);
      eyes.part(bone,0x1a1c1f,s*.062,0,.032,.0069,.0073,.0073);
      eyes.part(ball,0xffffff,s*.068,.003,.035,.0021,.0021,.0021);
      const arm=new Batch(),leg=new Batch();
      arm.part(bone,0x818f9e,0,.014,-.041,.027,.059,.142,tilt(.155,0,0));
      for(let k=0;k<8;k++){
        const y=.061-.011*k,z=-.143+.005*k;
        arm.part(ball,slate,-s*.011,y,z,.016,.014,.117-k*.006,tilt(.207-.017*k,s*.13,0));
        arm.part(ball,0xf6f3e9,-s*.022,y+.019,z-.095+k*.006,.012,.006,.013);
      }
      for(let band=0;band<3;band++)for(let k=0;k<7;k++){
        const u=k/6,y=.054-.012*band-.055*u,z=-.078+.055*band+.022*u;
        const c=[0x70808d,0x91a1ad,0xa6b3ba][band];
        arm.part(ball,c,s*(.017+.005*sin(Math.PI*u)),y,z,.007,.012,.057,tilt(.23+.17*u,0,0));
      }
      wingPair.push(arm.mesh(breast,'Layered coverts',true));
      leg.rod(v(0,.161,0),v(0,.087,-.019),.009,0xc68e35);
      leg.part(ball,0xd9a445,0,.086,-.019,.009,.011,.009);
      leg.rod(v(0,.086,-.019),v(0,.005,.007),.0078,0xd59d3b);
      for(let j=-1;j<=1;j++){
        const toe=v(.024*j,.004,.059-.012*Math.abs(j));
        leg.rod(v(0,.004,.004),toe,.005,0xe5a73d);
        if(j)leg.triangle(v(0,.005,.004),toe,v(0,.005,.057),0xeaad47);
      }
      feetPair.push(leg.mesh(walker,'Webbed foot',true));
    }
    mask.mesh(head,'Ivory crown',true);
    const eye=eyes.mesh(head,'Iris'),bill=jaw.mesh(head,'Mandible');
    eye.position.y=.03;
    const focus=group('Gull focus',breast);focus.position.set(0,.066,.066);
    walker.userData.focus=focus;
    const footShadow=shoreContact(walker,feetPair,1);
    let noticed=9,faceAngle=.68,stride=0,walkTime=0;
    walker.userData.react=()=>{noticed=0};register(walker,'bird');
    function forage(t,env,dt){
      walker.visible=env.night<.8&&env.rain<.92;
      noticed+=dt;
      const notice=smooth(0,.36,noticed)*(1-smooth(3.7,6,noticed));
      const move=smooth(.17,.7,sin(.87*t+.62*sin(.43*t)))*(1-notice);
      walkTime+=dt*move;
      const u=walkTime*.88,x=2.24+.91*sin(u),z=-1.17+.55*cos(u);
      const gaze=Math.atan2(feet.value.x-x,feet.value.z-z);
      const heading=Math.atan2(.91*cos(u),-.55*sin(u));
      const delta=(notice>.1?gaze:heading)-faceAngle;
      faceAngle+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*4.95));
      walker.position.set(x,sandHeight(x,z),z);walker.rotation.y=faceAngle;
      stride+=dt*move*20.5*Math.hypot(.91*cos(u),.55*sin(u));
      const peck=(1-notice)*(1-move)*powPeak(3.35*t+.4*sin(1.3*t),6);
      const preen=(1-notice)*(1-move)*smooth(.68,.99,cos(.61*t-1.84))*(1-peck);
      breast.position.y=.176-.044*peck+.007*sin(stride*2)*move+.003*sin(2.8*t);
      breast.rotation.set(.68*peck-.117*notice,.064*sin(stride)*move,.066*sin(stride)*move);
      head.rotation.set(.63*peck+.77*preen-.17*notice,.34*sin(2.1*t)+.52*notice+1.72*preen,.21*sin(4*t)*notice,'YXZ');
      eye.scale.y=.07+.93*smooth(.016,.13,Math.abs(sin(t*1.15)));
      bill.rotation.x=.18*notice*powPeak(10*t,4);
      const stretch=powPeak(.73*t,7)*(1-move);
      for(let i=0;i<2;i++){
        const s=i?1:-1;
        feetPair[i].position.set(.038*s,.048*Math.max(0,s*sin(stride))*move,.014+s*.022+.054*s*cos(stride)*move);
        wingPair[i].position.set(s*(.068+.076*stretch),.018+.032*stretch,0);
        wingPair[i].rotation.set(.03,s*(.122+.86*stretch),s*stretch*.34,'ZXY');
      }
      footShadow(0);
    }
    function powPeak(a,n){return Math.pow(Math.max(0,cos(a)),n)}
    // Independent, smooth flight paths with different wingbeat frequencies.
    // One bird periodically skims an outer swell, well clear of the pier.
    function track(j,t,q){
      const u=[.193,.188,-.165,.141,-.114][j]*t+[-.066,.21,-1.12,2.2,-2][j];
      const k=t*.061+j*2.1,s=sin(u),c=cos(u);
      const x=s*[15.7,16.9,18.5,23,32][j]+1.5*sin(k);
      const z=[-17,-18.4,-25,-35,-46][j]+[8.2,7.8,4.2,8,9.6][j]*c+.93*sin(k*.7);
      let y=[3.2,4.1,2.7,5.6,6.7][j]+.81*sin(2*u+.82*j)+.5*sin(1.17*k)+.42*c;
      if(j===2)y+=(.61-y)*smooth(.32,.91,sin(2.06*u-.74));
      return q.set(x,y,z);
    }
    const before=v(),after=v(),next=v(),prev=v();
    return (t,env,state,dt)=>{
      forage(t,env,dt);
      for(let i=0;i<flock.length;i++){
        const f=flock[i],obj=f.root;
        obj.visible=env.night<.62&&env.rain<.71&&(!env.low||i<3);
        if(!obj.visible)continue;
        f.alarm+=dt;
        const flinch=smooth(0,1.55,f.alarm)*(1-smooth(1.75,4.9,f.alarm));
        const p=track(i,t,obj.position);
        prev.subVectors(p,track(i,t-.32,before));next.subVectors(track(i,t+.32,after),p);
        const yaw=Math.atan2(after.x-before.x,after.z-before.z);
        const climb=Math.atan2(after.y-before.y,Math.hypot(after.x-before.x,after.z-before.z));
        const turn=Math.atan2(prev.z*next.x-prev.x*next.z,prev.x*next.x+prev.z*next.z);
        const bank=Math.min(.67,Math.max(-.67,-turn*4.3))+.082*sin(.75*t+i)+.24*flinch;
        const work=Math.min(1,smooth(.28,.94,sin(t*(.94+.13*i)+2.6*i)+.17*sin(.57*t))+.67*flinch);
        const beat=t*(16.3+1.03*i)+i*2.34+.32*sin(1.1*t+i);
        p.y+=flinch*1.85-.034*work*sin(beat-.9);
        obj.rotation.set(-.67*climb-.085*flinch+.028*sin(.6*t+i),yaw,bank,'YXZ');
        const pos=f.wings.geometry.attributes.position;
        for(let s=-1;s<=1;s+=2){
          const shoulder=.149+.046*sin(t*.88+i)+work*(.6*sin(beat)+.066)+.084*s*bank;
          const wrist=-.107+.061*sin(.9*t+i)+work*(.74*sin(beat-.94)-.17);
          const tips=wrist-.212+.3*work*sin(beat-1.76);
          const c0=cos(shoulder),c1=cos(wrist),c2=cos(tips),s0=sin(shoulder),s1=sin(wrist),s2=sin(tips);
          // Each outer joint inherits the end position of the previous bone.
          const start=s===-1?0:pos.count/2,end=start+pos.count/2;
          for(let j=start;j<end;j++){
            const span=Math.abs(rest[j*3]),a=Math.min(.30,span),b=Math.max(0,Math.min(.19,span-.30)),e=Math.max(0,span-.49);
            pos.setXYZ(j,s*(a*c0+b*c1+e*c2),rest[j*3+1]+a*s0+b*s1+e*s2,rest[j*3+2]-.036*work*span*sin(beat));
          }
        }
        pos.needsUpdate=true;f.wings.geometry.computeVertexNormals();
      }
    };
  }

  function rockpool(){
    // Rounded ridges enclose a still lens of water between swells.
    const pool=group('Intertidal life'),fixed=new Batch();
    const peb=new T.IcosahedronGeometry(1,1);
    for(let i=0;i<peb.attributes.position.count;i++){
      const att=peb.attributes.position,a=v().fromBufferAttribute(att,i);
      a.multiplyScalar(.93+.06*sin(a.x*7+4*a.y)*cos(a.z*4)+.093*cos(a.z*9+a.y*3));
      att.setXYZ(i,a.x,Math.min(.78,a.y),a.z);
    }
    peb.computeVertexNormals();
    for(const [i,[x,y,z,m,h]] of poolRim.entries()){
      const u=x-5.54,w=z+4.28;
      // Barnacles on the damp side, broken clusters of olive wrack in crevices.
      if(i%3===1){
        for(let j=0;j<8;j++){
          const q=r(-.44,.44),e=r(-.4,.4),b=r(.005,.012);
          fixed.part(needle,0xd6c6a5,x+q*m,y+h*(.54-.65*q*q-.26*e*e),z+e*m,b,b*1.15,b);
        }
      }
      if(i%5===1){
        for(let j=0;j<10;j++){
          const l=r(.028,.078),d=r(0,TAU);
          fixed.part(peb,pick([0x373623,0x514a27,0x4c552e]),x-1.08*m*u+cos(d)*l*.68,y+.008,z-1.08*m*w+sin(d)*l*.53,.008,.005,l,tilt(.19,Math.PI*.5-d,0));
        }
      }
    }
    for(let i=0;i<105;i++){
      const a=r(0,TAU),k=r(.15,.83),x=5.54+k*cos(a),z=-4.28+.62*k*sin(a),b=r(.009,.049);
      fixed.part(peb,pick([0x514432,0x867962,0xae885d,0xb9a68a,0x545647]),x,ground(x,z)+.005,z,b,.53*b,.84*b,tilt(.11,a,.21));
    }
    for(const [x,z,size] of [[5.35,-4.02,.088],[5.92,-4.46,.059]]){
      const y=ground(x,z)+.032;
      for(let j=0;j<5;j++){
        const d=TAU*j/5+.3,end=v(x+cos(d)*size,y-.004,z+sin(d)*size);
        fixed.rod(v(x,y,z),end,size*.23,0xc77745,needle);
        for(let k=1;k<6;k++)fixed.part(peb,0xd58950,x+cos(d)*size*k/6,y+.016-.002*k,z+sin(d)*size*k/6,.004,.004,.004);
      }
    }
    fixed.mesh(pool,'Basalt, barnacles and starfish',true);
    const minnows=[];
    for(let i=0;i<6;i++){
      const fish=new Batch();
      fish.part(peb,0x456062,0,0,0,.013,.012,.059);
      fish.part(ball,0x394848,0,.006,.01,.012,.006,.042);
      fish.triangle(v(0,.017,-.077),v(0,0,-.044),v(0,-.017,-.077),0x5b776c);
      minnows.push(fish.mesh(pool,'Rockpool minnow',false));
    }
    // A shorebird pauses between runs. Its feet track the retreating water,
    // and a disturbance sends it into a low banking turn over the breakers.
    const sandpiper=group('Sanderling'),torso=group('Folded wings',sandpiper);
    const down=new Batch(),skull=new Batch(),wings=[],legs=[];
    const contour=new T.SphereGeometry(1,26,18);
    down.part(contour,0xfff6dd,0,0,0,.054,.053,.095,tilt(-.22,0,0));
    down.part(contour,0x998a73,0,.022,-.014,.054,.04,.099,tilt(-.06,0,0));
    for(let j=-3;j<=3;j++){
      down.part(ball,j%2?0x726659:0x837b68,j*.006,.016,-.104,.009,.005,.057,tilt(.127,-j*.064,0));
    }
    for(const s of [-1,1]){
      const wing=new Batch();
      wing.part(contour,0x72695e,0,.013,-.022,.017,.035,.089,tilt(.12,0,0));
      for(let j=0;j<4;j++)for(let k=0;k<8;k++){
        const z=-.076+j*.028+.017*sin(k*.34),y=.039-k*.006,z0=z+.003*Math.sin(j+k*.49);
        const u=Math.max(0,1-((y-.013)/.034)**2-((z+.022)/.094)**2),x=s*.017*Math.sqrt(u);
        const a=tilt(.18+.21*sin(.62*k),s*(.07-.12*j),0);
        wing.part(ball,0xdfd4b8,x,y,z0,.0035,.0058,.021,a);
        wing.part(ball,j%2?0x6b5d4b:0x8a7b68,x+s*.001,y,z0+.005,.0035,.0047,.019,a);
      }
      const w=wing.mesh(torso,'Scapulars',true);w.position.x=s*.041;wings.push(w);
      const leg=new Batch();
      leg.rod(v(0,.079,0),v(0,.04,-.007),.003,0x322b24);
      leg.rod(v(0,.04,-.007),v(0,0,0),.0025,0x322b24);
      for(const j of [-1,0,1])leg.rod(v(0,0,0),v(.013*j,0,.023),.0019,0x322b24);
      const o=leg.mesh(sandpiper,'Toes');o.position.x=s*.019;legs.push(o);
    }
    down.mesh(torso,'Winter plumage',true);
    const neck=group('Observing',torso);neck.position.set(0,.022,.062);
    skull.part(contour,0xefebde,0,.026,.026,.033,.048,.035,tilt(.38,0,0));
    skull.part(contour,0xa1937d,0,.063,.039,.038,.035,.04);
    skull.part(contour,0xf5ead4,0,.057,.045,.037,.029,.037);
    skull.part(contour,0x3c3935,0,.059,.098,.005,.035,.005,tilt(1.702,0,0));
    skull.part(ball,0x292724,0,.054,.129,.0033,.0033,.0062);
    for(const s of [-1,1]){
      skull.part(contour,0xf8e9ce,s*.029,.074,.045,.006,.0046,.026,tilt(.11,-s*.109,0));
      skull.part(contour,0x54493c,s*.032,.066,.046,.0046,.0058,.018,tilt(.06,s*.063,0));
      skull.part(ball,0xcab795,s*.035,.067,.05,.0052,.0075,.0085);
      skull.part(contour,0x151719,s*.0369,.067,.05,.0058,.0068,.0075);
      skull.part(ball,0xffffff,s*.042,.069,.051,.00135,.00145,.00135);
      for(let i=0;i<12;i++){
        const a=i*.702,u=cos(a),w=sin(a);
        skull.part(ball,i%2?0x84745d:0xb6a78c,.019*u,.092+.001*w,.039+.016*w,.003,.0018,.006);
      }
    }
    skull.mesh(neck,'Bill',true);
    const focus=group('Sanderling focus',torso);focus.position.set(0,.039,.035);sandpiper.userData.focus=focus;
    const trackFeet=shoreContact(sandpiper,legs,.51);
    let flight=0,rest=0,alarm=false,step=0,heading=-1.6,attention=15;
    sandpiper.userData.react=()=>{attention=0};register(sandpiper,'bird');
    sandpiper.scale.setScalar(1.23);
    return (t,env,state,dt)=>{
      const eye=feet.value,near=Math.hypot(eye.x-5.54,eye.z+4.28);
      pool.visible=near<22;
      if(pool.visible)for(let i=0;i<6;i++){
        const f=minnows[i],k=t*(1.04+.033*i)+i*1.8+.36*sin(2*t+i);
        f.position.set(5.54+(.235+i*.056)*sin(k),-.033+.012*cos(4*k),-4.28+.214*cos(k)+.056*sin(i));
        f.rotation.y=Math.atan2((.235+i*.056)*cos(k),-.214*sin(k))+.098*sin(19*t+i);
      }
      sandpiper.visible=env.night<.65&&env.rain<.8;
      attention+=dt;
      const attentive=smooth(0,.23,attention)*(1-smooth(1.42,2.35,attention));
      if(attention>2.17&&attention<=2.17+dt)alarm=true;
      const cycle=t*.99,walk=sin(cycle)+.4*sin(cycle*2.19),x=4.31+.338*walk;
      const z=Math.max(-4.14,Math.min(-2.83,ocean.shore(x,t)+.38));
      rest=Math.max(0,rest-dt);
      if((alarm||attention>2.17&&Math.hypot(eye.x-x,eye.z-z)<1.43)&&flight<=0&&!rest){flight=.001;rest=13}
      alarm=false;
      if(flight>0){flight+=dt;if(flight>8.8)flight=0}
      const u=flight/8.8,lift=sin(u*Math.PI),spread=smooth(0,.18,lift);
      const flyX=2.72*sin(u*TAU),flyZ=-11*lift;
      const peck=(1-attentive)*(1-spread)*Math.pow(Math.max(0,cos(2.04*t-.43)),10);
      sandpiper.position.set(x+flyX,sandHeight(x,z)+lift*(2.73+.21*sin(u*TAU)),z+flyZ);
      const dx=.338*cos(cycle)+.296*cos(cycle*2.19);
      const target=flight?Math.atan2(5.44*cos(u*TAU),-11*cos(u*Math.PI)):Math.atan2(dx,-.045+.104*cos(.68*t));
      const delta=target-heading;
      heading+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-11*dt));
      sandpiper.rotation.y=heading;
      const run=Math.min(1,2*Math.abs(dx));
      step+=dt*24*run;
      torso.position.y=.091-.012*peck+.004*run*sin(2*step);
      torso.rotation.x=.62*peck+.12*spread-.14*attentive;
      neck.rotation.x=.52*peck-.146*attentive;neck.rotation.y=.44*sin(2.35*t)*(1-peck)+.61*attentive;
      neck.rotation.z=.2*attentive*sin(4*t);
      for(let i=0;i<2;i++){
        const a=i?1:-1;
        legs[i].position.y=(.024*Math.max(0,a*sin(step))*run)+.06*spread;
        legs[i].position.z=a*.026*run*cos(step)-.056*spread;
        wings[i].position.x=a*(.041+.072*spread);
        wings[i].rotation.set(0,a*1.31*spread,a*spread*.84*sin(25*t),'ZXY');
        wings[i].scale.z=1+.42*spread;
      }
      trackFeet(spread);
    };
  }
  function crabs(){
    const shell=new Batch();
    shell.part(ball,0x79553f,0,.042,0,.074,.03,.055);
    shell.part(ball,0x9d7052,0,.052,.003,.068,.024,.051);
    for(let j=0;j<25;j++){
      const r=.86*Math.sqrt(j/25),x=r*cos(j*2.4),z=r*sin(j*2.4);
      shell.part(pebble,j%3?0x714934:0xcead85,x*.067,.052+.024*Math.sqrt(1-r*r),.003+z*.049,.0045,.0018,.0037);
    }
    for(const s of [-1,1]){
      shell.rod(v(s*.032,.057,.038),v(s*.034,.079,.048),.006,0x986e48);
      shell.part(ball,0x181517,s*.034,.081,.049,.007,.007,.007);
      shell.part(pebble,0xf1d2a9,s*.035,.084,.054,.002,.002,.002);
      shell.rod(v(s*.034,.048,.04),v(s*.072,.056,.082),.013,0x754531);
      shell.part(ball,0xa3603b,s*.064,.053,.091,.024,.016,.022,tilt(.22,-s*.54,0));
      shell.rod(v(s*.058,.053,.098),v(s*.027,.055,.121),.011,0xd09a68,needle);
      shell.rod(v(s*.053,.063,.092),v(s*.03,.067,.108),.008,0xe5b67e,needle);
    }
    for(const s of [-1,1]){
      for(let i=0;i<4;i++)shell.part(pebble,0xc5794b,s*(.069-i*.003),.042+i*.003,-.021+.016*i,.008,.006,.012,tilt(0,s*.44,0));
      shell.rod(v(.011*s,.051,.05),v(.022*s,.068,.087),.0014,0xeeb582,needle);
      shell.part(ball,0x271719,.009*s,.047,.054,.005,.003,.003);
    }
    const carapace=shell.geometry();
    const shadow=new T.Mesh(new T.PlaneGeometry(.31,.25),new T.ShaderMaterial({
      depthWrite:false,transparent:true,
      vertexShader:`varying vec2 offset;void main(){offset=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 offset;void main(){gl_FragColor=vec4(.061,.037,.015,.72*exp(-4.6*dot(offset,offset)));}`
    }));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.002;
    const legsMat=new T.MeshLambertMaterial({color:0x84573e});
    const homes=[[-4.38,-2.52],[5.6,-3.11],[6.1,-1.28],[-6.67,-2.71]];
    const residents=homes.map(([x,z],i)=>{
      const obj=group('Shore crab'),body=new T.Mesh(carapace,matte);
      const legs=new T.InstancedMesh(drum,legsMat,24);
      legs.instanceMatrix.setUsage(T.DynamicDrawUsage);
      legs.boundingSphere=new T.Sphere(v(),.29);
      obj.add(body,legs,shadow.clone());
      const focus=group('Crab focus',body);focus.position.set(0,.052,.028);obj.userData.focus=focus;
      obj.scale.setScalar([.655,.663,.74,.57][i]);
      body.castShadow=body.receiveShadow=true;
      obj.position.set(x,ground(x,z)+.004,z);
      const c={x,z,obj,body,legs,i,px:x,pz:z,heading:.07,vx:0,vz:0,step:i,speed:0,rest:.22+.61*i,remaining:0,panic:0,cooldown:0};
      obj.userData.react=()=>{c.panic=1.42;c.rest=0;c.remaining=0};
      register(obj,'crab');
      return c;
    });
    const orientation=new T.Quaternion(),direction=v();
    // Coordinates in the plane tangential to the local beach. Each leg is a
    // hinged chain, with a fast swing and slower planted part of the stride.
    function stride(c,wake,t){
      const parts=c.legs,sgn=Math.sign(c.vx)||1;
      let id=0;
      function bone(ax,ay,az,bx,by,bz,r){
        direction.set(bx-ax,by-ay,bz-az);
        const l=direction.length();
        orientation.setFromUnitVectors(up,direction.divideScalar(Math.max(.0001,l)));
        parts.setMatrixAt(id++,locate((ax+bx)*.5,(ay+by)*.5,(az+bz)*.5,r,l+.003,r,orientation));
      }
      for(const s of [-1,1])for(let j=0;j<4;j++){
        const q=(c.step+j*.5+(s>0?.5:0)+j*.082)%1;
        const lift=q>.62?sin((q-.62)*Math.PI/.38)*wake:0;
        const sweep=(q<.62?.5-q/.62:(q-.62)/.38-.5)*sgn*wake;
        const z=(j-1.7)*.026;
        const x=s*(.13-.014*Math.abs(j-1.5))+.056*sweep;
        const ankleY=.022+.034*lift,kneeY=.058+.012*lift+.003*sin(t*2+j);
        const kneeX=s*.094+.024*sweep,ankleX=x-s*.006;
        bone(.048*s,.04,z,kneeX,kneeY,z*1.52,.008);
        bone(kneeX,kneeY,z*1.52,ankleX,ankleY,z*2,.0064);
        bone(ankleX,ankleY,z*2,x,.027*lift-.003,z*2.25,.0045);
      }
      parts.instanceMatrix.needsUpdate=true;
    }
    function clear(x,z){
      return !colliders.some(b=>x>b[0]-.09&&x<b[1]+.09&&z>b[2]-.09&&z<b[3]+.09);
    }
    return (t,env,state,dt)=>{
      for(const c of residents){
        const {x,z,i,obj}=c,eye=feet.value;
        const dist=Math.hypot(eye.x-c.px,eye.z-c.pz),tide=ocean.shore(c.px,t);
        const flooding=c.pz<tide+.31;
        c.cooldown=Math.max(0,c.cooldown-dt);
        c.panic=Math.max(0,c.panic-dt);
        if(!c.cooldown&&(dist<1.41||flooding)){
          c.panic=1.16;c.cooldown=1.99;c.remaining=0;c.rest=0;
        }
        const alarm=c.panic>0;
        c.remaining=Math.max(0,c.remaining-dt);c.rest=Math.max(0,c.rest-dt);
        if(!c.remaining&&!c.rest){
          // Short, irregular runs broken by stillness. Head landward when
          // a wave approaches, otherwise scuttle away from the visitor.
          let sign=alarm?Math.sign(c.px-eye.x):Math.sign(sin(i*16.33+t*1.28));
          if(Math.abs(c.px-x)>.79)sign=Math.sign(x-c.px);
          const velocity=alarm?.81:.25+.13*cos(1.52*t+i);
          const forage=i===1?z+.53*ocean.tide:z;
          const destZ=flooding?.83:Math.max(-.48,Math.min(.48,(forage-c.pz)*.92+.27*sin(t*1.84+i)));
          c.vx=(sign||1)*velocity;c.vz=destZ*velocity;
          c.remaining=alarm?.74:.62+.37*sin(1.91*t+3*i);
          c.rest=c.remaining+(alarm?.72:1.65+.92*cos(t*2.8+i));
        }
        const moving=c.remaining>0;
        c.speed+=(Number(moving)-c.speed)*(1-Math.exp(-dt*19));
        if(c.speed>.003){
          let nx=c.px+c.vx*c.speed*dt,nz=c.pz+c.vz*c.speed*dt;
          if(!clear(nx,nz)||ocean.inPool(nx,nz)||Math.abs(nx-x)>1.25||Math.abs(nz-z)>.85){
            c.remaining=0;c.speed=0;
          }else{
            c.step+=Math.hypot(nx-c.px,nz-c.pz)/.089;
            c.px=nx;c.pz=nz;
          }
        }
        const a=c.px,b=c.pz;
        const gradX=10*(ground(a+.05,b)-ground(a-.05,b)),gradZ=10*(ground(a,b+.05)-ground(a,b-.05));
        const target=moving?-Math.atan(c.vz/(c.vx||.001)):.22*sin(t*1.39+i);
        c.heading+=(target-c.heading)*(1-Math.exp(-dt*8.4));
        obj.position.set(a,ground(a,b)+.004,b);
        obj.rotation.set(-Math.atan(gradZ),c.heading,Math.atan(gradX),'XZY');
        c.body.position.y=.004*c.speed*sin(TAU*c.step*2)+.002*sin(t*1.43+i);
        c.body.rotation.x=(alarm?-.09:.086*Math.pow(Math.max(0,sin(3.4*t+i)),5))+.034*sin(TAU*c.step);
        if(!env.low||dist<7||!c.legs.userData.ready){
          stride(c,c.speed,t);c.legs.userData.ready=true;
        }
      }
    };
  }

  function fish(){
    const school=new Batch();
    school.part(new T.SphereGeometry(1,8,5),0x617c77,0,0,0,.033,.058,.137);
    school.triangle(v(0,0,-.087),v(0,.061,-.2),v(0,-.061,-.2),0x394d4d);
    school.part(pebble,0x172724,.026,.017,.079,.008,.009,.009);
    const f=new T.InstancedMesh(school.geometry(),matte,14);f.frustumCulled=false;
    land.add(f);f.name='Shallow-water mullet';
    return (t,env)=>{
      f.visible=!env.low&&env.night<.7;
      if(!f.visible)return;
      for(let i=0;i<f.count;i++){
        const u=t*.39+i*.17,side=i<7?1:-1;
        const a=side*4.72+sin(u)*1.63+i%3*.25,b=-10+cos(u)*1.52+sin(.9*i);
        const dx=a-feet.value.x,dz=b-feet.value.z,escape=1-smooth(.6,2.8,Math.hypot(dx,dz));
        const x=a+dx*escape,z=b-escape*.92;
        const y=Math.min(-.227+.051*sin(2.4*t+i),waterHeight(x,z,t)-.125);
        const size=.78+.25*sin(i*1.72);
        f.setMatrixAt(i,locate(x,y,z,size,size,size,tilt(0,u+Math.PI*.5+.12*sin(7*t+i),0)));
      }
      f.instanceMatrix.needsUpdate=true;
    };
  }
  function insects(){
    const sites=[[-4.02,4.14],[-5.47,2.35],[5.06,5.13],[7.52,7.06],[-9.1,10.7],[5.8,18.92],[-3.4,20.27]];
    const wings=new Batch();
    for(const s of [-1,1]){
      wings.triangle(v(),v(.048*s,.008,.037),v(.063*s,.001,-.014),0xffd377);
      wings.triangle(v(),v(.063*s,.001,-.014),v(.027*s,.004,-.049),0xe68731);
    }
    const flit=new T.InstancedMesh(wings.geometry(),matte,sites.length);
    flit.name='Copper butterflies';flit.frustumCulled=false;land.add(flit);
    const dots=[],speeds=[];
    for(let i=0;i<128;i++){
      const [cx,cz]=pick(sites),x=cx+r(-2,2),z=cz+r(-2,2);
      dots.push(x,ground(x,z)+r(.45,1.94),z);speeds.push(r(.54,1.62));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(dots,3));
    geo.setAttribute('speed',new T.Float32BufferAttribute(speeds,1));
    const intensity={value:0};
    const glow=new T.ShaderMaterial({
      uniforms:{uNTime:time,intensity},
      vertexShader:`uniform float uNTime,intensity;attribute float speed;varying float vGlow;
        void main(){float u=uNTime*speed+position.x;
          vec4 p=modelViewMatrix*vec4(position+vec3(sin(u*.6),.28*cos(u*.97),.34*sin(u)),1.);
          gl_Position=projectionMatrix*p;gl_PointSize=clamp(83./max(.2,-p.z),3.,30.);
          vGlow=intensity*pow(max(0.,.5+.5*sin(u*1.83)),2.)*(1.-smoothstep(9.,26.,-p.z));}`,
      fragmentShader:`varying float vGlow;
        void main(){vec2 uv=gl_PointCoord-.5;float d=dot(uv,uv);
          gl_FragColor=vec4(1.,.94,.42,vGlow*(exp(-30.*d)*.48+exp(-360.*d)));}`,
      depthWrite:false,transparent:true,blending:T.AdditiveBlending
    });
    const lights=new T.Points(geo,glow);lights.name='Fireflies';lights.renderOrder=7;land.add(lights);
    return (t,env,state)=>{
      intensity.value=smooth(.48,.96,env.night)*(1-smooth(.12,.28,env.daylight))*(state.lamp?.08:1)*(1-env.rain);
      lights.visible=intensity.value>.03;flit.visible=env.daylight>.18&&env.rain<.2;
      if(!flit.visible)return;
      sites.forEach(([cx,cz],i)=>{
        const x=cx+.88*sin(.72*t+i*2),z=cz+.71*cos(t*.85+i);
        flit.setMatrixAt(i,locate(x,ground(x,z)+1.25+.29*sin(2*t+i)+.085*cos(5.35*t+i),.67+.32*sin(t*29+i),1,1,tilt(.52*sin(3.05*t),.81*t+i,.51*cos(6*t+i))));
      });
      flit.instanceMatrix.needsUpdate=true;
    };
  }
  ridges();rocks();pines();
  const distant=meadow();
  const actors=[makeCat(),sailing(),birds(),crabs(),fish(),insects(),rockpool()];
  let last=0,lastQuality;
  return {colliders,update(t,env,state){
    const dt=Math.max(0,Math.min(t-last,.12));last=t;
    time.value=t;wind.value=env.wind;
    if(state.player)feet.value.copy(state.player);
    if(lastQuality!==env.low){
      lastQuality=env.low;
      distant.visible=!env.low;
      for(const bucket of densityGroups)bucket.mesh.count=env.low?bucket.low:bucket.n;
    }
    for(const tick of actors)tick(t,env,state,dt);
  }};
}

