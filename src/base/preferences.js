(function(){
 const root=document.documentElement;
 const studio=document.getElementById('labBox')!==null;
 const page=studio?location.search.slice(1):'gba';
 // Bezoekersteller: alleen welke pagina openging. De server bewaart alleen aantallen.
 fetch(new URL(studio?'../api.php?route=visit':'api.php?route=visit',location.href),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page})}).catch(()=>{});
 const key='pocketfold.emulators.v1', systems={gba:'GBA',psp:'PSP',vita:'PS Vita'};
 let lang='nl';try{lang=localStorage.getItem('foldgba-language')||'nl'}catch{}
 const t=(nl,en,es,de)=>({nl,en,es,de}[lang]||nl);
 const title=t('Emulators','Emulators','Emuladores','Emulatoren');
 const caption=t('Kies wat je in deze browser wilt zien. Spellen en saves blijven bewaard.','Choose what appears in this browser. Games and saves are kept.','Elige qué mostrar en este navegador. Se conservan los juegos y las partidas.','Wähle die sichtbaren Systeme in diesem Browser. Spiele und Spielstände bleiben erhalten.');
 const disabled=t('Deze emulator staat uit.','This emulator is disabled.','Este emulador está desactivado.','Dieser Emulator ist ausgeschaltet.');
 const config=t('Instellingen','Settings','Ajustes','Einstellungen');
 const change=t('Emulators instellen','Manage emulators','Configurar emuladores','Emulatoren einstellen');
 const panel=document.createElement('details');panel.id='pf105-pref';
 panel.innerHTML='<summary><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="5"/><path d="M5 12h6M8 9v6m6-2h2m1-3h2"/></svg> '+title+'</summary><p>'+caption+'</p>';
 const style=document.createElement('style');style.textContent=`
 #pf105-pref{width:100%;margin:12px auto;border:1px solid #ffffff1f;border-radius:14px;background:#1a2131;padding:14px 18px;font:550 15px/1.4 system-ui;color:#f5f6ff}
 #pf105-pref summary svg{vertical-align:middle;margin-right:6px}#pf105-pref summary{cursor:pointer;min-height:24px;line-height:24px;color:inherit}
 #pf105-pref p{margin:12px 0;color:#b9c3d6;font:400 14px/1.5 system-ui}
 #pf105-pref label,#workspace #settings #pf105-pref label{display:flex;align-items:center;justify-content:space-between;margin:0;padding:10px 0;min-height:52px;color:white;border-top:1px solid #ffffff12;cursor:pointer;font:550 15px system-ui}
 #pf105-pref input[type=checkbox],#workspace #settings #pf105-pref input[type=checkbox]{appearance:none;display:block;width:46px;min-width:46px;min-height:26px;height:26px;cursor:pointer;background:#48516a;border-radius:20px;position:relative;margin:0;padding:0;border:0}
 #pf105-pref input[type=checkbox]::before{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:white;transition:translate .15s}
 #pf105-pref input[type=checkbox]:checked,#workspace #settings #pf105-pref input[type=checkbox]:checked{background:#8352dd}
 #pf105-pref input[type=checkbox]:checked::before{translate:20px 0}
 #pf105-nav{display:flex;gap:4px;padding:4px;background:#18202f;border:1px solid #ffffff16;border-radius:28px;width:fit-content;margin:0 auto 18px;max-width:100%;flex-wrap:wrap;justify-content:center}
 #pf105-nav a{color:#dbe1fa;padding:9px clamp(8px,2.2vw,17px);border-radius:24px;text-decoration:none;font:550 14px system-ui}
 #pf105-nav a[aria-current]{background:linear-gradient(112deg,#6944dc,#9654ba 50%,#df922f);color:#fff}
 #pf105-off{padding:22px;text-align:center;border-radius:14px;border:1px solid #ffffff22;background:#171e2e;color:white}
 #pf105-off button{margin:12px auto 0;display:block}
 html[data-pf105-off=yes] #workspace #shelf>:not(#pf105-off,#pf105-nav),html[data-pf105-off=yes] #home,html[data-pf105-off=yes] #start-game,html[data-pf105-off=yes] #enter-play,html[data-pf105-off=yes] #tab-skin-shop,html[data-pf105-off=yes] #skin-shop,html body [data-pf105-hide=yes]{display:none!important}
 html[data-pf105-off=yes] #tabs{grid-template-columns:repeat(3,minmax(0,1fr))}
 #pf105-config{border-radius:23px;background:transparent;border:0;min-height:37px;font-size:19px;color:#c5ccda;padding:2px 10px}
 #pf105-dialog{width:min(94vw,480px);background:#101622;color:white;padding:16px;border:1px solid #ffffff29}
 #pf105-dialog::backdrop{background:#060911b8}
 #pf105-dialog form{display:flex;align-items:center;justify-content:space-between}
 #pf105-dialog form button{font-size:20px;min-width:42px}
 `;document.head.append(style);
 const off=document.createElement('div');off.id='pf105-off';off.hidden=true;
 off.textContent=disabled;
 const open=document.createElement('button');open.textContent=change;off.append(open);
 let show;
 if(studio){
  const btn=document.createElement('button');btn.id='pf105-config';btn.textContent='⚙';btn.title=config;btn.setAttribute('aria-label',config);
  document.querySelector('header nav').append(btn);
  const dialog=document.createElement('dialog');dialog.id='pf105-dialog';
  dialog.innerHTML='<form method="dialog"><b>'+config+'</b><button aria-label="×">×</button></form>';
  dialog.append(panel);document.body.append(dialog);document.querySelector('main').prepend(off);
  btn.onclick=show=()=>{panel.open=true;dialog.showModal()};
 }else{
  const settings=document.getElementById('settings'),shelf=document.getElementById('shelf');
  const version=settings?.querySelector(':scope > small');if(version&&/^PocketFold [0-9.]+$/.test(version.textContent.trim()))version.textContent='PocketFold 10.5';
  if(settings)settings.querySelector('details')?.before(panel);
  if(!panel.isConnected)(settings||document.querySelector('main')||document.body).append(panel);
  const nav=document.createElement('div');nav.id='pf105-nav';
  nav.innerHTML='<a href="index.php" aria-current="page">GBA</a><a href="pf10/?psp">PSP</a><a href="pf10/?vita">PS Vita</a><a href="pf10/?lab">Lab</a>';
  if(shelf)shelf.prepend(nav,off);
  show=()=>{document.getElementById('tab-settings')?.click();panel.open=true;panel.scrollIntoView({block:'center'})};
 }
 open.onclick=()=>show();
 let enabled={};
 function read(){
  let stored;try{stored=JSON.parse(localStorage.getItem(key))}catch{}
  for(const id of Object.keys(systems))enabled[id]=stored?.[id]!==false;
 }
 function links(){
  for(const link of document.querySelectorAll('a[href],button[data-console],button[data-engine]')){
   let id=link.dataset.console||link.dataset.engine;
   if(link.tagName==='A'){
    const url=new URL(link.href,location.href);
    if(url.origin!==location.origin)continue;
    if(/\/pf10\/(index\.php)?$/.test(url.pathname))id=url.search.slice(1);
    else if(studio&&link.closest('header nav')&&url.pathname.endsWith('/index.php'))id='gba';
    else if(link.closest('#pf105-nav'))id='gba';
   }
   if(!['gba','psp','vita','lab'].includes(id))continue;
   const duplicate=!studio&&document.querySelector('#pf105-nav')&&id!=='gba'&&!link.closest('#pf105-nav');
   link.dataset.pf105Hide=(enabled[id]===false||duplicate)?'yes':'no';
  }
 }
 function update(){
  for(const input of panel.querySelectorAll('input'))input.checked=enabled[input.value];
  const hide=enabled[page]===false;
  root.dataset.pf105Off=hide?'yes':'no';off.hidden=!hide;links();
  if(hide&&!studio&&document.getElementById('tab-skin-shop')?.getAttribute('aria-pressed')==='true')document.getElementById('tab-settings')?.click();
 }
 read();
 for(const [id,name] of Object.entries(systems)){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.setAttribute('role','switch');input.value=id;
  label.append(name,input);panel.append(label);
  input.onchange=()=>{
   read();enabled[id]=input.checked;
   try{localStorage.setItem(key,JSON.stringify(enabled))}
   catch{panel.querySelector('p').textContent=t('Opslaan is geblokkeerd.','Storage is blocked.','Almacenamiento bloqueado.','Speichern blockiert.');read()}
   update();
  };
 }
 update();
 if(!studio)new MutationObserver(ms=>{if(ms.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&(n.matches('a,button')||n.querySelector('a,button')))))links()}).observe(document.body,{childList:true,subtree:true});
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null){read();update()}});
 window.addEventListener('pageshow',()=>{read();update()});
})();
