 const feedback=document.createElement('p');
 feedback.textContent=t('Trillen bij aanraking','Touch vibration','Vibración táctil','Vibration bei Berührung');
 panel.append(feedback);
 for(const code of Object.keys(systems)){
  if(code==='gba')continue;
  const row=document.createElement('label'),select=document.createElement('select');
  const storage='pf106.haptic.'+code;
  select.id='buzz-'+code;
  for(const [ms,label] of [[0,t('Uit','Off','No','Aus')],[8,t('Kort','Short','Corta','Kurz')],[12,t('Normaal','Normal','Normal','Normal')],[22,t('Lang','Long','Larga','Lang')]])select.add(new Option(label,ms));
  function refresh(){try{select.value=localStorage.getItem(storage)??'12'}catch{select.disabled=true}}
  refresh();
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',e=>{if(!e.key||e.key===storage)refresh()});
  select.style.cssText='max-width:54%;min-height:40px;padding:4px 12px;border:1px solid #ffffff24;background:#222b3b;color:white;border-radius:10px;font:inherit';
  select.onchange=()=>{
   try{localStorage.setItem(storage,select.value);if(select.value!=='0')pfPulse(code)}
   catch{refresh();feedback.textContent=t('Opslaan geblokkeerd','Storage blocked','Almacenamiento bloqueado','Speichern blockiert')}
  };
  row.append(systems[code],select);panel.append(row);
 }
 if(typeof navigator.vibrate!=='function')feedback.textContent+=' · '+t('Niet beschikbaar in deze browser','Unavailable in this browser','No disponible en este navegador','In diesem Browser nicht verfügbar');
