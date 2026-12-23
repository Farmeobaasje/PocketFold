// PocketFold 10.23 · GB, GBC, NES, SNES, DS and 3DS pages. Runs inside the studio shell (pf10/?gb, pf10/?nds and so on).
// 10.19: GB, GBC (mGBA), NES (FCEUmm) and SNES (Snes9x) use the same EmulatorJS as DS; see hh/retro.js and hh/upscale.js.
// DS: melonDS or DeSmuME through the EmulatorJS that already serves the GBA page.
// 3DS: the GAEMBOY build of Azahar (GPLv3) in a worker; the game file is read in blocks.
// 10.13: the console artwork is split at the hinge, like the GBA page. The emulator draws into a hidden
// canvas; PocketFold copies the top screen above the fold and the touchscreen below it, between the
// controls that are drawn on the artwork.
const VERSION = '118'; // version of the 3DS engine files (server/3ds), unchanged since 10.18
const RELEASE = '10.23';
const $ = (id) => document.getElementById(id);
let lang = 'nl';
try { lang = localStorage.getItem('foldgba-language') || 'nl'; } catch {}
const tr = (nl, en, es, de) => ({ nl, en, es, de })[lang] || nl;
const api = (name) => new URL('../api.php?route=file&name=' + name, location.href).href;
const pub = (path) => new URL(path, location.href).href;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const mib = (n) => n >= 1073741824 ? (n / 1073741824).toFixed(2) + ' GB' : (n / 1048576).toFixed(1) + ' MB';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// libretro joypad ids
const B = { b: 0, y: 1, select: 2, start: 3, up: 4, down: 5, left: 6, right: 7, a: 8, x: 9, l: 10, r: 11, zl: 12, zr: 13 };

// ---------------------------------------------------------------- console artwork
// The skins are 1990 x 2048 and share one geometry. The hinge bar ends at y=1172: everything
// above it goes above the fold, everything below it under the fold.
const ART = { w: 1990, h: 2048, split: 1172, top: [71, 91, 1918, 910], bot: [515, 1247, 1474, 1861] };
// Touch areas in artwork pixels. Round: [centre x, centre y, radius]. Rect: [x0, y0, x1, y1].
const ROUND = { dpad: [287, 1480, 190], stick: [287, 1777, 112], face: [1740, 1484, 235], cstick: [1895, 1240, 62] };
const RECT = {
  l: [204, 1004, 564, 1204], r: [1426, 1004, 1786, 1204], zl: [30, 1040, 196, 1168], zr: [1794, 1040, 1960, 1168],
  select: [722, 1897, 902, 1997], home: [903, 1897, 1083, 1997], start: [1087, 1897, 1267, 1997],
};
// Centres of the face buttons, measured on all eight skins.
const FACE = { x: [1740, 1358], y: [1615, 1484], a: [1865, 1484], b: [1740, 1610] };
// Glow shown while a control is held: centre x, centre y, width, height, pill shape.
const GLOW = {
  l: [384, 1102, 330, 124, 1], r: [1606, 1102, 330, 124, 1], zl: [112, 1104, 150, 96, 1], zr: [1878, 1104, 150, 96, 1],
  select: [812, 1947, 150, 64, 1], home: [993, 1947, 150, 64, 1], start: [1177, 1947, 150, 64, 1],
  x: [1740, 1358, 134, 134], y: [1615, 1484, 134, 134], a: [1865, 1484, 134, 134], b: [1740, 1610, 134, 134],
  up: [287, 1376, 108, 124], down: [287, 1584, 108, 124], left: [183, 1480, 124, 108], right: [391, 1480, 124, 108],
};
const FAB = { menu: [1668, 1797, 108], fast: [1816, 1797, 108] };
const THEMES = [
  ['hyrule', 'Zelda · Hyrule', '#ffe680', '#12170f'],
  ['termina', 'Zelda · Termina', '#eaa8ff', '#15121b'],
  ['twilight', 'Zelda · Twilight', '#98f5d6', '#131214'],
  ['sheikah', 'Zelda · Sheikah', '#7eeaff', '#151a1c'],
];
const themeList = (kind) => RETRO[kind] ? retroThemes(kind) : THEMES.map(([id, name, glow, base]) => {
  const f = (kind === 'nds' ? 'ds-' : '3ds-') + id;
  return { id, name, glow, base, url: api('src/pf123/' + f + '.webp'), mini: api('src/pf123/' + f + '-mini.webp') };
});
const GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.67 4.14a2.34 2.34 0 0 1 4.66 0 2.34 2.34 0 0 0 3.32 1.91 2.34 2.34 0 0 1 2.33 4.03 2.34 2.34 0 0 0 0 3.84 2.34 2.34 0 0 1-2.33 4.03 2.34 2.34 0 0 0-3.32 1.91 2.34 2.34 0 0 1-4.66 0 2.34 2.34 0 0 0-3.32-1.91 2.34 2.34 0 0 1-2.33-4.03 2.34 2.34 0 0 0 0-3.84 2.34 2.34 0 0 1 2.33-4.03 2.34 2.34 0 0 0 3.32-1.91"/><circle cx="12" cy="12" r="3"/></svg>';

// ---------------------------------------------------------------- hinge
// Where the fold is. A saved calibration wins, then (lying down only) the calibration of the GBA page,
// then the fold the browser measures (Viewport Segments API, or the CSS env() values the GBA page reads
// too), then a default. Landscape and portrait each keep their own calibration, shared by DS and 3DS.
// 'auto' means: the player chose Automatic here, so the GBA calibration is not used either.
const hingeKey = (W, H) => 'pf113.hinge.' + (W >= H ? 'land' : 'port');
let gbaPct = null;
// Reads the hinge the player set on the GBA page (IndexedDB 'gba-fold', store 'settings', key 'main'),
// read-only. The database is only opened when it already exists, and an upgrade is aborted, so this
// can never create or change it.
async function readGbaHinge() {
  try {
    if (typeof indexedDB?.databases !== 'function') return null;
    if (!(await indexedDB.databases()).some((d) => d.name === 'gba-fold')) return null;
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open('gba-fold');
      r.onupgradeneeded = () => { try { r.transaction.abort(); } catch {} };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
      r.onblocked = () => no(new Error('blocked'));
    });
    try {
      if (!db.objectStoreNames.contains('settings')) return null;
      const s = await new Promise((ok, no) => {
        const q = db.transaction('settings', 'readonly').objectStore('settings').get('main');
        q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
      });
      const p = Number(s?.splitPercent), manual = s?.manualHinge ?? (p !== 50);
      return manual === true && Number.isFinite(p) && p >= 35 && p <= 65 ? p : null;
    } finally { db.close(); }
  } catch { return null; }
}
const stretchFor = (W, H) => W / H < 0.62 ? 1.6 : 1.32;
function measuredFold(H, probe) {
  let a = NaN, b = NaN;
  try {
    const seg = Array.from(window.viewport?.segments || []).sort((p, q) => p.top - q.top);
    if (seg.length === 2 && Math.abs(seg[0].left - seg[1].left) < 2) { a = seg[0].bottom; b = seg[1].top; }
  } catch {}
  if (!(a >= 0) && probe) { try { const cs = getComputedStyle(probe); a = parseFloat(cs.top); b = parseFloat(cs.left); } catch {} }
  return Number.isFinite(a) && Number.isFinite(b) && a >= H * 0.32 && b >= a && b <= H * 0.68 && b - a <= H * 0.12 ? { a, b } : null;
}
// Without a fold: landscape splits in the middle (a Fold held like a laptop), portrait keeps the
// artwork's own proportions.
function defaultPct(W, H) {
  if (W >= H) return 50;
  const { w: AW, h: AH, split: S } = ART, K = stretchFor(W, H);
  const sx = Math.min(W / AW, H / AH * K), sy = Math.min(sx * K, H / AH);
  return Math.round(((H - AH * sy) / 2 + S * sy) / H * 1000) / 10;
}
function splitFor(W, H, draft, probe) {
  const f = measuredFold(H, probe), gap = f ? f.b - f.a : 0;
  const raw = store.get(hingeKey(W, H), ''), saved = parseFloat(raw);
  const fromGba = draft === null && !Number.isFinite(saved) && raw !== 'auto' && W >= H && gbaPct !== null;
  const manual = draft ?? (Number.isFinite(saved) ? saved : fromGba ? gbaPct : null);
  if (manual !== null) { const pct = clamp(manual, 35, 65); return { top: H * pct / 100 - gap / 2, gap, pct, how: fromGba ? 'gba' : 'manual' }; }
  if (f) return { top: f.a, gap, pct: Math.round((f.a + f.b) / 2 / H * 1000) / 10, how: 'fold' };
  const pct = defaultPct(W, H);
  return { top: H * pct / 100, gap: 0, pct, how: 'auto' };
}
// Portrait skins: the shared plate calculation of plaat.js in the shape the page expects.
function portretGeometry(M, W, H, safe) {
  const p = window.PF_PLAAT.reken(M, W, H, safe), sy = p.schaal * p.k;
  return { W, H, sx: p.schaal, syT: sy, syB: sy, yB0: p.Y(M.scharnier), P: (ax, ay) => [p.X(ax), p.Y(ay)], toArt: (x, y) => [(x - p.x0) / p.schaal, p.terug(y)], plaat: p };
}
// Maps the artwork onto the window. Each half fills its side of the fold, like the GBA page; the
// artwork may stretch up to 32% before the rest of the window shows a blurred copy of the skin.
// safe: the edges a notch, rounded corner or home bar takes. They are 0 on screens without those.
function artGeometry(W, H, sp, safe = { t: 0, r: 0, b: 0, l: 0 }) {
  const { w: AW, h: AH, split: S } = ART, K = stretchFor(W, H);
  const topRoom = Math.max(1, sp.top - safe.t), botRoom = Math.max(1, H - sp.top - sp.gap - safe.b), room = Math.max(1, W - safe.l - safe.r);
  const boxW = Math.min(room, topRoom * AW / S * K, botRoom * AW / (AH - S) * K);
  const sx = boxW / AW;
  const topH = Math.min(topRoom, S * sx * K), botH = Math.min(botRoom, (AH - S) * sx * K);
  const x0 = safe.l + (room - boxW) / 2, yT0 = sp.top - topH, yB0 = sp.top + sp.gap;
  const syT = topH / S, syB = botH / (AH - S);
  const P = (ax, ay) => [x0 + ax * sx, ay <= S ? yT0 + ay * syT : yB0 + (ay - S) * syB];
  const toArt = (x, y) => [(x - x0) / sx, y < sp.top + sp.gap / 2 ? (y - yT0) / syT : S + (y - yB0) / syB];
  return { W, H, x0, boxW, yT0, topH, yB0, botH, sx, syT, syB, P, toArt };
}
const artRect = (g, ax0, ay0, ax1, ay1) => { const [x0, y0] = g.P(ax0, ay0), [x1, y1] = g.P(ax1, ay1); return [x0, y0, x1 - x0, y1 - y0]; };
const artBox = (g, cx, cy, w, h) => artRect(g, cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
function fitRect([x, y, w, h], aspect) {
  let cw = w, ch = w / aspect;
  if (ch > h) { ch = h; cw = h * aspect; }
  return [Math.round(x + (w - cw) / 2), Math.round(y + (h - ch) / 2), Math.round(cw), Math.round(ch)];
}
const inRect = (r, x, y) => !!r && x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3];
const put = (n, r) => { n.style.left = r[0] + 'px'; n.style.top = r[1] + 'px'; n.style.width = Math.max(0, r[2]) + 'px'; n.style.height = Math.max(0, r[3]) + 'px'; };
function texts(kind) {
  if (RETRO[kind]) return retroTexts(kind);
  const ds = kind === 'nds';
  return {
    title: ds ? 'Nintendo DS' : 'Nintendo 3DS',
    kicker: ds ? 'melonDS · DeSmuME   /   EmulatorJS' : tr('Azahar · GAEMBOY-motor   /   Experimenteel', 'Azahar · GAEMBOY engine   /   Experimental', 'Azahar · motor GAEMBOY   /   Experimental', 'Azahar · GAEMBOY-Engine   /   Experimentell'),
    lead: ds
      ? tr('Open je eigen .nds-spellen. Ze blijven in deze browser, met je saves.', 'Open your own .nds games. They stay in this browser, together with your saves.', 'Abre tus propios juegos .nds. Se quedan en este navegador, con tus partidas.', 'Öffne deine eigenen .nds-Spiele. Sie bleiben mit deinen Spielständen in diesem Browser.')
      : tr('Open je eigen ontsleutelde .3ds, .cci, .cxi of .cia. Grote spellen worden in stukjes gelezen.', 'Open your own decrypted .3ds, .cci, .cxi or .cia. Large games are read in blocks.', 'Abre tus propios .3ds, .cci, .cxi o .cia descifrados. Los juegos grandes se leen por bloques.', 'Öffne deine eigenen entschlüsselten .3ds, .cci, .cxi oder .cia. Große Spiele werden blockweise gelesen.'),
    tips: ds
      ? tr('Kies een .nds-bestand (ook in een .zip). Het spel wordt één keer in deze browser bewaard. melonDS is de beste keus: in onze test het snelst en het nauwkeurigst. Werkt een spel daar niet goed mee, probeer dan DeSmuME. Klap je Fold half dicht als een laptop: het bovenste scherm komt boven de vouw, het touchscreen en de knoppen eronder. Zit de skin niet precies op de vouw? Tik op het tandwiel en kies Scharnier uitlijnen. Saves worden elke 30 seconden en bij Spel verlaten bewaard.',
        'Choose an .nds file (also inside a .zip). The game is stored once in this browser. melonDS is the best choice: the fastest and most accurate in our test. If a game does not work well with it, try DeSmuME. Half-fold your Fold like a laptop: the top screen goes above the fold, the touchscreen and the buttons below it. Is the skin not exactly on the fold? Tap the gear and choose Align hinge. Saves are kept every 30 seconds and when you leave the game.',
        'Elige un archivo .nds (también dentro de un .zip). El juego se guarda una vez en este navegador. melonDS es la mejor opción: el más rápido y preciso en nuestra prueba. Si un juego no va bien, prueba DeSmuME. Dobla tu Fold a medias como un portátil: la pantalla superior queda sobre el pliegue, la táctil y los botones debajo. ¿La skin no coincide con el pliegue? Toca el engranaje y elige Alinear bisagra. Las partidas se guardan cada 30 segundos y al salir del juego.',
        'Wähle eine .nds-Datei (auch in einer .zip). Das Spiel wird einmal in diesem Browser gespeichert. melonDS ist die beste Wahl: in unserem Test am schnellsten und genauesten. Läuft ein Spiel damit nicht gut, probiere DeSmuME. Klappe dein Fold halb wie einen Laptop: der obere Bildschirm liegt über dem Knick, Touchscreen und Tasten darunter. Sitzt der Skin nicht genau auf dem Knick? Tippe auf das Zahnrad und wähle Scharnier ausrichten. Spielstände werden alle 30 Sekunden und beim Verlassen gesichert.')
      : tr('Gebruik een ontsleutelde dump van je eigen spel. Bij een .cia haalt PocketFold het spel er zelf uit; versleutelde bestanden worden herkend en niet gestart. Het spel wordt één keer in deze browser bewaard, saves staan in de browser van dit toestel. Scherp · 2× is de standaard en ziet er veel beter uit dan het origineel; Extra scherp · 3× is nog fijner. Hapert een zwaar spel zoals Pokémon, kies dan Snel · 1× of Licht. De motor gebruikt veel geheugen: sluit andere tabbladen. Klap je Fold half dicht als een laptop: het bovenste scherm komt boven de vouw, het touchscreen, de circle pad en de knoppen eronder. Zit de skin niet precies op de vouw? Tik op het tandwiel en kies Scharnier uitlijnen.',
        'Use a decrypted dump of your own game. For a .cia, PocketFold takes the game out itself; encrypted files are detected and not started. The game is stored once in this browser, saves live in this device\'s browser. Sharp · 2× is the standard and looks much better than the original; Extra sharp · 3× is finer still. If a heavy game such as Pokémon stutters, choose Fast · 1× or Light. The engine uses a lot of memory: close other tabs. Half-fold your Fold like a laptop: the top screen goes above the fold, the touchscreen, circle pad and buttons below it. Is the skin not exactly on the fold? Tap the gear and choose Align hinge.',
        'Usa un volcado descifrado de tu propio juego. Con un .cia, PocketFold extrae el juego por sí mismo; los archivos cifrados se detectan y no se inician. El juego se guarda una vez en este navegador y las partidas en el navegador de este equipo. Nítido · 2× es el estándar y se ve mucho mejor que el original; Extra nítido · 3× es aún más fino. Si un juego pesado como Pokémon va a tirones, elige Rápido · 1× o Ligero. El motor usa mucha memoria: cierra otras pestañas. Dobla tu Fold a medias como un portátil: la pantalla superior queda sobre el pliegue, la táctil, el circle pad y los botones debajo. ¿La skin no coincide con el pliegue? Toca el engranaje y elige Alinear bisagra.',
        'Nutze einen entschlüsselten Dump deines eigenen Spiels. Bei einer .cia holt PocketFold das Spiel selbst heraus; verschlüsselte Dateien werden erkannt und nicht gestartet. Das Spiel wird einmal in diesem Browser gespeichert, Spielstände im Browser dieses Geräts. Scharf · 2× ist der Standard und sieht viel besser aus als das Original; Extra scharf · 3× ist noch feiner. Ruckelt ein schweres Spiel wie Pokémon, wähle Schnell · 1× oder Leicht. Die Engine braucht viel Speicher: schließe andere Tabs. Klappe dein Fold halb wie einen Laptop: der obere Bildschirm liegt über dem Knick, Touchscreen, Circle Pad und Tasten darunter. Sitzt der Skin nicht genau auf dem Knick? Tippe auf das Zahnrad und wähle Scharnier ausrichten.'),
    accept: ds ? '.nds,.zip' : '.3ds,.cci,.cxi,.cia,.3dsx,.app',
    modes: ds
      ? [['melonds', tr('melonDS · aanbevolen', 'melonDS · recommended', 'melonDS · recomendado', 'melonDS · empfohlen')], ['desmume2015', tr('DeSmuME · alternatief', 'DeSmuME · alternative', 'DeSmuME · alternativo', 'DeSmuME · Alternative')]]
      : [['sharp', tr('Scherp · 2× · aanbevolen', 'Sharp · 2× · recommended', 'Nítido · 2× · recomendado', 'Scharf · 2× · empfohlen')], ['hd', tr('Extra scherp · 3×', 'Extra sharp · 3×', 'Extra nítido · 3×', 'Extra scharf · 3×')], ['fold', tr('Snel · 1×', 'Fast · 1×', 'Rápido · 1×', 'Schnell · 1×')], ['light', tr('Licht · CPU 75%', 'Light · CPU 75%', 'Ligero · CPU 75%', 'Leicht · CPU 75%')], ['lighter', tr('Lichter · CPU 50%', 'Lighter · CPU 50%', 'Más ligero · CPU 50%', 'Leichter · CPU 50%')]],
  };
}
const ERR = {
  'not-gb': () => tr('Dit is geen Game Boy-spel.', 'This is not a Game Boy game.', 'Esto no es un juego de Game Boy.', 'Das ist kein Game-Boy-Spiel.'),
  'not-nes': () => tr('Dit is geen NES-spel (.nes).', 'This is not an NES game (.nes).', 'Esto no es un juego de NES (.nes).', 'Das ist kein NES-Spiel (.nes).'),
  'not-snes': () => tr('Dit is geen SNES-spel, of het bestand is beschadigd.', 'This is not an SNES game, or the file is damaged.', 'Esto no es un juego de SNES o el archivo está dañado.', 'Das ist kein SNES-Spiel oder die Datei ist beschädigt.'),
  short: () => tr('Het bestand is te kort of beschadigd.', 'The file is too short or damaged.', 'El archivo es demasiado corto o está dañado.', 'Die Datei ist zu kurz oder beschädigt.'),
  'not-nds': () => tr('Dit is geen DS-spel.', 'This is not a DS game.', 'Esto no es un juego de DS.', 'Das ist kein DS-Spiel.'),
  'not-3ds': () => tr('Dit is geen 3DS-spel.', 'This is not a 3DS game.', 'Esto no es un juego de 3DS.', 'Das ist kein 3DS-Spiel.'),
  'bad-cia': () => tr('Deze .cia is onvolledig of beschadigd.', 'This .cia is incomplete or damaged.', 'Este .cia está incompleto o dañado.', 'Diese .cia ist unvollständig oder beschädigt.'),
  'cia-encrypted': () => tr('Deze .cia is versleuteld. Zet hem op je eigen 3DS om met GodMode9 (Decrypt) of gebruik een ontsleutelde .3ds of .cci.', 'This .cia is encrypted. Convert it on your own 3DS with GodMode9 (Decrypt) or use a decrypted .3ds or .cci.', 'Este .cia está cifrado. Conviértelo en tu propia 3DS con GodMode9 (Decrypt) o usa un .3ds o .cci descifrado.', 'Diese .cia ist verschlüsselt. Wandle sie auf deinem eigenen 3DS mit GodMode9 (Decrypt) um oder nutze eine entschlüsselte .3ds oder .cci.'),
  encrypted: () => tr('Dit spel is versleuteld. Ontsleutel je eigen dump met GodMode9 (Decrypt) en importeer hem opnieuw.', 'This game is encrypted. Decrypt your own dump with GodMode9 (Decrypt) and import it again.', 'Este juego está cifrado. Descifra tu volcado con GodMode9 (Decrypt) e impórtalo de nuevo.', 'Dieses Spiel ist verschlüsselt. Entschlüssele deinen Dump mit GodMode9 (Decrypt) und importiere ihn erneut.'),
  'not-executable': () => tr('Dit bestand is een update of DLC, geen speelbaar spel.', 'This file is an update or DLC, not a playable game.', 'Este archivo es una actualización o DLC, no un juego.', 'Diese Datei ist ein Update oder DLC, kein Spiel.'),
  space: () => tr('Te weinig opslagruimte in deze browser. Verwijder een spel of maak ruimte vrij.', 'Not enough storage in this browser. Delete a game or free up space.', 'No hay espacio suficiente en este navegador. Borra un juego o libera espacio.', 'Zu wenig Speicher in diesem Browser. Lösche ein Spiel oder schaffe Platz.'),
  opfs: () => tr('Deze browser kan geen spellen bewaren (geen privéopslag). Gebruik Chrome zonder incognito.', 'This browser cannot store games (no private storage). Use Chrome outside incognito.', 'Este navegador no puede guardar juegos. Usa Chrome sin modo incógnito.', 'Dieser Browser kann keine Spiele speichern. Nutze Chrome ohne Inkognito.'),
  isolation: () => tr('De 3DS-motor heeft een beveiligde pagina nodig (cross-origin isolation). Herlaad de pagina.', 'The 3DS engine needs an isolated page (cross-origin isolation). Reload the page.', 'El motor de 3DS necesita una página aislada. Recarga la página.', 'Die 3DS-Engine braucht eine isolierte Seite. Lade die Seite neu.'),
  'bad-zip': () => tr('Deze .zip is beschadigd of onvolledig.', 'This .zip is damaged or incomplete.', 'Este .zip está dañado o incompleto.', 'Diese .zip ist beschädigt oder unvollständig.'),
  zip64: () => tr('Deze .zip is te groot (ZIP64). Pak hem uit en kies het .nds-bestand.', 'This .zip is too large (ZIP64). Extract it and choose the .nds file.', 'Este .zip es demasiado grande (ZIP64). Descomprímelo y elige el .nds.', 'Diese .zip ist zu groß (ZIP64). Entpacke sie und wähle die .nds-Datei.'),
  'zip-locked': () => tr('Deze .zip heeft een wachtwoord. Pak hem zelf uit en kies het .nds-bestand.', 'This .zip has a password. Extract it yourself and choose the .nds file.', 'Este .zip tiene contraseña. Descomprímelo y elige el .nds.', 'Diese .zip hat ein Passwort. Entpacke sie selbst und wähle die .nds-Datei.'),
  'zip-method': () => tr('Deze .zip gebruikt een onbekende compressie. Pak hem uit en kies het .nds-bestand.', 'This .zip uses an unknown compression. Extract it and choose the .nds file.', 'Este .zip usa una compresión desconocida. Descomprímelo y elige el .nds.', 'Diese .zip nutzt eine unbekannte Kompression. Entpacke sie und wähle die .nds-Datei.'),
  'zip-empty': () => tr('In deze .zip zit geen .nds-bestand.', 'There is no .nds file in this .zip.', 'No hay ningún archivo .nds en este .zip.', 'In dieser .zip ist keine .nds-Datei.'),
  '7z': () => tr('.7z kan de browser niet zelf uitpakken. Pak het spel uit, of maak er een .zip van, en kies het opnieuw.', 'The browser cannot unpack .7z itself. Extract the game, or make it a .zip, and choose it again.', 'El navegador no puede descomprimir .7z. Descomprime el juego o conviértelo en .zip y elígelo de nuevo.', 'Der Browser kann .7z nicht selbst entpacken. Entpacke das Spiel oder mache eine .zip daraus und wähle es erneut.'),
  webgl: () => tr('WebGL2 ontbreekt in deze browser. Werk Chrome bij.', 'WebGL2 is missing in this browser. Update Chrome.', 'Falta WebGL2 en este navegador. Actualiza Chrome.', 'WebGL2 fehlt in diesem Browser. Aktualisiere Chrome.'),
};
let romExt = '.nds'; // the extension the ZIP messages name
const errText = (e) => (e && ERR[e.code]) ? ERR[e.code]().replaceAll('.nds', romExt) : (e?.message || String(e));

// ---------------------------------------------------------------- library (origin private file system)
function library(kind) {
  let dirP = null;
  const dir = () => dirP ||= (async () => {
    if (!navigator.storage?.getDirectory) throw Object.assign(new Error('opfs'), { code: 'opfs' });
    const root = await navigator.storage.getDirectory();
    return (await root.getDirectoryHandle('pocketfold-hh', { create: true })).getDirectoryHandle(kind, { create: true });
  })();
  const readJSON = async () => {
    try { return JSON.parse(await (await (await (await dir()).getFileHandle('library.json')).getFile()).text()); }
    // Only a missing list is an empty list. Any other error must stop here, or the next write would lose every game.
    catch (e) { if (e?.name === 'NotFoundError') return { games: [] }; throw e; }
  };
  const writeJSON = async (data) => {
    const w = await (await (await dir()).getFileHandle('library.json', { create: true })).createWritable();
    await w.write(JSON.stringify(data)); await w.close();
  };
  let queue = Promise.resolve();
  const locked = (fn) => (queue = queue.then(fn, fn));
  return {
    list: async () => (await readJSON()).games.sort((a, b) => (b.played || b.added) - (a.played || a.added)),
    async add(meta, blob, onProgress) {
      const d = await dir();
      const { usage = 0, quota = 0 } = await navigator.storage.estimate?.() || {};
      if (quota && quota - usage < blob.size + 64 * 1048576) throw Object.assign(new Error('space'), { code: 'space' });
      navigator.storage.persist?.().catch(() => {});
      const name = meta.id + '.' + meta.ext;
      const handle = await d.getFileHandle(name, { create: true });
      const w = await handle.createWritable();
      try {
        // Hand the browser large Blob slices: it copies them itself, without passing every
        // 64 KB chunk through this page. A 2 GB game takes about 64 writes.
        const STEP = 32 * 1048576;
        for (let at = 0; at < blob.size; at += STEP) {
          await w.write(blob.slice(at, Math.min(blob.size, at + STEP)));
          onProgress?.(Math.min(blob.size, at + STEP) / blob.size);
        }
        await w.close();
      } catch (e) {
        await w.abort?.().catch(() => {});
        await d.removeEntry(name).catch(() => {});
        if (e?.name === 'QuotaExceededError') throw Object.assign(new Error('space'), { code: 'space' });
        throw e;
      }
      await locked(async () => { const data = await readJSON(); data.games = data.games.filter((g) => g.id !== meta.id); data.games.push({ ...meta, file: name }); await writeJSON(data); });
    },
    async file(game) { return (await (await dir()).getFileHandle(game.file)).getFile(); },
    async remove(game) {
      const d = await dir();
      await d.removeEntry(game.file).catch(() => {});
      await locked(async () => { const data = await readJSON(); data.games = data.games.filter((g) => g.id !== game.id); await writeJSON(data); });
    },
    async touch(game) { await locked(async () => { const data = await readJSON(); const g = data.games.find((x) => x.id === game.id); if (g) { g.played = Date.now(); await writeJSON(data); } }); },
    async setIcon(game, icon) { await locked(async () => { const data = await readJSON(); const g = data.games.find((x) => x.id === game.id); if (g) { g.icon = icon; await writeJSON(data); } }); },
    async readSave(game) { try { return new Uint8Array(await (await (await (await dir()).getFileHandle(game.id + '.sav')).getFile()).arrayBuffer()); } catch (e) { if (e?.name === 'NotFoundError') return null; throw e; } },
    // One save state per game and engine. createWritable() writes a copy and swaps it in on close().
    async readState(game, slot) { try { return new Uint8Array(await (await (await (await dir()).getFileHandle(game.id + '.' + slot + '.state')).getFile()).arrayBuffer()); } catch (e) { if (e?.name === 'NotFoundError') return null; throw e; } },
    async writeState(game, slot, bytes) {
      const w = await (await (await dir()).getFileHandle(game.id + '.' + slot + '.state', { create: true })).createWritable();
      try { await w.write(bytes); await w.close(); } catch (e) { await w.abort?.().catch(() => {}); if (e?.name === 'QuotaExceededError') throw Object.assign(new Error('space'), { code: 'space' }); throw e; }
    },
    async writeSave(game, bytes) {
      const d = await dir();
      const w = await (await d.getFileHandle(game.id + '.sav.tmp', { create: true })).createWritable();
      await w.write(bytes); await w.close();
      await (await d.getFileHandle(game.id + '.sav.tmp')).move?.(d, game.id + '.sav').catch(async () => {
        const w2 = await (await d.getFileHandle(game.id + '.sav', { create: true })).createWritable(); await w2.write(bytes); await w2.close();
      });
      if (!(await d.getFileHandle(game.id + '.sav').catch(() => null))) {
        const w2 = await (await d.getFileHandle(game.id + '.sav', { create: true })).createWritable(); await w2.write(bytes); await w2.close();
      }
    },
  };
}
async function quickId(file) {
  const parts = [file.slice(0, 65536), file.slice(Math.max(0, file.size / 2 - 32768), file.size / 2 + 32768), file.slice(Math.max(0, file.size - 65536))];
  const bytes = new Uint8Array(await new Blob([String(file.size), ...parts]).arrayBuffer());
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(h.subarray(0, 10), (b) => b.toString(16).padStart(2, '0')).join('');
}


// ---------------------------------------------------------------- styles
const CSS = `
#hh{position:fixed;inset:0;z-index:2147482000;background:var(--base,#111);color:#f4f7fb;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overflow:hidden;font:600 14px/1.25 system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
#hh *{box-sizing:border-box}
#hh .bg{position:absolute;inset:-40px;background:center/cover no-repeat var(--skin);filter:blur(20px) brightness(.32) saturate(1.15);pointer-events:none}
#hh .half{position:absolute;background-image:var(--skin);background-repeat:no-repeat;pointer-events:none}
#hh[data-portret] :is(.half,.bg,.shoulder){display:none}
#hh .phone{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px}
#hh .phone span{display:grid;gap:2px}#hh .phone small{margin:0;font-size:12px;font-weight:500;color:#aab6c3}
#hh .phone input{width:26px;height:26px;min-height:0;flex:none;accent-color:var(--glow)}
#hh .scr{position:absolute;display:block;background:#000;pointer-events:none}
#hh .gl{position:absolute;pointer-events:none;opacity:0;border-radius:50%;background:radial-gradient(closest-side,#fffbe6e6 0%,color-mix(in srgb,var(--glow) 80%,transparent) 30%,color-mix(in srgb,var(--glow) 34%,transparent) 64%,color-mix(in srgb,var(--glow) 0%,transparent) 100%);transition:opacity .09s}
#hh .gl.pill{border-radius:999px}
#hh .gl.on{opacity:1;transition:none}
#hh .lb{position:absolute;display:grid;place-items:center;pointer-events:none;color:var(--glow);font-weight:800;line-height:1;text-shadow:0 0 4px #000,0 0 8px #000;white-space:nowrap}
#hh[data-labels="0"] .lb{display:none}
#hh .ring{position:absolute;pointer-events:none;border-radius:50%;border:2px solid color-mix(in srgb,var(--glow) 80%,transparent);background:#0006;box-shadow:0 0 10px color-mix(in srgb,var(--glow) 40%,transparent)}
#hh .ring.pill{border-radius:999px}
#hh .knob{position:absolute;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 36% 30%,#ffffffa0,color-mix(in srgb,var(--glow) 75%,#000) 62%,color-mix(in srgb,var(--glow) 35%,#000));box-shadow:0 0 0 2px #0009,0 0 12px color-mix(in srgb,var(--glow) 55%,transparent);opacity:.9;transform:translate(var(--kx,0px),var(--ky,0px))}
#hh [hidden]{display:none!important}
#hh .fab{position:absolute;z-index:5;display:grid;place-items:center;padding:0;margin:0;min-height:0;border-radius:50%!important;border:2px solid var(--glow)!important;background:#000b!important;color:var(--glow)!important;box-shadow:0 0 12px color-mix(in srgb,var(--glow) 45%,transparent)!important;font:800 15px/1 system-ui,sans-serif;touch-action:manipulation;cursor:pointer}
#hh .fab svg{width:56%;height:56%;pointer-events:none}
#hh .fab[aria-pressed=true]{background:var(--glow)!important;color:#111!important}
#hh .chip{position:absolute;z-index:5;height:34px;min-height:0;padding:0 12px;border-radius:999px!important;border:1px solid var(--glow)!important;background:#000c!important;color:var(--glow)!important;font:700 13px/1 system-ui,sans-serif;touch-action:manipulation}
#hh .stats{position:absolute;z-index:4;pointer-events:none;font:700 11px/1.2 ui-monospace,Menlo,monospace;color:#d7ffe8;background:#000000b3;border-radius:6px;padding:2px 6px;white-space:nowrap;transform:translate(-100%,-50%)}
#hh .stats:empty,#hh[data-stats="0"] .stats{display:none}
#hh .toast{position:absolute;z-index:8;transform:translateX(-50%);max-width:min(520px,92vw);padding:8px 14px;border-radius:12px;background:#000d;border:1px solid var(--glow);color:#fff;font:600 14px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none}
#hh .toast:empty{display:none}
#hh .toast.bad{border-color:#ff8a7a;color:#ffd3cb}
#hh .sheet{position:absolute;z-index:9;left:0;right:0;bottom:0;overflow:auto;overscroll-behavior:contain;background:#0c0f13f7;border-top:2px solid var(--glow);color:#eef3f7;padding:0 14px max(16px,env(safe-area-inset-bottom));touch-action:pan-y;font:600 14px/1.3 system-ui,sans-serif}
#hh .sh-bar{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 -14px;padding:8px 14px;background:#06080bf2;border-bottom:1px solid #ffffff1a}
#hh .sh-bar b{font-size:16px;color:var(--glow)}
#hh .sheet button,#hh .sheet select{min-height:42px;border-radius:10px!important;border:1px solid #ffffff2e!important;background:#161b22!important;color:#eef3f7!important;font:inherit;padding:0 12px;touch-action:manipulation}
#hh .sheet .go{background:var(--glow)!important;color:#111!important;border:0!important}
#hh .sh-tabs{display:flex;gap:6px;margin:10px 0}
#hh .sh-tabs button{flex:1}
#hh .sh-tabs button[aria-selected=true]{background:color-mix(in srgb,var(--glow) 22%,#161b22)!important;border-color:var(--glow)!important;color:#fff!important}
#hh .acts{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
#hh .acts button[aria-pressed=true]{background:var(--glow)!important;color:#111!important}
#hh .acts .warn{border-color:#ff8a7a88!important}
#hh .opts{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px 14px}
#hh .opts label{display:grid;gap:5px;font-size:12px;color:#aab6c3}
#hh .opts input[type=range]{width:100%;accent-color:var(--glow);height:36px}
#hh .meet p{margin:4px 0 8px;font-weight:500;color:#d5dee8}
#hh .meet ol{margin:0 0 10px;padding:0;list-style:none;display:grid;gap:6px}
#hh .meet li{padding:8px 10px;border:1px solid #ffffff1f;border-radius:10px;background:#12171d}
#hh .meet li b{display:block;font-size:13px;color:#fff}
#hh .meet li small{display:block;margin-top:2px;font-size:12px;font-weight:500;color:#aab6c3}
#hh .meet div{display:flex;gap:8px;flex-wrap:wrap}
#hh .meet textarea{width:100%;background:#12171d;color:#eef3f7;border:1px solid #ffffff2e;border-radius:10px;font:12px/1.4 ui-monospace,Menlo,monospace}
.pf116-mem{margin:16px 0}
.pf116-mem summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;font-weight:700}
.pf116-mem summary::before{content:'▸';transition:rotate .15s}
.pf116-mem[open] summary::before{rotate:90deg}
.pf116-mem p{margin:0 0 10px}
.pf116-mem .item button,.pf116-mem .row button{background:#10161d!important;border:1px solid #2b3947!important;color:#e6eef5!important;box-shadow:none!important}
.pf116-mem .row{margin-top:10px}
#hh .opts select{min-width:0;width:100%}
#hh .skins{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
#hh .skins button{display:grid;gap:6px;padding:6px;min-height:0;text-align:center}
#hh .skins img{width:100%;aspect-ratio:360/370;object-fit:cover;border-radius:8px;display:block}
#hh[data-portret] .skins img{aspect-ratio:1530/2720}
#hh .skins button[aria-pressed=true]{border:2px solid var(--glow)!important;box-shadow:0 0 12px color-mix(in srgb,var(--glow) 50%,transparent)}
#hh .cal-line{position:absolute;left:0;right:0;height:2px;z-index:11;translate:0 -50%;background:#ffdf49;box-shadow:0 0 0 1px #111,0 0 9px #fc3;pointer-events:none}
#hh .cal-grab{position:absolute;left:0;right:0;height:56px;z-index:11;translate:0 -50%;cursor:ns-resize;touch-action:none}
#hh .cal-panel{position:absolute;z-index:12;left:50%;transform:translateX(-50%);bottom:max(6px,env(safe-area-inset-bottom));width:min(94%,500px);overflow:auto;border:1px solid #ffdf49;border-radius:14px;padding:10px;background:#111628f5;color:#fff;box-shadow:0 5px 24px #0008;font:500 14px/1.35 system-ui,sans-serif;touch-action:manipulation}
#hh .cal-panel p{margin:0 0 6px;text-align:center}
#hh .cal-panel p.how{margin:-2px 0 4px;font-size:12.5px;color:#c9d2ea}
#hh .cal-panel>div{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;margin-top:4px}
#hh .cal-panel input{flex:1;min-width:80px;accent-color:#ffdf49;height:40px}
#hh .cal-panel button{min-width:44px;min-height:42px;border-radius:10px!important;border:1px solid #ffffff30!important;background:#1d2336!important;color:#fff!important;font:600 14px system-ui,sans-serif;padding:0 12px;touch-action:manipulation}
#hh .cal-panel .go{background:#ffdf49!important;color:#111!important;border:0!important}
#hh .cal-panel output{min-width:54px;color:#ffdf49;text-align:center}
#hh:not([data-cal="1"]) :is(.cal-line,.cal-grab,.cal-panel){display:none}
#hh[data-cal="1"] :is(.fab,.chip,.sheet){display:none}
#hh-ejs{position:fixed;left:0;top:0;width:512px;height:768px;opacity:0;pointer-events:none;z-index:0;overflow:hidden}
#hh-ejs .ejs_virtualGamepad_parent,#hh-ejs .ejs_virtualGamepad_open,#hh-ejs .ejs_menu_bar,#hh-ejs .ejs_context_menu,#hh-ejs .ejs_settings_parent{display:none!important}
#hh-ejs .ejs_parent{background:#000!important}
.hh-src{position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none}
.pf112-icon{width:48px;height:48px;border-radius:10px;image-rendering:pixelated;flex:none;background:#ffffff0d;object-fit:contain}
.item .pf112-sub{display:block;font-weight:500;font-size:12px;color:var(--mut,#9aa);margin-top:3px}
.pf112-store{margin:6px 0 0;font-size:13px;color:var(--mut,#9aa)}
.pf112-bar{height:6px;border-radius:9px;background:#ffffff14;overflow:hidden;margin-top:10px}.pf112-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2ee7ff,#8b5cf6)}
`;

function haptic(kind) {
  try { const ms = Number(localStorage.getItem('pf106.haptic.' + kind) ?? 12); if ([8, 12, 22].includes(ms) && !document.hidden) navigator.vibrate?.(ms); } catch {}
}

// ---------------------------------------------------------------- engine helpers
// policy blocks. PocketFold ships the DS cores as ZIP files and unpacks them with the browser itself.
function hookCoreUnzip() {
  const patch = (C) => {
    if (C.prototype.pfZip) return;
    const orig = C.prototype.decompress;
    C.prototype.pfZip = true;
    C.prototype.decompress = function (data, updateMsg, fileCbFunc) {
      if (!(data[0] === 0x50 && data[1] === 0x4b && data[2] === 3 && data[3] === 4)) return orig.call(this, data, updateMsg, fileCbFunc);
      return (async () => {
        const z = await zipEntries(data), files = {};
        let n = 0;
        for (const e of z.entries) {
          if (e.name.endsWith('/')) continue;
          const bytes = new Uint8Array(await (await zipRead(z, e)).arrayBuffer());
          files[e.name] = bytes;
          if (typeof fileCbFunc === 'function') fileCbFunc(e.name, bytes);
          updateMsg(' ' + Math.round(++n / z.entries.length * 100) + '%', true);
        }
        return files;
      })();
    };
  };
  if (window.EJS_COMPRESSION) return patch(window.EJS_COMPRESSION);
  Object.defineProperty(window, 'EJS_COMPRESSION', {
    configurable: true, get() { return undefined; },
    set(C) { patch(C); Object.defineProperty(window, 'EJS_COMPRESSION', { value: C, writable: true, configurable: true, enumerable: true }); },
  });
}

// ---------------------------------------------------------------- engines
// EmulatorJS calls window.EJS_Runtime(moduleArg) to start the core. PocketFold adds a postMainLoop hook
// to that argument, so each frame is copied to the two screens right after the core drew it.
function hookRuntime(onArg) {
  const wrap = (fn) => function (arg = {}) { try { onArg(arg); } catch (e) { console.warn(e); } return fn.call(this, arg); };
  if (typeof window.EJS_Runtime === 'function') { window.EJS_Runtime = wrap(window.EJS_Runtime); return; }
  Object.defineProperty(window, 'EJS_Runtime', {
    configurable: true, get() { return undefined; },
    set(fn) { Object.defineProperty(window, 'EJS_Runtime', { value: typeof fn === 'function' ? wrap(fn) : fn, writable: true, configurable: true, enumerable: true }); },
  });
}
// The core's canvas stays hidden. Keeping its drawing buffer lets PocketFold read the last frame at
// any moment, also when a frame finishes later than the hook above (the canvas is only 512 x 768).
function preserveGL() {
  const proto = HTMLCanvasElement.prototype, orig = proto.getContext;
  if (orig.pf113) return;
  const patched = function (type, attrs) {
    if (/webgl/i.test(String(type)) && this.classList?.contains('ejs_canvas')) attrs = { ...(attrs || {}), preserveDrawingBuffer: true };
    return orig.call(this, type, attrs);
  };
  patched.pf113 = true;
  proto.getContext = patched;
}

// On 90 and 120 Hz screens RetroArch's main loop runs on every refresh and would start DS frames on
// irregular refreshes. This gate lets one loop iteration through per 60 Hz slot, measured on the
// display's own frame times, so each DS frame stays on screen equally long (two refreshes at 120 Hz).
// At 60 Hz every iteration passes, as before. Fast forward is not gated.
const DS_FRAME_MS = 1000 / 59.8261;
function paceGate(frameMs = DS_FRAME_MS) {
  const g = { t: 0, prev: 0, deltas: [], p: 1000 / 60, last: -1e9, fast: false };
  if (!window.requestAnimationFrame.pf114) {
    // every callback of one refresh gets the same time stamp; keep it for the gate
    const raf = window.requestAnimationFrame.bind(window);
    const wrapped = (cb) => raf((t) => { paceGate.t = t; cb(t); });
    wrapped.pf114 = true;
    window.requestAnimationFrame = wrapped;
  }
  g.pass = () => {
    const t = paceGate.t;
    if (t !== g.prev) {
      const d = t - g.prev; g.prev = t;
      // the period: the mean of the single-refresh intervals of the last few seconds (skipped refreshes
      // only lengthen intervals, and the mean evens out jitter in the time stamps)
      if (d > 3 && d < 60) {
        g.deltas.push(d); if (g.deltas.length > 240) g.deltas.shift();
        const m = Math.min(...g.deltas) * 1.5; let sum = 0, k = 0;
        for (const x of g.deltas) if (x < m) { sum += x; k++; }
        g.p = sum / k;
      }
    }
    if (g.fast) return true;
    const p = g.p, n = Math.max(1, Math.round(frameMs / p));
    const locked = Math.abs(frameMs / (n * p) - 1) < 0.02, iv = locked ? n * p : frameMs;
    if (t - g.last < iv - p / 2) return false;
    g.last = (locked || t - (g.last + iv) > p) ? t : g.last + iv;
    return true;
  };
  return g;
}
paceGate.t = 0;

// retro: { opts, ext, fps, w, h, slot } for GB, GBC, NES and SNES; without it the engine runs a DS core.
function ejsEngine(core, retro = null) {
  let gm = null, ejs = null, canvas = null, lastN = null, lastT = 0, rate = null, onFrame = () => {}, gate = null;
  const frame = () => { try { return gm ? gm.getFrameNum() : -1; } catch { return -1; } };
  const mouse = (type, x, y, buttons) => canvas?.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, button: 0, buttons, bubbles: true, cancelable: true, view: window }));
  return {
    core, slot: retro?.slot || core, topAspect: 4 / 3, crisp: true,
    set onFrame(f) { onFrame = f; },
    source: () => canvas,
    frame,
    // melonDS and DeSmuME draw both screens below each other (256 x 384), scaled into the canvas.
    rects(c) {
      if (retro) return [[0, 0, c.width, c.height]];
      const w = c.width, h = c.height; let cw = w, ch = w * 1.5;
      if (ch > h) { ch = h; cw = h / 1.5; }
      const x = (w - cw) / 2, y = (h - ch) / 2;
      return [[x, y, cw, ch / 2], [x, y + ch / 2, cw, ch / 2]];
    },
    async start(game, file, save) {
      const holder = el('div', { id: 'hh-ejs' }); document.body.append(holder);
      // the core draws at the size of this box, so the box is exactly one game picture
      if (retro) document.head.append(el('style', { textContent: `#hh-ejs{width:${retro.w}px!important;height:${retro.h}px!important}` }));
      const opts = retro ? retro.opts : core === 'melonds'
        ? { melonds_screen_layout: 'Top/Bottom', melonds_touch_mode: 'Touch', melonds_screen_gap: '0', melonds_boot_directly: 'enabled' }
        : { desmume_screens_layout: 'top/bottom', desmume_pointer_type: 'touch', desmume_screens_gap: '0', desmume_frameskip: '0' };
      // PocketFold reads keys and controllers itself, for touch, keyboard and gamepad alike.
      const none = {}; for (let i = 0; i < 30; i++) none[i] = { value: '', value2: '' };
      Object.assign(window, {
        EJS_player: '#hh-ejs', EJS_core: core, EJS_pathtodata: api('vendor/emulatorjs/'), EJS_gameName: 'pf-' + game.id,
        EJS_gameUrl: new File([file], 'pf-' + game.id + '.' + (retro ? game.ext : 'nds')), EJS_startOnLoaded: true, EJS_threads: false,
        EJS_noAutoFocus: true, EJS_volume: 0.7, EJS_disableLocalStorage: true, EJS_backgroundColor: '#000000',
        EJS_defaultOptions: opts, EJS_defaultControls: { 0: none, 1: { ...none }, 2: { ...none }, 3: { ...none } },
      });
      hookCoreUnzip();
      preserveGL();
      gate = paceGate(retro ? 1000 / retro.fps : undefined);
      hookRuntime((arg) => { if (arg && typeof arg === 'object') { arg.preMainLoop = () => gate.pass(); arg.postMainLoop = () => onFrame(); } });
      // RetroArch multiplies pointer positions by devicePixelRatio, but EmulatorJS keeps the canvas at CSS size.
      try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => 1 }); } catch {}
      await new Promise((ok, no) => {
        const timer = setTimeout(() => no(new Error(tr('Starten duurt te lang. Herlaad en probeer opnieuw.', 'Starting takes too long. Reload and try again.', 'El inicio tarda demasiado. Recarga e inténtalo de nuevo.', 'Der Start dauert zu lange. Lade neu und versuche es erneut.'))), 60000);
        window.EJS_onGameStart = () => { clearTimeout(timer); ok(); };
        const s = el('script', { src: api('vendor/emulatorjs/loader.js') });
        s.onerror = () => { clearTimeout(timer); no(new Error(tr('De emulator kon niet laden.', 'The emulator could not load.', 'No se pudo cargar el emulador.', 'Der Emulator konnte nicht laden.'))); };
        document.head.append(s);
      });
      ejs = window.EJS_emulator; gm = ejs.gameManager; canvas = ejs.canvas;
      if (save?.length) { try { gm.FS.writeFile(gm.getSaveFilePath(), save); gm.loadSaveFiles(); gm.restart(); } catch (e) { console.warn(e); } }
    },
    input(prev, now) {
      if (!gm) return;
      const diff = prev.buttons ^ now.buttons;
      for (let i = 0; i < 12; i++) if (diff & (1 << i)) gm.simulateInput(0, i, (now.buttons >> i) & 1);
    },
    // Touchscreen: u and v run from 0 to 1 over the lower screen. RetroArch reads the mouse on its canvas.
    touch(u, v, phase) {
      if (!canvas) return;
      const r = canvas.getBoundingClientRect();
      let cw = r.width, ch = r.width * 1.5;
      if (ch > r.height) { ch = r.height; cw = ch / 1.5; }
      const x = r.left + (r.width - cw) / 2 + clamp(u, 0, 0.998) * cw, y = r.top + (r.height - ch) / 2 + ch / 2 + clamp(v, 0, 0.998) * ch / 2;
      if (phase === 'down') { mouse('mousemove', x, y, 0); mouse('mousedown', x, y, 1); }
      else if (phase === 'up') mouse('mouseup', x, y, 0);
      else mouse('mousemove', x, y, 1);
    },
    async save() { if (!gm) return null; const b = gm.getSaveFile(true); return b && b.length ? new Uint8Array(b) : null; },
    async saveState() { const s = gm.getState(); if (!s || !s.length) throw new Error('state'); return new Uint8Array(s); },
    async loadState(bytes) { gm.loadState(bytes); },
    fast(on, speed) { if (gate) gate.fast = !!on; try { gm.setFastForwardRatio(speed); gm.toggleFastForward(on ? 1 : 0); } catch (e) { console.warn(e); } },
    volume(v) { try { ejs?.setVolume(v); } catch {} },
    option(k, v) { try { gm?.setVariable(k, v); } catch (e) { console.warn(e); } },
    restart() { gm?.restart(); },
    pause(p) { try { gm?.toggleMainLoop(p ? 0 : 1); } catch {} },
    fps() {
      const n = frame(); if (n < 0) return null;
      const t = performance.now();
      if (lastN != null && t - lastT > 200) { rate = (n - lastN) * 1000 / (t - lastT); lastN = n; lastT = t; }
      else if (lastN == null) { lastN = n; lastT = t; }
      return rate;
    },
  };
}

const OFF = { status: 0, buttons: 24, pointerX: 28, pointerY: 32, pointerDown: 36, analogLX: 40, analogLY: 44, framesTotal: 48, emuFps: 64, messageSeq: 72, message: 76, analogRX: 332, analogRY: 336, audioRingPtr: 340, audioRingFrames: 344 };
function n3dsEngine(mode, choice = {}) {
  let worker = null, mem = null, base = 0, audio = null, gain = null, saved = null, lastMsg = 0, seq = 0, onMessage = () => {};
  let size = null, sizeKey = '', shaders = null, prepare = null, meter = null, gameKey = '';
  const waits = new Map();
  const i32 = () => new Int32Array(mem.buffer);
  const rd = (k) => Atomics.load(i32(), (base + OFF[k]) >> 2);
  const wr = (k, v) => mem && Atomics.store(i32(), (base + OFF[k]) >> 2, v);
  // [internal resolution, CPU clock %]; 2x is the standard since 10.14
  const opts = { fold: [1, 100], sharp: [2, 100], hd: [3, 100], light: [1, 75], lighter: [1, 50] }[mode] || [2, 100];
  const command = (action, extra = {}) => new Promise((ok, no) => {
    if (!worker) return no(new Error('worker'));
    const id = ++seq; waits.set(id, { ok, no });
    worker.postMessage({ type: 'command', id, action, ...extra });
    setTimeout(() => { if (waits.has(id)) { waits.delete(id); no(new Error('timeout')); } }, 30000);
  });
  const engine = {
    kind: '3ds', topAspect: 5 / 3, crisp: false,
    set onMessage(f) { onMessage = f; },
    set onFrame(_f) {},
    frame: () => { try { return mem ? rd('framesTotal') : -1; } catch { return -1; } },
    // The worker draws both screens itself, on the display's refresh; the page sends their pixel sizes.
    resize(tw, th, bw, bh, filter) {
      const key = [tw, th, bw, bh, filter].join();
      if (key === sizeKey) return;
      sizeKey = key; size = { tw, th, bw, bh, filter };
      worker?.postMessage({ type: 'screen-size', ...size });
    },
    async start(game, file, _save, ctx) {
      if (!self.crossOriginIsolated) throw Object.assign(new Error('isolation'), { code: 'isolation' });
      // The page's two screen canvases go to the worker, which draws the top screen and the touchscreen
      // straight into them.
      const screens = ctx.screens.map((c) => c.transferControlToOffscreen());
      worker = new Worker(pub('3ds/worker.php?v=' + VERSION), { type: 'module' });
      const ready = new Promise((ok, no) => {
        worker.onerror = (e) => no(new Error((e.message || 'worker') + ''));
        worker.onmessage = ({ data }) => {
          if (data.type === 'ready') { mem = data.memory; base = data.state; gameKey = data.gameKey || ''; ctx.onInfo?.({ gpu: data.gpu }); ok(); }
          else if (data.type === 'error') no(new Error(String(data.message || 'error').split('\n')[0]));
          else if (data.type === 'saved') { saved?.(data.ok); saved = null; }
          else if (data.type === 'response') { const w = waits.get(data.id); if (w) { waits.delete(data.id); if (data.ok) w.ok(data.result); else w.no(new Error(String(data.error || 'error'))); } }
          else if (data.type === 'shaders') shaders = data;
          else if (data.type === 'prepare') { prepare = data; ctx.onPrepare?.(data); }
          else if (data.type === 'perf') meter?.(data);
          else if (data.type === 'logs') { for (const l of data.lines) if (/encrypt/i.test(l)) onMessage(ERR.encrypted(), true); }
        };
      });
      const args = [`--opt=citra_resolution_factor=${opts[0]}`];
      if (opts[1] !== 100) args.push(`--opt=citra_cpu_clock_percentage=${opts[1]}`);
      // 10.16: the emulated processor may slow down while its work does not fit in a frame, and new effects
      // are built next to the game instead of holding it up. Both can be turned off in the options.
      if (choice.govern !== false) args.push('--pf-govern');
      if (choice.effects === 'wait') args.push('--shaders=wait');
      const bootFile = game.range ? new File([file.slice(game.range.offset, game.range.offset + game.range.size)], game.id + '.cxi') : new File([file], game.id + '.' + game.ext);
      worker.postMessage({ type: 'boot', file: bootFile, extraArgs: args, managedCache: true, screens, size,
        // where the game is, so the worker can read it without going through the browser process
        opfs: { path: ['pocketfold-hh', '3ds', game.file], offset: game.range?.offset || 0 } }, screens);
      await ready;
      if (ctx.audio) {
        try {
          await ctx.audio.audioWorklet.addModule(pub('3ds/gaemboy3ds-audio.js?v=' + VERSION));
          audio = new AudioWorkletNode(ctx.audio, 'gaemboy3ds-audio', { outputChannelCount: [2] });
          gain = ctx.audio.createGain();
          audio.connect(gain); gain.connect(ctx.audio.destination);
          audio.port.postMessage({ type: 'init', buffer: mem.buffer, state: base, srcRate: 32728, ringPtr: rd('audioRingPtr'), ringFrames: rd('audioRingFrames') });
          ctx.audio.resume();
        } catch (e) { console.warn('audio', e); }
      }
      // wait until the core either runs or reports why it cannot
      for (let i = 0; i < 600 && rd('status') < 2; i++) await new Promise((r) => setTimeout(r, 50));
      if (rd('status') === 3) {
        const m = engine.coreMessage();
        throw Object.assign(new Error(m), { code: /encrypt/i.test(m) ? 'encrypted' : undefined });
      }
    },
    coreMessage() {
      const b = new Uint8Array(mem.buffer).slice(base + OFF.message, base + OFF.message + 256);
      return new TextDecoder().decode(b.subarray(0, b.indexOf(0) < 0 ? 256 : b.indexOf(0)));
    },
    poll() {
      if (!mem) return;
      const s = rd('messageSeq');
      if (s !== lastMsg) { lastMsg = s; const m = engine.coreMessage(); if (m) onMessage(/encrypt/i.test(m) ? ERR.encrypted() : m, rd('status') === 3); }
    },
    input(_prev, now) {
      if (!mem || rd('status') !== 2) return;
      wr('buttons', now.buttons);
      const ax = (v) => Math.round(clamp(v, -1, 1) * 0x7fff);
      wr('analogLX', ax(now.axes[0])); wr('analogLY', ax(now.axes[1])); wr('analogRX', ax(now.axes[2])); wr('analogRY', ax(now.axes[3]));
    },
    // The libretro pointer covers the whole frame; the touchscreen is its lower, centred 320 x 240 part.
    touch(u, v, phase) {
      if (!mem) return;
      const c = (p) => Math.round(clamp(p * 2 - 1, -1, 1) * 0x7fff);
      wr('pointerX', c((40 + clamp(u, 0, 0.998) * 320) / 400)); wr('pointerY', c((240 + clamp(v, 0, 0.998) * 240) / 480));
      wr('pointerDown', phase === 'up' ? 0 : 1);
    },
    save() {
      if (!worker) return Promise.resolve(true);
      return new Promise((ok) => { saved = ok; worker.postMessage({ type: 'sync' }); setTimeout(() => { if (saved) { saved = null; ok(false); } }, 6000); });
    },
    saveState: () => command('save-state', { slot: 1 }),
    loadState: () => command('load-state', { slot: 1 }),
    fast(on, speed) { worker?.postMessage({ type: 'set-speed', value: on ? speed : 1 }); },
    volume(v) { if (gain) gain.gain.value = v; },
    fps() { if (!mem) return null; return new Float32Array(mem.buffer)[(base + OFF.emuFps) >> 2]; },
    // 10.15: how many known shaders of this game the engine prepared at the start ({ count, done, failed })
    shaders: () => shaders,
    prepare: () => prepare,
    skipPrepare() { worker?.postMessage({ type: 'prepare-skip' }); },
    gameKey: () => gameKey,
    onMeter(f) { meter = f; },
    pause(p) { worker?.postMessage({ type: 'menu-pause', paused: !!p }); },
  };
  return engine;
}

// ---------------------------------------------------------------- 10.16: what slows a game down
// The 3DS worker reports once a second what the emulation spent its time on. This keeps the seconds of
// the last ten minutes, names the cause of every slow one and writes them out for a report.
// 10.18: the engine charges every moment of a frame to one part, so "drawing" is no longer what is left
// over, and waiting for shaders is counted by itself.
function n3dsMeter() {
  const rows = [];
  let prev = null, from = Infinity, last = null, info = {};
  const NAMES = {
    cpu: () => tr('processor van de 3DS', '3DS processor', 'procesador de la 3DS', '3DS-Prozessor'),
    gpu: () => tr('tekenen van het beeld', 'drawing the picture', 'dibujar la imagen', 'Zeichnen des Bildes'),
    fx: () => tr('nieuwe effecten', 'new effects', 'efectos nuevos', 'neue Effekte'),
    file: () => tr('lezen van het spel', 'reading the game', 'lectura del juego', 'Lesen des Spiels'),
    copy: () => tr('beeld naar het scherm', 'picture to the screen', 'imagen a la pantalla', 'Bild zum Bildschirm'),
    screen: () => tr('scherm of telefoon', 'screen or phone', 'pantalla o teléfono', 'Bildschirm oder Telefon'),
  };
  // The parts of "drawing", with their short name in the report.
  const PARTS = {
    list: ['opdrachten', () => tr('opdrachten van het spel lezen', 'reading the game\'s commands', 'leer las órdenes del juego', 'Befehle des Spiels lesen')],
    vertices: ['hoekpunten', () => tr('vormen berekenen', 'calculating shapes', 'calcular formas', 'Formen berechnen')],
    read: ['teruglezen', () => tr('beeld teruglezen', 'reading pictures back', 'releer imágenes', 'Bilder zurücklesen')],
    textures: ['textures', () => tr('textures laden', 'loading textures', 'cargar texturas', 'Texturen laden')],
    copies: ['kopieren', () => tr('beelden kopiëren', 'copying pictures', 'copiar imágenes', 'Bilder kopieren')],
    setup: ['voorbereiden', () => tr('tekenen voorbereiden', 'preparing to draw', 'preparar el dibujo', 'Zeichnen vorbereiten')],
    buffers: ['doorgeven', () => tr('vormen doorgeven', 'handing over shapes', 'entregar formas', 'Formen übergeben')],
    calls: ['tekenopdrachten', () => tr('tekenopdrachten geven', 'issuing draw calls', 'emitir órdenes de dibujo', 'Zeichenbefehle geben')],
    screens: ['schermen', () => tr('schermen samenstellen', 'composing the screens', 'componer las pantallas', 'Bildschirme zusammensetzen')],
  };
  const cause = (r) => {
    if (r.speed >= 97 && r.held > 0) return 'fx';
    if (r.tick + r.copy < r.span * 0.7) return r.held > 0 ? 'fx' : 'screen';
    return ['cpu', 'gpu', 'fx', 'file', 'copy'].reduce((a, b) => (r[b] > r[a] ? b : a));
  };
  const slow = (r) => r.speed < 95 || r.pics < 48;
  const worst = (n) => rows.filter(slow).sort((a, b) => Math.min(a.speed, a.pics / 0.6) - Math.min(b.speed, b.pics / 0.6)).slice(0, n);
  const clock = (r) => r.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const biggest = (r) => Object.keys(PARTS).reduce((a, b) => (r.parts[b] > r.parts[a] ? b : a));
  const line = (r) => `${clock(r)} · ${Math.round(r.speed)}% · ${Math.round(r.pics)} ` + tr('beelden/s', 'pictures/s', 'imágenes/s', 'Bilder/s') + ' · ' + NAMES[cause(r)]()
    + (cause(r) === 'gpu' ? ' (' + PARTS[biggest(r)][1]() + ')' : '');
  const detail = (r) => ['cpu', 'gpu', 'fx', 'file', 'copy'].filter((k) => r[k] >= 1).map((k) => `${NAMES[k]()} ${Math.round(r[k])} ms`).join(', ');
  const n = (v) => String(Math.round(v));
  const short = (parts) => Object.keys(PARTS).map((k) => `${PARTS[k][0]} ${n(parts[k])}`).join(' ');
  return {
    line, detail, worst,
    last: () => last,
    // Only seconds of normal play count: not a pause, fast forward, the start or a hidden page.
    playing(on) { from = on ? performance.now() + 400 : Infinity; },
    info(d) { info = { ...info, ...d }; },
    reset() { rows.length = 0; },
    add(d) {
      const now = performance.now(), p = d.pace, q = prev;
      prev = d;
      if (!p?.on || !d.pf || !q?.pf || !q.pace) return;
      const span = d.span || 1000, g = (k) => Math.max(0, d.pf[k] - q.pf[k]), file = d.fileMs || 0;
      // Order of the parts: Part in the engine's common/pf_timers.h.
      const [cpu, list, screens, vertices, read, textures, copies, draw, buffer, call, build, wait] = Array.from({ length: 12 }, (_, i) => g('p' + i));
      // Handing over data and draw calls are timed in one frame of four; the rest of those frames shows
      // how the time of all draws divides.
      const drawing = draw + buffer + call, seen = g('sDraw') + g('sBuffers') + g('sCalls'), share = (k) => (seen > 0 ? drawing * g(k) / seen : 0);
      const parts = { list, vertices, read, textures, copies, setup: seen > 0 ? share('sDraw') : drawing, buffers: share('sBuffers'), calls: share('sCalls'), screens };
      const count = {};
      for (const k of ['draws', 'cpuDraws', 'cpuVertices', 'reads', 'readBytes', 'uploads', 'uploadBytes', 'copies', 'targets', 'bufferBytes', 'surfaces', 'gameFrames', 'configs', 'texts']) count[k] = g(k);
      last = {
        at: new Date(), span, speed: d.ticks / (span / 1000) / 59.83 * 100, pics: (p.shown - q.pace.shown) / (span / 1000),
        cpu: Math.max(0, cpu - file), gpu: Object.values(parts).reduce((a, b) => a + b, 0), fx: build + wait + g('endMs'), file, parts, count,
        build, wait, end: g('endMs'), readCpu: g('c4'),
        copy: p.copyMs + p.drawMs, tick: d.tickMs, max: d.tickMax, held: p.held - q.pace.held, links: g('links'), waited: g('waited'), skipped: g('skipped'), clock: d.pf.clock,
      };
      info = { ...info, hz: p.hz, link: d.pf.linkMs, use: d.pf.useMs, parallel: d.pf.parallel, direct: d.direct, configs: d.pf.configs, texts: d.pf.texts, linked: d.pf.links };
      if (now - span < from) return;
      rows.push(last);
      if (rows.length > 600) rows.shift();
    },
    summary() {
      if (!rows.length) return null;
      const s = rows.map((r) => Math.min(100, r.speed));
      return { seconds: rows.length, avg: s.reduce((a, b) => a + b, 0) / s.length, low: Math.min(...s), slow: rows.filter(slow).length };
    },
    text() {
      const s = this.summary(), yes = (v) => (v ? 'ja' : 'nee');
      const out = [`PocketFold 10.${VERSION.slice(1)} · 3DS-meting`, info.game || ''];
      out.push(`profiel ${info.mode} · ${info.hz || '?'} Hz · klok ${info.govern === false ? 'altijd vol' : 'automatisch'} · effecten ${info.effects || 'smooth'} · ${info.gpu || 'GPU onbekend'}`);
      out.push(`shaders: ${info.shaders ?? 0} klaargezet in ${info.prepareMs ?? 0} ms · op de achtergrond ${yes(info.parallel)} · bouwen ${info.link ?? '?'} ms · eerste gebruik ${info.use ?? '?'} ms · rechtstreeks lezen ${yes(info.direct)}`);
      out.push(`dit spel vroeg ${info.configs ?? 0} instellingen, dat waren ${info.texts ?? 0} verschillende shaders · ${info.linked ?? 0} programma's gebouwd tijdens het spelen`);
      if (s) {
        const avg = (f) => rows.reduce((a, r) => a + f(r), 0) / rows.length, parts = {}, c = {};
        for (const k of Object.keys(PARTS)) parts[k] = avg((r) => r.parts[k]);
        for (const k of Object.keys(rows[0].count)) c[k] = avg((r) => r.count[k]);
        const counts = (x) => `tekeningen ${n(x.draws)} (op processor ${n(x.cpuDraws)}, ${n(x.cpuVertices)} punten) · doelwissels ${n(x.targets)} · doorgegeven ${n(x.bufferBytes / 1024)} KB · terug ${n(x.reads)} (${n(x.readBytes / 1024)} KB) · textures ${n(x.uploads)} (${n(x.uploadBytes / 1024)} KB) · kopieen ${n(x.copies)} · nieuwe vlakken ${n(x.surfaces)} · spelbeelden ${n(x.gameFrames)}`;
        out.push(`${s.seconds} s gespeeld: gemiddeld ${s.avg.toFixed(1)}%, laagste ${Math.round(s.low)}%, ${s.slow} trage seconden`);
        out.push(`per seconde: cpu ${n(avg((r) => r.cpu))} · tekenen ${n(avg((r) => r.gpu))} · effecten ${n(avg((r) => r.fx))} · lezen ${n(avg((r) => r.file))} · scherm ${n(avg((r) => r.copy))} ms`);
        out.push(`  tekenen: ${short(parts)}`, `  aantallen: ${counts(c)}`);
        for (const r of worst(12)) {
          out.push(`${clock(r)} ${n(r.speed)}% ${n(r.pics)}b/s | cpu ${n(r.cpu)} tekenen ${n(r.gpu)} effecten ${n(r.fx)} lezen ${n(r.file)} scherm ${n(r.copy)} | langste ${r.max} ms · nieuw ${r.links} · vast ${r.held} · klok ${r.clock}%${r.span > 1300 ? ' · ' + r.span + ' ms stil' : ''}`);
          out.push(`  tekenen: ${short(r.parts)}${r.readCpu >= 1 ? ` (teruglezen voor cpu ${n(r.readCpu)})` : ''} | effecten: maken ${n(r.build)} wachten ${n(r.wait)} (${n(r.waited)}x) na beeld ${n(r.end)}`);
          out.push(`  ${counts(r.count)}`);
        }
      }
      return out.filter(Boolean).join('\n');
    },
  };
}

// ---------------------------------------------------------------- 10.16: shader memory per game
// The 3DS engine keeps its saves and its shader programs in one IndexedDB database. Only files below
// pf-shaders, the shared file of earlier versions and the engine's own shader folder are touched here.
const N3DS_DB = '/gaemboy/3ds/saves';
async function shaderDb(mode, fn) {
  const all = await indexedDB.databases?.();
  if (!all?.some((d) => d.name === N3DS_DB)) return null; // never create it: the engine does that
  const db = await new Promise((ok, no) => {
    const r = indexedDB.open(N3DS_DB);
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    r.onupgradeneeded = () => r.transaction.abort();
  });
  try {
    if (!db.objectStoreNames.contains('FILE_DATA')) return null;
    const t = db.transaction('FILE_DATA', mode), files = t.objectStore('FILE_DATA');
    const ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    const done = new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
    const result = await fn(files, ask);
    await done;
    return result;
  } finally { db.close(); }
}
// The key the engine worker gives a game: SHA-256 over the size and nine samples of 128 KB.
async function n3dsGameKey(file) {
  const n = Math.min(file.size, 131072);
  const at = file.size <= n ? [0] : Array.from({ length: 9 }, (_, i) => Math.floor((file.size - n) * i / 8));
  const parts = await Promise.all(at.map((p) => file.slice(p, p + n).arrayBuffer()));
  const head = new DataView(new ArrayBuffer(8)); head.setBigUint64(0, BigInt(file.size), true);
  const hash = await crypto.subtle.digest('SHA-256', await new Blob([head.buffer, ...parts]).arrayBuffer());
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function shaderCount(bytes) {
  if (!bytes || bytes.length < 8 || String.fromCharCode(...bytes.subarray(0, 8)) !== 'GB3DSSC1') return 0;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let n = 0;
  for (let p = 8; p + 8 <= bytes.length; n++) p += 8 + v.getUint32(p, true) + v.getUint32(p + 4, true);
  return n;
}
// [{ id, name, count, bytes, paths }], one entry per game that has shaders. Files of the engine that belong
// to no known game (a few KB) are only cleared together with everything else.
async function shaderList(games, fileOf) {
  const names = new Map(), titles = new Map();
  for (const g of games) {
    if (g.programId) titles.set(String(g.programId).toLowerCase(), g.name);
    try {
      const f = await fileOf(g);
      names.set(await n3dsGameKey(g.range ? f.slice(g.range.offset, g.range.offset + g.range.size) : f), g.name);
    } catch {}
  }
  const list = new Map(), rest = [];
  await shaderDb('readonly', async (files, ask) => {
    for (const path of await ask(files.getAllKeys())) {
      const own = /\/pf-shaders\/([0-9a-f]+)\.bin$/.exec(path), shared = /\/web-shader-cache-v1\.bin$/.test(path);
      const engine = /\/Azahar\/shaders\/.*?([0-9a-f]{16})[^/]*\.bin$/i.exec(path);
      if (!own && !shared && !engine) continue;
      const f = await ask(files.get(path));
      if (!f?.contents) continue;
      const name = own ? names.get(own[1]) : engine ? titles.get(engine[1].toLowerCase()) : tr('Van voor 10.15 (alle spellen)', 'From before 10.15 (all games)', 'De antes de 10.15 (todos los juegos)', 'Von vor 10.15 (alle Spiele)');
      if (engine && !name) { rest.push(path); continue; }
      const id = name || own[1];
      const e = list.get(id) || { id, name: name || tr('Spel dat niet meer in de lijst staat', 'Game no longer in the list', 'Juego que ya no está en la lista', 'Spiel, das nicht mehr in der Liste steht'), count: 0, bytes: 0, paths: [] };
      e.bytes += f.contents.length; e.paths.push(path);
      if (!engine) e.count += shaderCount(f.contents);
      list.set(id, e);
    }
  });
  return { games: [...list.values()].sort((a, b) => b.bytes - a.bytes), rest };
}
const shaderClear = (paths) => shaderDb('readwrite', async (files, ask) => { for (const p of paths) await ask(files.delete(p)); });

// ---------------------------------------------------------------- page
export async function start(kind) {
  // retro: GB, GBC, NES or SNES. ds: every console that runs in EmulatorJS (so everything but 3DS).
  const retro = RETRO[kind], T = texts(kind), ds = kind === 'nds' || !!retro;
  if (retro) romExt = '.' + retro.ext[0];
  document.title = 'PocketFold ' + RELEASE + ' · ' + (retro ? retro.short : ds ? 'DS' : '3DS');
  document.head.append(el('style', { textContent: CSS }));
  for (const a of document.querySelectorAll('header nav a')) a.removeAttribute('aria-current');
  $('home').hidden = false; $('menu').hidden = true;
  $('sync').hidden = $('pad').hidden = true;
  $('kicker').textContent = T.kicker; $('title').textContent = T.title; $('lead').textContent = T.lead; $('tips').textContent = T.tips;
  $('file').accept = T.accept; $('file').multiple = true;
  const modeKey = 'pf112.mode.' + kind;
  // 10.14: the 3DS 2x profile works again and is the standard. A 1x choice from before is moved up once.
  if (!ds && store.get('pf114.q3ds', '') !== '1') { if (store.get(modeKey, '') === 'fold') store.set(modeKey, 'sharp'); store.set('pf114.q3ds', '1'); }
  for (const [id, name] of T.modes) $('mode').add(new Option(name, id));
  $('mode').value = store.get(modeKey, T.modes[0][0]);
  if (!$('mode').value) $('mode').value = T.modes[0][0];
  $('mode').onchange = () => store.set(modeKey, $('mode').value);
  const lib = library(kind);
  const say = (t, bad = false) => { $('status').textContent = t; $('status').classList.toggle('error', bad); };
  $('open').textContent = tr('Bestand openen', 'Open file', 'Abrir archivo', 'Datei öffnen');
  $('open').onclick = () => $('file').click();

  async function render() {
    let games = [];
    try { games = await lib.list(); } catch (e) { say(errText(e), true); }
    $('items').replaceChildren();
    if (!games.length) {
      $('items').append(el('p', { textContent: tr('Nog geen spellen. Kies Bestand openen.', 'No games yet. Choose Open file.', 'Aún no hay juegos. Elige Abrir archivo.', 'Noch keine Spiele. Wähle Datei öffnen.') }));
    }
    for (const g of games) {
      const name = el('b', { textContent: g.name });
      name.append(el('span', { className: 'pf112-sub', textContent: [g.format?.toUpperCase(), mib(g.size), g.programId].filter(Boolean).join(' · ') }));
      const row = el('div', { className: 'item' });
      if (g.icon) row.append(el('img', { className: 'pf112-icon', src: g.icon, alt: '' }));
      let armed = false;
      const del = el('button', { textContent: tr('Verwijder', 'Delete', 'Borrar', 'Löschen') });
      del.onclick = async () => {
        if (!armed) { armed = true; del.textContent = tr('Zeker? Tik nog eens', 'Sure? Tap again', '¿Seguro? Toca otra vez', 'Sicher? Nochmal tippen'); setTimeout(() => { armed = false; del.textContent = tr('Verwijder', 'Delete', 'Borrar', 'Löschen'); }, 4000); return; }
        await lib.remove(g); say(tr('Verwijderd. Je saves blijven bewaard.', 'Deleted. Your saves are kept.', 'Borrado. Tus partidas se conservan.', 'Gelöscht. Deine Spielstände bleiben erhalten.')); render();
      };
      const play = el('button', { textContent: tr('Spelen', 'Play', 'Jugar', 'Spielen') });
      play.onclick = () => launch(g).catch((e) => { say(errText(e), true); });
      row.append(name, play, del);
      $('items').append(row);
    }
    try {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      // Its own line, so an import error in the status line stays readable.
      let store = document.getElementById('pf112-store');
      if (!store) { store = el('p', { id: 'pf112-store', className: 'pf112-store' }); $('items').before(store); }
      const held = games.reduce((n, g) => n + (g.size || 0), 0);
      if (quota) store.textContent = tr('Opslag in deze browser: ', 'Storage in this browser: ', 'Almacenamiento en este navegador: ', 'Speicher in diesem Browser: ') + mib(usage) + ' / ' + mib(quota)
        + (held ? ' · ' + tr('waarvan spellen ', 'of which games ', 'de ello juegos ', 'davon Spiele ') + mib(held) : '');
    } catch {}
    if (!ds) await renderShaders(games).catch((e) => console.warn('shaders', e));
  }

  // 10.16: what the 3DS engine remembers per game, with a way to clear it
  async function renderShaders(games) {
    const { games: list, rest } = await shaderList(games, (g) => lib.file(g));
    let box = document.getElementById('pf116-mem');
    if (!list.length) { box?.remove(); return; }
    if (!box) { box = el('details', { id: 'pf116-mem', className: 'pf116-mem' }); $('items').after(box); }
    const total = list.reduce((n, e) => n + e.bytes, 0);
    const clear = (text, sure, paths) => {
      const b = el('button', { textContent: text });
      let armed = !sure;
      b.onclick = async () => {
        if (!armed) { armed = true; b.textContent = tr('Zeker? Tik nog eens', 'Sure? Tap again', '¿Seguro? Toca otra vez', 'Sicher? Nochmal tippen'); setTimeout(() => { armed = false; b.textContent = text; }, 4000); return; }
        b.disabled = true;
        try { await shaderClear(paths); say(tr('Shadergeheugen gewist. Het spel bouwt zijn shaders vanzelf opnieuw.', 'Shader memory cleared. The game builds its shaders again by itself.', 'Memoria de shaders borrada. El juego los vuelve a crear solo.', 'Shader-Speicher geleert. Das Spiel baut seine Shader von selbst neu.')); }
        catch (e) { say(errText(e), true); }
        await renderShaders(games);
      };
      return b;
    };
    box.replaceChildren(
      el('summary', { textContent: tr('Shadergeheugen', 'Shader memory', 'Memoria de shaders', 'Shader-Speicher') + ' · ' + mib(total) }),
      el('p', { textContent: tr('Shaders zijn de effecten die de 3DS-motor per spel in deze browser bewaart, zodat ze de volgende keer klaarstaan voor het eerste beeld. Wissen kan altijd: spellen, saves en spelstanden blijven staan. Daarna moet het spel zijn effecten wel een keer opnieuw bouwen.',
        'Shaders are the effects the 3DS engine keeps per game in this browser, so they are ready before the first picture next time. You can always clear them: games, saves and states stay. The game then has to build its effects once more.',
        'Los shaders son los efectos que el motor de 3DS guarda por juego en este navegador, para tenerlos listos antes de la primera imagen. Puedes borrarlos siempre: juegos, partidas y estados se conservan. Después el juego tiene que volver a crear sus efectos una vez.',
        'Shader sind die Effekte, die der 3DS-Motor pro Spiel in diesem Browser behält, damit sie beim nächsten Mal vor dem ersten Bild bereit sind. Löschen geht immer: Spiele, Spielstände und Zustände bleiben. Danach muss das Spiel seine Effekte einmal neu bauen.') }),
      ...list.map((e) => el('div', { className: 'item' }, el('b', { textContent: e.name }, el('span', { className: 'pf112-sub', textContent: (e.count ? e.count + ' shaders · ' : '') + mib(e.bytes) })), clear(tr('Wissen', 'Clear', 'Borrar', 'Löschen'), false, e.paths))),
    );
    if (list.length > 1) box.append(el('div', { className: 'row' }, clear(tr('Alles wissen', 'Clear all', 'Borrar todo', 'Alles löschen'), true, [...rest, ...list.flatMap((e) => e.paths)])));
  }

  $('file').onchange = (e) => { const files = [...e.target.files]; e.target.value = ''; importFiles(files); };
  async function importFiles(files) {
    for (const f of files) {
      try {
        say(tr('Controleren: ', 'Checking: ', 'Comprobando: ', 'Prüfen: ') + f.name);
        const lower = f.name.toLowerCase(), ext = lower.split('.').pop();
        let meta, source = f, into = lib;
        if (ds) {
          const roms = retro ? new RegExp('\\.(' + retro.ext.join('|') + ')$', 'i') : /\.nds$/i;
          if (ext === '7z') throw Object.assign(new Error('7z'), { code: '7z' });
          if (ext === 'zip') {
            say(tr('Uitpakken: ', 'Unpacking: ', 'Descomprimiendo: ', 'Entpacken: ') + f.name);
            const z = await zipEntries(f);
            const entry = z.entries.filter((e) => roms.test(e.name) && !/(^|\/)__MACOSX\//.test(e.name)).sort((a, b) => b.size - a.size)[0];
            if (!entry) throw Object.assign(new Error('zip-empty'), { code: 'zip-empty' });
            source = new File([await zipRead(z, entry)], entry.name.split('/').pop());
          }
          if (retro) {
            const info = await retroInfo(kind, source), own = source.name.split('.').pop().toLowerCase();
            meta = { name: info.title, format: info.format, ext: info.ext || info.format, size: source.size, region: info.region || '' };
            if (kind === 'snes' && retro.ext.includes(own)) meta.ext = own;
            // Game Boy Color games that refuse to start on a Game Boy go to the GBC page
            if (kind === 'gb' && info.only) into = library('gbc');
          } else {
          const info = await ndsInfo(source);
          meta = { name: info.names[lang] || info.names.en || info.title || source.name.replace(/\.[^.]+$/, ''), format: 'nds', ext: 'nds', size: source.size, icon: iconURL(info.icon, 96), programId: info.code || '' };
          }
        } else {
          const info = await n3dsInfo(f);
          if (info.encrypted) throw Object.assign(new Error('enc'), { code: info.format === 'cia' ? 'cia-encrypted' : 'encrypted' });
          if (!info.executable) throw Object.assign(new Error('x'), { code: 'not-executable' });
          meta = { name: info.names[lang] || info.names.en || f.name.replace(/\.[^.]+$/, ''), format: info.format, ext: info.format === 'cia' ? 'cxi' : (info.format === 'cci' ? '3ds' : info.format), size: info.range ? info.range.size : f.size, icon: iconURL(info.icon, 96), programId: info.programId };
          source = info.range ? f.slice(info.range.offset, info.range.offset + info.range.size) : f;
        }
        meta.id = await quickId(source);
        meta.added = Date.now();
        const bar = el('div', { className: 'pf112-bar' }, el('i'));
        $('status').after(bar);
        const label = meta.format === 'cia' ? tr('Spel uit .cia halen: ', 'Taking the game out of the .cia: ', 'Extrayendo el juego del .cia: ', 'Spiel aus der .cia holen: ') : tr('Bewaren: ', 'Storing: ', 'Guardando: ', 'Speichern: ');
        let last = 0;
        try {
          await into.add(meta, source, (p) => { const now = performance.now(); if (now - last > 120 || p === 1) { last = now; bar.firstChild.style.width = (p * 100).toFixed(1) + '%'; say(label + meta.name + ' · ' + Math.floor(p * 100) + '%'); } });
        } finally { bar.remove(); }
        say(meta.name + ' ' + (into === lib ? tr('staat klaar.', 'is ready.', 'está listo.', 'ist bereit.')
          : tr('werkt alleen op een Game Boy Color en staat nu klaar op de GBC-pagina.', 'only works on a Game Boy Color and is now ready on the GBC page.', 'solo funciona en Game Boy Color y ya está en la página de GBC.', 'läuft nur auf dem Game Boy Color und liegt jetzt auf der GBC-Seite bereit.')));
      } catch (err) { say(f.name + ': ' + errText(err), true); }
    }
    render();
  }


  // ------------------------------------------------------------ play view
  let running = false;
  async function launch(game) {
    if (running) return;
    if (!ds && !document.createElement('canvas').getContext('webgl2')) throw Object.assign(new Error('webgl'), { code: 'webgl' });
    running = true;
    // Full screen needs the tap that started the game, so it is asked for before anything else.
    const wantFull = () => { try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => {}); } catch {} };
    if (!document.fullscreenElement) wantFull();
    document.documentElement.classList.add('fg-playing');
    document.documentElement.style.overflow = 'hidden';
    const audioCtx = !ds ? (() => { try { return new AudioContext({ latencyHint: 'interactive' }); } catch { return null; } })() : null;
    const mode = $('mode').value;
    const pal = !!retro && isPal(mode, game), fps = pal ? 50.007 : retro?.fps;
    const colours = () => store.get('pf119.palette.' + kind, kind === 'gb' ? 'Grayscale' : '0'), flicker = () => store.get('pf119.flicker.' + kind, '1');
    const coreOpts = () => ({
      ...retro.opts(mode, pal),
      ...(kind === 'gb' ? { mgba_gb_colors: colours() } : {}),
      ...(kind === 'gbc' ? { mgba_color_correction: colours() === '1' ? 'GBC' : 'OFF' } : {}),
      ...(retro.core === 'pfmgba' ? { mgba_interframe_blending: flicker() === '1' ? 'mix_smart' : 'OFF' } : {}),
      ...(kind === 'nes' ? { fceumm_nospritelimit: flicker() === '1' ? 'enabled' : 'disabled' } : {}),
    });
    const engine = retro ? ejsEngine(retro.core, { opts: coreOpts(), fps, w: retro.w * retro.px, h: retro.h * retro.px, slot: retro.core + '-' + (retro.core === 'pfmgba' ? mode : kind) }) : ds ? ejsEngine(mode === 'desmume2015' ? 'desmume2015' : 'melonds') : n3dsEngine(mode, { govern: store.get('pf116.govern', '1') !== '0', effects: store.get('pf116.effects', 'smooth') });
    const meter = ds ? null : n3dsMeter();
    engine.onMeter?.((d) => meter.add(d));
    const themes = themeList(kind), skinKey = 'pf112.skin.' + kind;
    let foldTheme = themes.find((t) => t.id === store.get(skinKey, '')) || themes[0];
    // 10.23: with the switch on, an upright window shows a portrait skin; lying down keeps the Fold skin
    const ports = portretThemes(kind), portKey = 'pf122.portret.' + kind;
    let portTheme = ports.find((t) => t.id === store.get(portKey, '')) || ports[0], port = false, theme = foldTheme;
    if (usesPhone()) new Image().src = portTheme.url;
    const pref = {
      speed: () => clamp(Number(store.get('pf113.speed.' + kind, '2')) || 2, 1.5, 8),
      filter: () => store.get('pf113.filter.' + kind, engine.crisp ? 'sharp' : 'smooth'),
      volume: () => clamp(Number(store.get('pf113.volume', '70')) || 0, 0, 100),
      extras: () => !ds && store.get('pf112.cstick', '0') === '1',
    };
    // where the buttons are: one drawing for all DS and 3DS skins, measured per skin for the others
    const layoutOf = (t) => t.layout || (retro ? retroLayout(t.geo) : { round: ROUND, rect: RECT, face: FACE, gap: 178, dpad: [287, 1480, 176], glow: GLOW, fab: FAB, knob: [104, 104], stickR: 80, travel: 52, top: ART.top, bot: ART.bot });
    let L = layoutOf(theme);
    let sp = null, g = null, rT = null, rB = null, draft = null, travel = [0, 0], travelC = [0, 0];
    let calibrating = false, sheetOpen = false, fast = false, started = false, prepared = ds, leaving = false, alive = true;
    let muted = store.get('pf113.muted', '0') === '1';

    // ---- elements
    const hh = el('div', { id: 'hh' });
    hh.dataset.kind = kind;
    hh.dataset.labels = store.get('pf113.labels', '1');
    hh.dataset.stats = store.get('pf113.stats', '1');
    const probe = el('i');
    probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;pointer-events:none;top:env(viewport-segment-bottom 0 0,-1px);left:env(viewport-segment-top 0 1,-1px)';
    const halfT = el('div', { className: 'half' }), halfB = el('div', { className: 'half' });
    const plate = window.PF_PLAAT.maak(); plate.hidden = true;
    const scrB = el('canvas', { className: 'scr', width: 1, height: 1 });
    let scrT = el('canvas', { className: 'scr', width: 1, height: 1 }), up = null;
    // GB, GBC, NES and SNES: the graphics chip enlarges the picture. Without WebGL2 the page draws it plainly.
    if (retro) {
      try { up = createUpscaler(scrT, { w: retro.w, h: retro.h }, () => present()); }
      catch (e) { console.warn(e); scrT = el('canvas', { className: 'scr', width: 1, height: 1 }); }
      scrB.hidden = true;
    }
    // DS: the page draws both screens. 3DS: the emulator's worker gets both canvases and draws them itself.
    const ctxT = ds && !up ? scrT.getContext('2d', { alpha: false }) : null, ctxB = ds && !retro ? scrB.getContext('2d', { alpha: false }) : null;
    const glow = {}, label = {};
    const LABEL = { x: 'X', y: 'Y', a: 'A', b: 'B', l: 'L', r: 'R', select: 'SELECT', start: 'START', home: 'HOME', zl: 'ZL', zr: 'ZR' };
    for (const k of Object.keys(L.glow)) {
      if (ds && ['home', 'zl', 'zr'].includes(k)) continue;
      glow[k] = el('div', { className: 'gl' + (L.glow[k][4] ? ' pill' : '') });
      if (LABEL[k]) label[k] = el('div', { className: 'lb', textContent: LABEL[k] });
    }
    // 3DS: a knob on the circle pad that follows the thumb, plus the optional ZL, ZR and C-stick.
    const knob = ds ? null : el('div', { className: 'knob' });
    const ringZL = ds ? null : el('div', { className: 'ring pill' }), ringZR = ds ? null : el('div', { className: 'ring pill' });
    const ringC = ds ? null : el('div', { className: 'ring' }), knobC = ds ? null : el('div', { className: 'knob' });
    const fabMenu = el('button', { className: 'fab', innerHTML: GEAR });
    fabMenu.setAttribute('aria-label', 'Menu');
    const fabFast = el('button', { className: 'fab', textContent: '»' });
    fabFast.setAttribute('aria-label', tr('Snel vooruit', 'Fast forward', 'Avance rápido', 'Vorspulen'));
    fabFast.setAttribute('aria-pressed', 'false');
    const chip = el('button', { className: 'chip', textContent: '⛶ ' + tr('Volledig scherm', 'Full screen', 'Pantalla completa', 'Vollbild') });
    const stats = el('div', { className: 'stats' });
    const toastEl = el('div', { className: 'toast', role: 'status' });
    const sheet = el('div', { className: 'sheet', hidden: true });
    const calLine = el('div', { className: 'cal-line' }), calGrab = el('div', { className: 'cal-grab' }), calPanel = el('div', { className: 'cal-panel' });
    hh.append(el('div', { className: 'bg' }), halfT, halfB, plate, scrT, scrB);
    // The SNES skins have no L and R drawn on them; they get a ring on the hinge bar, where DS has them.
    const shoulders = kind === 'snes' ? { l: el('div', { className: 'ring pill shoulder' }), r: el('div', { className: 'ring pill shoulder' }) } : {};
    hh.append(...Object.values(shoulders));
    for (const n of [ringZL, ringZR, ringC]) if (n) hh.append(n);
    hh.append(...Object.values(glow));
    for (const n of [knob, knobC]) if (n) hh.append(n);
    hh.append(...Object.values(label), probe, stats, chip, fabMenu, fabFast, toastEl, sheet, calLine, calGrab, calPanel);
    document.body.append(hh);

    let toastTimer = 0, slowPic = 0;
    const toast = (t, bad = false, ms = 3500) => {
      toastEl.textContent = t; toastEl.classList.toggle('bad', bad); clearTimeout(toastTimer);
      if (t && !bad) toastTimer = setTimeout(() => { if (toastEl.textContent === t) toastEl.textContent = ''; }, ms);
    };
    const applyTheme = (t) => { hh.style.setProperty('--skin', `url("${t.url}")`); hh.style.setProperty('--glow', t.glow); hh.style.setProperty('--base', t.base);
      if (t.M) { window.PF_PLAAT.beeld(plate, t.url, t.mini); hh.dataset.portret = t.id; } else delete hh.dataset.portret;
      plate.hidden = !t.M; };
    applyTheme(theme);

    // ---- layout
    let filter = pref.filter();
    const sizeScreen = (c, own, r) => {
      put(c, r);
      // real screen pixels of this moment: zooming or moving to another display changes them
      const [w, h] = PF_SCREEN.pixels(r[2], r[3]);
      if (own && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; }
      return [w, h];
    };
    // Sharp: a whole-number enlargement of the DS's own 256 x 192 pixels with hard edges, then one smooth
    // step to the screen size. All pixels stay equally big, without the shimmer of plain nearest-neighbour
    // scaling. (The core draws every DS pixel as a 2 x 2 block; a hard enlargement to k times the DS size
    // still gives every DS pixel exactly k x k.)
    // Two draws per screen cost nothing when the browser draws canvases on the GPU; when it draws them on
    // the CPU (measured below), Sharp falls back to one hard-edged draw, as before 10.14.
    const tmp = ds ? el('canvas', { width: 1, height: 1 }) : null, ctxX = tmp?.getContext('2d', { alpha: false });
    let drawCost = 0, cheap = false;
    const blit = (ctx, c, src, [sx, sy, sw, sh]) => {
      const W = c.width, H = c.height;
      const [nw, nh] = retro ? [retro.w, retro.h] : [256, 192], k = Math.floor(Math.min(W / nw, H / nh));
      if (filter === 'sharp' && cheap) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(src, sx, sy, sw, sh, 0, 0, W, H);
        return;
      }
      if (filter === 'sharp' && k >= 2) {
        const tw = nw * k, th = nh * k;
        if (tmp.width < tw || tmp.height < th) { tmp.width = Math.max(tmp.width, tw); tmp.height = Math.max(tmp.height, th); }
        ctxX.imageSmoothingEnabled = false;
        ctxX.drawImage(src, sx, sy, sw, sh, 0, 0, tw, th);
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low';
        ctx.drawImage(tmp, 0, 0, tw, th, 0, 0, W, H);
        return;
      }
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
      ctx.drawImage(src, sx, sy, sw, sh, 0, 0, W, H);
    };
    const present = () => {
      if (!ds) return;
      const src = engine.source();
      if (!src || !src.width || !src.height) return;
      if (up) { up.frame(src); return; }
      const [a, b] = engine.rects(src), t0 = performance.now();
      try { blit(ctxT, scrT, src, a); if (b) blit(ctxB, scrB, src, b); } catch {}
      drawCost = drawCost * 0.95 + (performance.now() - t0) * 0.05;
      if (drawCost > 3) cheap = true;
    };
    const fontFor = (k, r) => Math.max(8, Math.round(Math.min(r[3] * (LABEL[k].length === 1 ? 0.34 : 0.42), r[2] / (LABEL[k].length * 0.72))));
    // GB, GBC, NES and SNES: picture, colour, grid, shape and edge from the options
    const pic = (k, d) => store.get('pf119.' + k + '.' + kind, d);
    let light = false; // the automatic picture went to the light setting
    const edges = () => kind !== 'nes' ? [0, 0, 0, 0] : { full: [0, 0, 0, 0], tight: [8, 8, 8, 8] }[pic('edge', 'tidy')] || [0, 8, 0, 8];
    const aspectNow = () => {
      const [l, t, r, b] = edges(), a = pic('aspect', 'real');
      return a === 'fill' ? 0 : a === 'wide' ? 16 / 9 : (retro.w - l - r) * (a === 'square' ? 1 : retro.par) / (retro.h - t - b);
    };
    const applyLook = () => {
      if (!up) return;
      const q = pic('quality', 'auto'), raster = Number(pic('raster', '0'));
      up.look.level = q === 'auto' ? (light ? 3 : 9) : Number(q);
      up.look.colour = Number(pic('colour', '0.5'));
      up.look.grid = retro.screen === 'lcd' ? raster : 0; up.look.lines = retro.screen === 'tv' ? raster : 0;
      up.crop(...edges());
    };
    if (retro) applyLook();
    function relayout() {
      const W = hh.clientWidth, H = hh.clientHeight;
      if (!W || !H) return;
      const upright = usesPhone() && H > W;
      if (upright !== port) turn(upright);
      const safe = PF_SCREEN.read().safe;
      sp = splitFor(W, H, draft, probe); g = port ? portretGeometry(theme.M, W, H, safe) : artGeometry(W, H, sp, safe);
      if (port) window.PF_PLAAT.teken(plate, theme.M, g.plaat); else {
      put(halfT, [g.x0, g.yT0, g.boxW, g.topH]);
      halfT.style.backgroundSize = `${g.boxW}px ${ART.h * g.syT}px`;
      halfT.style.backgroundPosition = '0 0';
      put(halfB, [g.x0, g.yB0, g.boxW, g.botH]);
      halfB.style.backgroundSize = `${g.boxW}px ${ART.h * g.syB}px`;
      halfB.style.backgroundPosition = `0 ${-ART.split * g.syB}px`;
      }
      const t = port ? L.top : ART.top, b = L.bot;
      if (retro) {
        rT = retroRect(g, theme.geo, aspectNow());
        sizeScreen(scrT, true, rT);
        if (!port) for (const [k, n] of Object.entries(shoulders)) put(n, artBox(g, ...L.glow[k]));
      } else {
        // 10.19: DS and 3DS can fill their windows too; touch follows, because it is measured in parts of the screen
        const shape = pic('aspect', 'real'), fit = (r, a) => shape === 'fill' ? r.map(Math.round) : fitRect(r, shape === 'wide' ? Math.max(a, 16 / 9) : a);
        rT = fit(artRect(g, t[0] + 6, t[1] + 6, t[2] - 6, t[3] - 6), engine.topAspect);
        rB = fit(artRect(g, b[0] + 5, b[1] + 5, b[2] - 5, b[3] - 5), 4 / 3);
        const [wT, hT] = sizeScreen(scrT, ds, rT), [wB, hB] = sizeScreen(scrB, ds, rB);
        filter = pref.filter();
        if (!ds) engine.resize(wT, hT, wB, hB, filter);
      }
      const tilt = (k, n) => { n.style.rotate = port && L.tilt && (k === 'select' || k === 'start') ? L.tilt + 'deg' : ''; };
      for (const [k, n] of Object.entries(glow)) { put(n, artBox(g, ...L.glow[k].slice(0, 4))); tilt(k, n); }
      for (const [k, n] of Object.entries(label)) { const r = artBox(g, ...(L.label?.[k] || L.glow[k]).slice(0, 4)); tilt(k, n); put(n, r); n.style.fontSize = fontFor(k, r) + 'px'; }
      const { stick, cstick } = L.round;
      if (ringZL) { put(ringZL, artBox(g, ...L.glow.zl.slice(0, 4))); put(ringZR, artBox(g, ...L.glow.zr.slice(0, 4))); put(ringC, artBox(g, cstick[0], cstick[1], 100, 100)); put(knobC, artBox(g, cstick[0], cstick[1], 56, 56)); }
      if (knob) { put(knob, artBox(g, stick[0], stick[1], ...L.knob)); travel = [L.travel * g.sx, L.travel * g.syB]; }
      travelC = [24 * g.sx, 24 * g.syB];
      for (const [n, [cx, cy, d]] of [[fabMenu, L.fab.menu], [fabFast, L.fab.fast]]) {
        const [x, y] = g.P(cx, cy), s = Math.round(clamp(Math.min(d * g.sx, d * g.syB), 34, 64));
        put(n, [Math.round(x - s / 2), Math.round(y - s / 2), s, s]);
        n.style.fontSize = Math.round(s * 0.36) + 'px';
      }
      // fps in the top bezel, right of the PocketFold label, so it never covers the game
      const [sx, sy] = g.P(t[2] - 8, 46); stats.style.left = Math.round(sx) + 'px'; stats.style.top = Math.round(Math.max(8, sy)) + 'px';
      const [cx, cy] = g.P(t[0] + 16, t[1] + 14); chip.style.left = Math.round(cx) + 'px'; chip.style.top = Math.round(Math.max(4, cy)) + 'px';
      toastEl.style.left = Math.round(rT[0] + rT[2] / 2) + 'px'; toastEl.style.top = Math.round(rT[1] + 10) + 'px';
      sheet.style.top = Math.round(Math.max(0, Math.min(g.yB0, H - 300))) + 'px';
      const line = sp.top + sp.gap / 2;
      calLine.style.top = calGrab.style.top = line + 'px';
      calPanel.style.maxHeight = Math.max(150, H - line - 30) + 'px';
      showHeld(prev);
      present();
    }

    // ---- frames (DS): the hidden emulator canvas is copied to the two screens. The 3DS worker presents itself.
    let lastFrame = -2;
    const pump = () => {
      if (!ds) return;
      const n = engine.frame();
      if (n !== lastFrame || n <= 0) { lastFrame = n; present(); }
    };
    // right after each DS frame, in the same task; during fast forward only once per refresh (the loop below)
    engine.onFrame = () => { if (!fast) pump(); };

    // ---- input: touch areas on the artwork, the touchscreen, keyboard and controllers
    const srcs = { zone: { buttons: 0, axes: [0, 0, 0, 0] }, keys: { buttons: 0, axes: [0, 0, 0, 0] }, pad: { buttons: 0, axes: [0, 0, 0, 0] } };
    let prev = { buttons: 0, axes: [0, 0, 0, 0] };
    function showHeld(now) {
      for (const [k, n] of Object.entries(glow)) if (k in B) n.classList.toggle('on', !!(now.buttons & (1 << B[k])));
      if (knob) { knob.style.setProperty('--kx', (now.axes[0] * travel[0]).toFixed(1) + 'px'); knob.style.setProperty('--ky', (now.axes[1] * travel[1]).toFixed(1) + 'px'); }
      if (knobC) { knobC.style.setProperty('--kx', (now.axes[2] * travelC[0]).toFixed(1) + 'px'); knobC.style.setProperty('--ky', (now.axes[3] * travelC[1]).toFixed(1) + 'px'); }
    }
    const merge = () => {
      const s = Object.values(srcs);
      const now = { buttons: s.reduce((m, x) => m | x.buttons, 0), axes: [0, 1, 2, 3].map((i) => s.find((x) => x.axes[i])?.axes[i] || 0) };
      if (now.buttons === prev.buttons && now.axes.every((v, i) => v === prev.axes[i])) return;
      engine.input(prev, now); prev = now; showHeld(now);
    };
    const held = new Map();
    let touchId = null, lastUV = [0.5, 0.5];
    const updateZones = () => {
      let mask = 0; const axes = [0, 0, 0, 0];
      for (const v of held.values()) { for (const b of v.btn) mask |= 1 << B[b]; if (v.axis) { axes[v.axis[0]] = v.axis[1]; axes[v.axis[0] + 1] = v.axis[2]; } }
      srcs.zone = { buttons: mask, axes }; merge();
    };
    const rectKeys = () => retro ? Object.keys(L.rect) : ds ? ['l', 'r', 'select', 'start'] : ['l', 'r', 'select', 'start', 'home', ...(pref.extras() ? ['zl', 'zr'] : [])];
    function hit(x, y) {
      if (inRect(rB, x, y)) return { zone: 'touch' };
      const [ax, ay] = g.toArt(x, y);
      let best = null, bd = 1;
      for (const [k, [cx, cy, r]] of Object.entries(L.round)) {
        if ((k === 'stick' && ds) || (k === 'cstick' && !pref.extras())) continue;
        const d = Math.hypot(ax - cx, ay - cy) / r;
        if (d < bd) { bd = d; best = k; }
      }
      if (best) return { zone: best, ax, ay };
      for (const k of rectKeys()) { const [x0, y0, x1, y1] = L.rect[k]; if (ax >= x0 && ax <= x1 && ay >= y0 && ay <= y1) return { zone: k, ax, ay }; }
      return null;
    }
    // Same eight directions as the GBA page: 45 degrees each, nothing in the middle quarter.
    const dpadDirs = (dx, dy, radius) => {
      if (Math.hypot(dx, dy) < radius * 0.25) return [];
      const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
      return { 0: ['right'], 1: ['right', 'down'], 2: ['down'], 3: ['down', 'left'], 4: ['left'], '-4': ['left'], '-3': ['left', 'up'], '-2': ['up'], '-1': ['up', 'right'] }[a];
    };
    // The nearest face button; a thumb in the gap between two buttons presses both.
    const faceBtns = (ax, ay) => {
      const d = Object.entries(L.face).map(([k, [cx, cy]]) => [k, Math.hypot(ax - cx, ay - cy)]).sort((p, q) => p[1] - q[1]);
      if (d[0][1] > Math.max(150, L.gap)) return [];
      return d.filter(([, v], i) => i === 0 || (v < L.gap * 0.56 && v - d[0][1] < L.gap * 0.17)).map(([k]) => k);
    };
    const stickAxis = (ax, ay, cx, cy, R) => {
      let x = (ax - cx) / R, y = (ay - cy) / R; const l = Math.hypot(x, y);
      if (l < 0.08) return [0, 0];
      if (l > 1) { x /= l; y /= l; }
      return [x, y];
    };
    const evalZone = (v, ax, ay) => {
      if (v.zone === 'dpad') v.btn = dpadDirs(ax - L.dpad[0], ay - L.dpad[1], L.dpad[2]);
      else if (v.zone === 'face') v.btn = faceBtns(ax, ay);
      else if (v.zone === 'stick') v.axis = [0, ...stickAxis(ax, ay, L.round.stick[0], L.round.stick[1], L.stickR)];
      else if (v.zone === 'cstick') v.axis = [2, ...stickAxis(ax, ay, L.round.cstick[0], L.round.cstick[1], 48)];
      else v.btn = [v.zone];
    };
    const uv = (e) => (lastUV = [clamp((e.clientX - rB[0]) / rB[2], 0, 1), clamp((e.clientY - rB[1]) / rB[3], 0, 1)]);
    const flash = (n) => { if (!n) return; n.classList.add('on'); setTimeout(() => n.classList.remove('on'), 160); };
    hh.addEventListener('pointerdown', (e) => {
      if (e.target !== hh || calibrating || sheetOpen || leaving || !g) return;
      const h = hit(e.clientX, e.clientY);
      if (!h) return;
      e.preventDefault();
      if (h.zone === 'touch') {
        if (touchId !== null) return;
        try { hh.setPointerCapture(e.pointerId); } catch {}
        touchId = e.pointerId; engine.touch(...uv(e), 'down');
        return;
      }
      if (h.zone === 'home') { haptic(kind); flash(glow.home); openSheet(); return; }
      try { hh.setPointerCapture(e.pointerId); } catch {}
      const v = { zone: h.zone, btn: [], axis: null };
      evalZone(v, h.ax, h.ay);
      held.set(e.pointerId, v); haptic(kind); updateZones();
    });
    hh.addEventListener('pointermove', (e) => {
      if (e.pointerId === touchId) { engine.touch(...uv(e), 'move'); return; }
      const v = held.get(e.pointerId);
      if (!v) return;
      const [ax, ay] = g.toArt(e.clientX, e.clientY);
      // slide from one shoulder or menu button to another
      if (L.rect[v.zone]) { const h = hit(e.clientX, e.clientY); if (h && L.rect[h.zone] && h.zone !== v.zone && h.zone !== 'home') { v.zone = h.zone; haptic(kind); } }
      const before = v.btn.join();
      evalZone(v, ax, ay);
      if (v.btn.join() !== before && v.btn.length) haptic(kind);
      updateZones();
    });
    const pointerEnd = (e) => {
      if (e.pointerId === touchId) { touchId = null; engine.touch(...lastUV, 'up'); }
      if (held.delete(e.pointerId)) updateZones();
    };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) hh.addEventListener(t, pointerEnd);
    hh.addEventListener('contextmenu', (e) => e.preventDefault());
    const releaseAll = () => {
      held.clear();
      if (touchId !== null) { touchId = null; engine.touch(...lastUV, 'up'); }
      srcs.keys = { buttons: 0, axes: [0, 0, 0, 0] }; sticks.clear();
      updateZones();
    };

    const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyX: 'a', KeyZ: 'b', KeyS: 'x', KeyA: 'y', KeyQ: 'l', KeyW: 'r', KeyE: 'zl', KeyR: 'zr', Enter: 'start', ShiftRight: 'select', Backspace: 'select' };
    const STICK = { KeyJ: [0, -1], KeyL: [0, 1], KeyI: [1, -1], KeyK: [1, 1] };
    const sticks = new Set();
    const keyAxes = () => { const a = [0, 0, 0, 0]; for (const c of sticks) a[STICK[c][0]] += STICK[c][1]; srcs.keys = { ...srcs.keys, axes: a }; };
    // a Game Boy and a NES have no X, Y, L and R
    const allowed = (k) => !retro?.two || !['x', 'y', 'l', 'r', 'zl', 'zr'].includes(k);
    const onKey = (e) => {
      if (leaving || e.target?.closest?.('input,select,textarea')) return;
      const down = e.type === 'keydown';
      if (calibrating) {
        if (!down) return;
        const step = e.shiftKey ? 1 : 0.1;
        if (e.code === 'ArrowUp') preview(draft - step); else if (e.code === 'ArrowDown') preview(draft + step);
        else if (e.code === 'Enter') calSave.click(); else if (e.code === 'Escape') endCal(); else return;
        e.preventDefault(); return;
      }
      if (down && (e.code === 'Escape' || (e.code === 'KeyH' && !ds))) { e.preventDefault(); if (sheetOpen) closeSheet(); else openSheet(); return; }
      if (sheetOpen) return;
      if (down && e.code === 'Space') { e.preventDefault(); if (!e.repeat) setFast(!fast); return; }
      if (e.code in KEYMAP && allowed(KEYMAP[e.code])) {
        e.preventDefault();
        const m = 1 << B[KEYMAP[e.code]];
        srcs.keys = { ...srcs.keys, buttons: down ? srcs.keys.buttons | m : srcs.keys.buttons & ~m }; merge();
      } else if (!ds && e.code in STICK) {
        e.preventDefault(); if (down) sticks.add(e.code); else sticks.delete(e.code); keyAxes(); merge();
      }
    };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    const PADMAP = { 0: 'b', 1: 'a', 2: 'y', 3: 'x', 4: 'l', 5: 'r', 6: 'zl', 7: 'zr', 8: 'select', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
    if (retro?.two) Object.assign(PADMAP, { 2: 'b', 3: 'a' });
    let padHome = false;
    const pollPad = () => {
      let p = null;
      try { p = [...(navigator.getGamepads?.() || [])].find((x) => x?.connected) || null; } catch {}
      if (!p && !srcs.pad.buttons && !srcs.pad.axes.some(Boolean)) return;
      let b = 0; const a = [0, 0, 0, 0];
      if (p && !sheetOpen && !calibrating) {
        for (const [i, k] of Object.entries(PADMAP)) if (p.buttons[i]?.pressed && allowed(k)) b |= 1 << B[k];
        for (let i = 0; i < 4; i++) { const v = p.axes[i] || 0; a[i] = Math.abs(v) < 0.15 ? 0 : v; }
        if (ds) {
          if (a[0] < -0.5) b |= 1 << B.left; if (a[0] > 0.5) b |= 1 << B.right; if (a[1] < -0.5) b |= 1 << B.up; if (a[1] > 0.5) b |= 1 << B.down;
          a.fill(0);
        }
      }
      const home = !!p?.buttons[16]?.pressed;
      if (home && !padHome) { if (sheetOpen) closeSheet(); else openSheet(); }
      padHome = home;
      if (b !== srcs.pad.buttons || a.some((v, i) => v !== srcs.pad.axes[i])) { srcs.pad = { buttons: b, axes: a }; merge(); }
    };

    // ---- pause, speed, sound
    const metering = () => meter?.playing(started && prepared && !(sheetOpen || calibrating || document.hidden || leaving || fast));
    const syncPause = () => { if (started) engine.pause(sheetOpen || calibrating || document.hidden || leaving); metering(); };
    const applyVolume = () => { if (started) engine.volume(muted || fast ? 0 : pref.volume() / 100); };
    const fastLabel = () => {
      fabFast.textContent = fast ? pref.speed() + '×' : '»';
      fabFast.setAttribute('aria-pressed', String(fast));
      aFast.setAttribute('aria-pressed', String(fast));
    };
    const setFast = (on) => {
      if (!started) return;
      fast = !!on; engine.fast(fast, pref.speed()); applyVolume(); fastLabel(); metering();
    };
    const setMuted = (m) => { muted = m; store.set('pf113.muted', m ? '1' : '0'); aMute.setAttribute('aria-pressed', String(m)); applyVolume(); };
    const toggleFull = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch {} };
    const syncFull = () => { chip.hidden = !!document.fullscreenElement || !document.documentElement.requestFullscreen; };
    document.addEventListener('fullscreenchange', () => { syncFull(); setTimeout(relayout, 80); });
    fabFast.onclick = () => setFast(!fast);
    chip.onclick = () => toggleFull();

    // ---- menu (tandwiel)
    const closeBtn = el('button', { className: 'go', textContent: tr('Verder spelen', 'Keep playing', 'Seguir jugando', 'Weiterspielen') });
    sheet.append(el('div', { className: 'sh-bar' }, el('b', { textContent: 'Menu' }), closeBtn));
    const tabs = el('div', { className: 'sh-tabs', role: 'tablist' });
    sheet.append(tabs);
    const panes = {}, tabBtns = {};
    let lastTab = 'acts';
    const showTab = (id) => { lastTab = id; for (const k in panes) { panes[k].hidden = k !== id; tabBtns[k].setAttribute('aria-selected', String(k === id)); } };
    for (const [id, name] of [['acts', tr('Acties', 'Actions', 'Acciones', 'Aktionen')], ['opts', tr('Opties', 'Options', 'Opciones', 'Optionen')], ['skins', 'Skins'], ...(ds ? [] : [['meet', tr('Meting', 'Measurement', 'Medición', 'Messung')]])]) {
      const b = el('button', { textContent: name, role: 'tab' }); b.onclick = () => showTab(id); tabs.append(b); tabBtns[id] = b;
      const p = el('div', { className: id, role: 'tabpanel' }); sheet.append(p); panes[id] = p;
    }
    const act = (text, fn, cls = '') => { const b = el('button', { textContent: text, className: cls }); b.onclick = fn; panes.acts.append(b); return b; };
    const aCal = act(tr('Scharnier uitlijnen', 'Align hinge', 'Alinear bisagra', 'Scharnier ausrichten'), () => openCal());
    act(tr('Bewaren', 'Save state', 'Guardar estado', 'Zustand sichern'), () => saveState());
    act(tr('Laden', 'Load state', 'Cargar estado', 'Zustand laden'), () => loadState());
    const aFast = act(tr('Snel »', 'Fast »', 'Rápido »', 'Schnell »'), () => setFast(!fast));
    const aMute = act(tr('Stil', 'Mute', 'Silencio', 'Stumm'), () => setMuted(!muted));
    aMute.setAttribute('aria-pressed', String(muted));
    act(tr('Volledig scherm', 'Full screen', 'Pantalla completa', 'Vollbild'), () => toggleFull());
    act(tr('Volgende skin', 'Next skin', 'Siguiente skin', 'Nächster Skin'), () => { const all = shown(); setTheme(all[(all.indexOf(theme) + 1) % all.length]); });
    if (ds) {
      const again = tr('Opnieuw starten', 'Restart', 'Reiniciar', 'Neu starten');
      let armed = 0;
      const r = act(again, () => {
        if (!started) return;
        if (Date.now() - armed > 4000) { armed = Date.now(); r.textContent = tr('Zeker? Tik nog eens', 'Sure? Tap again', '¿Seguro? Toca otra vez', 'Sicher? Nochmal tippen'); setTimeout(() => { r.textContent = again; }, 4000); return; }
        armed = 0; r.textContent = again; engine.restart(); closeSheet();
      }, 'warn');
    }
    act(tr('Spel verlaten', 'Leave game', 'Salir del juego', 'Spiel verlassen'), () => leave(), 'warn');
    const opt = (text, control) => { panes.opts.append(el('label', {}, text, control)); return control; };
    const sel = (pairs, value, onChange) => { const s = el('select'); for (const [v, t] of pairs) s.add(new Option(t, v)); s.value = value; s.onchange = () => onChange(s.value); return s; };
    const onOff = [['1', tr('Aan', 'On', 'Sí', 'An')], ['0', tr('Uit', 'Off', 'No', 'Aus')]];
    opt(tr('Profiel (bij volgende start)', 'Profile (next start)', 'Perfil (próximo inicio)', 'Profil (nächster Start)'), sel(T.modes, mode, (v) => {
      store.set(modeKey, v); $('mode').value = v; toast(tr('Wordt gebruikt bij de volgende start.', 'Used at the next start.', 'Se usará en el próximo inicio.', 'Gilt ab dem nächsten Start.'));
    }));
    opt(tr('Snelheid bij snel vooruit', 'Fast forward speed', 'Velocidad de avance rápido', 'Tempo beim Vorspulen'), sel([1.5, 2, 3, 4, 6, 8].map((n) => [String(n), n + '×']), String(pref.speed()), (v) => {
      store.set('pf113.speed.' + kind, v); if (fast) engine.fast(true, pref.speed()); fastLabel();
    }));
    if (retro) {
      const off = tr('Uit', 'Off', 'No', 'Aus');
      const choice = (name, key, pairs, standard, after) => opt(name, sel(pairs, pic(key, standard), (v) => { store.set('pf119.' + key + '.' + kind, v); if (after) after(v); applyLook(); relayout(); }));
      if (up) {
        const size = [retro.w * 9, (retro.h - (kind === 'nes' ? 16 : 0)) * 9].join(' × ');
        choice(tr('Beeld', 'Picture', 'Imagen', 'Bild'), 'quality', [['auto', tr('4K · automatisch', '4K · automatic', '4K · automático', '4K · automatisch')], ['9', '4K · ' + size], ['3', tr('Licht · 3× verfijnd', 'Light · 3× refined', 'Ligera · 3×', 'Leicht · 3× verfeinert')], ['0', tr('Scherpe pixels', 'Sharp pixels', 'Píxeles nítidos', 'Scharfe Pixel')]], 'auto', () => { light = false; slowPic = 0; });
        choice(tr('Kleur', 'Colour', 'Color', 'Farbe'), 'colour', [['0', tr('Origineel', 'Original', 'Original', 'Original')], ['0.5', tr('Vol', 'Rich', 'Intenso', 'Kräftig')], ['1', tr('Extra vol', 'Extra rich', 'Muy intenso', 'Extra kräftig')]], '0.5');
        choice(retro.screen === 'lcd' ? tr('Lcd-raster', 'LCD grid', 'Rejilla LCD', 'LCD-Raster') : tr('Beeldlijnen (oude tv)', 'Scanlines (old TV)', 'Líneas de barrido (TV antigua)', 'Bildzeilen (alter Fernseher)'), 'raster', [['0', off], ['0.35', tr('Zacht', 'Soft', 'Suave', 'Weich')], ['0.7', tr('Sterk', 'Strong', 'Fuerte', 'Stark')]], '0');
      }
      if (kind === 'gb' && mode === 'gb') opt(tr('Schermkleur', 'Screen colour', 'Color de pantalla', 'Bildschirmfarbe'), sel(GB_COLOURS(), colours(), (v) => { store.set('pf119.palette.gb', v); engine.option('mgba_gb_colors', v); }));
      if (kind === 'gbc') opt(tr('Schermtype', 'Screen type', 'Tipo de pantalla', 'Bildschirmtyp'), sel([['0', tr('Helder scherm', 'Bright screen', 'Pantalla luminosa', 'Heller Bildschirm')], ['1', tr('Zoals een echte Game Boy Color', 'Like a real Game Boy Color', 'Como una Game Boy Color real', 'Wie ein echter Game Boy Color')]], colours(), (v) => { store.set('pf119.palette.gbc', v); engine.option('mgba_color_correction', v === '1' ? 'GBC' : 'OFF'); }));
      choice(tr('Beeldverhouding', 'Aspect ratio', 'Proporción', 'Seitenverhältnis'), 'aspect', [['real', tr('Origineel', 'Original', 'Original', 'Original') + (retro.par === 1 ? ' · 10:9' : ' · ' + tr('zoals op tv', 'as on TV', 'como en la tele', 'wie im Fernsehen'))], ...(retro.par === 1 ? [] : [['square', tr('Vierkante pixels', 'Square pixels', 'Píxeles cuadrados', 'Quadratische Pixel')]]), ['wide', tr('Breed · 16:9', 'Wide · 16:9', 'Ancha · 16:9', 'Breit · 16:9')], ['fill', tr('Schermvullend', 'Full screen area', 'Pantalla llena', 'Bildschirmfüllend')]], 'real');
      if (kind === 'nes') choice(tr('Beeldrand', 'Picture edge', 'Borde de la imagen', 'Bildrand'), 'edge', [['tidy', tr('Net · rand boven en onder weg', 'Tidy · top and bottom edge hidden', 'Limpio · sin borde arriba y abajo', 'Sauber · Rand oben und unten weg')], ['tight', tr('Rondom weg', 'Hidden all round', 'Oculto por todos lados', 'Ringsum weg')], ['full', tr('Alles tonen', 'Show everything', 'Mostrar todo', 'Alles zeigen')]], 'tidy');
      if (kind !== 'snes') opt(kind === 'nes' ? tr('Knipperende figuren tegengaan', 'Stop flickering characters', 'Evitar parpadeo de figuras', 'Flackernde Figuren vermeiden') : tr('Flikkering dempen', 'Reduce flicker', 'Reducir parpadeo', 'Flimmern mindern'), sel(onOff, flicker(), (v) => {
        store.set('pf119.flicker.' + kind, v);
        if (kind === 'nes') engine.option('fceumm_nospritelimit', v === '1' ? 'enabled' : 'disabled'); else engine.option('mgba_interframe_blending', v === '1' ? 'mix_smart' : 'OFF');
      }));
    }
    if (!up) opt(tr('Beeld', 'Picture', 'Imagen', 'Bild'), sel([['sharp', tr('Scherp (pixels)', 'Sharp (pixels)', 'Nítida (píxeles)', 'Scharf (Pixel)')], ['smooth', tr('Zacht', 'Smooth', 'Suave', 'Weich')]], pref.filter(), (v) => {
      store.set('pf113.filter.' + kind, v); relayout();
    }));
    if (!retro) opt(tr('Beeldverhouding', 'Aspect ratio', 'Proporción', 'Seitenverhältnis'), sel([['real', tr('Origineel', 'Original', 'Original', 'Original')], ['wide', tr('Breed · 16:9', 'Wide · 16:9', 'Ancha · 16:9', 'Breit · 16:9')], ['fill', tr('Schermvullend', 'Full screen area', 'Pantalla llena', 'Bildschirmfüllend')]], pic('aspect', 'real'), (v) => { store.set('pf119.aspect.' + kind, v); relayout(); }));
    const vol = opt('Volume', el('input', { type: 'range', min: 0, max: 100, step: 5, value: pref.volume() }));
    vol.oninput = () => { store.set('pf113.volume', vol.value); if (muted && Number(vol.value) > 0) setMuted(false); else applyVolume(); };
    opt(tr('Trillen', 'Vibration', 'Vibración', 'Vibration'), sel([['0', tr('Uit', 'Off', 'No', 'Aus')], ['8', tr('Licht', 'Light', 'Suave', 'Leicht')], ['12', tr('Normaal', 'Normal', 'Normal', 'Normal')], ['22', tr('Sterk', 'Strong', 'Fuerte', 'Stark')]], store.get('pf106.haptic.' + kind, '12'), (v) => {
      store.set('pf106.haptic.' + kind, v); haptic(kind);
    }));
    opt(tr('Prestatiemeter', 'Performance meter', 'Medidor de rendimiento', 'Leistungsanzeige'), sel(onOff, hh.dataset.stats, (v) => { store.set('pf113.stats', v); hh.dataset.stats = v; }));
    opt(tr('Letters op knoppen', 'Letters on buttons', 'Letras en los botones', 'Buchstaben auf Tasten'), sel(onOff, hh.dataset.labels, (v) => { store.set('pf113.labels', v); hh.dataset.labels = v; }));
    const applyExtras = () => {
      if (ds) return;
      const on = pref.extras();
      for (const n of [ringZL, ringZR, ringC, knobC, glow.zl, glow.zr, label.zl, label.zr]) if (n) n.hidden = !on;
    };
    if (!ds) opt(tr('C-stick, ZL en ZR', 'C-stick, ZL and ZR', 'C-stick, ZL y ZR', 'C-Stick, ZL und ZR'), sel(onOff, store.get('pf112.cstick', '0'), (v) => { store.set('pf112.cstick', v); applyExtras(); }));
    applyExtras();
    if (!ds) {
      opt(tr('Zwaar rekenwerk (bij volgende start)', 'Heavy scenes (next start)', 'Escenas pesadas (próximo inicio)', 'Schwere Szenen (nächster Start)'), sel([
        ['1', tr('3DS-processor automatisch ontlasten', 'Ease the 3DS processor automatically', 'Aliviar el procesador de la 3DS', '3DS-Prozessor automatisch entlasten')],
        ['0', tr('Altijd volle klok', 'Always full clock', 'Siempre a plena velocidad', 'Immer voller Takt')]], store.get('pf116.govern', '1'), (v) => store.set('pf116.govern', v)));
      opt(tr('Nieuwe effecten (bij volgende start)', 'New effects (next start)', 'Efectos nuevos (próximo inicio)', 'Neue Effekte (nächster Start)'), sel([
        ['smooth', tr('Spel loopt door, effect komt iets later', 'Game keeps running, effect appears a little later', 'El juego sigue, el efecto llega algo después', 'Spiel läuft weiter, Effekt kommt etwas später')],
        ['wait', tr('Spel wacht tot het effect klaar is', 'Game waits until the effect is ready', 'El juego espera a que el efecto esté listo', 'Spiel wartet, bis der Effekt fertig ist')]], store.get('pf116.effects', 'smooth'), (v) => store.set('pf116.effects', v)));
    }
    // ---- measurement: what the slow seconds of this session were spent on
    const showMeter = () => {
      if (ds) return;
      const pane = panes.meet, s = meter.summary(), bad = meter.worst(6);
      const out = [];
      out.push(el('p', { textContent: s
        ? tr(`${s.seconds} seconden gemeten: snelheid gemiddeld ${s.avg.toFixed(1)}%, laagste ${Math.round(s.low)}%.`, `${s.seconds} seconds measured: average speed ${s.avg.toFixed(1)}%, lowest ${Math.round(s.low)}%.`, `${s.seconds} segundos medidos: velocidad media ${s.avg.toFixed(1)}%, mínima ${Math.round(s.low)}%.`, `${s.seconds} Sekunden gemessen: Tempo im Schnitt ${s.avg.toFixed(1)}%, niedrigstes ${Math.round(s.low)}%.`)
        : tr('Nog niets gemeten. Speel even en kom hier terug.', 'Nothing measured yet. Play for a bit and come back.', 'Aún no hay mediciones. Juega un poco y vuelve.', 'Noch nichts gemessen. Spiele kurz und komm zurück.') }));
      if (s && !bad.length) out.push(el('p', { textContent: tr('Geen trage seconden.', 'No slow seconds.', 'Ningún segundo lento.', 'Keine langsamen Sekunden.') }));
      if (bad.length) {
        out.push(el('p', { textContent: tr('Traagste seconden, met wat de meeste tijd kostte:', 'Slowest seconds, with what took most of the time:', 'Segundos más lentos, con lo que más tiempo llevó:', 'Langsamste Sekunden und was am meisten Zeit brauchte:') }));
        out.push(el('ol', {}, ...bad.map((r) => el('li', {}, el('b', { textContent: meter.line(r) }), el('small', { textContent: meter.detail(r) })))));
      }
      const copy = el('button', { className: 'go', textContent: tr('Meting kopiëren', 'Copy measurement', 'Copiar medición', 'Messung kopieren') });
      copy.onclick = async () => {
        const text = meter.text();
        try { await navigator.clipboard.writeText(text); toast(tr('Meting gekopieerd.', 'Measurement copied.', 'Medición copiada.', 'Messung kopiert.')); }
        catch { const a = el('textarea', { value: text, readOnly: true, rows: 8 }); copy.replaceWith(a); a.focus(); a.select(); }
      };
      const again = el('button', { textContent: tr('Opnieuw meten', 'Measure again', 'Medir de nuevo', 'Neu messen') });
      again.onclick = () => { meter.reset(); showMeter(); };
      out.push(el('div', {}, copy, again));
      pane.replaceChildren(...out);
    };
    // the skins that fit the window of this moment: portrait skins or Fold skins
    const shown = () => port ? ports : themes;
    const phone = el('input', { type: 'checkbox', checked: usesPhone() }); phone.setAttribute('role', 'switch');
    phone.onchange = () => { store.set('pf122.telefoon', phone.checked ? '1' : '0'); relayout(); };
    const phoneRow = el('label', { className: 'phone' }, el('span', {}, el('b', { textContent: tr('Ik heb geen Fold', 'I don’t have a Fold', 'No tengo un Fold', 'Ich habe kein Fold') }), el('small', { textContent: tr('Portretskins, als je je telefoon rechtop houdt.', 'Portrait skins, when you hold your phone upright.', 'Skins verticales, con el teléfono en vertical.', 'Hochformat-Skins, wenn du dein Handy aufrecht hältst.') })), phone);
    const fillSkins = () => {
      panes.skins.replaceChildren(phoneRow, ...shown().map((t) => {
        const b = el('button', {}, el('img', { src: t.mini, alt: '', loading: 'lazy', decoding: 'async' }), el('span', { textContent: t.name }));
        b.dataset.skin = t.id; b.onclick = () => setTheme(t); return b;
      }));
      markSkin();
    };
    const markSkin = () => { for (const b of panes.skins.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.skin === theme.id)); };
    function setTheme(t) {
      if (t.M) { portTheme = t; store.set(portKey, t.id); } else { foldTheme = t; store.set(skinKey, t.id); }
      theme = t; markSkin();
      const img = new Image(); img.src = t.url;
      (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => { if (theme !== t) return; applyTheme(t); if (retro || t.M) { L = layoutOf(t); releaseAll(); relayout(); } });
    }
    // the window became upright or lay down, or the switch was changed; called by relayout
    function turn(on) {
      port = on; theme = on ? portTheme : foldTheme; L = layoutOf(theme);
      if (on && calibrating) { calibrating = false; draft = null; hh.dataset.cal = '0'; }
      aCal.hidden = on; // there is no hinge to align on a portrait skin
      applyTheme(theme); releaseAll(); fillSkins(); syncPause();
    }
    addEventListener('storage', (e) => { if (e.key === 'pf122.telefoon') { phone.checked = usesPhone(); relayout(); } });
    fillSkins();
    function openSheet() {
      if (calibrating || leaving) return;
      phone.checked = usesPhone();
      sheetOpen = true; releaseAll(); sheet.hidden = false; fabMenu.hidden = true;
      showMeter(); showTab(lastTab); fastLabel(); syncPause();
    }
    function closeSheet() { sheetOpen = false; sheet.hidden = true; fabMenu.hidden = false; syncPause(); }
    closeBtn.onclick = closeSheet;
    fabMenu.onclick = () => { if (sheetOpen) closeSheet(); else openSheet(); };

    // ---- hinge calibration, like the GBA page
    const calRange = el('input', { type: 'range', min: 35, max: 65, step: 0.1 });
    calRange.setAttribute('aria-label', tr('Vouwpositie', 'Fold position', 'Posición del pliegue', 'Knickposition'));
    const calOut = el('output');
    const calUp = el('button', { textContent: '↑' }), calDown = el('button', { textContent: '↓' });
    calUp.setAttribute('aria-label', tr('Omhoog', 'Up', 'Arriba', 'Hoch')); calDown.setAttribute('aria-label', tr('Omlaag', 'Down', 'Abajo', 'Runter'));
    const calCancel = el('button', { textContent: tr('Annuleren', 'Cancel', 'Cancelar', 'Abbrechen') });
    const calAuto = el('button', { textContent: tr('Automatisch', 'Automatic', 'Automático', 'Automatisch') });
    const calSave = el('button', { className: 'go', textContent: tr('Opslaan', 'Save', 'Guardar', 'Speichern') });
    const calHow = el('p', { className: 'how' });
    calPanel.append(
      el('p', { textContent: tr('Leg de gele lijn precies op de vouw van je scherm. Dit geldt voor GB, GBC, NES, SNES, DS en 3DS.', 'Put the yellow line exactly on the fold of your screen. This applies to GB, GBC, NES, SNES, DS and 3DS.', 'Coloca la línea amarilla justo sobre el pliegue de tu pantalla. Vale para GB, GBC, NES, SNES, DS y 3DS.', 'Lege die gelbe Linie genau auf den Knick deines Bildschirms. Gilt für GB, GBC, NES, SNES, DS und 3DS.') }),
      calHow, el('div', {}, calUp, calRange, calDown, calOut), el('div', {}, calCancel, calAuto, calSave));
    function preview(p) {
      draft = clamp(Math.round((Number.isFinite(p) ? p : 50) * 10) / 10, 35, 65);
      calRange.value = draft; calOut.textContent = draft.toFixed(1) + '%';
      relayout();
    }
    function openCal() {
      if (sheetOpen) closeSheet();
      calibrating = true; hh.dataset.cal = '1'; releaseAll(); syncPause();
      calHow.textContent = ({
        manual: tr('Nu: jouw eigen stand.', 'Now: your own setting.', 'Ahora: tu propio ajuste.', 'Jetzt: deine eigene Einstellung.'),
        gba: tr('Nu: overgenomen van de GBA-pagina.', 'Now: taken from the GBA page.', 'Ahora: tomado de la página de GBA.', 'Jetzt: von der GBA-Seite übernommen.'),
        fold: tr('Nu: de vouw die de browser meet.', 'Now: the fold the browser measures.', 'Ahora: el pliegue que mide el navegador.', 'Jetzt: der Knick, den der Browser misst.'),
      })[sp?.how] || tr('Nu: het midden van het scherm.', 'Now: the middle of the screen.', 'Ahora: el centro de la pantalla.', 'Jetzt: die Bildschirmmitte.');
      preview(sp ? sp.pct : 50);
      calRange.focus({ preventScroll: true });
    }
    function endCal() { calibrating = false; draft = null; hh.dataset.cal = '0'; relayout(); syncPause(); }
    calRange.oninput = () => preview(Number(calRange.value));
    // hold an arrow to keep moving, a tap moves 0.1%
    for (const [b, d] of [[calUp, -0.1], [calDown, 0.1]]) {
      let t1 = 0, t2 = 0;
      const stop = () => { clearTimeout(t1); clearInterval(t2); };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); preview(draft + d); stop(); t1 = setTimeout(() => { t2 = setInterval(() => preview(draft + d), 60); }, 380); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, stop);
      b.addEventListener('click', (e) => { if (e.detail === 0) preview(draft + d); });
    }
    let dragId = null;
    calGrab.addEventListener('pointerdown', (e) => { e.preventDefault(); dragId = e.pointerId; try { calGrab.setPointerCapture(e.pointerId); } catch {} });
    calGrab.addEventListener('pointermove', (e) => { if (e.pointerId === dragId) preview(e.clientY / hh.clientHeight * 100); });
    for (const t of ['pointerup', 'pointercancel']) calGrab.addEventListener(t, (e) => { if (e.pointerId === dragId) dragId = null; });
    calCancel.onclick = () => endCal();
    calSave.onclick = () => {
      store.set(hingeKey(hh.clientWidth, hh.clientHeight), String(draft)); endCal();
      toast(tr('Scharnier opgeslagen.', 'Hinge saved.', 'Bisagra guardada.', 'Scharnier gespeichert.'));
    };
    calAuto.onclick = () => {
      store.set(hingeKey(hh.clientWidth, hh.clientHeight), 'auto'); endCal();
      toast(sp.how === 'fold' ? tr('Scharnier volgt de vouw die de browser meet.', 'The hinge follows the fold the browser measures.', 'La bisagra sigue el pliegue que mide el navegador.', 'Das Scharnier folgt dem gemessenen Knick.')
        : tr('Scharnier staat weer op automatisch.', 'Hinge is automatic again.', 'La bisagra vuelve a ser automática.', 'Scharnier wieder automatisch.'));
    };

    // ---- saving
    // The library shows the last picture of each GB, GBC, NES and SNES game.
    async function snapshot() {
      const src = engine.source();
      if (!src?.width) return;
      const w = 120, h = Math.round(w * retro.h / retro.w), c = el('canvas', { width: w, height: h }), x = c.getContext('2d', { alpha: false });
      x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data;
      let lo = 255, hi = 0;
      for (let i = 0; i < d.length; i += 40) { lo = Math.min(lo, d[i + 1]); hi = Math.max(hi, d[i + 1]); }
      if (hi - lo > 40) await lib.setIcon(game, c.toDataURL('image/webp', 0.8));
    }
    let saving = null;
    // A second request waits for the save that is running, so leaving never cuts a save short.
    const doSave = (quiet) => saving ||= (async () => {
      if (!started) return;
      try {
        if (ds) { const bytes = await engine.save(); if (bytes) await lib.writeSave(game, bytes); if (retro) await snapshot().catch(() => {}); }
        else await engine.save();
        if (!quiet) toast(tr('Saves bewaard.', 'Saves stored.', 'Partidas guardadas.', 'Spielstände gesichert.'));
      } catch (e) { toast(tr('Bewaren mislukt: ', 'Saving failed: ', 'Error al guardar: ', 'Sichern fehlgeschlagen: ') + errText(e), true); }
    })().finally(() => { saving = null; });
    const noState = () => tr('Nog geen bewaarde spelstand.', 'No saved state yet.', 'Aún no hay estado guardado.', 'Noch kein gesicherter Zustand.');
    async function saveState() {
      if (!started) return;
      closeSheet();
      try {
        if (ds) await lib.writeState(game, engine.slot, await engine.saveState());
        else await engine.saveState();
        toast(tr('Spelstand bewaard.', 'State saved.', 'Estado guardado.', 'Zustand gesichert.'));
      } catch (e) { toast(tr('Bewaren mislukt: ', 'Saving failed: ', 'Error al guardar: ', 'Sichern fehlgeschlagen: ') + errText(e), true); }
    }
    async function loadState() {
      if (!started) return;
      try {
        if (ds) {
          const s = await lib.readState(game, engine.slot);
          if (!s) { toast(noState()); return; }
          await engine.loadState(s);
        } else await engine.loadState();
        closeSheet();
        toast(tr('Spelstand geladen.', 'State loaded.', 'Estado cargado.', 'Zustand geladen.'));
      } catch (e) { toast(/vuoto|empty/i.test(String(e?.message)) ? noState() : tr('Laden mislukt: ', 'Loading failed: ', 'Error al cargar: ', 'Laden fehlgeschlagen: ') + errText(e), !/vuoto|empty/i.test(String(e?.message))); }
    }
    async function leave() {
      if (leaving) return;
      leaving = true; releaseAll(); sheet.hidden = true;
      toast(tr('Bewaren…', 'Saving…', 'Guardando…', 'Sichern…'));
      await doSave(true);
      alive = false;
      location.reload();
    }
    // The back gesture opens the menu instead of leaving the game.
    try { history.pushState({ pf113: 1 }, ''); } catch {}
    addEventListener('popstate', () => {
      if (leaving) return;
      try { history.pushState({ pf113: 1 }, ''); } catch {}
      if (calibrating) endCal(); else if (sheetOpen) closeSheet(); else openSheet();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { releaseAll(); doSave(true); } else lockWake();
      syncPause();
    });
    addEventListener('pagehide', () => { if (!leaving) doSave(true); });
    let wake = null;
    const lockWake = async () => { try { if (!wake || wake.released) wake = await navigator.wakeLock?.request('screen'); } catch {} };
    lockWake();

    // ---- go
    const ro = new ResizeObserver(() => relayout());
    ro.observe(hh);
    PF_SCREEN.onChange(relayout);
    try { matchMedia('(vertical-viewport-segments: 2)').addEventListener('change', () => setTimeout(relayout, 60)); } catch {}
    syncFull(); relayout();
    // the GBA page's calibration, read once; until it arrives the measured fold or the default is used
    if (gbaPct === null) readGbaHinge().then((p) => { gbaPct = p; if (alive && p !== null && !calibrating) relayout(); });
    const loop = () => { if (!alive) return; pollPad(); pump(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    toast(tr('Opstarten…', 'Starting…', 'Iniciando…', 'Starten…'));
    try {
      const file = await lib.file(game);
      const save = ds ? await lib.readSave(game) : null;
      engine.onMessage = (t, bad) => toast(t, bad);
      await engine.start(game, file, save, {
        audio: audioCtx, screens: [scrT, scrB], onInfo: (d) => meter?.info(d),
        // 3DS: the known shaders of the game are built before its first picture
        onPrepare: (d) => {
          if (d.ready) { prepared = true; if (d.total) toast(''); meter?.info({ shaders: d.done, prepareMs: d.ms }); metering(); return; }
          toast(tr('Shaders klaarzetten: ', 'Preparing shaders: ', 'Preparando shaders: ', 'Shader vorbereiten: ') + d.done + ' / ' + d.total);
        },
      });
      meter?.info({ mode, game: game.name, govern: store.get('pf116.govern', '1') !== '0', effects: store.get('pf116.effects', 'smooth') });
      started = true;
      await lib.touch(game);
      if (prepared) toast('');
      applyVolume(); syncPause(); relayout();
    } catch (e) {
      toast(errText(e), true);
      return;
    }
    setInterval(() => { if (!document.hidden) doSave(true); }, 30000);
    // Scherp · 2× and Extra scherp · 3× ask more of the phone. A game that stays below full speed on one
    // of them for 20 seconds gets one hint (once per device) on how to get the speed back.
    let slowFor = 0;
    const slowHint = (f) => {
      if (ds || (mode !== 'sharp' && mode !== 'hd') || store.get('pf114.slowhint', '') === '1') return;
      slowFor = !fast && !sheetOpen && !calibrating && !document.hidden && f > 0 && f < 54 ? slowFor + 1 : 0;
      if (slowFor < 20) return;
      store.set('pf114.slowhint', '1');
      toast(tr('Dit spel haalt op deze scherpte geen volle snelheid. Kies in het menu bij Profiel “Snel · 1×”; dat geldt vanaf de volgende start.',
        'This game does not reach full speed at this sharpness. In the menu, pick “Fast · 1×” under Profile; it applies from the next start.',
        'Este juego no alcanza la velocidad completa con esta nitidez. En el menú, elige «Rápido · 1×» en Perfil; se aplica desde el próximo inicio.',
        'Dieses Spiel erreicht bei dieser Schärfe nicht die volle Geschwindigkeit. Wähle im Menü unter Profil „Schnell · 1×“; das gilt ab dem nächsten Start.'), false, 10000);
    };
    // 4K automatic: a phone that cannot keep the game at full speed for 6 seconds gets the light picture
    const slowPicture = (f) => {
      if (!up || light || pic('quality', 'auto') !== 'auto') return;
      slowPic = !fast && !sheetOpen && !calibrating && !document.hidden && f > 0 && f < fps * 0.93 ? slowPic + 1 : 0;
      if (slowPic < 6) return;
      light = true; applyLook(); present();
      toast(tr('Beeld staat nu op Licht, zodat het spel op volle snelheid blijft. Wijzigen kan bij Opties.', 'The picture is now on Light, so the game keeps its full speed. You can change this under Options.', 'La imagen está ahora en Ligera para mantener la velocidad. Puedes cambiarlo en Opciones.', 'Das Bild steht jetzt auf Leicht, damit das Spiel sein Tempo hält. Ändern kannst du das unter Optionen.'), false, 6000);
    };
    // 10.15: once the known shaders of this game are ready, say how many (only when there were any)
    let shadersShown = false;
    const shaderNote = () => {
      const s = engine.shaders?.();
      if (shadersShown || !s || !s.done || !(s.count > 0) || sheetOpen || calibrating) return;
      shadersShown = true;
      const n = s.count - (s.failed || 0);
      toast(n + tr(' shaders van dit spel klaargezet', ' shaders of this game prepared', ' shaders de este juego preparados', ' Shader dieses Spiels vorbereitet'));
    };
    setInterval(() => {
      engine.poll?.();
      if (!started) return;
      const f = engine.fps();
      slowHint(f);
      slowPicture(f);
      shaderNote();
      if (hh.dataset.stats === '0') return;
      if (sheetOpen || calibrating) { stats.textContent = '❚❚ ' + tr('pauze', 'paused', 'pausa', 'Pause'); return; }
      // 3DS: pictures that reached the screen, and the speed of the game itself
      const m = meter?.last();
      if (m) stats.textContent = Math.round(m.pics) + ' fps · ' + Math.round(m.speed) + '%';
      else if (f != null && isFinite(f)) stats.textContent = Math.round(f) + ' fps' + (!ds ? ' · ' + Math.round(f / 59.83 * 100) + '%' : '');
    }, 1000);
  }
  render();
  return { render };
}
