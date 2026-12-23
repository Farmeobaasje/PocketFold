const entry=document.currentScript.dataset.entry;
// Alleen het beheer zit achter een inlog. De app zelf is voor iedereen open.
if(entry==='admin'){
 const lock=()=>{document.documentElement.style.visibility='hidden';location.replace('admin/')};
 window.addEventListener('storage',e=>{if(e.key==='pocketfold-admin-lock')lock()});
 const check=async()=>{
  try{const r=await fetch('api.php?route=admin/status',{cache:'no-store'});if(!(await r.json()).loggedIn)lock();else document.documentElement.style.visibility=''}
  catch{if(document.documentElement.style.visibility==='hidden')lock()}
 };
 addEventListener('pagehide',()=>document.documentElement.style.visibility='hidden');
 addEventListener('pageshow',e=>{if(e.persisted)check()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 setInterval(check,60000);
}
Promise.resolve(window.retirement).then(()=>import('./api.php?route=file&name=src/'+entry+'.mjs')).catch(e=>{
 const p=document.createElement('p');p.setAttribute('role','alert');p.style.cssText='padding:14px;background:#fff;color:#82152d;overflow-wrap:anywhere';p.textContent='Opstarten mislukt. '+e.message+' ';const retry=document.createElement('button');retry.textContent='Opnieuw laden';retry.onclick=()=>location.reload();p.append(retry);document.body.prepend(p)
});
