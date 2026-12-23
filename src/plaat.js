// PocketFold 10.23 · de portretplaat, voor elke console gelijk. Drie stukken: bovenrand, schermrand en de rest. Alleen de
// schermrand rekt vrij mee, zodat de skin elk telefoonscherm vult zonder dat de tekening of de knoppen vervormen.
window.PF_PLAAT||(window.PF_PLAAT={
 // M = maten van de plaat (skins.json), w x h = het speelvlak, safe = inkepingen. M.k = [minst, liefst, meest, uiterst]:
 // hoeveel de vaste stukken in de hoogte mee mogen rekken; M.open = liefste hoogte van de schermopening, in plaatpixels.
 reken(M,w,h,safe){
  const d=PF_SCREEN.dpr(),rond=v=>Math.round(v*d)/d,klem=(v,a,b)=>Math.min(b,Math.max(a,v)),bw=w-safe.l-safe.r,bh=h-safe.t-safe.b;
  const [sx0,sy0,sx1,sy1]=M.scherm,[r0,r1]=M.rails,vast=M.h-(sy1-sy0),rand=sy1-sy0-(r1-r0),breed=sx1-sx0,omin=breed/1.5,[k0,k1,k2,k3]=M.k;
  let schaal=bw/M.w,T=bh/schaal,k=k1,o=klem(T-vast*k,omin,M.open);
  k=klem((T-o)/vast,k0,k2);o=klem(T-vast*k,omin,breed);k=klem((T-o)/vast,k,k3);
  if(vast*k+o>T+.5){ // een halve plaatpixel speling voor afronding
   schaal=bh/(vast+omin);k=1;o=omin}
  const mid=o-rand*k,b=M.w*schaal,hoog=(vast*k+o)*schaal,x0=rond(safe.l+(bw-b)/2),y0=rond(safe.t+(bh-hoog)/2);
  const Y=v=>y0+schaal*(v<=r0?v*k:v>=r1?r0*k+mid+(v-r1)*k:r0*k+mid*(v-r0)/(r1-r0)),X=v=>x0+v*schaal;
  const terug=y=>{const v=(y-y0)/schaal;return v<=r0*k?v/k:v>=r0*k+mid?r1+(v-r0*k-mid)/k:r0+(v-r0*k)*(r1-r0)/mid};
  return {schaal,k,o,x0,y0,breed:rond(b),X,Y,terug,rond,grens:[0,r0,r1,M.h].map(v=>rond(Y(v))),vak:[X(sx0),Y(sy0),breed*schaal,o*schaal]};
 },
 // De plaat zelf, achter de knoppen: een wazige kopie voor de randen en de drie stukken.
 maak(){
  const e=document.createElement('div');e.id='pf-portret';e.setAttribute('aria-hidden','true');e.innerHTML='<i class="achter"></i><i></i><i></i><i></i>';return e;
 },
 teken(laag,M,g){
  [...laag.children].slice(1).forEach((e,i)=>{
   const van=[0,...M.rails][i],tot=[...M.rails,M.h][i],hh=g.grens[i+1]-g.grens[i],vol=hh*M.h/(tot-van);
   e.style.cssText=`left:${g.x0}px;width:${g.breed}px;top:${g.grens[i]}px;height:${hh}px;background-size:100% ${vol}px;background-position:0 ${-van*vol/M.h}px`;
  });
 },
 beeld(laag,url,mini){laag.style.setProperty('--plaat',`url("${url}")`);laag.firstChild.style.backgroundImage=`url("${mini}")`},
});
