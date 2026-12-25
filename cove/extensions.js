// Trusted modules only. Scene anchors use the same metres and collision map as the cove.
export function createExtensions(context){
 const entries=new Map(),{go,allowed,...publicContext}=context;
 const api=Object.freeze({...publicContext,version:1});
 function add(kind,spec){
  const {id,title,pose,mount,activate,frame}=spec;
  if(typeof id!=='string'||!/^[a-z][a-z0-9_]{0,35}$/.test(id)||entries.has(id)||typeof title!=='string'||!title.trim())
   throw Error('Invalid or duplicate extension '+id);
  if(kind==='scene'&&(!Array.isArray(pose)||pose.length!==6||!pose.slice(0,5).every(Number.isFinite)||
   !allowed(pose[0],pose[1])||!['sit','stand'].includes(pose[5])))throw Error('Invalid scene pose '+id);
  const cleanup=mount?.(api);
  const entry={kind,title,pose:pose?.slice(),activate,frame,cleanup};
  entries.set(id,entry);
  return ()=>{if(entries.get(id)===entry&&entries.delete(id))entry.cleanup?.()};
 }
 function activate(id,item){
  const e=entries.get(id);if(!e)return false;
  if(e.kind==='scene')go(e.pose);
  e.activate?.(api,item);return true;
 }
 function frame(tick){
  for(const [id,e] of entries)if(e.frame){
   try{e.frame(tick,api)}catch(error){e.frame=null;console.error('Extension suspended',id,error)}
  }
 }
 const menu=kind=>Array.from(entries,([id,e])=>e.kind===kind?['ext:'+id,e.title]:null).filter(Boolean);
 return Object.freeze({version:1,addFeature:s=>add('feature',s),addScene:s=>add('scene',s),activate,frame,menu});
}
