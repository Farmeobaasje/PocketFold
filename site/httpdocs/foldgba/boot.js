const entry=document.currentScript.dataset.entry;
const lock=()=>{document.documentElement.style.visibility='hidden';location.replace('index.php')};
window.foldLogout=async()=>{
 const res=await fetch('api.php?route=admin/logout',{method:'POST'});
 if(!res.ok)throw Error('Uitloggen mislukt. Controleer je verbinding.');
 localStorage.setItem('foldgba-lock',Date.now());lock();
};
window.addEventListener('storage',e=>{if(e.key==='foldgba-lock')lock()});
async function check(){
 try{const r=await fetch('api.php?route=admin/status',{cache:'no-store'});if(!(await r.json()).loggedIn)lock();else document.documentElement.style.visibility=''}
 // Geen verbinding: een spel dat al in beeld is loopt door. Alleen een verborgen pagina gaat op slot.
 catch{if(document.documentElement.style.visibility==='hidden')lock()}
}
addEventListener('pagehide',()=>document.documentElement.style.visibility='hidden');
addEventListener('pageshow',e=>{if(e.persisted)check()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
setInterval(check,60000);
Promise.resolve(window.retirement).then(()=>import('./api.php?route=file&name=src/'+entry+'.mjs')).catch(e=>{
 const p=document.createElement('p');p.setAttribute('role','alert');p.style.cssText='padding:14px;background:#fff;color:#82152d;overflow-wrap:anywhere';p.textContent='Opstarten mislukt. '+e.message+' ';const retry=document.createElement('button');retry.textContent='Opnieuw laden';retry.onclick=()=>location.reload();p.append(retry);document.body.prepend(p)
});
