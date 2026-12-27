// Scene coordinates are metres, +Z points inland. All time inputs are seconds.
const { sin, abs, min, max } = Math;
function fade(a,b,v) {
  const q = min(1,max(0,(v-a)/(b-a)));
  return q*q*(3-2*q);
}
const coast = x => -5 + .6*sin(.29*x) + .3*sin(.89*x) - 5.5*fade(10,32,abs(x)) - 5.1*fade(22,37,-x);
// A pocket in the east reef traps a lens of water after the sea retreats.
function basin(x,z){
  const u=x-5.54, v=z+4.28;
  return Math.hypot((u+.21*v)*.93,v*1.44)+.094*sin(9*u+4*v)+.077*sin(7*v-6*u)+.038*sin(17*v-15*u);
}
const frontWalk=x=>8.68+.28*sin((x-12)*.56)*fade(2.5,5,abs(x-24));
const sideWalk=z=>9.44+.48*sin(.46*z);
function ground(x,z) {
  const edge = coast(x), d = z-edge;
  const detail = .027*sin(x*1.54 + .56*sin(z*1.3))*sin(z*2.2+x*.31) + .045*sin(x*.38+z)*sin(x*.95);
  // Keep a continuous beach under the waves. Within the swash zone the 15%
  // gradient is shared with the height function used by the water vertices.
  let y;
  if (d<0) {
    y = d*.15 + fade(1.1,4,-d)*detail + min(0,d+4)*.21;
  } else if (z<.8) {
    y = d*.15 + (.9-(.8-edge)*.15)*fade(1.05,.8-edge,d)
      + detail*fade(1,2,d)*(1-fade(-.75,.8,z));
  } else if(z<4.2) y=.9+(z-.8)*(.25/3.4);
  else if(z<6.6) y=1.15+(z-4.2)*(.09/2.4);
  else y=1.24 + Math.pow(max(0,z-12),1.45)*.036;
  // The east beach grades gently into two rows of chairs and a dune ridge.
  const beach=fade(7.7,10,x)*(1-fade(42,55,x))*(1-fade(6.4,11,z));
  if(beach && d>1 && z<.8){
    const f=fade(1,.8-edge,d);
    y+=beach*(.15+.75*(d-1)/(-.2-edge)+detail*.25*(1-f)-y)*fade(1,1.8,d);
  }
  const hill=fade(9,28,abs(x))*fade(1.1,13,d)*(1-beach);
  if(abs(x-5.54)<1.75&&abs(z+4.28)<1.32){
    const q=basin(x,z);
    const bed=-.128+.035*q+.63*detail+.189*fade(.59,1.04,q);
    y+=(bed-y)*(1-fade(1.03,1.39,q));
  }
  // A low, continuous terrace keeps both façades in view from the sand.
  // Grade to the picnic deck and club floor without cutting the lighthouse bluff.
  const garden=fade(-22,-12,x)*(1-fade(43,58,x))*fade(1.5,5.6,z)*(1-fade(33,63,z));
  const lawn=1.24+1.12*fade(17.49,22.05,z);
  let level=z,cross=x;
  if(z>6.2&&z<11.9&&x>7){
    const center=frontWalk(x);
    level+=(center-z)*.79*(1-fade(.38,1.97,abs(z-center)))*fade(1.76,5.5,abs(x-24));
  }
  if(x>7&&x<11.76&&z>6){
    const center=sideWalk(z);
    cross+=(center-x)*.56*(1-fade(16,19,z))*(1-fade(.44,1.73,abs(x-center)));
  }
  const apron=1.24+2.91*fade(6.4,11.9,level);
  const terrace=lawn+(apron-lawn)*fade(7,11.76,cross);
  if(garden===1)return terrace;
  if(x< -8){
    // A gentle meadow leads to the windward bluff. Keep the lighthouse footprint level.
    const radius=Math.hypot(x+41,z+3),rise=fade(9,40,-x);
    const swell=fade(1.7,10,d)*rise*(5.1+.21*sin(.54*x+z*.37)+.22*sin(.53*z)+.11*sin(.87*x-.7*z));
    const inland=fade(17,29,z)*(1-fade(8,21,-x))*(.6*sin(.34*x+.2*z)+.22*sin(.75*x-.23*z));
    const height=y+swell+inland+2.37*(1-fade(4.8,12.5,radius));
    // A terrace above the flower field preserves the bluff's outline.
    const bench=(1-fade(3.49,7.31,abs(x+32)))*(1-fade(5.85,9.7,abs(z-15.6)));
    const bluff=height+(8.35-height)*(1-fade(4.65,8.7,radius))+(6.01-height)*bench;
    return bluff+garden*(terrace-bluff);
  }
  const inlandY=y + hill*(4.2 + .89*sin(x*.21+z*.14)+.65*sin(z*.6-x*.2) +.23*sin(x*1.25+z*.38))
    + fade(17,29,z)*(.6*sin(.34*x+.2*z)+.22*sin(.75*x-.23*z));
  return inlandY+garden*(terrace-inlandY);
}

const swash = (x,t) => .6*sin(.926*t+ .15*x+.55*sin(.42*x)) + .22*sin(1.363*t-.31*x) + .13*sin(.534*t+.77*x);
// a, kx, kz, angular frequency, phase. GPU normals use the same harmonics
// that drive the float, fishing line and boats on the CPU.
const waves = [
  [.106, .32, .95, 1.33, 1.78],
  [.063, -.72, 1.38, 1.8, .45],
  [.031, 1.02, 2.83, 2.72, .11],
  [.018, -2.65, 1.41, 2.27, 2.2],
  [.011, -1.35, 5.53, 3.02, 4.8]
];

// A compact, periodic texture. RG = slope, B = multiscale noise, A = cellular
// edge distance. Baking it once keeps the fragment shaders inexpensive.
function surfaceAtlas(T) {
  let seed=414;
  function rnd() {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed / 4294967296;
  }
  const side=256, cells=16, values=new Float32Array(side*side);
  const lattice=new Float32Array(side*side);
  const pixels=new Uint8ClampedArray(side*side*4);
  for(let i=0; i<lattice.length; ++i) lattice[i]=rnd()-.5;
  for(let count=8, a=.86; count<=256; count*=2,a*=.56) {
    const k=count/side, mask=count-1;
    for(let y=0;y<side;y++) {
      let row=y*k, j=row|0, j1=(j+1)&mask;
      let fy=fade(0,1,row-j);
      for(let x=0;x<side;x++) {
        let col=x*k, i=col|0,i1=(i+1)&mask;
        let fx=fade(0,1,col-i);
        values[y*side+x] += a*((1-fy)*((1-fx)*lattice[j*count+i]+fx*lattice[j*count+i1])
          + fy*((1-fx)*lattice[j1*count+i]+fx*lattice[j1*count+i1]));
      }
    }
  }
  for(let y=0;y<side;y++) for(let x=0;x<side;x++) {
    const i=y*side+x, k=i*4;
    pixels[k] = 128+560*(values[y*side+((x+1)&255)]-values[y*side+((x-1)&255)]);
    pixels[k+1]=128+560*(values[((y+1)&255)*side+x]-values[((y-1)&255)*side+x]);
    pixels[k+2]=255*(values[i]+.5);
    const a=x*cells/side, b=y*cells/side;
    let near=10, next=10;
    for(let r=-1;r<=1;r++) for(let c=-1;c<=1;c++){
      const u=(a|0)+c, v=(b|0)+r, idx=2*((v&15)*cells+(u&15));
      const dx=u+.5+.88*lattice[idx]-a, dy=v+.5+.88*lattice[idx+1]-b;
      const dist=dx*dx+dy*dy;
      if(dist<near){next=near; near=dist;}else if(dist<next) next=dist;
    }
    pixels[k+3] = 375*(Math.sqrt(next)-Math.sqrt(near));
  }
  const tex = new T.DataTexture(new Uint8Array(pixels.buffer),side,side);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
}

function grid(T,cols,rows,X,Z,sand=false) {
  const geometry=new T.PlaneGeometry(1,1,cols,rows);
  const p=geometry.attributes.position;
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const x=X(i/cols), z=Z(j/rows);
    p.setXYZ(j*(cols+1)+i,x,sand?ground(x,z):0,z);
  }
  if (sand) geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

const common = `
  uniform sampler2D uSurface;
  uniform vec3 uSun, uAir;
  uniform float uClock, uDay, uDusk, uNight, uCloud, uRain, uMist, uWind, uTide;
  uniform bool uEconomy;
  float bankZ(float x) {
    return -5.+uTide+.6*sin(.29*x)+.3*sin(.89*x)-5.5*smoothstep(10.,32.,abs(x))-5.1*smoothstep(22.,37.,-x);
  }
  float runup(float x,float t) {
    return .6*sin(.926*t+.15*x+.55*sin(.42*x))+.22*sin(1.363*t-.31*x)+.13*sin(.534*t+.77*x);
  }
  float overcast() {return clamp(.86*uCloud+.35*uRain+.52*uMist,0.,1.);}
  vec3 beamColor(){
    return mix(mix(vec3(1.,.669,.308), vec3(1.,.356,.106), uDusk),
               vec3(.36,.64,1.)*.32, uNight);
  }
  vec3 horizon(){
    vec3 h=mix(vec3(.654,.869,1.01),vec3(1.31,.48,.21),uDusk);
    h=mix(h,vec3(.051,.092,.176),uNight);
    return mix(h,uAir,.19+.80*overcast());
  }
  vec3 upperSky(){
    vec3 h=mix(vec3(.022,.171,.403),vec3(.061,.082,.215),uDusk);
    h=mix(h,vec3(.002,.006,.021),uNight);
    return mix(h, uAir*.60,overcast());
  }
`;

const skyVertex=`
  varying vec3 vDir;
  void main(){
    vDir=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=clip.xyww;
  }
`;
const skyFragment=common+`
  varying vec3 vDir;
  float speck(vec2 v){
    vec3 a=fract(vec3(v.xyx)*vec3(.1041,.2371,.0973));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
  }
  vec3 fieldOfStars(vec3 d) {
    vec2 coord=d.xz/(1.+d.y)*370.;
    vec2 tile=floor(coord);
    float n=speck(tile);
    vec2 shift=vec2(speck(tile+4.),speck(tile-7.));
    vec2 q=fract(coord)-(.17+.66*shift);
    float spark=(1.-smoothstep(.025,.24,length(q))) * smoothstep(.988,1.,n);
    return mix(vec3(.94,1.05,1.42),vec3(1.38,1.21,.86),shift.x)*spark
      *(.75+.25*sin(1.6*uClock+680.*n))*smoothstep(.025,.27,d.y);
  }
  void main(){
    vec3 d=normalize(vDir);
    float height=max(d.y,0.);
    float over=overcast();
    float glow=length(d-uSun);
    float high=1.-exp(-height*mix(6.5,4.2,uDusk));
    vec3 atmosphere=mix(horizon(),upperSky(),high);
    vec3 sunColor=beamColor();
    float clear=1.-.96*over;
    atmosphere += sunColor*(.51*exp(-4.8*glow)+.93*exp(-11.*glow))*clear;
    // A low cumulus bank with a high, sheared cirrus deck. Projecting
    // through the cloud plane compresses distant banks near the horizon.
    vec2 plane=d.xz/(height+.119);
    vec2 drift=vec2(-.0019,.00031)*uClock;
    vec2 uv=plane*vec2(.109,.184)+drift;
    vec2 base=uv*.65+vec2(.713,.296);
    vec3 n0=texture2D(uSurface,base).rgb;
    vec2 curl=(n0.rg-.5)*.024;
    vec2 middle=mat2(.8,.6,-.6,.8)*uv*1.73+curl+drift*.18;
    float n1=texture2D(uSurface,middle).b;
    vec2 top=uv*4.23+curl*2.8+drift*.81;
    float n2=texture2D(uSurface,top).b;
    float n3=uEconomy?.5:texture2D(uSurface,uv*12.81+curl*4.7+2.*drift).b;
    float field=.506*n0.b+.261*n1+.146*n2+.087*n3;
    float bank=field+.29*over-.091*smoothstep(.25,.89,height);
    float cover=smoothstep(.517,.643,bank)*smoothstep(.005,.093,height);
    // Offset optical-depth samples toward the light to turn each edge.
    vec2 lightShift=uSun.xz-d.xz*.42;
    float front=.56*texture2D(uSurface,base+.018*lightShift).b
                +.28*texture2D(uSurface,middle+.036*lightShift).b
                +.16*texture2D(uSurface,top+.058*lightShift).b;
    float face=clamp(.58+1.72*(field-front)-2.27*(bank-.54),0.,1.);
    float silver=exp(-3.9*glow)*(1.-smoothstep(.52,.695,bank))*clear;
    vec3 cloudShade=mix(vec3(.232,.312,.418),vec3(.221,.098,.136),uDusk);
    vec3 lit=mix(vec3(1.52,1.28,.965),vec3(2.35,.82,.30),uDusk);
    vec3 cloud=mix(cloudShade,lit,face*face+.045);
    cloud=mix(cloud,vec3(.019,.038,.081)*(.37+face),uNight);
    cloud=mix(cloud,uAir*(.41+.55*face+.22*(n1-.5)),.89*over);
    cloud+=3.1*sunColor*silver;
    cloud=mix(cloud,atmosphere,.58*exp(-7.*height));
    if(!uEconomy){
      vec2 wisps=plane*vec2(.117,.426)+2.1*drift;
      float shear=texture2D(uSurface,wisps*.27).b;
      vec2 highUV=wisps+vec2(.045,.154)*shear;
      float haze=texture2D(uSurface,highUV).b;
      haze=.63*haze+.37*texture2D(uSurface,highUV*vec2(1.63,4.21)).b;
      atmosphere=mix(atmosphere,lit,.22*smoothstep(.51,.84,haze)*smoothstep(.07,.45,height)*(1.-uNight));
    }
    if(uNight>.08) atmosphere+=fieldOfStars(d)*uNight*clear;
    float discR=mix(.016,.017,uNight);
    float halo=(1.-smoothstep(discR-.0015,discR+.0015,glow))*mix(10.,3.,uNight);
    halo+=4.45*exp(-55.*glow)+1.43*exp(-21.*glow);
    atmosphere+=sunColor*halo*clear*smoothstep(-.023,.01,d.y)*(1.-smoothstep(.65,1.,over));
    // Thin cloud lets light through at the solar limb.
    vec3 color=mix(atmosphere,cloud,cover*(1.-.74*exp(-9.*glow)*clear));
    color=mix(color,uAir,uMist*(.89+.11*high));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Geometry is finest on the traversable beach, becomes coarser offshore.
// Tileable dune relief. Red and green are signed slopes, blue is low-frequency
// reflectance, alpha carries mineral grains, pits and small calcareous fragments.
function duneAtlas(T){
  const N=512,M=N-1,L=N*N,H=new Float32Array(L),V=new Float32Array(L);
  const pixels=new Uint8ClampedArray(4*L);
  let seed=253706;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let k=4,scale=1.6;k<=N;k*=2,scale*=.606){
    const field=new Float32Array(k*k),s=k/N;
    for(let j=0;j<field.length;j++)field[j]=rand()-.5;
    for(let y=0;y<N;y++){
      const v=y*s,b=v|0,e=((b+1)%k)*k,fy=fade(0,1,v-b);
      for(let x=0;x<N;x++){
        const u=x*s,a=u|0,c=(a+1)%k,fx=fade(0,1,u-a);
        H[y*N+x]+=scale*((1-fy)*(field[b*k+a]*(1-fx)+field[b*k+c]*fx)+fy*(field[e+a]*(1-fx)+field[e+c]*fx));
      }
    }
  }
  for(let i=0;i<L;i++){
    const n=rand(),q=rand(),h=H[i];
    V[i]=.54+.32*(q-.5)+.34*(n-.5)-(n<.053?.26:0);
    pixels[i*4+2]=128+92*h;
    H[i]=h*2.55+.21*(q-.5)+.083*(n-.5);
  }
  // Tiny irregular calcite chips and dark grains with a crescent of displaced sand.
  for(let i=0;i<3800;i++){
    const x0=rand()*N,y0=rand()*N,s=.52+Math.pow(rand(),6)*3.2;
    const r=Math.ceil(s*1.8),a=rand()*6.283,ca=Math.cos(a),sa=sin(a),ratio=1+rand()*1.4;
    const tone=rand()<.58?.09+rand()*.31:.72+rand()*.26;
    const mound=rand()>.12?1:-.8;
    for(let y=(y0|0)-r;y<=(y0|0)+r;y++)for(let x=(x0|0)-r;x<=(x0|0)+r;x++){
      const u=((x-x0)*ca+(y-y0)*sa)/s,w=((y-y0)*ca-(x-x0)*sa)*ratio/s;
      const d=u*u+w*w+.17*u*w+.08*(rand()-.5);
      if(d>2.8)continue;
      const j=(y&M)*N+(x&M);
      const aa=1-fade(.46,1.13,d),rim=1-fade(.06,.83,abs(d-1.26));
      V[j]=V[j]*(1-aa)+aa*tone-rim*.095;
      H[j]+=(aa*.44-rim*.07)*s*mound;
    }
  }
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=y*N+x;
    const h=H[i],l=H[y*N+((x-1)&M)],r=H[y*N+((x+1)&M)],a=H[((y-1)&M)*N+x],b=H[((y+1)&M)*N+x];
    pixels[4*i]=128+114*(l-r);
    pixels[4*i+1]=128+114*(a-b);
    pixels[4*i+3]=255*V[i]+38*(4*h-a-b-l-r);
  }
  const tex=new T.DataTexture(new Uint8Array(pixels.buffer),N,N);
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=4;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}

// A single metre-space distance mask grades both the paths and their flower margins.
// The small CPU copy also keeps the lamp positions and foot clearance deterministic.
function promenade(T){
  const scale=20,w=1200,h=720,mask=new Uint8Array(w*h);
  const walks=[
    [-8,9.8,x=>[x,3.10+.30*sin((x+8)*.42)]],
    [3.1,30.2,z=>[sideWalk(z),z]],
    [2,30.2,z=>[-11.69+.71*sin(.41*z),z]],
    [8.96,42,x=>[x,frontWalk(x)]],
    [-11.9,42,x=>[x,30.16+.25*sin(.55*x)]],
    [-11.25,-5.18,x=>[x,19.43+.17*sin(x)]],
    [5.18,9.96,x=>[x,19.17+.32*sin(x)]]
  ];
  const index=(x,z)=>Math.floor((z+1)*scale)*w+Math.floor((x+15)*scale);
  const offPath=(x,z)=>x< -14.99||x>=44.99||z<-.99||z>=34.99||mask[index(x,z)]<113;
  for(const [a,b,point] of walks)for(let s=a;s<=b;s+=.07){
    const [x,z]=point(s),u=(x+15)*scale-.5,v=(z+1)*scale-.5;
    for(let j=Math.ceil(v-31);j<=v+31;j++)for(let i=Math.ceil(u-31);i<=u+31;i++){
      const level=255-8*Math.sqrt((i-u)**2+(j-v)**2),k=i+j*w;
      if(level>mask[k])mask[k]=level;
    }
  }
  const texture=new T.DataTexture(mask,w,h,T.RedFormat);
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  return {texture,offPath,walks};
}

function sandMaterial(T,uniforms,paths) {
  const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.91});
  const sediment=duneAtlas(T);
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{uWalk:{value:paths.texture},uSediment:{value:sediment}});
    shader.vertexShader='varying vec3 vSand;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vSand = position;');
    shader.fragmentShader=common+'\nvarying vec3 vSand; uniform sampler2D uWalk,uSediment;\n'+shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 p=vSand.xz;
        float d=p.y-bankZ(p.x);
        vec4 macro=texture2D(uSurface,p*vec2(.026,.038));
        vec4 sandB=texture2D(uSurface,p*vec2(.122,.216));
        mat2 turn=mat2(.827,.562,-.562,.827);
        vec2 uv=p+vec2(.1,.056)*(macro.b-.5)+.016*(sandB.b-.5);
        vec4 grit=texture2D(uSediment,uv*.663);
        vec4 chips=texture2D(uSediment,(turn*uv)*.256+.47);
        vec4 fine=texture2D(uSediment,uv*1.893);
        vec4 stone=texture2D(uSediment,uv*vec2(.132,.18));
        float heightN=macro.b*.54+grit.b*.11+chips.b*.14+sandB.b*.21;
        // Successive uprush leaves a thin reflective film which dries from the top rim.
        float current=runup(p.x,uClock);
        float lastWave=max(current,max(.96*runup(p.x,uClock-.72),.87*runup(p.x,uClock-1.5)));
        lastWave=max(lastWave,.78*runup(p.x,uClock-2.18));
        float trace=.14*(sandB.b-.5)+.048*(grit.b-.5)+.064*(chips.b-.5);
        float waterline=d+trace;
        float film=1.-smoothstep(lastWave+.03,lastWave+.29,waterline);
        float tail=1.-smoothstep(.78,2.24,waterline+.41*(macro.b-.5));
        float wet=max(.68*tail+.32*film,.82*uRain);
        float damp=1.-smoothstep(.28,2.82,waterline+.7*(heightN-.5));
        // Irregular deposits along former high-water marks.
        float tidemark=abs(d-2.32-.27*sin(.71*p.x)-.21*sin(.42*p.x)+.64*(macro.b-.5)+.16*(sandB.b-.5));
        float wash=1.-smoothstep(.0,.56,tidemark);
        float scatter=smoothstep(.40,.76,.45*sandB.b+.34*macro.b+.21*chips.b);
        float deposit=clamp(.06+.76*scatter+.42*wash,.0,1.);
        float ripple=47.*(.76*p.y+.13*p.x+.28*d)+4.7*macro.b+1.1*sandB.b+.16*grit.b;
        float ridges=sin(ripple)+.29*sin(2.*ripple+.64);
        float ripples=(.16+.84*smoothstep(.44,.79,stone.b))*smoothstep(.56,1.38,d)*(1.-smoothstep(3.1,5.8,d));
        vec3 pale=mix(vec3(.441,.323,.205),vec3(.916,.791,.595),clamp(.16+.77*heightN+.13*(stone.b-.5),0.,1.));
        float mineral=(grit.a-.515)*.83+(fine.a-.515)*.64+(chips.a-.515)*(.33+.88*deposit);
        mineral+=(stone.a-.515)*(.16+.84*deposit);
        float tint=clamp(.98+mineral*(1.-.45*wet)+.21*(sandB.b-.5)+.12*(grit.b-.5)+.125*(chips.b-.5)+.065*ridges*ripples,.115,1.92);
        tint*=1.-wash*(.042+.17*scatter);
        float darkGravel=deposit*(1.-smoothstep(.20,.47,stone.a));
        pale=mix(pale,vec3(.265,.195,.128),.45*darkGravel);
        float tufts=macro.b*2.72+1.4*chips.b+.7*grit.b+.8*sandB.b-2.82;
        float meadow=smoothstep(6.72,11.3,abs(p.x)+tufts)*smoothstep(2.,5.8,d+tufts*.62);
        meadow=max(meadow,smoothstep(5.55,9.8,p.y+tufts));
        float moss=smoothstep(.25,.8,macro.b*.34+.16*sandB.b+.23*chips.b+.16*grit.b+stone.a*.11);
        vec3 earth=mix(vec3(.038,.036,.021),vec3(.18,.151,.065),moss);
        meadow*=1.-smoothstep(7.7,10.,p.x)*(1.-smoothstep(42.,55.,p.x))*(1.-smoothstep(6.4,9.,p.y+.5*tufts));
        // A worn path between tulips, narrowing as it rounds the bluff.
        float west=smoothstep(6.5,10.,-p.x);
        float trail=mix(3.1+1.25*sin((p.x+8.)*.32),-3.0,smoothstep(23.,37.,-p.x));
        float cape=length(p+vec2(41.,3.));
        float border=abs(trail-p.y)+.39*(grit.b-.5)+.74*(macro.b-.5);
        float track=west*(1.-smoothstep(.53,.97,border))*smoothstep(-42.,-37.,p.x);
        track=max(track,1.-smoothstep(3.52,4.21,cape+.53*(macro.b-.5)));
        float turf=smoothstep(3.3,6.,d+.86*tufts)*smoothstep(-2.,.35,p.y+tufts+.32*(-p.x-10.));
        meadow=mix(meadow,turf,west);
        earth=mix(earth,mix(vec3(.043,.09,.027),vec3(.242,.31,.109),moss),west);
        float upland=smoothstep(12.,27.,p.y+.56*tufts);
        float heath=.54*grit.b+.18*sandB.b+.28*macro.b;
        earth=mix(earth,mix(vec3(.02,.058,.033),vec3(.26,.345,.146),smoothstep(.21,.79,heath)),.72*upland);
        if(p.y>2.7&&p.y<29.&&abs(p.x)<9.){
          vec2 clearing=(p-vec2(0.,24.7))*vec2(.85,1.);
          float grassEdge=length(clearing)+.57*(macro.b-.5)+.23*(grit.b-.5);
          float pool=1.-smoothstep(1.77,3.72,grassEdge);
          float flank=abs(abs(p.x)-6.31-.15*sin(p.y*1.27)-.23*(macro.b-.5));
          float approach=abs(p.y-(20.3-.57*abs(p.x)+.7*sin(1.23+.42*abs(p.x))));
          float sidePath=(1.-smoothstep(.38,.82,flank))*smoothstep(3.3,6.7,p.y)*(1.-smoothstep(17.5,19.,p.y));
          float arc=1.-smoothstep(.37,.87,approach+.36*(grit.b-.5));
          float lead=1.-smoothstep(.28,.85,abs(p.x));
          arc*=1.-smoothstep(5.9,6.85,abs(p.x));
          lead*=smoothstep(20.,21.,p.y)*(1.-smoothstep(22.,23.,p.y));
          track=max(track,.89*max(sidePath,max(lead,arc)));
          earth=mix(earth,mix(vec3(.065,.098,.027),vec3(.31,.38,.15),moss),.82*smoothstep(7.,17.,p.y));
          earth=mix(earth,vec3(.23,.176,.085)+.13*grit.b,.81*pool);
          float table=1.-smoothstep(.46,.92,abs(p.x));
          float bench=1.-smoothstep(.22,.61,abs(abs(p.x)-1.69));
          earth*=1.-(.52*table+.43*bench)*(1.-smoothstep(1.05,1.55,abs(p.y-24.7)));
        }
        if(p.x< -8.){
          float clump=smoothstep(.26,.71,.43*macro.b+.57*stone.b+.086*sin(.94*p.x+.69*p.y));
          earth=mix(earth,mix(vec3(.014,.084,.036),vec3(.28,.39,.078),moss),.44*clump);
          float sunMeadow=1.-smoothstep(1.,5.5,abs(p.y-trail));
          earth*=1.-west*.22*sunMeadow;
          earth*=.78+.22*smoothstep(2.14,3.9,cape);
        }
        if(p.x< -27.&&p.y>0.){
          float gate=abs(p.x+32.+.34*sin(1.8*p.y)*(1.-smoothstep(5.9,8.6,p.y)));
          float grove=1.-smoothstep(.64,1.03,gate+.14*(grit.b-.5));
          float lawn=(1.-smoothstep(2.93,3.47,abs(p.x+32.)))*(1.-smoothstep(5.65,6.28,abs(p.y-15.84)));
          earth=mix(earth,vec3(.185,.33,.08)*(.67+.6*grit.b),lawn);
          track=max(track,grove*(1.-smoothstep(20.15,21.25,p.y)));
        }
        if(p.y>5.8&&p.x>19.){
          float ascent=1.-smoothstep(1.13,1.65,abs(p.x-24.)+.28*(macro.b-.5));
          track=max(track,ascent*smoothstep(5.8,7.2,p.y)*(1.-smoothstep(12.5,13.,p.y)));
        }
        earth=mix(earth,vec3(.43,.315,.167)+.16*grit.b,track*.86);
        float pathDist=1.594*(1.-texture2D(uWalk,(p+vec2(15.,1.))/vec2(60.,36.)).r);
        float inGarden=smoothstep(-14.,-11.,p.x)*(1.-smoothstep(42.,46.,p.x))*smoothstep(2.,4.,p.y);
        float verge=smoothstep(6.16,6.93,p.y+.23*tufts);
        float planted=max(verge,1.-smoothstep(6.4,8.6,abs(p.x)))*inGarden;
        float gritEdge=pathDist+.06*(fine.b-.5)+.09*(grit.b-.5);
        float borderLine=1.-smoothstep(.021,.052,abs(pathDist-.66));
        float paving=1.-smoothstep(.62,.79,gritEdge);
        vec3 albedo=mix(pale,earth,meadow)*tint;
        vec3 field=mix(vec3(.031,.074,.021),vec3(.175,.293,.085),moss)*tint;
        albedo=mix(albedo,field,planted*(1.-track)*.92);
        vec3 limestone=vec3(.56,.417,.284)*(.64+.51*grit.b+.22*chips.b);
        albedo=mix(albedo,limestone*tint,paving);
        albedo=mix(albedo,vec3(.55,.38,.20),borderLine);
        albedo*=mix(vec3(1.),vec3(.394,.377,.346),.74*wet+.26*damp);
        // Soft indirect shadow below the planks, plus contact at every pile.
        vec2 pier=vec2(abs(p.x+2.),p.y-.45);
        float ao=(1.-smoothstep(.40,1.73,pier.x))*(1.-smoothstep(-.35,.76,pier.y));
        float post=length(vec2(pier.x-.91,mod(pier.y+1.25,2.4)-1.2));
        albedo*=1.-.46*ao-.34*(1.-smoothstep(.09,.48,post))*(1.-step(.6,pier.y));
        albedo*=.995-.095*deposit*smoothstep(.41,.78,macro.b);
        vec2 pocket=(p-vec2(5.54,-4.28))*vec2(.89,1.39);
        float stain=1.-smoothstep(.52,1.21,dot(pocket,pocket)+.54*(chips.b-.5)+.34*(stone.b-.5));
        albedo*=mix(vec3(1.),vec3(.28,.36,.34)*(.73+.69*chips.a),stain);
        diffuseColor.rgb=max(vec3(.007),albedo);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(.96,.48,wet);
        roughnessFactor=mix(roughnessFactor,.17+.11*grit.b,film);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 slopeS=.38*(grit.rg-.5)+.265*(fine.rg-.5);
        slopeS+=(.24+.37*deposit)*((chips.rg-.5)*turn)+(.13+.36*deposit)*(stone.rg-.5);
        slopeS+=.14*(sandB.rg-.5)+.095*(macro.rg-.5);
        slopeS-=vec2(.017,.078)*cos(ripple)*ripples;
        slopeS*=max(.039,1.-.41*wet-.53*film);
        normal=normalize(normal+mat3(viewMatrix)*vec3(slopeS.x,0.,slopeS.y));
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight+=uNight*(vec3(1.,.49,.128)*borderLine*1.82+vec3(.54,.29,.118)*albedo*exp(-4.*abs(pathDist-.66)));
        if(uNight>.01&&abs(p.x)<6.&&p.y>18.&&p.y<31.){
          vec2 center=vec2(abs(p.x),abs(p.y-24.7));
          vec2 light=max(vec2(0.),center-vec2(2.9,2.1));
          float band=min(abs(center.x-2.9),abs(center.y-2.1));
          float glow=(.235+.094*exp(-.5*band*band))*exp(-.74*dot(light,light));
          outgoingLight+=vec3(1.,.56,.22)*albedo*glow*uNight;
        }
        if(uNight>.008&&p.y>3.&&p.y<24.&&abs(p.x)<10.){
          float path=abs(p.x)-6.35;
          float lane=exp(-1.3*path*path)*smoothstep(3.5,5.3,p.y)*(1.-smoothstep(17.8,20.,p.y));
          float bend=p.y-20.75+.43*abs(p.x);
          float arch=exp(-.94*bend*bend)*(1.-smoothstep(5.85,7.45,abs(p.x)));
          float light=.28*lane*(.76+.24*cos(1.82*p.y))+.23*arch*(.78+.22*cos(2.4*p.x));
          outgoingLight+=vec3(1.,.51,.16)*albedo*light*uNight;
        }
        if(uNight>.01&&p.x>18.&&p.y<12.8&&p.y>4.){
          vec2 line=vec2(1.33-abs(p.x-24.),p.y-clamp(p.y,6.9,11.85));
          outgoingLight+=vec3(.37,.19,.056)*uNight*albedo*exp(-.84*dot(line,line));
        }
        if (wet>.02) {
          vec3 eye=normalize(cameraPosition-vSand);
          vec3 nSand=normalize(normal*mat3(viewMatrix));
          float gleam=pow(1.-clamp(dot(eye,nSand),0.,1.),3.9);
          float rv=max(0.,reflect(-eye,nSand).y);
          vec3 skyRef=mix(horizon(),upperSky(),.64*(1.-exp(-4.6*rv)));
          outgoingLight=mix(outgoingLight,skyRef,(.08*wet+.5*film)*(.04+gleam)*(1.-.8*ao));
        }
        #include <opaque_fragment>
      `);
  };
  return mat;
}

// Integer frequencies keep this directional wave spectrum seamless.
function windAtlas(T) {
  const sine=Float32Array.from({length:256},(_,i)=>sin(i*Math.PI/128));
  const field=new Float32Array(256*256*3);
  for(let j=0;j<36;j++){
    const angle=.97*sin(j*25.912)+.17, k=5+31*((j*.618034)%1);
    const xk=Math.round(k*sin(angle)), zk=Math.round(k*Math.cos(angle));
    for(let z=0,i=0;z<256;z++) {
      let phase=(j*j*37+z*zk)&255;
      for(let x=0;x<256;x++,phase+=xk){
        const q=sine[phase&255];
        field[i++]+=q*xk/k;
        field[i++]+=q*zk/k;
        field[i++]+=sine[(phase-64)&255];
      }
    }
  }
  const pixels=new Uint8ClampedArray(256*256*4);
  for(let i=0,j=0;i<pixels.length;){
    pixels[i++]=127.5+13*field[j++];
    pixels[i++]=127.5+14*field[j++];
    pixels[i++]=127.5+11*field[j++];
    pixels[i++]=255*((Math.imul(j^(j>>>7),-1640531527)>>>0)/4294967296);
  }
  const tex=new T.DataTexture(new Uint8Array(pixels.buffer),256,256);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=tex.needsUpdate=true;
  return tex;
}

const harmonics=waves.map(([a,kx,kz,w,q]) => `
  phase = dot(p,vec2(${kx},${kz})) - ${w}*uClock + ${q};
  h += ${a}*sin(phase);
  slope += ${a}*cos(phase)*vec2(${kx},${kz});`).join('\n');

const seaVertex = common + `
  #include <common>
  #include <shadowmap_pars_vertex>
  varying vec3 vSea;
  varying vec2 vSlope;
  varying float vEdge;
  void main(){
    vec2 p=position.xz;
    float phase=0., h=0.;
    vec2 slope=vec2(0.);
    ${harmonics}
    float d=p.y-bankZ(p.x);
    float approach=smoothstep(-4.5,-.98,d);
    float exposure=(.69+.31*uWind)*mix(1.,.59,smoothstep(-9.,-3.,d));
    // Slow, steep shoreward breakers. The bed and swash meet exactly on the
    // analytical shore() line used by the shoreline interactions.
    float face=1.66*d-1.59*uClock+.55*sin(.68*p.x);
    float size=.098*smoothstep(-14.,-6.,d)*(.83+.17*sin(.74*p.x+.33*uClock));
    float breaker=size*(sin(face)-.32*sin(2.*face));
    float surf=runup(p.x,uClock);
    h=mix(h*exposure+breaker,.15*surf,approach);
    slope.y+=1.66*size*(cos(face)-.64*cos(2.*face));
    slope=mix(slope*exposure,vec2(.012*cos(.15*p.x+.926*uClock),0.),approach);
    // Fade out vertex waves beyond their sampling limit. In the last band the
    // normals still catch sunlight but the horizon stays level when panning.
    float openWater=smoothstep(92.,380.,length(p));
    vSea=vec3(position.x,.15*uTide+h*(1.-openWater),position.z);
    vSlope=slope;
    // From the gallery both sides of the beach are visible beyond the
    // headlands. Continue the open sea behind the distant mountains.
    float farSide=smoothstep(58.,74.,max(abs(p.x),p.y));
    vEdge=mix(surf-d,max(24.,surf-d),farSide);
    vec4 worldPosition=vec4(vSea,1.);
    vec3 transformedNormal=mat3(viewMatrix)*normalize(vec3(-slope.x,1.,-slope.y));
    #include <shadowmap_vertex>
    gl_Position=projectionMatrix*viewMatrix*worldPosition;
  }
`;

const seaFragment= common + `
  #include <common>
  #include <packing>
  #include <shadowmap_pars_fragment>
  uniform bool receiveShadow;
  #include <shadowmask_pars_fragment>
  varying vec3 vSea;
  varying vec2 vSlope;
  varying float vEdge;
  uniform vec3 uRings[6];
  uniform int uRingCount;
  uniform sampler2D uWindMap;
  uniform vec3 uSailer;

  float rockEdge(vec2 p) {
    float r=length(p-vec2(5.56,-4.55))-1.06;
    r=min(r,length(p-vec2(8.12,-6.62))-.67);
    return min(r,length(p-vec2(-31.,-13.5))-1.65);
  }

  float closestPile(vec2 p){
    vec2 q=vec2(abs(p.x+2.)-.91, .4-p.y);
    q.y -= clamp(floor(q.y/2.4+.5),0.,8.)*2.4;
    return length(q);
  }
  // Analytic reflected-ray intersections against the two nearest pairs of
  // piles. The water surface normal breaks their silhouettes into ripples.
  float pilesInWater(vec2 p,vec2 forward,float rise){
    float mark=0.;
    for(int i=0;i<2;i++) {
      float z=.4-2.4*clamp(floor((.4-p.y)/2.4)+float(i),0.,8.);
      vec2 dx=vec2(-2.91,-1.09)-p.x;
      vec2 along=dx*forward.x+(z-p.y)*forward.y;
      vec2 span=abs(dx*forward.y-(z-p.y)*forward.x);
      vec2 hit=1.-smoothstep(vec2(.079),vec2(.146)+max(along,0.)*.039,span);
      hit*=smoothstep(vec2(-.1),vec2(.07),along)*(1.-smoothstep(vec2(.78),vec2(1.56),along*rise));
      hit*=1.-smoothstep(vec2(.38),vec2(3.1),along);
      mark=max(mark,max(hit.x,hit.y));
    }
    return mark;
  }
  // Seed each little cell independently. The far view fades out before the
  // rings get subpixel-sized, leaving the larger underlying wind waves.
  float raindrop(vec2 p) {
    vec2 cell=floor(p);
    vec2 seed=fract(sin(vec2(dot(cell,vec2(13.14,79.56)),dot(cell,vec2(43.23,7.14))))*6917.27);
    vec2 q=fract(p)-.22-.56*seed;
    float age=fract(1.95*uClock+seed.y*22.+seed.x*73.);
    float ring=abs(length(q)-.235*age);
    return (1.-smoothstep(.0,.024,ring))*(1.-age);
  }
  void main(){
    vec2 p=vSea.xz;
    vec3 toEye=cameraPosition-vSea;
    float range=length(toEye);
    vec3 V=toEye/max(range,.001);
    float coastDist=bankZ(p.x)-p.y;
    coastDist=mix(coastDist,max(coastDist,25.),smoothstep(58.,74.,max(abs(p.x),p.y)));
    float clear=1.-overcast();
    float swell=smoothstep(.1,2.4,vEdge);
    vec2 pan=vec2(-.016,-.061)*uClock;
    vec4 a=texture2D(uSurface,p*vec2(.047,.081)+pan*.63);
    vec2 warp=(a.rg-.5)*.037;
    vec4 b=texture2D(uSurface,p*vec2(.219,.293)+vec2(-.021,.017)*uClock+warp);
    // Bound filtering over the grazing footprint; ordinary isotropic mipmaps
    // blur all the ripples into a single streak when looking at the horizon.
    float lod=clamp(log2(max(.5,range*.084)),0.,3.9);
    vec2 uv=p*.152+pan*1.68+warp*.29;
    vec3 wind=textureLod(uWindMap,uv,lod).rgb-.5;
    vec3 crosswind=textureLod(uWindMap,p*vec2(.32,.51)+vec2(.043,-.192)*uClock+warp*.41,lod+.38).rgb-.5;
    vec2 micro=textureLod(uWindMap,p*vec2(.911,1.15)+pan*5.4+warp,lod+.77).rg-.5;
    float chop=(.79+.21*uWind)*(.65+.60*a.b);
    vec2 slope=vSlope*.77+(wind.xy*.39+crosswind.xy*.28+micro*.21)*vec2(.88,1.)*chop;
    slope*=mix(.46,1.,swell);
    float splash=0.;
    // Each ring is a decaying wave packet with an expanding front.
    for(int i=0;i<6;i++){
      if(i>=uRingCount) break;
      vec2 q=p-uRings[i].xy;
      float age=uClock-uRings[i].z, radius=length(q);
      float front=radius-age*1.27;
      float strength=1.-smoothstep(.07,3.75,age);
      float packet=strength*exp(-front*front*5.)*smoothstep(-.01,.14,age);
      slope += .48*packet*cos(front*21.)*q/(radius+.001);
      splash+= packet*(.15+.77*pow(max(0.,sin(front*21.)),5.));
    }
    float farSea=smoothstep(54.,184.,range);
    slope*=1.-.5*farSea;
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 R=reflect(-V,N);
    float angle=clamp(dot(V,N),0.,1.);
    float fresnel=.028+.949*pow(1.-angle,4.8);
    float daylight=clamp(uDay+.69*uDusk,.0,1.);
    float pile=closestPile(p);
    float reef=vEdge<22.?rockEdge(p):20.;
    float shade=mix(getShadowMask(),1.,smoothstep(19.,30.,-p.y));
    float pierMask=(1.-smoothstep(.8,1.46,abs(p.x+2.+.53*slope.x)))
       *smoothstep(-20.9,-18.7,p.y)*smoothstep(-.7,1.9,vEdge);
    vec2 wing=abs(p+vec2(2.,16.60)+slope*.37);
    pierMask=max(pierMask,(1.-smoothstep(9.3,10.55,wing.x))*(1.-smoothstep(1.68,2.8,wing.y)));
    shade*=.41+.59*smoothstep(.08,.54,pile);
    float clouds=texture2D(uSurface,p*.004-vec2(.0012,0.)*uClock).b;
    float sunshine=1.-.43*smoothstep(.56,.83,clouds+.3*uCloud);
    // Exponential attenuation in each colour channel over the view ray.
    float depth=max(0.,coastDist*.15+max(0.,coastDist-4.)*.21+vSea.y);
    vec3 ray=refract(-V,N,.75);
    float path=depth/max(.36,-ray.y);
    float trench=smoothstep(1.1,12.6,path+4.5*(clouds-.5));
    vec3 deep=mix(vec3(.003,.044,.082),vec3(.017,.036,.061),uDusk);
    vec3 shelf=mix(vec3(.006,.255,.217),vec3(.035,.126,.127),uDusk);
    vec3 water=mix(shelf,deep,trench);
    water*=.86+.14*dot(N,uSun)+.47*vSea.y+.2*wind.z;
    if(path<5. && uEconomy){
      vec3 transmission=exp(-path*vec3(2.68,1.16,.94));
      water=mix(water,vec3(.47,.38,.23)*(.87+.26*b.b),transmission);
    }else if(path<5.){
      vec2 bed=p+ray.xz*path;
      vec4 sand=texture2D(uSurface,bed*.09);
      vec4 sandFine=texture2D(uSurface,bed*.85);
      float flutes=sin(bed.y*39.+bed.x*8.+11.*sand.b+1.3*sandFine.b);
      float grain=.72+.24*sandFine.b+.23*sand.b+.063*flutes;
      vec3 bottom=vec3(.55,.448,.278)*grain;
      vec2 base=bed*.132+.018*(sand.rg-.5)+.003*wind.xy;
      float cell1=texture2D(uSurface,base+pan*.2).a;
      float cell2=texture2D(uSurface,base*1.31-pan*.19+.39).a;
      float net=1.-smoothstep(.015,.236,abs(cell1-.39*cell2));
      float glint=net*net*(.35+1.53*wind.z)*clear*smoothstep(.04,.46,path);
      bottom*=.86+glint;
      vec3 transmission=exp(-path*vec3(2.68,1.16,.94))*(1.-smoothstep(3.,5.,path));
      water=mix(water,bottom,transmission);
    }
    float shadeReef=1.-smoothstep(-.28,1.66,reef+.47*(b.b-.5));
    water*=1.-.53*shadeReef;
    water*=mix(vec3(.045,.09,.131),vec3(1.),daylight)*sunshine;
    // A reflected ray grazing the water sees another wave face or the capes.
    float up=clamp(R.y,.0,1.);
    float rim=.116*smoothstep(.28,.81,abs(R.x))+.16*smoothstep(.07,.68,R.z);
    float grazing=1.-smoothstep(.0,.27,V.y);
    float maskSky=smoothstep(rim-.126-.17*grazing,rim+.148,R.y);
    maskSky=mix(maskSky,.63,.56*grazing);
    vec2 samplePoint=p+R.xz*clamp(2./max(.05,R.y),0.,13.);
    float cape=min(length((samplePoint-vec2(-45.,-10.))/vec2(12.,13.)),
                   length((samplePoint-vec2(45.,-8.))/vec2(12.,13.)));
    cape=min(cape,min(length((samplePoint-vec2(-84.,-52.))/vec2(31.,19.)),
                      length((samplePoint-vec2(85.,-44.))/vec2(28.,19.))));
    float hillside=(1.-smoothstep(.85,1.24,cape))*(1.-smoothstep(.05,.41,R.y));
    vec3 refl=mix(horizon(),upperSky(),.12+.86*(1.-exp(-4.6*up)));
    refl*=.55+.23*clouds;
    refl=mix(water*.55,refl,maskSky*(1.-.72*shadeReef)*(1.-.67*pierMask));
    refl=mix(refl,vec3(.051,.084,.063)*daylight,.76*hillside);
    vec3 H=normalize(V+uSun+vec3(0.,.0001,0.));
    float NH=max(0.,dot(N,H));
    float spark=pow(NH,4260.)*22.+pow(NH,740.)*1.52;
    float stripe=length(normalize(-V.xz+vec2(.0001))-normalize(uSun.xz+vec2(.0001)));
    float glare=spark+.49*exp(-stripe*11.)*(.24+up)*(1.+wind.z);
    glare*=clear*sunshine*(.26+.74*swell)*shade*(1.-.76*pierMask);
    vec3 color=mix(water,refl,min(.95,mix(fresnel,.63,grazing*.63)));
    color+=beamColor()*glare;
    float pierImage=0.;
    if(!uEconomy){
      vec3 reflected=mix(vec3(-V.x,V.y,-V.z),R,.64);
      vec2 forward=normalize(reflected.xz+vec2(.00001));
      float rise=max(.08,reflected.y)/max(.08,length(reflected.xz));
      if(abs(p.x+2.)<14. && p.y> -24.) {
        pierImage=pilesInWater(p,forward,rise);
        vec2 deck=p+forward*clamp((.79-vSea.y)/rise,0.,5.);
        float plank=(1.-smoothstep(.87,1.08,abs(deck.x+2.)))*smoothstep(-19.1,-18.42,deck.y);
        plank=max(plank,(1.-smoothstep(9.68,9.94,abs(deck.x+2.)))*(1.-smoothstep(1.96,2.23,abs(deck.y+16.60))));
        pierImage=max(pierImage,.54*plank);
      }
      // Use the moving sailer's world position to project a tapered sail
      // through the same rough surface without rendering a mirror pass.
      vec2 delta=uSailer.xz-p;
      float reach=dot(delta,forward);
      if(reach>0. && reach<23.){
        float across=abs(dot(delta,vec2(forward.y,-forward.x)));
        float hit=reach*rise+vSea.y-uSailer.y;
        float heading=.26+.34*sin(.012*uClock);
        float broadside=abs(dot(forward,vec2(sin(heading),cos(heading))));
        float beam=(.44+1.16*broadside)*(1.-smoothstep(.92,5.5,hit));
        float hull=1.-smoothstep(.1,.7,hit);
        float cloth=1.-smoothstep(max(.0,beam-.35),beam+.42,across);
        cloth*=1.-smoothstep(3.8,5.4,hit);
        cloth*=1.-smoothstep(4.,22.,reach);
        vec3 ivory=mix(vec3(.81,.67,.47),vec3(.028,.018,.012),hull);
        color=mix(color,ivory*(.09+.91*daylight),cloth*(.17+.37*hull+.26*fresnel));
      }
    }
    if(uRain>.01 && range<20. && !uEconomy) {
      float drops=raindrop(p*1.68)+raindrop(p*2.83+.17);
      color+=uRain*(1.-smoothstep(7.,20.,range))*drops*vec3(.26,.33,.32);
    }
    // The aerated lip rides up the beach. Its trailing film breaks into
    // connected cells, then scattered bubbles. Let old crests overlap it.
    float foam=0., contact=1.;
    if(vEdge<16. || pile<1. || reef<2.){
      vec2 flow=vec2(.042*sin(.83*p.x+.61*uClock),-.56*runup(p.x,uClock));
      vec2 streak=p+flow+vec2(0.,-.16*uClock);
      vec4 film=texture2D(uSurface,streak*.304+warp-.011*slope);
      vec4 lace=texture2D(uSurface,streak*.747+.019*(film.rg-.5)+pan*.34);
      vec4 fleck=texture2D(uSurface,streak*1.86+warp+.017*wind.xy);
      float grains=texture2D(uWindMap,streak*.47).a;
      float density=.30*film.b+.24*lace.b+.17*fleck.b+.18*a.b+.11*grains;
      float webs=1.-smoothstep(.024,.315,film.a+.47*(lace.b-.5)+.34*(fleck.b-.5));
      float froth=smoothstep(.446,.686,density+.176*webs+.15*(.48-lace.a));
      float wet=vEdge+.38*(a.b-.5)+.37*(film.b-.5)+.11*(lace.b-.5)-.054;
      float fray=vEdge-.058-.18*(fleck.b-.5)-.124*(lace.b-.5);
      contact=smoothstep(.001,.036,vEdge)*smoothstep(-.014,.096,min(fray,wet-.21*(fleck.b-.5)));
      float lip=1.-smoothstep(.094,.39,wet);
      float filmWidth=1.-smoothstep(.04,1.49,wet+.57*(film.b-.5));
      float swash=lip*(.62+.36*froth)+filmWidth*(.13+froth*.91);
      swash+=.34*filmWidth*smoothstep(.41,.67,lace.b+.29*(grains-.5));
      float phase=-1.66*coastDist-1.59*uClock+.55*sin(.68*p.x);
      float face=phase+1.32*(a.b-.5)+.65*(film.b-.5)+.17*wind.z;
      float age=fract((2.58-face)*.159155+.068);
      float line=smoothstep(.0,.108,age)*(1.-smoothstep(.12,.624,age));
      float bank=smoothstep(.68,1.96,vEdge)*(1.-smoothstep(4.1,12.,vEdge));
      float breaking=smoothstep(.22,.68,a.b+.35*wind.z+.21*(b.b-.5));
      float roll=line*bank*breaking;
      color+=vec3(.008,.182,.116)*daylight*roll;
      float spray=roll*(.13+.99*froth+.36*webs);
      float obstacle=min(reef*1.32,pile*2.37)+.43*(film.b-.5);
      float fringe=1.-smoothstep(.067,.68+.35*sin(phase),obstacle);
      foam=saturate(swash+spray+fringe*(.18+.92*froth));
      foam*=.91+.16*grains+.15*(fleck.b-.5);
    }
    foam=saturate(foam+.6*splash);
    vec3 cream=mix(vec3(1.13,1.12,.99),vec3(.96,.685,.459),uDusk);
    cream=mix(cream,vec3(.123,.206,.32),uNight);
    color=mix(color,cream*(.76+.27*sunshine+.27*wind.z),foam);
    color*=1.-pierImage*(.78-.31*foam);
    color*=mix(.61-.23*pierMask,1.,shade)*(.71+.29*clear);
    // A blue offshore band separates the water and sky on clear days.
    float mist=1.-exp(-range*(.00108+.062*uMist+.008*uRain));
    vec3 offshore=mix(vec3(.044,.127,.19),vec3(.178,.12,.118),uDusk);
    offshore=mix(offshore,vec3(.005,.012,.029),uNight);
    color=mix(color,offshore,.62*smoothstep(125.,810.,range));
    color=mix(color,mix(horizon(),uAir,uMist),saturate(mist*(.42+.56*overcast())+.045*farSea));
    float opacity=mix(.53,.985,smoothstep(.04,3.95,vEdge));
    opacity=mix(opacity,1.,saturate(fresnel+.74*foam+.32*glare));
    gl_FragColor=vec4(color,opacity*contact);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
export function createOcean(THREE,scene) {
  const T=THREE;
  const rings=Array.from({length:6},()=>new T.Vector3(0,0,-100));
  const uniforms={
    uSurface: {value:surfaceAtlas(T)}, uWindMap:{value:windAtlas(T)}, uClock:{value:0},uTide:{value:0},
    uSun:{value:new T.Vector3(.32,.22,-.92).normalize()}, uAir:{value:new T.Color(0xdce8e0)},
    uDay:{value:1}, uNight:{value:0}, uDusk:{value:0}, uCloud:{value:0},
    uMist:{value:0}, uWind:{value:1}, uRain:{value:0}, uEconomy:{value:false},
    uRings:{value:rings}, uRingCount:{value:0}, uSailer:{value:new T.Vector3(0,0,1000)}
  };
  const sky=new T.Mesh(new T.SphereGeometry(1,40,20),new T.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFragment,uniforms,depthWrite:false,side:T.BackSide
  }));
  sky.name='Cove sky';
  sky.renderOrder=20;
  sky.frustumCulled=false;
  sky.raycast=()=>{};
  const signed=(u,core,edge) => {
    const s=2*u-1;
    return s*core+(edge-core)*s**7;
  };
  const gardenPaths=promenade(T);
  const beach = new T.Mesh(
    grid(T,332,160,u=>signed(u,35,80),u=>signed(u,17,u<.5?31:80),true),
    sandMaterial(T,uniforms,gardenPaths)
  );
  beach.name='Tidal sand';
  beach.receiveShadow=true;
  // Keep all near-shore cells at full resolution and extend only the outer rim.
  const seaGrid=(w,h)=>grid(T,w,h+14,u=>signed(u,20,490)+1130*(2*u-1)**25,v=>{
    const d=1-v*(h+14)/h;
    if(d<0)return .9+1620*(-d*h/14)**3;
    return .9-28*d-472*d**7-1120*d**25;
  });
  const fullSea=seaGrid(248,200);
  let lightSea;
  const sea = new T.Mesh(
    fullSea,
    new T.ShaderMaterial({
      vertexShader:seaVertex,fragmentShader:seaFragment,
      uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms},
      lights:true,transparent:true,depthWrite:true
    })
  );
  sea.name='Tidal sea';
  sea.receiveShadow=true;
  sea.renderOrder=2;
  scene.add(sky,beach,sea);

  // The pool is not a second scene. The depressed sand clips its waterline.
  const pond=new T.Mesh(new T.PlaneGeometry(2.74,1.8),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`varying vec3 pos;
      void main(){vec4 p=modelMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:common+`
      varying vec3 pos;
      void main(){
        vec2 p=pos.xz-vec2(5.54,-4.28);
        float d=length(vec2(.93*(p.x+.21*p.y),p.y*1.44))+.094*sin(9.*p.x+4.*p.y)+.077*sin(7.*p.y-6.*p.x)+.038*sin(17.*p.y-15.*p.x);
        if(d>.99)discard;
        vec2 rip=texture2D(uSurface,p*.38+vec2(.012,.046)*uClock).rg-.5;
        rip+=texture2D(uSurface,p*.17-vec2(.046,.023)*uClock).rg-.5;
        vec3 N=normalize(vec3(rip.x*.43,1.,rip.y*.39)),V=normalize(cameraPosition-pos);
        float f=pow(1.-max(0.,dot(V,N)),3.);
        float glint=pow(max(dot(normalize(V+uSun),N),0.),280.);
        vec3 col=mix(vec3(.03,.26,.24)*(.07+uDay),uAir*(.49+.38*rip.y),.19+.77*f);
        float filaments=pow(max(0.,1.-abs(rip.x+.45*rip.y)*6.),6.);
        col+=(beamColor()*glint*1.85+vec3(.075,.125,.11)*filaments)*(1.-overcast())*uDay;
        float rim=1.-smoothstep(.54,.91,d+.11*rip.x);
        gl_FragColor=vec4(col,(.38+.5*f+.53*glint)*rim);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  pond.name='East rockpool';pond.rotation.x=-Math.PI/2;pond.position.set(5.54,.014,-4.28);
  pond.renderOrder=3;scene.add(pond);
  const inPool=(x,z)=>abs(x-5.54)<1.37&&abs(z+4.28)<.9&&basin(x,z)<.89&&ground(x,z)<.014;
  let tide=0,initialized=false,direction=0;
  function setTide(mode='auto',now=Date.now(),dt=.016){
    // Twelve-minute simulated tide. Clock time also advances while the tab sleeps.
    const phase=now%720000/720000*2*Math.PI;
    const target=mode==='low'?-1.07:mode==='high'?.91:.99*Math.sin(phase)-.08;
    tide+= (target-tide)*(initialized ? 1-Math.exp(-dt*1.5) : 1);
    initialized=true;uniforms.uTide.value=tide;
    direction=mode==='auto'?Math.cos(phase):0;
  }
  const shore=(x,t=0)=>coast(x)+tide+swash(x,t);
  function waterAt(x,z,t){return z<shore(x,t)||inPool(x,z)}

  function ripple(x,z,t=uniforms.uClock.value) {
    // Most recent first so expired impulses stop costing time on the GPU.
    rings.unshift(rings.pop().set(x,z,t));
    uniforms.uRingCount.value=min(6,uniforms.uRingCount.value+1);
  }
  function waterHeight(x,z,t=uniforms.uClock.value) {
    let h=0;
    for(let i=0;i<waves.length;i++){
      const w=waves[i];
      h+=w[0]*sin(w[1]*x+w[2]*z-w[3]*t+w[4]);
    }
    const d=z-coast(x)-tide, near=fade(-4.5,-.98,d);
    const face=1.66*d-1.59*t+.55*sin(.68*x);
    const breaker=.098*fade(-14,-6,d)*(.83+.17*sin(.74*x+.33*t))*(sin(face)-.32*sin(2*face));
    h*= (.69+.31*uniforms.uWind.value)*(1-.41*fade(-9,-3,d));
    const seaY=.15*tide+(h+breaker)*(1-near)+.15*swash(x,t)*near;
    return inPool(x,z)?max(.014,seaY):seaY;
  }
  let sailer;
  function update(t,env) {
    if(sailer===undefined) sailer=scene.getObjectByName('Passing daysailer')||null;
    if(sailer) uniforms.uSailer.value=sailer.position;
    uniforms.uClock.value=t;
    uniforms.uSun.value.copy(env.sun).normalize();
    uniforms.uAir.value.copy(env.sky);
    uniforms.uDay.value=env.daylight;
    uniforms.uDusk.value=env.dusk;
    uniforms.uNight.value=env.night;
    uniforms.uCloud.value=env.cloud;
    uniforms.uMist.value=env.fog;
    uniforms.uWind.value=env.wind;
    uniforms.uRain.value=env.rain;
    uniforms.uEconomy.value=env.low;
    sea.geometry=env.low?(lightSea??=seaGrid(148,130)):fullSea;
    let n=uniforms.uRingCount.value;
    while(n&&t-rings[n-1].z>3.75)n--;
    uniforms.uRingCount.value=n;
  }
  return {update,gardenPaths,ground,waterHeight,ripple,shore,sea,beach,inPool,waterAt,setTide,coast,
    get tide(){return tide},
    get phase(){return tide<-.86?'低潮':tide>.72?'高潮':direction<0?'退潮':direction>0?'涨潮':'变潮'}};
}

