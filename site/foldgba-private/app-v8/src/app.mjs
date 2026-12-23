import {hinge} from './api.php?route=file&name=src/hinge.mjs';
import {profiles,mapped,placeMapped} from './api.php?route=file&name=src/mapped.mjs';
import {controls} from './api.php?route=file&name=src/mobile.mjs';
import { createStore } from './api.php?route=file&name=src/storage.mjs'; import { createIdbBackend } from './api.php?route=file&name=src/idb.mjs'; import { engine } from './api.php?route=file&name=src/engine.mjs';
import { createInput, gamepadButtons, keyButton } from './api.php?route=file&name=src/input.mjs'; import { mountController } from './api.php?route=file&name=src/controller.mjs';
import { createFullscreen } from './api.php?route=file&name=src/fullscreen.mjs'; import { chooseLayout, foldHint, segmentInfo, gameBox } from './api.php?route=file&name=src/layout.mjs';  import { createHaptics } from './api.php?route=file&name=src/haptics.mjs'; import { findSkin, nextSkin, skinList, skinPicker } from './api.php?route=file&name=src/skins.mjs'; import { artwork,title } from './api.php?route=file&name=src/cover.mjs'; import { exportBackup, importBackup } from './api.php?route=file&name=src/backup.mjs';
const $ = id => document.getElementById(id), site = await fetch('api.php?route=site').then(r => r.ok ? r.json() : null).catch(() => null), db=createIdbBackend(), store = createStore(db, site?.defaults), root = $('play-root');
if (site) {
  if(!site.title||site.title==="FoldGBA")site.title="PocketFold";
  document.title = site.title; document.querySelector('h1').textContent = site.title; const tagline=document.querySelector('header p');if(site.tagline!=='Jouw GBA-games. Klap open en speel.')tagline.setAttribute('data-no-lang','');tagline.textContent=site.tagline; 
}
let settings;
try { settings=await store.getSettings() } catch {throw new Error('Lokale opslag geblokkeerd. Open in een normale Chrome-tab met sitegegevens toegestaan.')}
let chosen = new URLSearchParams(location.search).get('rom'), running = null, fast = false, lock = null;
let toastTimer;
const say = t => { $('status').textContent = $('toast').textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2500); }, guard = f => async (...a) => { try { await f(...a); } catch (e) { say(e.message); if(!running && chosen) { $('start-game').disabled=false; $('file-result').textContent=e.message; if(fs.isActive())fs.exit();showPanel('shelf'); } } };
const haptics = createHaptics({ navigator, getLevel: () => settings.haptics });
const input = createInput(engine), touch = mountController({ el: $('controller'), input, onPress: b => haptics.tap(b) });
const releaseAll = () => { touch.cancelAll(); input.releaseAll(); };
const saveSram = async () => { if (running) { const b = engine.getSave(); if (b) await store.saveSram(running, b); await store.saveAuto(running, engine.saveState()); } };
const retiredDemos=new Set(["d03709543570cc2f0f229d95103bb2bfb23c5a3a8828f7fd74e5092dccf58674","0fd6c897a0b087e3987eae54680c7128e314d7fe7aaef0a42bb1b9c2eec179c5"]);
const art=artwork(db,store),urls=new Map();
let actionId,pickId,revision=0,recent={};
try{recent=JSON.parse(localStorage.getItem('pf-recent')||'{}')||{};$('online').checked=localStorage.getItem('pf-online')!=='off'}catch{}
art.toggle($('online').checked);
function remember(id){recent[id]=Date.now();try{localStorage.setItem('pf-recent',JSON.stringify(recent))}catch{}}
function node(tag,cls,value){const el=document.createElement(tag);el.className=cls;if(value!=null)el.textContent=value;return el}
// Star Chime staat bij iedereen klaar. Het spel wordt pas gedownload als iemand het start,
// en staat daarna net als elk ander spel op het apparaat zelf.
const included={id:'c018308a7db096de662cd2e2d5c729dd71bcb4f71b01755a5a519b39c5ef27e4',name:'Star Chime.gba',size:33554432,addedAt:0};
const fileURL=name=>'api.php?route=file&name=src/'+name;
let includedArt;
const isRemoved=()=>{try{return localStorage.getItem('pf-star-chime')==='weg'}catch{return false}};
const setRemoved=on=>{try{if(on)localStorage.setItem('pf-star-chime','weg');else localStorage.removeItem('pf-star-chime')}catch{}};
async function loadArt(r){
 if(r.id!==included.id)return art.load(r);
 const own=await db.get('settings','pf:art:'+r.id).catch(()=>null);if(own?.box)return own;
 includedArt??=fetch(fileURL('star-chime.webp')).then(x=>x.ok?x.blob():null).catch(()=>null);
 const box=await includedArt;return box?{box}:null;
}
async function romBytes(id){
 const own=await store.getRomBytes(id);if(own||id!==included.id)return own;
 const res=await fetch(fileURL('star-chime.zip')).catch(()=>null);
 if(!res?.ok)throw Error('Star Chime downloaden is mislukt. Controleer je verbinding en probeer het opnieuw.');
 const total=Number(res.headers.get('content-length'))||0,reader=res.body.getReader(),parts=[];
 let got=0,shown=-1;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;parts.push(value);got+=value.length;
   const pct=total?Math.min(100,Math.floor(got/total*20)*5):0;if(pct!==shown){shown=pct;say(window.foldText('Star Chime downloaden…')+(total?' '+pct+'%':''))}}
 }catch{throw Error('Star Chime downloaden is mislukt. Controleer je verbinding en probeer het opnieuw.')}
 const {name,bytes}=await readGame(new File(parts,'star-chime.zip'));
 // Is de opslag vol, dan kan het spel nog wel gewoon starten.
 try{await store.addRom(name,bytes);navigator.storage?.persist?.().catch(()=>{})}catch{}
 return bytes;
}
function tile(r){
 const frame=node('span','art'),initials=node('b','initials',title(r.name).slice(0,2).toUpperCase());
 frame.style.setProperty('--tone',parseInt(r.id.slice(0,3),16)%360);frame.append(initials);return frame;
}
function coverURL(id,blob){
 if(!urls.has(id))urls.set(id,URL.createObjectURL(blob));
 return urls.get(id)
}
function releaseArt(id){if(urls.has(id))URL.revokeObjectURL(urls.get(id));urls.delete(id)}
async function drawArt(frame,r,rev,hero=false){
 const v=await loadArt(r);
 if(rev!==revision||!frame.isConnected)return;
 if(!v?.box){
   if(hero){const shot=await db.get('settings','pf:shot:'+r.id).catch(()=>null);if(shot&&rev===revision){const img=new Image();img.alt='';img.src=coverURL('shot:'+r.id,shot);frame.replaceChildren(img);frame.classList.add('shot')}}
   return;
 }
 const img=new Image();img.alt='';img.decoding='async';img.src=coverURL(r.id,v.box);
 try{await img.decode()}catch{return}
 if(rev!==revision||!frame.isConnected)return;
 frame.replaceChildren(img);
 if(v.match&&hero)$('featured-name').textContent=title(v.match);
 if(v.match&&!hero)frame.parentElement.querySelector('.caption').textContent=title(v.match);
 if(hero){
  $('backdrop').src=img.src;$('backdrop').hidden=false;
  const shot=await db.get('settings','pf:shot:'+r.id).catch(()=>null);
  if(shot&&rev===revision){img.src=coverURL('shot:'+r.id,shot);frame.classList.add('shot')}
 }
}
function capture(id){
 try{
 const source=$('screen').querySelector('canvas');if(!source?.width)return;
 const c=document.createElement('canvas');c.width=240;c.height=160;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,240,160);
 const data=ctx.getImageData(0,0,240,160).data;
 if(!data.some((v,i)=>i%4!==3&&v>45))return;
 c.toBlob(b=>{if(b){releaseArt('shot:'+id);db.put('settings','pf:shot:'+id,b).catch(()=>{})}},'image/webp',.88);
 }catch{}
}
function play(id){chosen=id;$('start-game').disabled=false;$('start-game').click()}
function actions(r){
 actionId=r.id;$('action-title').textContent=title(r.name);
 $('delete-game').disabled=running===r.id;
 $('art-retry').disabled=!$('online').checked;
 $('game-actions').showModal()
}
$('online').onchange=()=>{
 art.toggle($('online').checked);
 try{localStorage.setItem('pf-online',$('online').checked?'on':'off')}catch{}
 render()
};
$('sort').onchange=()=>render();
$('select-game').onclick=()=>{chosen=actionId;$('game-actions').close();render();showPanel('more')};
$('art-pick').onclick=()=>{pickId=actionId;$('game-actions').close();$('custom-cover').click()};
$('custom-cover').onchange=guard(async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 if(file.size>5000000||!/^image\/(png|jpeg|webp)$/.test(file.type))return say('Kies een PNG, JPG of WebP tot 5 MB.');
 const bitmap=await createImageBitmap(file);bitmap.close();
 await art.set(pickId,file);releaseArt(pickId);await render();
});
$('art-retry').onclick=guard(async()=>{
 const id=actionId;if(!confirm(window.foldText('Huidige hoes vervangen?')))return;
 $('game-actions').close();await art.set(id,null);releaseArt(id);await render()
});
$('delete-game').onclick=guard(async()=>{
 const id=actionId;if(id===running||!confirm(window.foldText('Game en opgeslagen voortgang verwijderen?')))return;
 $('game-actions').close();await store.removeRom(id);await art.set(id,null);await db.delete('settings','pf:shot:'+id);
 releaseArt(id);releaseArt('shot:'+id);delete recent[id];if(id===included.id)setRemoved(true);await render()
});
async function render(){
 const rev=++revision;
 const roms=(await store.listRoms()).filter(r=>!retiredDemos.has(r.id));
 if(rev!==revision)return;
 if(!isRemoved()&&!roms.some(r=>r.id===included.id))roms.push(included);
 const order=$('sort').value;
 const time=r=>order==='added'?r.addedAt:recent[r.id]||0;
 if(order!=='az')roms.sort((a,b)=>time(b)-time(a)||b.addedAt-a.addedAt);
 let featured=roms.find(r=>r.id===chosen)||roms.find(r=>r.id===running)||roms.slice().sort((a,b)=>(recent[b.id]||0)-(recent[a.id]||0))[0];
 chosen=featured?.id||null;
 $('featured').hidden=!featured;$('backdrop').hidden=true;
 if(featured){
  const f=tile(featured),when=recent[chosen];
  $('preview-art').replaceChildren(f);$('featured-name').textContent=title(featured.name);
  $('continue').textContent=when?'Verder spelen':'Geselecteerd';
  $('play-label').textContent=when?'Hervatten':'Nu spelen';
  $('played').textContent='GBA  ·  '+(featured.size/1048576).toFixed(1)+' MB'+(when?'  ·  '+new Date(when).toLocaleString(document.documentElement.lang,{dateStyle:'short',timeStyle:'short'}):'');
  void drawArt(f,featured,rev,true);
 }
 const q=$('search-rom').value.toLowerCase().trim();
 const list=roms.filter(r=>r.name.toLowerCase().includes(q)||title(r.name).toLowerCase().includes(q));
 $('library').replaceChildren(...list.map(r=>{
  const li=node('li','game'),btn=node('button','rom-select'),more=node('button','dots','•••'),frame=tile(r);
  li.dataset.romId=r.id;
  const cap=node('span','caption',title(r.name));cap.title=r.name;
  btn.append(frame,cap,node('small','meta','GBA  ·  '+(r.size/1048576).toFixed(1)+' MB'));
  btn.setAttribute('aria-pressed',String(r.id===chosen));btn.onclick=()=>play(r.id);
  more.setAttribute('aria-label',window.foldText('Meer')+' · '+title(r.name));more.onclick=()=>actions(r);
  li.append(btn,more);void drawArt(frame,r,rev);return li
 }));
 $('count').textContent=String(roms.length);
 $('no-match').hidden=!roms.length||!!list.length;
 $('play-now').hidden=!chosen;$('library-empty').hidden=roms.length>0;
 $('start-game').disabled=!chosen;$('export-backup').disabled=!chosen;
 $('backup-target').textContent=featured?title(featured.name):'';
 for(const i of ['save-state','load-state','fast-forward','rewind','restart','fab-fast'])$(i).disabled=!running
}
const skins = [...skinList(site)];
function showSkin() { const s = findSkin(skins, settings.skin); root.dataset.skin = s.id; root.dataset.profile=s.profile||(s.id.startsWith('pf')?s.id.slice(2):''); root.dataset.window = s.wide ? 'wide' : 'classic'; root.style.setProperty('--skin', `url("${s.url}")`); const r = $('skins').querySelector(`input[value=${s.id}]`); if (r) r.checked = true; }
const gallery=skinPicker($('skins'), skins, findSkin(skins, settings.skin).id, pickSkin);
function pickSkin(id) {
 settings={...settings,skin:id};
 gallery.sync(id);showSkin();arrange();
 if(open)menu(false);
 say(findSkin(skins,id).name+' actief');
 store.setSettings({skin:id}).catch(()=>say('Skin alleen tijdelijk gewijzigd.'));
}
$('next-skin').onclick = () => pickSkin(nextSkin(skins, settings.skin).id);
// Menu: in de spelstand verhuizen de opties en skins van de pagina naar het menu, en daarna terug.
const homes = ['settings', 'skin-shop'].map(id => [$(id), document.createComment(id)]); for (const [el, mark] of homes) el.before(mark);
let open = false;
const panels=['shelf','settings','skin-shop','more'];
let view='shelf';
function showPanel(id){
 if(view==='player'&&id!=='player'&&running)capture(running);
 view=id;
 for(const name of panels){
   $(name).hidden=name!==id;
   $('tab-'+name).setAttribute('aria-pressed',String(name===id));
 }
 $('player').hidden=id!=='player';
 if(running){

   releaseAll();
   engine.setPaused(id!=='player'||open);
   if(id!=='player')saveSram().catch(()=>say('Opslaan mislukt.'));
 }
 if(id==='shelf'&&running)render();
 if(id==='player'){arrange();$('player').scrollIntoView?.({block:'start'});}
 else window.scrollTo?.(0,0);
}
for(const id of panels)$('tab-'+id).onclick=()=>showPanel(id);
$('to-games').onclick=()=>showPanel('shelf');
function sheetView(id){
 for(const [tab,panel] of [['quick-tab','quick'],['options-tab','settings'],['skins-tab','skin-shop']]){
   $(panel).hidden=panel!==id;
   $(tab).setAttribute('aria-pressed',String(panel===id));
 }
 $('sheet').scrollTop=0;
}
$('quick-tab').onclick=()=>sheetView('quick');
$('options-tab').onclick=()=>sheetView('settings');
$('skins-tab').onclick=()=>sheetView('skin-shop');
for(const group of $('settings').querySelectorAll('details')){
 group.addEventListener('toggle',()=>{
   if(!group.open)return;
   for(const other of $('settings').querySelectorAll('details'))if(other!==group)other.open=false;
 });
}

function menu(on) {
  if(!on&&draft!==null)endCalibration();if (on === open) return;if(on&&running)capture(running); tick=governor(); open = on; root.classList.toggle('sheet-open', on); $('fab').setAttribute('aria-expanded', on); releaseAll();
  for (const [el, mark] of homes) on ? $('sheet-slot').append(el) : mark.after(el);
  if(on)sheetView('quick');
  else { $('quick').hidden=false; for(const [el] of homes)el.hidden=el.id!==view; }
  if (running) engine.setPaused(on||view!=='player');
  if (on) { $('sheet').scrollTop = 0; $('sheet-close').focus({ preventScroll: true }); } else if (fs.isActive()) $('fab').focus({ preventScroll: true });
}
$('sheet-close').onclick = () => menu(false);
// Small fixed pair centered in the lower panel. Native click handles touch and keyboard.
$('fab').onclick=()=>{haptics.tap('ui');menu(true)};
$('fab-fast').onclick=()=>{haptics.tap('ui');setFast(!fast)};
import {governor} from './api.php?route=file&name=src/performance.mjs';
let ratio=1,tick=governor(),nextSave=0;
function speedLabel(){
 $('fab-fast').dataset.speed=fast?ratio+'×':'»';
 $('fab-fast').setAttribute('aria-label',fast?'Normale snelheid':'Snel vooruit');
}
function setFast(on){
 if(!running)return;
 fast=on; tick=governor();
 ratio=on?Number(settings.speed):1;
 $('cadence').textContent=on?'Doel '+ratio+'× · '+(prefs.adaptive?'automatisch':'vast'):'Normale snelheid';
 engine.setFastForward(on,ratio);
 if(settings.filter==='smooth'||settings.filter==='crt')engine.setFilter(on?'crisp':settings.filter);
 root.dataset.filter=on?'crisp':settings.filter;
 for(const id of ['fast-forward','fab-fast'])$(id).setAttribute('aria-pressed',String(on));
 speedLabel();applyVolume();
 if(!on && nextSave){nextSave=0;setTimeout(()=>saveSram().catch(()=>say('Opslaan mislukt.')),250)}
}
function monitor(now){
 if(!fast||open||document.hidden)return;
 const m=tick(now,ratio,settings.speed,prefs.adaptive);
 if(!m)return;
 if(m.next!==ratio){ratio=m.next;engine.setFastForward(true,ratio);speedLabel()}
 $('cadence').textContent='Browser '+m.hz+' Hz · '+m.stalled+' trage frames · doel '+ratio+'×';
}
const table=$('tabletop');
table.checked=localStorage.getItem('fg82-table')!=='off' && (navigator.maxTouchPoints>0 || settings.split==='on' || localStorage.getItem('fg82-table')==='on');
table.onchange=()=>{if(table.checked&&settings.split==='off'){settings.split='on';$('split-mode').value='on';void store.setSettings({split:'on'})}localStorage.setItem('fg82-table',table.checked?'on':'off');if(fs.isActive())fs.switchMode();};
if(table.checked&&settings.split==='off'){settings.split='on';void store.setSettings({split:'on'})}
let touched = navigator.maxTouchPoints>0, foldSession=false, lastGeometry='';
const keepSplit=()=>table.checked||settings.split==='on'||(settings.split!=='off'&&foldSession);
const isTouch = () => navigator.maxTouchPoints>0 || touched || matchMedia('(pointer: coarse)').matches;
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touched) { touched = true; arrange(); } }, true);
let draft=null,currentPct=50;
function endCalibration(){
 draft=null;root.dataset.calibrating='no';
 $('cal-panel').hidden=$('cal-line').hidden=true;
}
function preview(p){
 draft=Math.max(35,Math.min(65,Math.round(p*10)/10));
 $('cal-range').value=draft;
 $('cal-value').textContent=draft.toFixed(1)+'%';
 arrange();
}
$('cal-open').onclick=()=>{
 if(root.dataset.layout!=='fold')return;
 releaseAll();root.dataset.calibrating='yes';
 $('cal-panel').hidden=$('cal-line').hidden=false;
 preview(currentPct);$('cal-range').focus({preventScroll:true});
};
$('cal-range').oninput=e=>preview(Number(e.target.value));
$('cal-up').onclick=()=>preview(draft-.1);
$('cal-down').onclick=()=>preview(draft+.1);
$('cal-cancel').onclick=()=>{endCalibration();arrange();$('cal-open').focus()};
async function setHinge(p){
 settings=await store.setSettings({splitPercent:p??50,manualHinge:p!==null});
 endCalibration();arrange();
}
$('cal-save').onclick=guard(async()=>{await setHinge(draft);menu(false)});
$('cal-auto').onclick=guard(async()=>{await setHinge(null);menu(false)});
$('auto-hinge').onclick=guard(()=>setHinge(null));

function arrange() {
  $('restore-full').hidden=fs.clean();
  $('fs-retry').hidden=!fs.isActive()||fs.clean();
  let segments=[];try{segments=Array.from(window.viewport?.segments ?? window.getWindowSegments?.() ?? [])}catch{}
  const seg = segmentInfo(segments), width = fs.isActive() ? root.clientWidth || innerWidth : innerWidth, height = fs.isActive() ? root.clientHeight || innerHeight : innerHeight;
  if(fs.isActive() && settings.split!=='off' && (settings.split==='on' || seg.rows===2 || (isTouch() && width>=height)))foldSession=true;
  const l = keepSplit()&&fs.isActive()?'fold':chooseLayout({ fullscreen: fs.isActive(), touch: isTouch(), width, height, ...seg, split: settings.split });
  if(l!=='fold'&&draft!==null)endCalibration();
  const metrics=window.getComputedStyle?.(root);
  const css=k=>parseFloat(metrics?.getPropertyValue('--'+k));
  const safe=side=>css('pf-'+side)||0;
  const manual=settings.manualHinge??(settings.splitPercent!==50);
  const {g,percent}=hinge({width,height,seg,cssTop:css('edge-a'),cssBottom:css('edge-b'),
    origin:fs.isActive()?(root.getBoundingClientRect().top||0):0,touch:isTouch(),
    manual:draft??(manual?settings.splitPercent:null)});
  currentPct=percent;
  root.dataset.gap=g.gap>0?'yes':'no';
  $('pct').textContent=percent+'%';
  $('split-position').value=percent;
  $('fold-info').textContent=(table.checked?'Fold-stand':'Browsermodus')+' · '+width+' × '+height+' · boven '+Math.round(g.top)+' / onder '+Math.round(g.bottom)+' px';
  const c=controls(width,g.bottom,settings.buttonSize,safe('bottom'),safe('left'),safe('right'));
  for(const [k,v] of Object.entries(c))root.style.setProperty('--mobile-'+k,v+'px');
  root.style.setProperty('--dock-y',(g.top+g.gap+c.center)+'px');
  root.style.setProperty('--dock-step',c.step+'px');
  root.dataset.layout = l; root.dataset.size = settings.buttonSize; root.dataset.filter = fast?'crisp':settings.filter; for (const k in g) root.style.setProperty('--' + k, g[k] + 'px'); const profile=l==='fold'&&profiles[root.dataset.profile];
  const box=profile&&mapped(profile,width,g,safe,settings.buttonSize,settings.fit==='fill');
  if(box)placeMapped(root,box);
  const b = box?box.screen:gameBox({ layout: l, wide: root.dataset.window === 'wide', width, height, half: g.top, fill: settings.fit === 'fill' });
  for (const [k, v] of [['game', b.game + 'px'], ['cx', b.cx + 'px'], ['cy', b.cy + 'px'], ['sx', b.sx], ['sy', b.sy], ['shot', width / 1.5 + 'px']]) root.style.setProperty('--' + k, v);
  root.style.setProperty('--padsize',Math.floor(Math.min(width*.32,g.bottom*.46,170))+'px'); if (l === 'page') menu(false); const geometry=[width,height,l,g.top,g.bottom,root.dataset.skin,root.dataset.profile,settings.buttonSize].join('/');
  if(geometry!==lastGeometry){releaseAll();lastGeometry=geometry}
}
const fs = createFullscreen({doc:document,root,screen,keepSplit,tabletop:()=>table.checked,onChange:async on=>{
  if(!on)foldSession=false;
  arrange();
  if(on && !lock){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
  else if(!on){lock?.release();lock=null}
}});
function settle(){arrange();requestAnimationFrame(arrange);setTimeout(arrange,250)}
screen.orientation?.addEventListener?.('change',settle);
addEventListener('orientationchange',settle);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&fs.isActive())settle()});
import {readGame} from './api.php?route=file&name=src/rom.mjs';
const prefs={brightness:100,contrast:100,volume:50,opacity:100,interval:30,pause:true,adaptive:false,quiet:true,'history-mode':false};
try{
 const saved=JSON.parse(localStorage.getItem('fg-options')||'{}');
 Object.assign(prefs,saved);
 prefs.adaptive=localStorage.getItem('fg85-adaptive')==='on';
}catch{}
let saveTimer;
function scheduleSave(){clearInterval(saveTimer);saveTimer=setInterval(()=>{
 if(!running||document.hidden)return;
 if(fast){if(!nextSave)nextSave=Date.now();if(Date.now()-nextSave<60000)return}
 nextSave=0;
 const save=()=>saveSram().catch(()=>say('Opslaan mislukt. Controleer vrije ruimte.'));
 if(window.requestIdleCallback)requestIdleCallback(save,{timeout:1500});else save();
},prefs.interval*1000)}
function applyVolume(){if(running)engine.volume(settings.muted||(fast&&prefs.quiet)?0:prefs.volume/100)}
function applyPrefs(){
 for(const id of ['volume','brightness','contrast','opacity'])$(id+'-value').textContent=prefs[id]+'%';
 $('screen').style.filter=prefs.brightness===100&&prefs.contrast===100?'none':'brightness('+prefs.brightness+'%) contrast('+prefs.contrast+'%)';
 $('controller').style.opacity=prefs.opacity/100;applyVolume();scheduleSave();
}
for(const id of Object.keys(prefs)){
 const el=$(id),prop=el.type==='checkbox'?'checked':'value';el[prop]=prefs[id];
 el.oninput=()=>{prefs[id]=prop==='checked'?el.checked:Number(el.value);if(id==='adaptive'){if(fast)setFast(true);try{localStorage.setItem('fg85-adaptive',prefs.adaptive?'on':'off')}catch{}}applyPrefs();localStorage.setItem('fg-options',JSON.stringify(prefs))};
}
applyPrefs();
$('pct').textContent=settings.splitPercent+'%';
$('split-position').oninput=e=>{$('pct').textContent=e.target.value+'%';settings.splitPercent=Number(e.target.value);settings.manualHinge=true;arrange()};
$('reset-controls').onclick=()=>{void store.setSettings({split:'on',splitPercent:50,manualHinge:false,fit:'fill',buttonSize:'M'}).then(next=>{settings=next;$('split-mode').value='on';$('split-position').value=50;$('pct').textContent='50%';$('fit').value='fill';$('button-size').value='M';arrange();say('Fold-indeling hersteld.')})};
$('search-rom').oninput=()=>render();
$('choose').onclick=()=>$('rom-input').click();
async function addGame(f){
 const result=$('file-result');result.textContent='Bestand controleren…';
 try{
  const {name,bytes}=await readGame(f);
  const m=await store.addRom(name,bytes);if(retiredDemos.has(m.id)){await render();result.textContent='Open een .gba- of .zip-bestand om te beginnen.';return}chosen=m.id;if(m.id===included.id)setRemoved(false);$('search-rom').value='';
  navigator.storage?.persist?.().catch(()=>{});await render();
  result.textContent='';say('Klaar om te spelen.');$('play-now').hidden=false;
 }catch(e){result.textContent=e.name==='QuotaExceededError'?'Onvoldoende opslag op dit apparaat.':e.message+' Probeer een lokaal .gba-bestand.';}
}
$('play-now').onclick=()=>$('start-game').click();
$('rom-input').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)await addGame(f)};
$('start-game').onclick = guard(async () => { if(!chosen)return; showPanel('player'); if (settings.autoFull && (table.checked || isTouch() || settings.split==='on') && (!running || running === chosen)) fs.enter(); if (running) { if (running !== chosen) { await saveSram(); location.search = '?rom=' + chosen; } else remember(running); return; } $('start-game').disabled=true; say('Game laden…'); const auto = await store.loadAuto(chosen); await engine.start({ container: $('screen'), rom: await romBytes(chosen), id: chosen, save: await store.loadSram(chosen), colors: settings.colors, rewind:prefs['history-mode'] }); $('rewind').hidden=!prefs['history-mode'];running = chosen;remember(running);if(view!=='player'||open)engine.setPaused(true); applyVolume(); engine.setFilter(settings.filter); if (auto) engine.loadState(auto); say(auto ? 'Je gaat verder waar je was.' : 'Veel plezier!'); render(); });
$('fs-retry').onclick=$('restore-full').onclick=async()=>{const req=fs.enter();menu(false);await req;if(!fs.clean())say('Chrome houdt de balk zichtbaar. Kies Meer → App installeren.')};
$('enter-play').onclick = () => fs.enter(); $('exit-play').onclick = () => fs.exit(); $('rotate').onclick = async () => { if (!await fs.rotate()) say('Gebruik de draaiknop van je telefoon.'); };
$('mute').onclick = async () => { settings = await store.setSettings({ muted: !settings.muted }); $('mute').setAttribute('aria-pressed', settings.muted); applyVolume(); };
$('save-state').onclick = guard(async () => { await store.saveState(running, engine.saveState()); await saveSram(); haptics.tap('saved'); say('Stand bewaard.'); });
$('load-state').onclick = guard(async () => { const s = await store.loadState(running); if (!s) return say('Nog geen stand bewaard.'); menu(false); engine.loadState(s); say('Stand geladen.'); });
$('fast-forward').onclick = () => { menu(false); setFast(!fast); };
const change = (id, k, v) => { $(id).onchange = async e => { settings = await store.setSettings({ [k]: v(e.target) }); if(k==='split'){foldSession=settings.split==='on';if(settings.split==='off'&&table.checked){table.checked=false;table.onchange()}}arrange(); }; };
change('split-mode', 'split', e => e.value); $('split-position').onchange=guard(e=>setHinge(Number(e.target.value))); change('button-size', 'buttonSize', e => e.value); change('haptics', 'haptics', e => e.value); change('filter', 'filter', e => e.value); change('fit', 'fit', e => e.value); change('auto-full', 'autoFull', e => e.checked); $('speed').onchange=guard(async e=>{
 const target=Number(e.target.value);
 settings.speed=target;
 if(fast)setFast(true);
 await store.setSettings({speed:target});
 say('Fast-forward '+target+'×'+(prefs.adaptive?' · automatisch':' · vast'));
}); change('colors', 'colors', e => e.checked);
$('haptics').addEventListener('change', () => setTimeout(() => haptics.tap('a'), 50)); $('filter').addEventListener('change', e => running && !fast && engine.setFilter(e.target.value)); $('colors').addEventListener('change', e => running && engine.setColors(e.target.checked));
$('restart').onclick = () => { menu(false); if(!confirm(window.foldText('Deze game opnieuw starten?')))return;engine.restart(); say('Opnieuw gestart.'); };
for (const [n, on] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['lostpointercapture', false]]) $('rewind').addEventListener(n, e => { if (!running) return; if (on) $('rewind').setPointerCapture(e.pointerId); if (open) engine.setPaused(!on); engine.setRewind(on); });
if (!haptics.supported) $('haptics-note').hidden = false;
document.addEventListener('click', e => { if (e.target.closest('button, .file') && !e.target.closest('#controller, #fab, #fab-fast')) haptics.tap('ui'); });
$('split-mode').value = settings.split; $('split-position').value = settings.splitPercent; $('button-size').value = settings.buttonSize; $('haptics').value = settings.haptics; $('filter').value = settings.filter; $('speed').value = settings.speed; $('fit').value = settings.fit; $('auto-full').checked = settings.autoFull; $('colors').checked = settings.colors; $('mute').setAttribute('aria-pressed', settings.muted);
$('export-backup').onclick = guard(async () => { if (running === chosen) {await saveSram();await store.saveState(running,engine.saveState());} const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await exportBackup(store, chosen)])); a.download = 'gba-back-up.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
$('import-backup').onchange = guard(async e => { const f = e.target.files[0]; if (!f) return; const id = await importBackup(store, await f.text()); e.target.value = ''; await store.clearAuto(id); if (running === id) { running = null; location.search = '?rom=' + id; } say('Back-up teruggezet. Start de game opnieuw.'); render(); });
const keys = new Set(), key = on => e => { const b = keyButton(e.code); if (!b || view!=='player' || open || (!e.target.id.startsWith('fab') && /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))) return; e.preventDefault(); keys[on ? 'add' : 'delete'](b); input.set('keys', [...keys]); };
addEventListener('keydown', e => { if (e.key === 'Escape' && open) { e.preventDefault(); menu(false); } }); addEventListener('keydown', key(true)); addEventListener('keyup', key(false)); addEventListener('blur', () => { keys.clear(); releaseAll(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); releaseAll(); saveSram().catch(()=>say('Opslaan mislukt.')); if(running && prefs.pause)engine.setPaused(true); } else if(running && prefs.pause && !open && view==='player')engine.setPaused(false); }); scheduleSave(); addEventListener('resize', arrange); matchMedia('(pointer: coarse)').addEventListener('change', arrange);
let padLive=false;
(function poll(now) {
 if(running && view==='player' && !open && !document.hidden){
  monitor(now);
  const pads=navigator.getGamepads?.();
  let pad=null;
  if(pads)for(let i=0;i<pads.length;i++)if(pads[i]){pad=pads[i];break}
  if(pad)input.set('pad',gamepadButtons(pad));else if(padLive)input.set('pad',[]);
  padLive=!!pad;
 }
 requestAnimationFrame(poll);
})();
if(window.ResizeObserver)new ResizeObserver(()=>arrange()).observe(root); window.visualViewport?.addEventListener('resize',arrange);
showPanel('shelf');showSkin(); arrange(); await render(); document.documentElement.dataset.ready = 'true';
$('diagnose').onclick=guard(async()=>{
 $('diagnose').disabled=true;try{const {diagnose}=await import('./api.php?route=file&name=src/check.mjs');await diagnose($('report'))}finally{$('diagnose').disabled=false}
});
