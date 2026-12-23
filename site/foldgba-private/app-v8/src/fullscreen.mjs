// Play mode survives an Android fullscreen exit independently of the OS window.
export function createFullscreen({doc,root,screen,onChange,keepSplit=()=>false,tabletop=()=>false}){
 let playing=false, held=false;
 const appMode=()=>matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
 const clean=()=>doc.fullscreenElement===root || appMode();
 const refresh=()=>{
   if(!playing)return;
   root.classList.toggle('pseudo-fullscreen',doc.fullscreenElement!==root);
   doc.documentElement.classList.toggle('fg-playing',doc.fullscreenElement!==root);
   onChange(true);
 };
 async function align(){
   if(!playing || !keepSplit() || doc.fullscreenElement!==root)return;
   try{await screen.orientation.lock('landscape');held=true;if(!playing)unlock()}catch{}
 }
 function unlock(){if(held){try{screen.orientation.unlock()}catch{} held=false}}
 function stop(){playing=false;unlock();doc.documentElement.classList.remove("fg-playing");root.classList.remove('pseudo-fullscreen');onChange(false)}
 doc.addEventListener('fullscreenchange',()=>{
   if(!playing)return;
   if(doc.fullscreenElement!==root&&!keepSplit()){stop();return}
   refresh();
 });
 return {
   isActive:()=>playing, clean,
   async enter(){
     if(playing&&clean())return;
     playing=true;
     
     try{
       const promise=clean()?Promise.resolve():root.requestFullscreen({navigationUI:'hide'});
       refresh();await promise;
     }catch(err){
       if(playing && !clean() && err?.name==='TypeError' && navigator.userActivation?.isActive){
         try{await root.requestFullscreen()}catch{}
       }
     }
     if(!playing)return;
     refresh();if(!tabletop())await align();
   },
   async switchMode(){
     if(!playing)return;
     if(tabletop())unlock();
     refresh();
   },
   async exit(){stop();if(doc.fullscreenElement===root)try{await doc.exitFullscreen()}catch{}},
   async rotate(){
     try{await screen.orientation.lock(screen.orientation.type.startsWith('portrait')?'landscape':'portrait');held=true;return true}catch{return false}
   }
 };
}
