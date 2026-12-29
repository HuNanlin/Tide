export function bayAtlas(doc,screen,lobby,garden){
 const el=doc.getElementById('atlas'),chart=doc.getElementById('atlasChart'),title=doc.getElementById('atlasTitle');
 const sites=[
  ['山顶纪念林',-50,35,-1,5],['林间野餐地',0,33.55,0,5],['棋牌别墅',lobby.x,lobby.z,0,5],
  ['灯塔',-41,-3,0,-4],['郁金香田',garden.x,garden.z,-4,5],['海上钓台',-2,-13,0,-4],
  ['海边小屋',0,14,0,5],['沙滩俱乐部',12.2,2.64,4,5],['露天影院',...screen,0,-4],['海湾商店',38.7,3.83,2,5],
  ['西岸草甸',-59.6,17.6,-1,5],['浅湾',3,-2.5,3,-3]
 ];
 const x=a=>6*(a+80),z=a=>6*(a+24);
 chart.innerHTML='<svg viewBox="0 0 880 462" xmlns="http://www.w3.org/2000/svg"><rect width="880" height="462" fill="#397e87"/>'+
 '<path fill="#f6dfad" d="M0 136Q78 178 181 110T337 121Q497 131 570 107T880 152V462H0Z"/>'+
 '<path fill="#8db49a" d="M0 165Q96 211 206 140T336 159Q489 196 604 145T880 181V462H0Z"/>'+
 '<path fill="#64977d" d="M0 332Q112 204 277 315T598 366T880 354V462H0Z"/>'+
 '<path fill="none" stroke="#f1eed2" stroke-width="10" d="M180 354Q207 212 480 228L708 327M480 345V228M480 228L390 157M708 327L712 167M480 228L468 66"/>'+
 '<g fill="#ffecb8" font-size="21"><text x="32" y="44">↑ 北</text><text x="125" y="58" letter-spacing="10">浅湾听潮</text></g>'+
 sites.map(([name,a,b,u,v],i)=>'<g data-place="'+i+'" transform="translate('+x(a)+' '+z(b)+')"><circle r="7" fill="#224442" stroke="#fff1cd" stroke-width="3"/><text text-anchor="middle" x="'+u*6+'" y="'+v*6+'" font-size="21" fill="#153f40" stroke="#fff9dc" stroke-width="5" paint-order="stroke" font-weight="700">'+name+'</text></g>').join('')+
 '<path id="atlasRoute" fill="none" stroke="#bf542e" stroke-width="4" stroke-dasharray="8 7"/><g id="atlasPlayer"><circle r="18" fill="#ff775b55"/><path d="M0 -23L10 6L0 2L-10 6Z" fill="#ec5537" stroke="white" stroke-width="3"/><circle r="5" fill="#bd3929"/></g></svg>';
 const pin=doc.getElementById('atlasPlayer');
 let expanded=false,last='',goal=null;
 const line=doc.getElementById('atlasRoute');
 function toggle(){expanded=!expanded;el.setAttribute('aria-expanded',String(expanded));last=''}
 el.addEventListener('click',event=>{
  event.stopPropagation();
  const site=event.target.closest('[data-place]');
  if(expanded&&site){
   const pick=sites[Number(site.dataset.place)];goal=goal===pick?null:pick;
  }
  toggle()
 });
 function update(p,yaw,hidden){
  if(el.hidden!==hidden)el.hidden=hidden;
  if(hidden)return;
  const key=[x(p.x).toFixed(1),z(p.z).toFixed(1),Math.round(yaw*180/Math.PI)].join(',');
  if(last===key)return;last=key;
  pin.setAttribute('transform','translate('+x(p.x)+' '+z(p.z)+') rotate('+(yaw*180/Math.PI)+')');
  const distance=a=>Math.hypot(a[1]-p.x,a[2]-p.z);
  const near=sites.reduce((a,b)=>distance(a)<distance(b)?a:b);
  if(goal&&distance(goal)<2.6)goal=null;
  line.setAttribute('d',goal?'M'+x(p.x)+' '+z(p.z)+'L'+x(goal[1])+' '+z(goal[2]):'');
  if(goal){
   const angle=Math.atan2(goal[1]-p.x,p.z-goal[2])-yaw;
   const heading=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)%8+8)%8];
   title.textContent=heading+' '+goal[0]+' '+Math.round(distance(goal))+' m'+(expanded?' · 再点解除':'');
   return
  }
  title.textContent=(expanded?'收起地图　·　':'地图　')+near[0]+(distance(near)>7?'附近':'')+(expanded?'　▲ 你的位置 · 点地名指路':'')
 }
 return {update,toggle}
}
