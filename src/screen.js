// PocketFold 10.23 · één schermberekening voor alle pagina's. Geen toestellen, geen vaste resoluties: alles
// wordt op het moment zelf gemeten. Staat vooraan in elke module; de eerste die laadt, maakt hem aan.
window.PF_SCREEN||(()=>{
 // De pagina's met EmulatorJS geven RetroArch bewust een pixelverhouding van 1. Daarom hier de echte bron.
 const echt=Object.getOwnPropertyDescriptor(window,'devicePixelRatio')?.get;
 const dpr=()=>{let v=1;try{v=echt?echt.call(window):window.devicePixelRatio}catch{v=window.devicePixelRatio}return Math.min(4,Math.max(1,v||1))};
 const meter=document.createElement('i');
 meter.setAttribute('aria-hidden','true');
 meter.style.cssText='position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;border:0;margin:0;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
 const hang=()=>{if(!meter.isConnected)document.documentElement.append(meter)};
 const media=q=>{try{return matchMedia(q).matches}catch{return false}};
 function read(){
  hang();const cs=getComputedStyle(meter),n=k=>Math.max(0,parseFloat(cs[k])||0);
  return {w:window.innerWidth,h:window.innerHeight,dpr:dpr(),
   safe:{t:n('paddingTop'),r:n('paddingRight'),b:n('paddingBottom'),l:n('paddingLeft')},
   full:!!document.fullscreenElement,app:media('(display-mode: standalone)')||media('(display-mode: fullscreen)')};
 }
 // Schermpixels voor een vak van w x h CSS-pixels, nooit groter dan de grafische chip aankan.
 let grens=0;
 const pixels=(w,h,max=grens||16384)=>{const d=dpr(),k=Math.min(1,max/Math.max(1,w*d,h*d));return [Math.max(1,Math.round(w*d*k)),Math.max(1,Math.round(h*d*k))]};
 // Eén seintje per beeld en alleen als er echt iets is veranderd. Dat voorkomt lussen en dubbel rekenwerk.
 const luisteraars=new Set();let oud='',bezig=0,mq=null;
 const sleutel=()=>JSON.stringify(read());
 function kijk(){bezig=0;const nu=sleutel();if(nu===oud)return;oud=nu;volgDpr();for(const f of [...luisteraars])try{f()}catch(e){console.warn(e)}}
 const plan=()=>{if(!bezig)bezig=requestAnimationFrame(kijk)};
 // Safari meldt een draaiing voordat de nieuwe maten kloppen; daarom kort daarna nog een keer kijken.
 const rust=()=>{plan();setTimeout(plan,120);setTimeout(plan,400)};
 function volgDpr(){try{mq?.removeEventListener('change',rust);mq=matchMedia('(resolution: '+(echt?echt.call(window):window.devicePixelRatio)+'dppx)');mq.addEventListener('change',rust)}catch{}}
 addEventListener('resize',plan);
 window.visualViewport?.addEventListener('resize',plan);
 addEventListener('orientationchange',rust);
 screen.orientation?.addEventListener?.('change',rust);
 for(const n of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,rust);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)rust()});
 addEventListener('pageshow',rust);
 oud=sleutel();volgDpr();
 // Tijdens het spelen kleurt de rand van het toestel (statusbalk, werkbalk) mee met het donkere scherm.
 const kleur=document.querySelector('meta[name=theme-color]');
 if(kleur){
  const rustig=kleur.content;
  const zet=()=>{const c=document.documentElement.classList.contains('fg-playing')||document.body?.classList.contains('playing')?'#05070b':rustig;if(kleur.content!==c)kleur.content=c};
  const mo=new MutationObserver(zet);
  mo.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  if(document.body)mo.observe(document.body,{attributes:true,attributeFilter:['class']});
  zet();
 }
 window.PF_SCREEN={dpr,read,pixels,limit:n=>{if(n>0)grens=n},onChange:f=>{luisteraars.add(f);return ()=>luisteraars.delete(f)}};
})();
