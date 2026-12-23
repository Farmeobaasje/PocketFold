 const baseURL=new URL(studio?'../':'./',location.href);
 const host=document.createElement('div');host.id='pf106-header';
 const bar=host.attachShadow({mode:'open'});bar.innerHTML=MARKUP;
 const find=sel=>bar.querySelector(sel);
 const tabs=[...bar.querySelectorAll('[data-tab]')];
 const platforms=[...bar.querySelectorAll('[data-system]')];
 const id=s=>document.getElementById(s);
 root.classList.add('pf106');document.body.prepend(host);
 function size(){root.style.setProperty('--bar-height',host.offsetHeight+'px')}
 if(window.ResizeObserver)new ResizeObserver(size).observe(host);
 size();
 find('img').src=new URL('pocket-192.png',baseURL).href;
 const route=x=>new URL(x==='gba'?'index.php':'pf10/?'+x,baseURL).href;
 let last='gba';
 try{last=sessionStorage.getItem('pf106.last')||'gba'}catch{}
 if(!Object.hasOwn(systems,last))last='gba';
 function remember(name){if(!Object.hasOwn(systems,name))return;last=name;try{sessionStorage.setItem('pf106.last',name)}catch{}}
 function mark(el,on){if(on)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')}
 const banner=studio?document.querySelector('#home .hero'):document.createElement('div');
 if(!studio){
  banner.innerHTML='<div><span>mGBA / EmulatorJS</span><h1>Game Boy Advance</h1><p></p></div>'+"<svg class=\"console\" viewBox=\"0 0 280 146\" aria-hidden=\"true\">\n<defs><linearGradient id=\"rim\"><stop stop-color=\"#b48bff\"/><stop offset=\".54\" stop-color=\"#deb0ec\"/><stop offset=\"1\" stop-color=\"#ffc16b\"/></linearGradient><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#372470\"/><stop offset=\"1\" stop-color=\"#fa9576\"/></linearGradient></defs>\n<g fill=\"#191a31\" stroke=\"url(#rim)\" stroke-width=\"2.6\"><rect x=\"5\" y=\"10\" width=\"270\" height=\"126\" rx=\"43\"/><rect x=\"59\" y=\"21\" width=\"162\" height=\"104\" rx=\"7\"/><path d=\"M29 40h10v10h10v10H39v10H29V60H19V50h10Z\"/><circle cx=\"34\" cy=\"94\" r=\"13\"/><circle cx=\"246\" cy=\"94\" r=\"13\" class=\"rightStick\"/><circle cx=\"245\" cy=\"41\" r=\"5\"/><circle cx=\"245\" cy=\"69\" r=\"5\"/><circle cx=\"231\" cy=\"55\" r=\"5\"/><circle cx=\"259\" cy=\"55\" r=\"5\"/></g>\n<rect x=\"65\" y=\"27\" width=\"150\" height=\"92\" rx=\"4\" fill=\"url(#sky)\"/><circle cx=\"163\" cy=\"69\" r=\"21\" fill=\"#ffce88\"/><path d=\"M65 85l34-29 37 34 15-12 15 9 23-22 26 21v31H65Z\" fill=\"#62438e\"/><path d=\"M65 75l49 21 21-9 28 12 52-20v40H65Z\" fill=\"#251e4b\"/><path d=\"M120 119l40-20-20 1 11-2 16 1-27 20\" fill=\"#d997d9\"/></svg>";
  banner.id='pf-empty';
  id('featured').before(banner);
 }else if(page==='lab'){
  id('labBox').prepend(banner);
  id('kicker').textContent='PocketFold / Lab';
  id('title').textContent='Performance Lab';
  id('labBox').querySelector('.heading h1').textContent='Apparaat';
 }
 banner.classList.add('pf-banner');
 banner.setAttribute('data-no-lang','');
 function bannerText(){
  banner.querySelector('p').textContent={
   gba:t('Open een GBA-game of kies een titel uit je bibliotheek.','Open a GBA game or choose a title from your library.','Abre un juego de GBA o elige uno de tu biblioteca.','Öffne ein GBA-Spiel oder wähle eines aus deiner Bibliothek.'),
   psp:t('Open een PSP-game of kies je map met ISO- en CSO-bestanden.','Open a PSP game or choose your ISO and CSO folder.','Abre un juego de PSP o la carpeta con archivos ISO y CSO.','Öffne ein PSP-Spiel oder deinen ISO- und CSO-Ordner.'),
   vita:t('Open een Vita-game of importeer je firmwaremappen.','Open a Vita game or import your firmware folders.','Abre un juego de Vita o importa el firmware.','Öffne ein Vita-Spiel oder importiere die Firmware.'),
   gb:t('Open je Game Boy-spellen. In 4K verfijnd, met jouw skin.','Open your Game Boy games. Refined to 4K, with your own skin.','Abre tus juegos de Game Boy. Refinados a 4K, con tu propia skin.','Öffne deine Game Boy-Spiele. In 4K verfeinert, mit deinem eigenen Skin.'),
   gbc:t('Open je Game Boy Color-spellen. In 4K verfijnd, met jouw skin.','Open your Game Boy Color games. Refined to 4K, with your own skin.','Abre tus juegos de Game Boy Color. Refinados a 4K, con tu propia skin.','Öffne deine Game Boy Color-Spiele. In 4K verfeinert, mit deinem eigenen Skin.'),
   nes:t('Open je NES-spellen. In 4K verfijnd, met jouw skin.','Open your NES games. Refined to 4K, with your own skin.','Abre tus juegos de NES. Refinados a 4K, con tu propia skin.','Öffne deine NES-Spiele. In 4K verfeinert, mit deinem eigenen Skin.'),
   snes:t('Open je SNES-spellen. In 4K verfijnd, met jouw skin.','Open your SNES games. Refined to 4K, with your own skin.','Abre tus juegos de SNES. Refinados a 4K, con tu propia skin.','Öffne deine SNES-Spiele. In 4K verfeinert, mit deinem eigenen Skin.'),
   nds:t('Open een DS-spel of kies een titel uit je bibliotheek.','Open a DS game or choose a title from your library.','Abre un juego de DS o elige uno de tu biblioteca.','Öffne ein DS-Spiel oder wähle eines aus deiner Bibliothek.'),
   '3ds':t('Open een ontsleuteld 3DS-spel (.3ds, .cci, .cxi of .cia).','Open a decrypted 3DS game (.3ds, .cci, .cxi or .cia).','Abre un juego de 3DS descifrado (.3ds, .cci, .cxi o .cia).','Öffne ein entschlüsseltes 3DS-Spiel (.3ds, .cci, .cxi oder .cia).'),
   lab:t('Controleer welke functies je browser en apparaat ondersteunen.','Check which features your browser and device support.','Consulta las funciones de tu navegador y dispositivo.','Prüfe die Funktionen deines Browsers und Geräts.')
  }[page];
 }
 if(!studio){
  const legacy=()=>{
   for(const node of document.querySelectorAll('body > :is(div,span,strong,b),#workspace > :is(div,span,strong,b),#shelf > :is(div,span,strong,b),:is(body,#workspace,#shelf) > :is(div,nav,section,main) :is(span,b,strong,em,div,small,li,[role=tab],[aria-current])')){
    if(node.closest('#pf-empty,#featured,#library,#settings,#more,#skin-shop,#player,#pf105-pref,#pf105-off,#pf106-header,footer,dialog,.tools')||node.childElementCount>7)continue;
    if(/^gba$/i.test(node.textContent.trim()))node.setAttribute('data-old-pf','');
   }
  };
  legacy();
  new MutationObserver(list=>{
   if(list.some(m=>[...m.addedNodes].some(n=>/\bGBA\b/i.test(n.textContent||''))))legacy()
  }).observe(document.body,{childList:true,subtree:true});
 }
 function text(){
  try{lang=localStorage.getItem('foldgba-language')||'nl'}catch{}
  bannerText();
  const labels=[t('Games','Games','Juegos','Spiele'),'Skins',t('Opties','Options','Opciones','Optionen'),t('Meer','More','Más','Mehr')];
  tabs.forEach((b,i)=>b.querySelector('span').textContent=labels[i]);
  find('#tagline').textContent=t('Jouw games. Klap open en speel.','Your games. Unfold and play.','Tus juegos. Despliega y juega.','Deine Spiele. Aufklappen und losspielen.');
  find('#local').textContent=t('Lokale opslag','Local storage','Datos locales','Lokal');
  find('#device').textContent=t('Op dit apparaat','On this device','En este dispositivo','Auf diesem Gerät');
  find('#gear').setAttribute('aria-label',t('Emulators instellen','Manage emulators','Configurar emuladores','Emulatoren einstellen'));
  find('#gear').title=find('#gear').ariaLabel;
 }
 text();document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(text)});
 function activeTab(){
  return studio?(page==='lab'?'more':'shelf'):tabs.find(b=>id('tab-'+b.dataset.tab)?.getAttribute('aria-pressed')==='true')?.dataset.tab||'shelf'
 }
 let incoming=!studio&&/^#pf-(settings|skin-shop|more)$/.test(location.hash);
 function sync(){
  const current=activeTab();
  if(!incoming&&current==='shelf'&&enabled[page])remember(page);
  for(const tab of tabs){
   mark(tab,tab.dataset.tab===current);
   tab.hidden=tab.dataset.tab==='skin-shop'&&!['gb','gbc','gba','nes','snes','nds','3ds'].some(k=>enabled[k]);
  }
  for(const a of platforms){
   const code=a.dataset.system;
   a.hidden=enabled[code]===false;
   mark(a,code===(studio||current==='shelf'?page:last));
  }
 }
 function gotoTab(name){
  if(name==='shelf'){
   const next=enabled[last]?last:Object.keys(systems).find(k=>enabled[k]);
   if(!next){show();return}
   if(next!==page){location.assign(route(next));return}
   if(studio){scrollTo(0,0);return}
  }
  if(studio){location.assign(route('gba')+'#pf-'+name);return}
  id('tab-'+name)?.click();sync();
 }
 for(const b of tabs)b.onclick=()=>gotoTab(b.dataset.tab);
 for(const a of platforms){
  const code=a.dataset.system;a.href=route(code);
  a.onclick=e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   remember(code);
   if(code===page){e.preventDefault();if(!studio)id('tab-shelf')?.click();window.scrollTo(0,0);sync()}
  }
 }
 find('#gear').onclick=()=>show();
 if(!studio){
  const watch=new MutationObserver(sync);
  for(const b of tabs){const target=id('tab-'+b.dataset.tab);if(target)watch.observe(target,{attributes:true,attributeFilter:['aria-pressed']})}
  const name=location.hash.slice(4);
  if(location.hash.startsWith('#pf-')&&['settings','skin-shop','more'].includes(name)){
   const apply=()=>{
    if(!incoming)return true;
    if(!id('tab-'+name)?.onclick&&root.dataset.ready!=='true')return false;
    incoming=false;history.replaceState(null,'',location.pathname+location.search);
    gotoTab(name);return true
   };
   if(!apply()){
    const ready=new MutationObserver(()=>{if(apply())ready.disconnect()});
    ready.observe(root,{attributes:true,attributeFilter:['data-ready']});
    window.addEventListener('load',()=>{if(apply())ready.disconnect()},{once:true})
   }
  }
 }
 function links(){
  for(const el of document.querySelectorAll('a[href],button,[data-console],[data-engine]')){
   if(el.closest('#hands,#sheet,#play,#pf105-dialog,#pf105-pref,#items,#library,#skins,.pf119-chips,.pf119-skins,footer,#guest'))continue;
   const label=el.textContent.trim().replace(/\s+/g,' ');
   let old=/^(gba|psp|ps vita|vita|lab|ds|3ds|gb|gbc|nes|snes)$/i.test(label);
   if(el.tagName==='A'){
    try{const u=new URL(el.href,location.href);old=old||(u.origin===location.origin&&/\/pf10\/(index\.php)?$/.test(u.pathname)&&/^\?(psp|vita|lab|nds|3ds|gb|gbc|nes|snes)$/.test(u.search))}catch{}
   }
   if(old)el.setAttribute('data-old-pf','');
  }
  for(const nav of document.querySelectorAll('nav,.platforms,.consoles,.systems,.platform-bar,.console-bar')){
   if(nav.querySelector('[data-old-pf]')&&!nav.querySelector('button:not([data-old-pf]),a:not([data-old-pf])'))nav.setAttribute('data-old-pf','')
  }
  sync();
 }
