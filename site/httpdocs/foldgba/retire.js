window.retirement=(async()=>{
 try{
 if(!('serviceWorker' in navigator))return;
 for(const n of await caches.keys())if(n.startsWith('foldgba-yourname-') || n==='foldds-v7')await caches.delete(n);
 await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
 }catch{}
})();
let installPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
function installed(){return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches}
window.addEventListener('DOMContentLoaded',()=>{
 const btn=document.getElementById('install-app');
 if(!btn)return;
 btn.hidden=installed();
 window.addEventListener('appinstalled',()=>{btn.hidden=true;installPrompt=null});
 btn.onclick=async()=>{
  if(installPrompt){
   const ev=installPrompt;installPrompt=null;
   try{await ev.prompt();return}catch{}
  }
  document.getElementById('install-help').hidden=false;
 };
});
