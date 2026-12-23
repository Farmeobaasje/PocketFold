const dbURL='https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/no-intro/Nintendo%20-%20Game%20Boy%20Advance.dat';
const repo='libretro-thumbnails/Nintendo_-_Game_Boy_Advance';
const base='https://raw.githubusercontent.com/'+repo+'/master/';
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export const title=s=>s.replace(/\.gba$/i,'').replace(/^(?:\d{4}\s*[-.]\s*)/,'').replace(/\s*(?:\[[^\]]+\]|\((?:USA|Europe|Japan|World|En|Rev |Germany|Spain|France)[^)]*\))/gi,'').replaceAll('_',' ').trim()||s;
export function parseDat(text){
 const list=[];
 for(const item of text.split(/^\s*game\s*\(/m).slice(1)){
  const name=item.match(/\bname\s+"([^"]+)"/i)?.[1];
  if(name)list.push({name,sha:item.match(/\bsha1\s+([0-9a-f]{40})/i)?.[1].toLowerCase()});
 }
 return list;
}
export function lookup(list,file,sha){
 if(sha){const exact=list.find(r=>r.sha===sha);if(exact)return exact.name}
 const full=clean(file.replace(/\.gba$/i,'')),key=clean(title(file));
 const exact=list.find(r=>clean(r.name)===full);if(exact)return exact.name;
 if(key.length<3)return;
 const candidates=list.filter(r=>clean(title(r.name))===key);
 return (candidates.find(r=>r.name.includes('(USA'))||candidates[0])?.name;
}
const safe=s=>s.replace(/[&*\x60:"<>?\\/|]/g,'_');
export function artwork(db,store){
 const active=new Map(),sequence=new Map(),controllers=new Set();
 let catalogue,tree,enabled=true,epoch=0;
 const queue=[];let pending=0;
 function drain(){
  while(pending<3&&queue.length){
   const {run,finish}=queue.shift();pending++;
   run().catch(()=>null).then(finish).finally(()=>{pending--;drain()});
  }
 }
 function schedule(run){return new Promise(finish=>{queue.push({run,finish});drain()})}
 async function get(url,kind){
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),10000);controllers.add(c);
  try{
   if(!enabled)throw Error();
   const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:c.signal});
   if(!res.ok)throw Error();
   const v=await res[kind]();
   if(kind==='blob'&&(!v.size||v.size>5000000||!v.type.startsWith('image/')))throw Error();
   return v;
  }finally{clearTimeout(timer);controllers.delete(c)}
 }
 async function catalog(){
  const old=await db.get('settings','pf:catalog');
  if(old?.list?.length&&Date.now()-old.at<2592000000)return old.list;
  try{
   const list=parseDat(await get(dbURL,'text'));if(!list.length)throw Error();
   db.put('settings','pf:catalog',{list,at:Date.now()}).catch(()=>{});return list;
  }catch{return old?.list||[]}
 }
 async function names(){
  const data=await get('https://api.github.com/repos/'+repo+'/git/trees/master?recursive=1','json');
  return data.tree.filter(x=>/^Named_Boxarts\/[^/]+\.png$/i.test(x.path)).map(x=>({name:x.path.slice(14,-4)}));
 }
 const pic=(name,dir)=>get(base+dir+'/'+encodeURIComponent(safe(name))+'.png','blob');
 async function resolve(r,gen,seq){
  const id=r.id,k='pf:art:'+id;
  const valid=()=>gen===epoch&&seq===sequence.get(id);
  const old=await db.get('settings',k);
  if(old?.box||!enabled||!valid())return old;
  const list=await (catalogue??=catalog());
  if(!valid())return;
  let sha;
  if(list.length){
   const bytes=await store.getRomBytes(id);
   if(bytes)sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  }
  let match=lookup(list,r.name,sha),box;
  if(match&&valid())box=await pic(match,'Named_Boxarts').catch(()=>null);
  if(!box&&valid()){
   const files=await (tree??=names().catch(()=>[]));
   const alt=lookup(files,match||r.name)||lookup(files,r.name);
   if(alt&&alt!==match&&valid()){match=alt;box=await pic(match,'Named_Boxarts').catch(()=>null)}
  }
  if(!box||!valid())return;
  const result={box,match};await db.put('settings',k,result).catch(()=>{});return result;
 }
 return {
  toggle(on){enabled=on;epoch++;active.clear();catalogue=tree=null;for(const c of controllers)c.abort()},
  load(r){
   if(!active.has(r.id)){
    const seq=sequence.get(r.id)||1;sequence.set(r.id,seq);
    const gen=epoch;active.set(r.id,schedule(()=>resolve(r,gen,seq)));
   }
   return active.get(r.id);
  },
  async set(id,box){
   sequence.set(id,(sequence.get(id)||1)+1);active.delete(id);
   if(!box){tree=null;catalogue=null}
   if(box)await db.put('settings','pf:art:'+id,{box});
   else await db.delete('settings','pf:art:'+id);
  }
 };
}
