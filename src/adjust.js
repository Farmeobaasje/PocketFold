// 10.23: portretskin voor PSP en PS Vita, voor een telefoon zonder vouwscherm (schakelaar op de Skins-pagina). Elke knop
// gaat naar zijn getekende plek; zonder schakelaar of liggend blijven de gewone regels van ui.css gelden.
const pfLijst=PORTRET_LIST,pfSkins=pfLijst[kind]||[],pfMaat={...pfLijst.maten.alle,...pfLijst.maten[kind]};
const pfLees=k=>{try{return localStorage.getItem(k)}catch{return null}};
const pfPlek=[['#arrows','dpad',1.12],['#face [data-b]','vlak',1],['.stick[data-stick="0"]','stick0',1],['.stick[data-stick="1"]','stick1',1],['.hinge [data-b=l]','l',1],['.hinge [data-b=r]','r',1],['.sys [data-b=select]','select',1],['.sys [data-b=start]','start',1],['#stop','menu',1],['#full','fast',1],['#sync','sync',1],['#pad','pad',1]];
let pfPlaat=null;
function portretPS(play){
 const w=play.clientWidth,h=play.clientHeight,aan=pfSkins.length&&h>w&&pfLees("pf122.telefoon")==="1";
 if(!aan){
  if(play.dataset.portret){delete play.dataset.portret;pfPlaat.hidden=true;for(const e of play.querySelectorAll("[data-plek]")){delete e.dataset.plek;for(const k of ["left","top","width","height","rotate"])e.style.removeProperty(k)}
   $("picture").style.cssText=""}
  return;
 }
 const s=pfSkins.find(x=>x.id===pfLees("pf122.portret."+kind))||pfSkins[0],M=pfMaat,g=PF_PLAAT.reken(M,w,h,PF_SCREEN.read().safe),px=v=>v+"px";
 if(!pfPlaat){pfPlaat=PF_PLAAT.maak();play.prepend(pfPlaat)}
 if(play.dataset.portret!==s.id){
  const u=n=>new URL("../api.php?route=file&name=src/pf123/"+kind+"-portret-"+s.id+n,location.href).href;
  PF_PLAAT.beeld(pfPlaat,u(".webp"),u("-mini.webp"));play.style.setProperty("--glow",s.glow);play.style.setProperty("--plaatkleur",s.bg);play.dataset.portret=s.id;
  play.toggleAttribute("data-geen-volledig",!document.documentElement.requestFullscreen);
 }
 pfPlaat.hidden=false;PF_PLAAT.teken(pfPlaat,M,g);
 const [vx,vy,vw,vh]=g.vak;$("picture").style.cssText=`inset:auto;left:${vx}px;top:${vy}px;width:${vw}px;height:${vh}px`;
 play.style.setProperty("--letter",px(Math.min(30,Math.max(12,66*g.schaal))));play.style.setProperty("--klein",px(Math.min(16,Math.max(8,40*g.schaal))));
 play.style.setProperty("--balk",px(g.Y(46)));play.style.setProperty("--balk-r",px(w-g.X(1484)));
 const vlak=["triangle","square","circle","cross"];
 for(const [kies,naam,ruim] of pfPlek)[...play.querySelectorAll(kies)].forEach((e,i)=>{
  const plek=naam==="vlak"?M[vlak[i]]:M[naam];e.dataset.plek=plek?naam:"geen";if(!plek)return;
  const [cx,cy,cw,ch]=plek,stick=naam.startsWith("stick"),schuin=M.schuin&&(naam==="select"||naam==="start");
  // Kleine knoppen krijgen een raakvlak van minstens 40 px; een stick is ruimer dan zijn tekening, zodat je duim past.
  let b=cw*g.schaal*ruim,l=ch*g.schaal*g.k*ruim;
  if(stick){e.style.setProperty("--dop",px(b*(naam==="stick0"&&kind==="psp"?.8:.6)));b=l=Math.max(64,b*1.25)}
  else if(naam!=="dpad"&&naam!=="pad"){b=Math.max(40,b);l=Math.max(schuin?30:40,l)}
  for(const [k,v] of [["left",g.X(cx)],["top",g.Y(cy)],["width",b],["height",l]])e.style[k]=px(v);
  e.style.rotate=schuin?M.schuin+"deg":"";
 });
}
addEventListener("storage",e=>{if(e.key?.startsWith("pf122."))adjust()});
// De speler zet de actieknoppen er pas bij het starten in: dan krijgen ze meteen hun plek.
if($("face"))new MutationObserver(()=>adjust()).observe($("face"),{childList:true});
function adjust(){
 const play=$("play");
 if(play.hidden)return;
 portretPS(play);
 let seg;
 try{seg=Array.from(window.viewport?.segments||window.getWindowSegments?.()||[]).sort((a,b)=>a.top-b.top)}catch{seg=[]}
 const w=play.clientWidth,h=play.clientHeight;
 const y=seg.length===2&&seg[0].bottom<=seg[1].top?(seg[0].bottom+seg[1].top)/2-play.getBoundingClientRect().top:0;
 const split=y>.35*h&&y<.65*h?y:h*.5;
 const style=getComputedStyle(play);
 const inset=k=>parseFloat(style.getPropertyValue("--safe-"+k))||0;
 const bottom=h-split,bar=Math.min(23,bottom*.096),room=bottom-bar-inset("bottom")-10;
 const edge=Math.max(inset("left"),inset("right"),5),side=w*.17;
 const wide=w>=530&&room<233;
 const d=wide?Math.min(room*.95,(w*.35-edge-10)/1.69,155):Math.min(room*.57,w*.30,w*.32-edge*2,198);
 const stick=wide?d*.66:Math.min(room*.365,d*.78,122);
 const mid=bar+5+room/2,dx=wide?edge+d/2:side;
 for(const [key,value] of Object.entries({fold:split,halfbar:bar,room,mid,diam:d,stick,side:dx,"joy-x":wide?edge+d+6+stick/2:side,"group-y":wide?mid:mid-room*.20,"stick-y":wide?mid:mid+room*.30})){
   play.style.setProperty("--"+key,value+"px");
 }
}
const settle105=()=>{adjust();requestAnimationFrame(adjust);setTimeout(adjust,240)};
document.addEventListener("fullscreenchange",settle105);
PF_SCREEN.onChange(settle105);
if(window.ResizeObserver)new ResizeObserver(adjust).observe($("play"));
