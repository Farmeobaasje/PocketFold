 // PocketFold 10.23 · portretskins voor telefoons zonder vouwscherm op de GBA-pagina. De schakelaar staat op de Skins-pagina.
 // De plaat zelf wordt berekend in plaat.js, net als bij de andere consoles. Liggend blijft de Fold-skin in beeld.
 const portret=(()=>{
  const LIJST=PORTRET_LIST,M={...LIJST.maten.alle,...LIJST.maten.gba},lijst=c=>LIJST[c==='gbc'?'gb':c]||[],SKINS=lijst('gba'),speel=studio?null:id('play-root');
  if(!speel)return null;
  const lees=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},schrijf=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  const aan=()=>lees('pf122.telefoon','0')==='1';
  const keuze=(c='gba')=>{const v=lees('pf122.portret.'+c,'');return lijst(c).find(s=>s.id===v)||lijst(c)[0]};
  const laag=PF_PLAAT.maak();speel.prepend(laag);
  // iPhone kent geen echt volledig scherm: de knop daarvoor zou dan alleen over het spel hangen.
  speel.toggleAttribute('data-geen-volledig',!speel.requestFullscreen);
  const fit=id('fit'),maat=id('button-size');
  const zet=(k,v)=>{k='--pp-'+k;if(speel.style.getPropertyValue(k)!==v)speel.style.setProperty(k,v)};
  let toon='';
  function plaats(){
   const w=speel.clientWidth,h=speel.clientHeight,laat=speel.dataset.layout;
   if(!aan()||!laat||laat==='page'||laat==='desktop'||h<=w){if(toon){toon='';delete speel.dataset.portret}return}
   const s=keuze(),g=PF_PLAAT.reken(M,w,h,PF_SCREEN.read().safe),{schaal,k,X,Y,rond}=g,[sx0,sy0,sx1,sy1]=M.scherm,breed=sx1-sx0;
   PF_PLAAT.teken(laag,M,g);
   if(toon!==s.id){
    toon=s.id;PF_PLAAT.beeld(laag,pfAsset('gba-portret-'+s.id+'.webp'),pfAsset('gba-portret-'+s.id+'-mini.webp'));
    zet('glow',s.glow);zet('bg',s.bg);speel.dataset.portret=s.id;
   }
   // Spelbeeld: 3:2 in de opening. "Vullen" mag tot de verhouding van de tekening, niet verder.
   const gw=breed*schaal,gh=gw/1.5,sy=fit?.value==='original'?1:Math.min(g.o*schaal,gw*(sy1-sy0)/breed)/gh;
   zet('spel',gw+'px');zet('cx',X((sx0+sx1)/2)+'px');zet('cy',(Y(sy0)+Y(sy1))/2+'px');zet('sy',String(sy));zet('menu',rond(Y(M.scharnier))+'px');
   const f=({S:.92,M:1,L:1.12})[maat?.value]||1;
   for(const n of ['dpad','a','b','l','r','select','start','menu','fast']){
    const [cx,cy,cw,ch]=M[n],g=n==='dpad'||n==='a'||n==='b'?f:1;
    // Kleine knoppen houden een raakvlak van minstens 40 px, zonder over hun buren te vallen.
    const min=n==='menu'||n==='fast'?Math.min(40,220*schaal):40;
    zet(n+'-x',X(cx)+'px');zet(n+'-y',Y(cy)+'px');zet(n+'-w',Math.max(min,cw*schaal*g)+'px');zet(n+'-h',Math.max(40,ch*schaal*k*g)+'px');
   }
   zet('letter',Math.min(30,Math.max(12,66*schaal))+'px');
  }
  let wacht=0;const plan=()=>{if(!wacht)wacht=requestAnimationFrame(()=>{wacht=0;plaats()})};
  PF_SCREEN.onChange(plan);new ResizeObserver(plan).observe(speel);
  new MutationObserver(plaats).observe(speel,{attributes:true,attributeFilter:['data-layout','data-size','class']});
  for(const e of [fit,maat])e?.addEventListener('change',plan);
  id('reset-controls')?.addEventListener('click',()=>setTimeout(plaats,300));
  const luister=new Set(),meld=()=>{plaats();for(const f of luister)f()};
  const api={aan,keuze,
   schakel(v){schrijf('pf122.telefoon',v?'1':'0');meld()},
   lijst,
   kies(v,c='gba'){
    schrijf('pf122.portret.'+c,v);meld();
    if(c==='gba'&&speel.classList.contains('sheet-open'))id('sheet-close')?.click();
   },
   bij:f=>luister.add(f)};
  // "Volgende skin" in het spelmenu bladert door de skins die je ook echt ziet.
  document.addEventListener('click',e=>{
   if(!e.target.closest?.('#next-skin')||!speel.dataset.portret)return;
   e.preventDefault();e.stopImmediatePropagation();
   api.kies(SKINS[(SKINS.indexOf(keuze())+1)%SKINS.length].id);
  },true);
  addEventListener('storage',e=>{if(e.key==='pf122.telefoon'||e.key==='pf122.portret.gba')meld()});
  plaats();return api;
 })();
