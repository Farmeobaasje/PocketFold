import { known } from './api.php?route=file&name=src/mapped.mjs';
import { gameBox } from './api.php?route=file&name=src/layout.mjs';
export const LIMIT=4*1024*1024;
export function validSize(w,h){return (w===900&&h===926)||(w===1800&&h===1852)}
export function fileKind(b){
 const is=(i,...a)=>a.every((v,k)=>b[i+k]===v);
 if(is(0,137,80,78,71,13,10,26,10))return 'image/png';
 if(is(0,255,216,255))return 'image/jpeg';
 if(is(0,82,73,70,70)&&is(8,87,69,66,80))return 'image/webp';
 return null;
}
export async function inspect(file,decode=async f=>{
 const img=new Image(),url=URL.createObjectURL(f);
 try{img.src=url;await img.decode();return [img.naturalWidth,img.naturalHeight]}
 finally{URL.revokeObjectURL(url)}
}){
 if(!file?.size)throw Error('Dit bestand is leeg.');
 if(file.size>LIMIT)throw Error('De skin is groter dan 4 MB.');
 const kind=fileKind(new Uint8Array(await file.slice(0,12).arrayBuffer()));
 if(!kind||file.type&&file.type!=='application/octet-stream'&&file.type!==kind)throw Error('Kies een geldige PNG-, JPG- of WebP-afbeelding.');
 let dims;try{dims=await decode(file)}catch{throw Error('De afbeelding kan niet worden geopend.')}
 const [w,h]=dims;
 if(w===951&&h===1056){
  const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
  const key=Array.from(new Uint8Array(hash,0,12),b=>b.toString(16).padStart(2,'0')).join('');
  if(known[key])return [w,h,'pf'+known[key]];
  throw Object.assign(Error('Voor dit formaat zijn alleen de tien originele skins ondersteund.'),{dims});
 }
 if(!validSize(w,h))throw Object.assign(Error('Gebruik 900 × 926 of 1800 × 1852 px.'),{dims});
 return dims
}
export function guide(wide){
 const b=gameBox({layout:'fold',wide,width:900,height:926,half:459,fill:true});
 const w=b.game*b.sx,h=b.game*b.sy/1.5;
 return [b.cx-w/2,b.cy-h/2,w,h];
}
export function uploader({admin=false,onSaved,onKnown}){
 const el=id=>document.getElementById('su-'+id);
 const panel=el('panel'),pick=el('file'),image=el('image'),mode=el('mode'),send=el('save');
 let file=null,version=0,url=null,busy=false;
 function reset(){
  version++;file=null;pick.value='';send.disabled=true;el('review').hidden=true;
  el('size').textContent='';el('msg').textContent='';image.removeAttribute('src');
  if(url)URL.revokeObjectURL(url);url=null;
 }
 function status(msg,ok=false){el('msg').textContent=msg;el('msg').dataset.ok=String(ok)}
 function place(){
  const [x,y,w,h]=guide(mode.value==='wide');
  Object.assign(el('frame').style,{left:x/9+'%',top:y/9.26+'%',width:w/9+'%',height:h/9.26+'%'});
 }
 mode.onchange=place;
 el('choose').onclick=()=>pick.click();
 el('cancel').onclick=()=>{reset();panel.open=false};
 pick.onchange=async()=>{
  const candidate=pick.files?.[0];if(!candidate||busy)return;
  reset();const token=version;status('Afbeelding controleren…',true);
  try{
   const dims=await inspect(candidate);if(token!==version)return;
   if(dims[2]){
    onKnown(dims[2]);panel.open=false;return;
   }
   file=candidate;url=URL.createObjectURL(file);image.src=url;
   el('size').textContent=dims.join(' × ')+' px';
   place();el('review').hidden=false;send.disabled=false;status('Formaat goed. Controleer het kader en de vouwlijn.',true);
  }catch(err){
   if(token!==version)return;
   if(err.dims)el('size').textContent=err.dims.join(' × ')+' px';
   status(err.message);
  }
 };
 send.onclick=async()=>{
  if(!file||busy)return;
  const makeDefault=admin||el('default').checked;
  if(panel.dataset.exists==='yes'&&!confirm(window.foldText('De huidige eigen skin op de server vervangen?')))return;
  busy=true;for(const id of ['choose','cancel','save','mode','default'])el(id).disabled=true;
  status('Skin uploaden…',true);
  try{
   const r=await fetch('api.php?route=admin/skin&layout='+mode.value+'&default='+(makeDefault?'1':'0'),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file});
   const data=await r.json().catch(()=>null);
   if(!r.ok||!data?.skin?.v)throw Error(data?.error||'Upload mislukt. Probeer opnieuw.');
   reset();panel.dataset.exists='yes';onSaved(data);panel.open=false;
  }catch(err){status(err.message||'Upload mislukt. Probeer opnieuw.')}
  finally{busy=false;for(const id of ['choose','cancel','mode','default'])el(id).disabled=false;send.disabled=!file}
 };
 return exists=>{panel.dataset.exists=exists?'yes':'no'};
}
