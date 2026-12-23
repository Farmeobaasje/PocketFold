import { uploader } from './api.php?route=file&name=src/upload.mjs';
import { skinList } from './api.php?route=file&name=src/skins.mjs';
const $ = s => document.querySelector(s), say = t => { $('#status').textContent = t; };
let site;
const uploadState=uploader({admin:true,onKnown(id){
 const list=$('#site-form').elements.skin;list.value=id;list.onchange();
 list.closest('details').open=true;list.focus();say('Skin geselecteerd. Klik op Opslaan om de standaard te wijzigen.');
},onSaved(data){
 site=data;showSkin();say('De nieuwe skin staat op de site en is nu de standaard.');
}});
async function call(path, data, raw) {
  const r = await fetch('api.php?route=' + encodeURIComponent(path), data === undefined ? {} : { method: 'POST', headers: { 'Content-Type': raw ? 'application/octet-stream' : 'application/json' }, body: raw ? data : JSON.stringify(data) });
  const d = await r.json().catch(() => null);
  if (!d) throw new Error('De PHP-adminserver is niet bereikbaar. Controleer de installatie.');
  if (r.status === 401 && path !== 'admin/login') location.replace('./index.php');
  if (!r.ok) throw new Error(d.error); return d;
}
const show = id => { for (const n of ['setup', 'login', 'panel']) $('#' + n).hidden = n !== id; };
const on = (el, name, f) => el.addEventListener(name, async e => { e.preventDefault(); const b = e.submitter || e.currentTarget; b.disabled = true; say(''); try { await f(e); } catch (x) { say(x.message); } finally { b.disabled = false; } });
const same = f => { if (f.password.value !== f.again.value) throw new Error('De wachtwoorden zijn niet gelijk.'); };
const preview = src => { $('#skin-preview img').src = src; };
function showSkin() { const list = $('#site-form').elements.skin, want = site.defaults.skin || 'blue'; list.replaceChildren(...skinList(site).map(s => new Option(s.name, s.id))); list.value = want; list.onchange=()=>{ $('#chosen-skin').src=skinList(site).find(x=>x.id===list.value).url; };list.onchange(); uploadState(!!site.skin);$('#skin-preview').hidden=!site.skin; $('#skin-reset').hidden = !site.skin;  preview(site.skin ? 'api.php?route=skin&v=' + site.skin.v : 'api.php?route=file&name=src/skin.webp'); }
async function panel() {
  site = await call('site'); const f = $('#site-form').elements, d = { filter: 'crisp', haptics: 'medium', buttonSize: 'M', colors: true, ...site.defaults };
  f.title.value = site.title==='FoldGBA'?'PocketFold':site.title; f.tagline.value = site.tagline; for (const k of ['filter', 'haptics', 'buttonSize']) f[k].value = d[k]; f.colors.checked = d.colors; showSkin(); show('panel');
}
on($('#setup form'), 'submit', async e => { const f = e.target.elements; same(f); await call('admin/setup', { code: f.code.value, password: f.password.value }); e.target.reset(); history.replaceState(null, '', location.pathname); await panel(); say('Wachtwoord gemaakt. Je bent ingelogd.'); });
on($('#login form'), 'submit', async e => { await call('admin/login', { password: e.target.elements.password.value }); e.target.reset(); await panel(); });
on($('#site-form'), 'submit', async e => { const f = e.target.elements; site = await call('admin/site', { title: f.title.value, tagline: f.tagline.value, defaults: { skin: f.skin.value, filter: f.filter.value, haptics: f.haptics.value, buttonSize: f.buttonSize.value, colors: f.colors.checked } }); say('Opgeslagen.'); });
on($('#password-form'), 'submit', async e => { const f = e.target.elements; same(f); await call('admin/password', { current: f.current.value, password: f.password.value }); e.target.reset(); say('Wachtwoord gewijzigd. Andere apparaten zijn uitgelogd.'); });
on($('#skin-reset'), 'click', async () => { site = await call('admin/skin/reset', {}); showSkin(); say('De eigen skin is weggehaald.'); });
on($('#logout'), 'click', async () => { await call('admin/logout', {}); localStorage.setItem('foldgba-lock',Date.now());location.replace('./index.php'); });
try { const s = await call('admin/status'); if (s.setup) { show('setup'); $('#setup [name=code]').value = location.hash.slice(1); } else if (s.loggedIn) await panel(); else location.replace('./index.php'); } catch (e) { say(e.message); }
