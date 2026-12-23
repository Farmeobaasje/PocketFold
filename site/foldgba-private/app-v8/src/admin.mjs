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
  if (r.status === 401 && path !== 'admin/login') location.replace('admin/');
  if (!r.ok) throw new Error(d.error); return d;
}
const show = id => { for (const n of ['setup', 'login', 'panel']) $('#' + n).hidden = n !== id; };
const on = (el, name, f) => el.addEventListener(name, async e => { e.preventDefault(); const b = e.submitter || e.currentTarget; b.disabled = true; say(''); try { await f(e); } catch (x) { say(x.message); } finally { b.disabled = false; } });
const same = f => { if (f.password.value !== f.again.value) throw new Error('De wachtwoorden zijn niet gelijk.'); };
const preview = src => { $('#skin-preview img').src = src; };
function showSkin() { const list = $('#site-form').elements.skin, want = site.defaults.skin || 'blue'; list.replaceChildren(...skinList(site).map(s => new Option(s.name, s.id))); list.value = want; list.onchange=()=>{ $('#chosen-skin').src=skinList(site).find(x=>x.id===list.value).url; };list.onchange(); uploadState(!!site.skin);$('#skin-preview').hidden=!site.skin; $('#skin-reset').hidden = !site.skin;  preview(site.skin ? 'api.php?route=skin&v=' + site.skin.v : 'api.php?route=file&name=src/skin.webp'); }
const NAMES = { gba: 'GBA', gb: 'GB', gbc: 'GBC', nes: 'NES', snes: 'SNES', nds: 'DS', '3ds': '3DS', psp: 'PSP', vita: 'PS Vita', lab: 'Lab' };
const make = (tag, text, cls) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (cls) el.className = cls; return el; };
async function showStats() {
  const s = await call('admin/stats'), lang = document.documentElement.lang || 'nl';
  const num = n => n.toLocaleString(lang), none = { visitors: 0, opens: 0, pages: {} };
  const label = (key, opts) => new Date(key + 'T12:00:00Z').toLocaleDateString(lang, { timeZone: 'UTC', ...opts });
  // 30 dagen, ook de dagen zonder bezoek
  const days = [...Array(30).keys()].reverse().map(back => {
    const d = new Date(s.date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - back);
    const key = d.toISOString().slice(0, 10); return { key, ...none, ...s.days[key] };
  });
  const sum = (list, k) => list.reduce((n, d) => n + d[k], 0);
  const tiles = [['Vandaag', days[29].visitors], ['Gisteren', days[28].visitors], ['Laatste 7 dagen', sum(days.slice(-7), 'visitors')], ['Laatste 30 dagen', sum(days, 'visitors')], ['Totaal', s.total.visitors]];
  $('#stat-tiles').replaceChildren(...tiles.map(([name, n]) => { const box = make('div'), v = make('b', num(n)); v.dataset.noLang = ''; box.append(make('span', name), v); return box; }));
  $('#stat-since').textContent = s.since ? label(s.since, { day: 'numeric', month: 'long', year: 'numeric' }) : '–';
  const max = Math.max(1, ...days.map(d => d.visitors)), tip = $('#stat-tip');
  $('#stat-max').textContent = num(max);
  const pick = (d, bar) => { for (const b of $('#stat-bars').children) b.toggleAttribute('data-on', b === bar);
    tip.textContent = label(d.key, { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + num(d.visitors) + ' ' + window.foldText('bezoekers') + ', ' + num(d.opens) + '× ' + window.foldText('geopend'); };
  $('#stat-bars').replaceChildren(...days.map(d => {
    const b = make('div'), fill = make('i'); fill.style.height = d.visitors ? Math.max(3, d.visitors / max * 100) + '%' : '0';
    b.append(fill); b.onpointerenter = b.onclick = () => pick(d, b); return b;
  }));
  pick(days[29], $('#stat-bars').lastChild);
  $('#stat-from').textContent = label(days[0].key, { day: 'numeric', month: 'short' }); $('#stat-to').textContent = label(days[29].key, { day: 'numeric', month: 'short' });
  $('#stat-days').replaceChildren(...[...days].reverse().map(d => { const r = make('tr'); r.append(make('td', label(d.key, { weekday: 'short', day: 'numeric', month: 'short' })), make('td', num(d.visitors)), make('td', num(d.opens))); return r; }));
  const pages = Object.entries(NAMES).map(([id, name]) => [name, days.reduce((n, d) => n + (d.pages[id] || 0), 0)]).sort((a, b) => b[1] - a[1]);
  $('#stat-pages').replaceChildren(...pages.map(([name, n]) => { const r = make('tr'); r.append(make('td', name), make('td', num(n))); return r; }));
}
on($('#stat-refresh'), 'click', showStats);
async function panel() {
  site = await call('site'); const f = $('#site-form').elements, d = { filter: 'crisp', haptics: 'medium', buttonSize: 'M', colors: true, ...site.defaults };
  f.title.value = site.title==='FoldGBA'?'PocketFold':site.title; f.tagline.value = site.tagline; for (const k of ['filter', 'haptics', 'buttonSize']) f[k].value = d[k]; f.colors.checked = d.colors; showSkin(); show('panel'); await showStats();
}
on($('#setup form'), 'submit', async e => { const f = e.target.elements; same(f); await call('admin/setup', { code: f.code.value, password: f.password.value }); e.target.reset(); history.replaceState(null, '', location.pathname); await panel(); say('Wachtwoord gemaakt. Je bent ingelogd.'); });
on($('#login form'), 'submit', async e => { await call('admin/login', { password: e.target.elements.password.value }); e.target.reset(); await panel(); });
on($('#site-form'), 'submit', async e => { const f = e.target.elements; site = await call('admin/site', { title: f.title.value, tagline: f.tagline.value, defaults: { skin: f.skin.value, filter: f.filter.value, haptics: f.haptics.value, buttonSize: f.buttonSize.value, colors: f.colors.checked } }); say('Opgeslagen.'); });
on($('#password-form'), 'submit', async e => { const f = e.target.elements; same(f); await call('admin/password', { current: f.current.value, password: f.password.value }); e.target.reset(); say('Wachtwoord gewijzigd. Andere apparaten zijn uitgelogd.'); });
on($('#skin-reset'), 'click', async () => { site = await call('admin/skin/reset', {}); showSkin(); say('De eigen skin is weggehaald.'); });
on($('#logout'), 'click', async () => { await call('admin/logout', {}); localStorage.setItem('pocketfold-admin-lock',Date.now());location.replace('admin/'); });
try { const s = await call('admin/status'); if (s.setup) { show('setup'); $('#setup [name=code]').value = location.hash.slice(1); } else if (s.loggedIn) await panel(); else location.replace('admin/'); } catch (e) { say(e.message); }
