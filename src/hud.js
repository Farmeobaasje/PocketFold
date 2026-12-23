
 // PocketFold 10.10 · HUD-laag: beelden, kruimelpad, consolekiezer en mascotte-instelling.
 root.classList.add('pf110');
 const pfAsset=n=>new URL('api.php?route=file&name=src/pf123/'+n,baseURL).href;
 window.PF110_ASSETS=pfAsset('');
 root.style.setProperty('--pf-hero','url("'+pfAsset('pf-hero-bg.webp')+'")');
 root.style.setProperty('--pf-cover','url("'+pfAsset('pf-cover.webp')+'")');
 for(const img of bar.querySelectorAll('img'))img.src=pfAsset('pf-icon-192.webp');
 for(const l of document.querySelectorAll('link[rel~=icon]'))l.remove();
 {const fav=document.createElement('link');fav.rel='icon';fav.type='image/webp';fav.href=pfAsset('pf-icon-192.webp');document.head.append(fav)}
 if(studio)document.body.classList.add('studio110');
 const consoleArt={gb:'pf-console-gb.webp',gbc:'pf-console-gbc.webp',nes:'pf-console-nes.webp',snes:'pf-console-snes.webp',gba:'pf-console-gba.webp',psp:'pf-console-psp.webp',vita:'pf-console-vita.webp',nds:'pf-console-ds.webp','3ds':'pf-console-3ds.webp',lab:'pf-console-vita.webp'};
 function art(box,sys){
  if(!box||box.querySelector(':scope>.pf110-console'))return;
  const img=document.createElement('img');img.className='pf110-console';img.alt='';img.decoding='async';
  img.src=pfAsset(consoleArt[sys]||consoleArt.vita);box.append(img);
 }
 art(banner,page);
 const names={gb:'GB',gbc:'GBC',nes:'NES',snes:'SNES',gba:'GBA',psp:'PSP',vita:'PS Vita',nds:'DS','3ds':'3DS',lab:'Lab'};
 function crumb(){
  const tab=activeTab(),c=find('#crumb');if(!c)return;
  const label=studio||tab==='shelf'?names[page]:{'skin-shop':'Skins',settings:t('Opties','Options','Opciones','Optionen'),more:t('Meer','More','Más','Mehr')}[tab];
  c.replaceChildren('PocketFold / ',Object.assign(document.createElement('b'),{textContent:label}));
 }
 new MutationObserver(crumb).observe(bar,{subtree:true,attributes:true,attributeFilter:['aria-current']});
 document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(()=>{crumb();slider?.text();mascotRow?.text()})});
 // Blokken waar de mascotte op kan staan; mascot.js houdt alleen over wat in beeld en breed genoeg is.
 window.PF110_FLOORS=()=>[find('[data-pf-top]'),...document.querySelectorAll('#shelf>.pf110-slider,#gba-banner,.pf-banner:not(#pf-empty),#home .hero,#home>.panel,#items>.item,#help,.pf111-continue,.pf111-quick,.pf111-quick .q,#labBox #metrics>div,#library>li,#settings,.pf110-row,.pf116-cast label,#settings>section,#settings details,#skin-shop,#skin-shop details,#skins>*,.pf119-skins>*,#more>section,#more .row,#more details,footer')];
 // mascottes: de lijst komt uit mascots.json; elke instelling gebruikt pickMascot en luistert naar pf-mascot
 const mascots=window.PF_MASCOTS=MASCOT_LIST;
 const mascotOn=()=>{try{return localStorage.getItem('pf.mascot')!=='off'}catch{return true}};
 const mascotKind=()=>{let k='';try{k=localStorage.getItem('pf.mascot.kind')}catch{}return mascots.some(m=>m.id===k)?k:mascots[0].id};
 function pickMascot(on,kind){
  try{localStorage.setItem('pf.mascot',on?'on':'off');if(kind)localStorage.setItem('pf.mascot.kind',kind)}catch{}
  window.PocketFoldMascot?.refresh?.();document.dispatchEvent(new Event('pf-mascot'));
 }
 window.addEventListener('storage',e=>{if(e.key==='pf.mascot'||e.key==='pf.mascot.kind')document.dispatchEvent(new Event('pf-mascot'))});
 // consolekiezer op de GBA-gamespagina
 let slider=null;
 if(!studio){
  const shelf=id('shelf');
  if(shelf){
   const el=document.createElement('section');el.className='pf110-slider';el.tabIndex=0;el.setAttribute('aria-roledescription','carrousel');
   el.innerHTML='<button type="button" class="pf110-nav prev">‹</button><div class="pf110-stage"><div class="pf110-track"></div></div><button type="button" class="pf110-nav next">›</button><div class="pf110-dots"></div>';
   el.setAttribute('data-no-lang','');
   const list=[['gb','#9ccf5a','8-bit handheld','Game Boy','.gb · .zip'],['gbc','#c084fc','8-bit colour handheld','Game Boy Color','.gbc · .gb · .zip'],['gba','#a855f7','32-bit handheld','Game Boy Advance','.gba · .zip'],['nes','#ef4444','8-bit console','Nintendo Entertainment System','.nes · .zip'],['snes','#818cf8','16-bit console','Super Nintendo','.sfc · .smc · .zip'],['nds','#f472b6','Dual-screen','Nintendo DS','.nds · .zip'],['3ds','#34d399','Dual-screen 3D','Nintendo 3DS','.3ds · .cci · .cxi · .cia · .3dsx'],['psp','#38bdf8','Widescreen portable','PlayStation Portable','.iso · .cso · .pbp'],['vita','#22d3ee','Dual-analog','PlayStation Vita','.vpk · .zip · spelmap']];
   const track=el.querySelector('.pf110-track'),dots=el.querySelector('.pf110-dots');
   for(const [sys,accent,tag,title,ext] of list){
    const s=document.createElement('article');s.className='pf110-slide';s.dataset.sys=sys;s.dataset.accent=accent;
    const img=document.createElement('img');img.alt='';img.draggable=false;img.src=pfAsset(consoleArt[sys]);
    const meta=document.createElement('div');
    meta.innerHTML='<span class="tag"></span><h2></h2><p></p><a class="pf110-go"></a>';
    meta.querySelector('.tag').textContent=tag;meta.querySelector('h2').textContent=title;meta.querySelector('p').textContent=ext;
    const go=meta.querySelector('a');go.href=route(sys);go.addEventListener('click',e=>{remember(sys);if(sys==='gba'){e.preventDefault();id('library')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}});
    s.append(img,meta);track.append(s);
    const d=document.createElement('button');d.type='button';d.className='pf110-dot';dots.append(d);
   }
   const slides=[...track.children],dl=[...dots.children];let index=0;
   function go(n){
    const vis=slides.filter(s=>enabled[s.dataset.sys]!==false);if(!vis.length){el.hidden=true;return}
    el.hidden=false;index=(n+slides.length)%slides.length;
    let guard=0;while(enabled[slides[index].dataset.sys]===false&&guard++<slides.length)index=(index+(n<index?-1:1)+slides.length)%slides.length;
    track.style.transform='translateX(-'+index*100+'%)';
    slides.forEach((s,i)=>{s.classList.toggle('on',i===index);s.setAttribute('aria-hidden',i!==index);s.querySelector('a').tabIndex=i===index?0:-1});
    dl.forEach((d,i)=>{d.classList.toggle('on',i===index);d.hidden=enabled[slides[i].dataset.sys]===false});
    el.style.setProperty('--accent',slides[index].dataset.accent);
   }
   el.querySelector('.prev').onclick=()=>go(index-1);el.querySelector('.next').onclick=()=>go(index+1);
   dl.forEach((d,i)=>d.onclick=()=>go(i));
   el.addEventListener('keydown',e=>{if(e.target.closest('a'))return;if(e.key==='ArrowLeft'){e.preventDefault();go(index-1)}if(e.key==='ArrowRight'){e.preventDefault();go(index+1)}});
   let sx=null;track.addEventListener('pointerdown',e=>{sx=e.clientX});
   track.addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>45)go(dx<0?index+1:index-1)});
   slider={el,go,text(){
    el.setAttribute('aria-label',t('Kies een console','Choose a console','Elige una consola','Konsole wählen'));
    el.querySelector('.prev').setAttribute('aria-label',t('Vorige console','Previous console','Consola anterior','Vorherige Konsole'));
    el.querySelector('.next').setAttribute('aria-label',t('Volgende console','Next console','Consola siguiente','Nächste Konsole'));
    dl.forEach((d,i)=>d.setAttribute('aria-label',list[i][3]));
    slides.forEach((s,i)=>{s.querySelector('a').textContent=s.dataset.sys!=='gba'?t('Openen','Open','Abrir','Öffnen')+' ▸':t('Naar je bibliotheek','Go to your library','Ir a tu biblioteca','Zur Bibliothek')+' ▾';s.querySelector('p').textContent=list[i][4].replace('spelmap',t('spelmap','game folder','carpeta del juego','Spielordner'))});
   }};
   slider.text();
   const anchor=id('gba-banner')||id('pf-empty');
   (anchor||shelf.firstChild)?.before?anchor.before(el):shelf.prepend(el);
   go(slides.findIndex(s=>s.dataset.sys===page));
  }
 }
SKINS_PAGE // mascotte aan/uit en keuze van het personage bij Opties
 let mascotRow=null;
 if(!studio){
  const settings=id('settings');
  if(settings){
   const row=document.createElement('div');row.className='pf110-row pf-panel';
   row.innerHTML='<label for="pf110-mascot"><b></b><small></small></label><input type="checkbox" id="pf110-mascot" role="switch">';
   const box=row.querySelector('input');
   box.onchange=()=>pickMascot(box.checked);
   // Met een personage valt er niets te kiezen: dan blijft alleen de schakelaar staan.
   let cast=null;
   if(mascots.length>1){
    cast=document.createElement('div');cast.className='pf116-cast';cast.setAttribute('role','radiogroup');
    for(const m of mascots){
     const c=document.createElement('label'),r=document.createElement('input'),pic=document.createElement('i'),n=document.createElement('span');
     r.type='radio';r.name='pf116-mascot';r.value=m.id;r.onchange=()=>pickMascot(true,m.id);
     pic.style.backgroundImage='url("'+pfAsset(m.files+'run.webp')+'")';n.textContent=m.name;
     if(m.w)pic.style.setProperty('--w',Math.round(72*m.w)+'px'); // eigen celverhouding
     c.append(r,pic,n);
     if(m.foe){ // het eigen monster staat erbij
      const f=document.createElement('u'),v=document.createElement('small');
      f.style.backgroundImage='url("'+pfAsset(m.files+'monster.webp')+'")';v.dataset.foe=m.foe;c.append(f,v);c.classList.add('has-foe');
     }
     cast.append(c);
    }
    row.classList.add('has-cast');row.append(cast);
   }
   const show=()=>{box.checked=mascotOn();for(const r of cast?.querySelectorAll('input')||[])r.checked=mascotOn()&&r.value===mascotKind()};
   show();document.addEventListener('pf-mascot',show);
   mascotRow={text(){row.querySelector('b').textContent=t('Mascotte','Mascot','Mascota','Maskottchen');row.querySelector('small').textContent=t('Rent en springt over de panelen en vecht tegen een monster. Staat stil tijdens het spelen en bij minder beweging.','Runs and jumps across the panels and fights a monster. Pauses while you play and with reduced motion.','Corre y salta por los paneles y lucha contra un monstruo. Se detiene al jugar y con movimiento reducido.','Rennt und springt über die Felder und kämpft gegen ein Monster. Pausiert beim Spielen und bei reduzierter Bewegung.');cast?.setAttribute('aria-label',t('Kies je mascotte','Choose your mascot','Elige tu mascota','Wähle dein Maskottchen'));for(const v of cast?.querySelectorAll('[data-foe]')||[])v.textContent=t('tegen','vs.','contra','gegen')+' '+v.dataset.foe},row};
   mascotRow.text();row.setAttribute('data-no-lang','');
   const pref=id('pf105-pref');(pref?pref.after(row):settings.prepend(row));
  }
 }
 crumb();

 // Opties en Meer: terug-knop en vorige/volgende tussen de onderdelen
 if(!studio)for(const box of [id('settings'),id('more')].filter(Boolean)){
  const secs=()=>[...box.querySelectorAll('details')].filter(d=>!d.parentElement.closest('details')&&d.querySelector(':scope>summary')&&!d.closest('[hidden]'));
  const name=d=>(d.querySelector(':scope>summary')?.querySelector('b,strong,h3,span')?.textContent||d.querySelector(':scope>summary').textContent).trim().split('\n')[0].slice(0,40);
  const smooth=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  function bar(d){
   let b=d.querySelector(':scope>.pf110-secnav');
   if(!b){
    b=document.createElement('div');b.className='pf110-secnav';b.setAttribute('data-no-lang','');
    b.innerHTML='<button type="button" class="back"></button><span class="where"></span><button type="button" class="prev">‹</button><button type="button" class="next">›</button>';
    d.querySelector(':scope>summary').after(b);
    b.querySelector('.back').onclick=()=>{d.open=false;d.scrollIntoView({block:'nearest',behavior:smooth()})};
    b.querySelector('.prev').onclick=()=>step(d,-1);
    b.querySelector('.next').onclick=()=>step(d,1);
   }
   const l=secs(),i=l.indexOf(d);
   b.querySelector('.back').textContent='‹ '+t('Terug','Back','Atrás','Zurück');
   b.querySelector('.where').textContent=(i+1)+' / '+l.length;
   b.querySelector('.prev').setAttribute('aria-label',t('Vorige','Previous','Anterior','Zurück')+(i>0?': '+name(l[i-1]):''));
   b.querySelector('.next').setAttribute('aria-label',t('Volgende','Next','Siguiente','Weiter')+(i<l.length-1?': '+name(l[i+1]):''));
   b.querySelector('.prev').disabled=i<=0;b.querySelector('.next').disabled=i>=l.length-1;
  }
  function step(d,n){
   const l=secs(),to=l[l.indexOf(d)+n];if(!to)return;
   d.open=false;to.open=true;to.scrollIntoView({block:'start',behavior:smooth()});
  }
  box.addEventListener('toggle',e=>{
   const d=e.target;if(!(d instanceof HTMLDetailsElement)||!secs().includes(d))return;
   if(d.open){for(const o of secs())if(o!==d&&o.open)o.open=false;bar(d)}
  },true);
  box.addEventListener('keydown',e=>{
   const d=e.target.closest?.('details[open]');if(!d||!secs().includes(d)||e.target.matches('input,select,textarea,[contenteditable]'))return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(d,e.key==='ArrowLeft'?-1:1)}
   if(e.key==='Escape'){d.open=false;d.querySelector(':scope>summary').focus()}
  });
  document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(()=>secs().filter(d=>d.open).forEach(bar))});
 }
 // vertaling van de spelerpagina's (PSP, Vita, Lab)
 if(studio){
  const D=I18N_DICT,keys=Object.keys(D),parts=keys.filter(k=>k.length>=10||/^[\s.·-]|[\s·]$/.test(k)).sort((a,b)=>b.length-a.length);
  const col=()=>({en:0,es:1,de:2})[lang];
  const tr=s=>{
   const c=col();if(c===undefined||!s||!/[A-Za-zÀ-ÿ]{2}/.test(s))return s;
   const k=s.trim();if(D[k])return s.replace(k,D[k][c]);
   let out=s;for(const p of parts)if(out.includes(p))out=out.split(p).join(D[p][c]);
   return out;
  };
  const orig=new WeakMap(),attrs=['placeholder','title','aria-label'];
  const skip=n=>{const e=n.nodeType===1?n:n.parentElement;return !e||e.closest('script,style,textarea,[contenteditable]')};
  function node(n){
   if(n.nodeType===3){
    if(skip(n))return;
    let o=orig.get(n);if(!o||n.data!==o.out)o={src:n.data};
    o.out=lang==='nl'?o.src:tr(o.src);orig.set(n,o);if(n.data!==o.out)n.data=o.out;
   }else if(n.nodeType===1){
    if(skip(n))return;
    let m=orig.get(n);if(!m){m={};orig.set(n,m)}
    for(const a of attrs){
     if(!n.hasAttribute(a))continue;const v=n.getAttribute(a);
     if(!m[a]||v!==m[a].out)m[a]={src:v};
     m[a].out=lang==='nl'?m[a].src:tr(m[a].src);if(v!==m[a].out)n.setAttribute(a,m[a].out);
    }
   }
  }
  function walk(r){
   if(r.nodeType===3)return node(r);
   node(r);const w=document.createTreeWalker(r,5);let n;while((n=w.nextNode()))node(n);
  }
  let busy=false;
  const run=list=>{if(busy)return;busy=true;try{for(const r of list)walk(r)}finally{busy=false}};
  const mo=new MutationObserver(ms=>{if(busy)return;const set=new Set();for(const m of ms){if(m.type==='childList')m.addedNodes.forEach(n=>set.add(n));else set.add(m.target)}run(set);mo.takeRecords()});
  mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
  run([document.body]);mo.takeRecords();
  document.title=tr(document.title);
  document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(()=>{run([document.body]);mo.takeRecords()})});
  for(const f of ['confirm','alert','prompt']){const o=window[f];if(typeof o==='function')window[f]=(m,...r)=>o.call(window,tr(String(m??'')),...r)}
 }
