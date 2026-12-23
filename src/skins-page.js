 // PocketFold 10.23 · Skins-pagina: kies een console en daarna de skin. De schakelaar kiest voor alle consoles tussen Fold- en portretskins. De keuze staat in pf112.skin.<console>,
 // dezelfde plek als de skinkeuze in het spelmenu.
 let skinPage=null;
 if(!studio&&id('skin-shop')&&id('skins')){
  const SKINS=SKIN_NAMES,shop=id('skin-shop'),gba=[id('su-panel'),id('skins')].filter(Boolean);
  const chips=document.createElement('div'),grid=document.createElement('div');
  chips.className='pf119-chips';chips.setAttribute('role','tablist');grid.className='pf119-skins';grid.setAttribute('role','radiogroup');
  for(const e of [chips,grid])e.setAttribute('data-no-lang','');
  const rij=document.createElement('div');rij.className='pf110-row pf-panel pf122-telefoon';rij.setAttribute('data-no-lang','');
  rij.innerHTML='<label for="pf122-telefoon"><b></b><small></small></label><input type="checkbox" id="pf122-telefoon" role="switch">';
  const vink=rij.querySelector('input');vink.onchange=()=>portret.schakel(vink.checked);
  const codes=Object.keys(systems).filter(k=>k==='gba'||SKINS[k]||portret?.lijst(k).length);
  let now=null;
  const chosen=k=>{let v='';try{v=localStorage.getItem('pf112.skin.'+k)}catch{}return SKINS[k].some(s=>s[0]===v)?v:SKINS[k][0][0]};
  const button=code=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.dataset.code=code;b.textContent=names[code];b.onclick=()=>pick(code);return b};
  chips.append(...codes.map(button));
  function pick(code){
   now=code;
   for(const b of chips.children)b.setAttribute('aria-selected',String(b.dataset.code===code));
   const staand=!!portret?.aan()&&portret.lijst(code).length>0,geen=!staand&&code!=='gba'&&!SKINS[code];
   for(const e of gba)e.style.display=code==='gba'&&!staand?'':'none';
   rij.hidden=!portret;vink.checked=staand;
   rij.querySelector('b').textContent=t('Ik heb geen Fold','I don’t have a Fold','No tengo un Fold','Ich habe kein Fold');
   rij.querySelector('small').textContent=t('Portretskins voor een gewone telefoon. Je houdt hem rechtop; liggend zie je de gewone weergave.','Portrait skins for a regular phone. Hold it upright; in landscape you see the normal view.','Skins verticales para un teléfono normal. Sujétalo en vertical; en horizontal verás la vista normal.','Hochformat-Skins für ein normales Handy. Halte es aufrecht; im Querformat siehst du die normale Ansicht.');
   // PSP en PS Vita hebben alleen portretskins
   if(geen)rij.querySelector('small').textContent+=' '+t('Voor deze console zijn er alleen portretskins.','This console only has portrait skins.','Esta consola solo tiene skins verticales.','Für diese Konsole gibt es nur Hochformat-Skins.');
   grid.hidden=geen||code==='gba'&&!staand;grid.classList.toggle('portret',staand);grid.replaceChildren();
   if(grid.hidden)return;
   grid.setAttribute('aria-label',t('Skins voor ','Skins for ','Skins para ','Skins für ')+names[code]);
   const files=staand?(code==='gbc'?'gb':code)+'-portret':{nds:'ds','3ds':'3ds'}[code]||code;
   for(const [skin,name] of staand?portret.lijst(code).map(s=>[s.id,s.name]):SKINS[code]){
    const b=document.createElement('button'),img=document.createElement('img'),n=document.createElement('span'),use=document.createElement('small');
    b.type='button';b.setAttribute('role','radio');b.dataset.skin=skin;
    img.src=pfAsset(files+'-'+skin+'-mini.webp');img.alt='';img.loading='lazy';img.decoding='async';n.textContent=name;
    use.textContent=t('In gebruik','In use','En uso','In Gebrauch');
    b.append(img,n,use);b.onclick=()=>{if(staand){portret.kies(skin,code);return}try{localStorage.setItem('pf112.skin.'+code,skin)}catch{}markSkin()};
    grid.append(b);
   }
   markSkin();
  }
  function markSkin(){const v=now==='gba'||portret?.aan()?portret.keuze(now)?.id:chosen(now);for(const b of grid.children)b.setAttribute('aria-checked',String(b.dataset.skin===v))}
  shop.insertBefore(chips,gba[0]);chips.after(rij);portret?.bij(()=>{if(now)pick(now)});id('skins').after(grid);
  skinPage={
   // alleen consoles die bij Opties aan staan; begint bij de console waar je vandaan komt
   sync(){
    const on=codes.filter(k=>enabled[k]!==false);
    for(const b of chips.children)b.hidden=!on.includes(b.dataset.code);
    if(on.length&&!on.includes(now))pick(on.includes(last)?last:on[0]);
   },
   text(){if(now)pick(now)}
  };
  skinPage.sync();
  new MutationObserver(()=>skinPage.sync()).observe(bar,{subtree:true,attributes:true,attributeFilter:['aria-current','hidden']});
  document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(()=>skinPage.text())});
 }
