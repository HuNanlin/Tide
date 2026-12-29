// Illustrated wayfinding. Label anchors are offset from the actual walkable destinations.
export function bayAtlas(doc,screen,lobby,garden,go=()=>false,path=()=>[],cape={},counter=[6.4,31.3]){
 const $=id=>doc.getElementById(id),el=$('atlas'),chart=$('atlasChart'),title=$('atlasTitle');
 const sites=[
  ['山顶纪念林',-50,18.3,150,350,Math.PI,.112],['林间野餐地',0,33.55,452,412,Math.PI,-.13],
  ['棋牌别墅',lobby.x,lobby.z,768,373,lobby.yaw,lobby.pitch],
  ['灯塔',cape.top?.x??-41,cape.top?.z??-3,226,124,1.51,-.208],['郁金香田',garden.x,garden.z,350,202,-1.39,.18],
  ['海上钓台',-2,-12.8,483,58,0,-.24],['海边小屋',.96,9.13,500,264,Math.PI,-.05],
  ['沙滩俱乐部',12.2,2.64,635,194,.45,-.16],['露天影院',screen[0],-1.46,833,107,0,.29],
  ['海湾商店',counter[0],counter[1],581,387,Math.PI,.086],['西岸草甸',-59.6,17.6,100,258,.49,-.15],
  ['浅湾',1.3,-2.55,495,152,0,-.32]
 ];
 const x=a=>7*(a+72),z=a=>6.7*(a+26);
 const icons=[
  '<path fill="#438365" d="M4 41 17 9l12 32Zm18 1L36 3l14 39Z"/><path d="M17 42v6m19-7v7"/>',
  '<path fill="#ffd589" d="M3 45 24 8h11l18 37Z"/><path fill="#f48658" d="m24 8 16 37H3Z"/><path fill="#314e50" d="m23 24 7 21H14Z"/>',
  '<path fill="#f9e7c0" d="M6 22h44v24H6Z"/><path fill="#317979" d="m2 21 9-13h34l9 13Z"/><rect x="17" y="14" width="22" height="29" rx="4" fill="ivory"/><text x="28" y="35" font-size="17" stroke="none" fill="#cd5037">中</text>',
  '<path fill="#fff6da" d="m16 48 5-28h14l5 28Z"/><path fill="#ee6e4d" d="m19 30 18-4 1 9-21 4ZM13 13 28 3l15 10Z"/><path fill="#ffcb51" d="M18 13h20v9H18Z"/>',
  '<path fill="#57a66b" d="M28 48Q7 47 4 24l20 13V21h6v16l20-13Q47 48 28 48Z"/><path fill="#ff8274" d="M13 6 23 13 28 3l6 10 9-7Q46 31 28 30 10 30 13 6Z"/>',
  '<path fill="#79cfe3" d="M11 31Q22 10 44 25l9-10v24l-9-8Q23 51 11 31Z"/><circle cx="23" cy="28" r="2"/><path d="M4 49Q-5 4 40 6v10" fill="none"/>',
  '<path fill="#ffeac1" d="M9 23h38v24H9Z"/><path fill="#ed7755" d="M1 25 28 4l27 21Z"/><path fill="#6bafa5" d="M22 47V30h12v17Z"/>',
  '<path d="M29 24 18 49m-8-1h35"/><path fill="#fa8264" d="M3 20Q25-10 52 34Z"/><path fill="#fff0cc" d="M18 24Q23 13 35 12l1 17Z"/>',
  '<rect x="3" y="8" width="50" height="34" rx="4" fill="#234958"/><path fill="#ffe79a" stroke="none" d="M22 15 39 25 22 35Z"/><path d="M12 43v6m32-6v6"/>',
  '<path fill="#fff7ca" d="M8 23h40v23H8Z"/><path fill="#ee8552" d="M3 23 11 9h34l8 14q-6 8-13 0-6 8-12 0-6 8-12 0-6 8-13 0Z"/><path d="M19 10 16 23m20-13 4 13M13 38h20"/>',
  '<path fill="#78ae55" d="M2 46Q12 15 34 32 48 21 54 46Z"/><circle fill="#ffe184" cx="32" cy="15" r="10"/><path d="m15 45-3-10m3 10 6-12"/>',
  '<path fill="#fff8d3" d="M5 31 26 4v27Zm26-19 15 19H31Z"/><path fill="#e88152" d="M3 36h50L42 46H14Z"/>'
 ];
 const shore='M-10 166Q90 211 192 144Q246 112 284 146T480 167Q596 125 716 160T941 147';
 const road='M88 286Q112 374 154 388Q280 282 500 270Q662 319 771 379V193M490 407L500 268L490 89M231 134Q280 235 500 268L604 201 769 188L833 107M452 412L581 387M99 277L226 139';
 const forest=Array.from({length:42},(_,i)=>{
  const a=12+(i*131)%900,b=314+(i*53)%174;
  return '<use href="#pine" x="'+a+'" y="'+b+'"/>'
 }).join('');
 chart.innerHTML='<svg viewBox="0 0 920 505" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+
 '<defs><linearGradient id="lagoon" x2="0" y2="1"><stop stop-color="#4daabc"/><stop offset=".42" stop-color="#96e8d6"/></linearGradient><pattern id="ripples" width="92" height="50" patternUnits="userSpaceOnUse"><path d="M8 18q7 5 14 0t14 0m25 22h13" fill="none" stroke="#e1fff2" stroke-opacity=".5" stroke-width="3"/></pattern><g id="pine"><ellipse cy="9" rx="12" ry="5" fill="#497c6344"/><path fill="#559271" d="M-10 8 0-17 10 8Z"/><path fill="#76ac73" d="M-7-1 0-19 7-1Z"/></g></defs>'+
 '<rect width="920" height="505" fill="url(#lagoon)"/><rect width="920" height="213" fill="url(#ripples)"/>'+
 '<path d="'+shore+'V520H-10Z" fill="#f8dc9f" stroke="#e2fff2" stroke-width="10"/><path d="'+shore+'" transform="translate(0 -19)" fill="none" stroke="#fff9" stroke-width="3"/>'+
 '<path fill="#b7d897" d="M0 230Q86 263 213 205T453 218Q603 186 712 234T940 199V505H0Z"/><path fill="#95c286" d="M0 311Q109 220 359 353T920 283V505H0Z"/>'+
 '<path fill="#76ab7b" d="M0 407Q134 314 319 434T920 365V505H0Z"/>'+forest+
 '<path d="'+road+'" stroke="#d6a76b" fill="none" stroke-width="14"/><path d="'+road+'" stroke="#fff1cf" fill="none" stroke-width="10"/>'+
 '<g transform="translate(55 56)" fill="#fff6d4"><path d="M0 -18 12 16 0 10-12 16Z"/><text y="36" text-anchor="middle" font-size="16">北</text></g>'+
 '<path id="atlasRoute" fill="none" stroke="#ae451f" stroke-width="5" stroke-dasharray="7 8"/></svg>'+
 sites.map(([n,a,b,u,v],i)=>'<button data-place="'+i+'" aria-label="步行去'+n+'" style="left:'+u/9.2+'%;top:'+v/5.05+'%"><svg viewBox="0 0 56 54" aria-hidden="true"><g stroke="#36534b" stroke-width="2.6" text-anchor="middle">'+icons[i]+'</g></svg><span>'+n+'</span></button>').join('')+
 '<svg class="locator" viewBox="0 0 920 505" aria-hidden="true"><g id="atlasPlayer"><circle r="19" fill="#f7564838"/><path d="M0 -21 11 9 0 4-11 9Z" fill="#df422f" stroke="#fff" stroke-width="3"/></g></svg>';
 const pin=$('atlasPlayer'),line=$('atlasRoute'),close=$('atlasClose');
 let expanded=false,last='',goal=null,notice='';
 function toggle(){
  notice='';expanded=!expanded;el.setAttribute('aria-expanded',String(expanded));title.setAttribute('aria-expanded',String(expanded));
  close.hidden=!expanded;last='';
  for(const b of chart.querySelectorAll?.('button')||[])b.tabIndex=expanded?0:-1
 }
 el.addEventListener('click',event=>{
  event.stopPropagation();
  if(!expanded||event.target.closest('#atlasClose'))return toggle();
  const button=event.target.closest('[data-place]');if(!button)return;
  const site=sites[Number(button.dataset.place)], [n,a,b,,,yaw,pitch]=site;
  const ok=go({x:a,z:b},yaw,pitch,n);
  goal=ok?site:null;notice=ok?'':'暂时无法前往';last='';
 });
 function update(p,yaw,hidden){
  if(el.hidden!==hidden)el.hidden=hidden;
  if(hidden)return;
  const route=goal?path():[],key=[p.x.toFixed(2),p.z.toFixed(2),Math.round(yaw*180/Math.PI),route.length].join(',');
  if(last===key)return;last=key;
  pin.setAttribute('transform','translate('+x(p.x)+' '+z(p.z)+') rotate('+(yaw*180/Math.PI)+')');
  const distance=a=>Math.hypot(a[1]-p.x,a[2]-p.z);
  const near=sites.reduce((a,b)=>distance(a)<distance(b)?a:b);
  if(goal&&!route.length){notice=distance(goal)<.4?'已到达 '+goal[0]:'';goal=null}
  line.setAttribute('d',goal?'M'+[p,...route].map(q=>x(q.x).toFixed(1)+' '+z(q.z).toFixed(1)).join('L'):'');
  if(notice.startsWith('已到达')&&distance(near)>2)notice='';
  title.textContent=goal?'前往 '+goal[0]+' · '+Math.ceil(distance(goal))+' m':notice||'地图 · '+near[0]+(distance(near)>7?'附近':'')
 }
 return {update,toggle,isOpen:()=>expanded}
}
