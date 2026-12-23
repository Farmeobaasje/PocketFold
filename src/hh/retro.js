// ---------------------------------------------------------------- 10.19: GB, GBC, NES and SNES
const SKINS = SKIN_LIST;
// What differs per console. par: how much wider than high one game pixel was on the original screen.
const RETRO = {
  gb: {
    title: 'Game Boy', short: 'GB', core: 'pfmgba', by: 'mGBA', w: 160, h: 144, px: 1, par: 1, fps: 59.7275, ext: ['gb', 'sgb', 'gbc'], keep: 'gb', two: true, screen: 'lcd',
    modes: () => [['gb', 'Game Boy'], ['sgb', 'Super Game Boy · ' + tr('extra kleur', 'extra colour', 'más color', 'mehr Farbe')], ['cgb', 'Game Boy Color']],
    opts: (mode) => ({ mgba_gb_model: { sgb: 'Super Game Boy', cgb: 'Game Boy Color' }[mode] || 'Game Boy', mgba_sgb_borders: 'OFF', mgba_color_correction: 'OFF', mgba_skip_bios: 'ON' }),
  },
  gbc: {
    title: 'Game Boy Color', short: 'GBC', core: 'pfmgba', by: 'mGBA', w: 160, h: 144, px: 1, par: 1, fps: 59.7275, ext: ['gbc', 'cgb', 'gb'], keep: 'gbc', two: true, screen: 'lcd',
    modes: () => [['cgb', 'Game Boy Color'], ['agb', 'Game Boy Advance · ' + tr('extra functies in sommige spellen', 'extras in some games', 'extras en algunos juegos', 'Extras in manchen Spielen')]],
    opts: (mode) => ({ mgba_gb_model: mode === 'agb' ? 'Game Boy Advance' : 'Game Boy Color', mgba_sgb_borders: 'OFF', mgba_color_correction: 'OFF', mgba_skip_bios: 'ON' }),
  },
  nes: {
    title: 'Nintendo Entertainment System', short: 'NES', core: 'fceumm', by: 'FCEUmm', w: 256, h: 240, px: 1, par: 8 / 7, fps: 60.0988, ext: ['nes', 'unf', 'unif'], keep: 'nes', two: true, screen: 'tv',
    modes: () => regionModes(),
    opts: (mode, pal) => ({ fceumm_region: pal ? 'PAL' : 'NTSC', fceumm_aspect: 'PP', fceumm_overscan_v_top: '0', fceumm_overscan_v_bottom: '0', fceumm_overscan_h_left: '0', fceumm_overscan_h_right: '0', fceumm_ntsc_filter: 'disabled', fceumm_sndquality: 'High', fceumm_turbo_enable: 'None' }),
  },
  snes: {
    title: 'Super Nintendo', short: 'SNES', core: 'snes9x', by: 'Snes9x', w: 256, h: 224, px: 2, par: 8 / 7, fps: 60.0988, ext: ['sfc', 'smc', 'swc', 'fig'], keep: 'sfc', two: false, screen: 'tv',
    modes: () => regionModes(),
    opts: (mode, pal) => ({ snes9x_region: pal ? 'pal' : 'ntsc', snes9x_aspect: 'uncorrected', snes9x_overscan: 'enabled', snes9x_blargg: 'disabled', snes9x_hires_blend: 'disabled' }),
  },
};
const regionModes = () => [['auto', tr('Automatisch · aanbevolen', 'Automatic · recommended', 'Automático · recomendado', 'Automatisch · empfohlen')], ['ntsc', 'NTSC · 60 Hz'], ['pal', 'PAL · 50 Hz']];
const isPal = (mode, game) => mode === 'pal' || (mode === 'auto' && game.region === 'pal');
// Where everything sits on a skin: the values of all skins, then those of the console, then those of the skin itself.
const skinGeo = (kind, s) => ({ ...SKINS.base.all, ...SKINS.base[kind], ...s });
function retroThemes(kind) {
  return SKINS.skins[kind].map((s) => ({ id: s.id, name: s.name, glow: s.glow, base: s.bg, geo: skinGeo(kind, s), url: api('src/pf123/' + kind + '-' + s.id + '.webp'), mini: api('src/pf123/' + kind + '-' + s.id + '-mini.webp') }));
}
// The same shape as the constants of the DS and 3DS artwork, so one page can use both.
function retroLayout(geo) {
  const faces = ['a', 'b', 'x', 'y'].filter((k) => geo[k]), pts = faces.map((k) => geo[k]), [dx, dy, dr] = geo.dpad;
  const mx = pts.reduce((n, p) => n + p[0], 0) / pts.length, my = pts.reduce((n, p) => n + p[1], 0) / pts.length;
  let gap = 1e9;
  for (const p of pts) for (const q of pts) if (p !== q) gap = Math.min(gap, Math.hypot(p[0] - q[0], p[1] - q[1]));
  const wide = ([x, y, w, h], mw, mh) => [x - (w + mw) / 2, y - (h + mh) / 2, x + (w + mw) / 2, y + (h + mh) / 2];
  const o = {
    round: { dpad: [dx, dy, dr + 42], face: [mx, my, Math.max(...pts.map((p) => Math.hypot(p[0] - mx, p[1] - my) + p[2])) + 58] },
    rect: { select: wide(geo.select, 60, 70), start: wide(geo.start, 60, 70) },
    face: Object.fromEntries(faces.map((k) => [k, geo[k]])), gap, dpad: geo.dpad,
    glow: {
      select: [...geo.select, 1], start: [...geo.start, 1],
      up: [dx, dy - dr * 0.66, dr * 0.72, dr * 0.82], down: [dx, dy + dr * 0.66, dr * 0.72, dr * 0.82], left: [dx - dr * 0.66, dy, dr * 0.82, dr * 0.72], right: [dx + dr * 0.66, dy, dr * 0.82, dr * 0.72],
    },
    fab: { menu: [...geo.menu, 108], fast: [...geo.fast, 108] },
  };
  for (const k of faces) o.glow[k] = [geo[k][0], geo[k][1], geo[k][2] * 2.1, geo[k][2] * 2.1];
  for (const k of ['l', 'r']) if (geo[k]) { o.glow[k] = [...geo[k], 1]; const [x, y, w] = geo[k]; o.rect[k] = [x - w / 2 - 20, 1004, x + w / 2 + 20, 1204]; }
  return o;
}
// The picture inside the black window of the skin. Characters that hang over the edge of the window stay free:
// a picture that would reach them uses the smaller 'wide' window instead.
function retroRect(g, geo, aspect) {
  const box = (s) => artRect(g, s[0] + 3, s[1] + 3, s[2] - 3, s[3] - 3);
  const full = box(geo.screen);
  if (!geo.wide) return aspect ? fitRect(full, aspect) : full.map(Math.round);
  if (aspect) {
    const r = fitRect(full, aspect);
    const reach = geo.half ? geo.half : 995 - geo.wide[0];
    if (r[2] / 2 <= reach * g.sx) return r;
  }
  const w = box(geo.wide);
  return aspect ? fitRect(w, aspect) : w.map(Math.round);
}
// 10.23: portrait skins for a phone without a fold. One switch for all consoles, on the Skins page (pf122.telefoon).
const usesPhone = () => store.get('pf122.telefoon', '0') === '1';
// GB and GBC share one drawing, but each keeps its own choice.
const portretThemes = (kind) => {
  const art = kind === 'gbc' ? 'gb' : kind, M = { ...SKINS.portret.maten.alle, ...SKINS.portret.maten[art] }, layout = portretLayout(M);
  return SKINS.portret[art].map((s) => ({ id: s.id, name: s.name, glow: s.glow, base: s.bg, M, layout, geo: { screen: M.scherm }, url: api('src/pf123/' + art + '-portret-' + s.id + '.webp'), mini: api('src/pf123/' + art + '-portret-' + s.id + '-mini.webp') }));
};
// Every control is [centre x, centre y, width, height] as drawn; the touch areas around them are larger.
function portretLayout(M) {
  const faces = ['a', 'b', 'x', 'y'].filter((k) => M[k]), pts = faces.map((k) => M[k]), [dx, dy, dw, dh] = M.dpad;
  const mx = pts.reduce((n, p) => n + p[0], 0) / pts.length, my = pts.reduce((n, p) => n + p[1], 0) / pts.length;
  let gap = 1e9;
  for (const p of pts) for (const q of pts) if (p !== q) gap = Math.min(gap, Math.hypot(p[0] - q[0], p[1] - q[1]));
  const area = ([x, y, w, h], mw, mh) => [x - mw / 2, y - mh / 2, x + mw / 2, y + mh / 2], pill = (k) => M[k] && [...M[k], 1];
  const o = {
    round: { dpad: [dx, dy, Math.max(dw, dh) / 2 + 50], face: [mx, my, Math.max(...pts.map((p) => Math.hypot(p[0] - mx, p[1] - my) + p[2] / 2)) + 50] },
    rect: {}, gap, dpad: [dx, dy, Math.max(dw, dh) / 2], face: Object.fromEntries(faces.map((k) => [k, M[k]])),
    glow: { up: [dx, dy - dh * 0.33, dw * 0.36, dh * 0.41], down: [dx, dy + dh * 0.33, dw * 0.36, dh * 0.41], left: [dx - dw * 0.33, dy, dw * 0.41, dh * 0.36], right: [dx + dw * 0.33, dy, dw * 0.41, dh * 0.36] },
    fab: { menu: [M.menu[0], M.menu[1], 150], fast: [M.fast[0], M.fast[1], 150] },
    knob: M.stick && [M.stick[2] * 0.8, M.stick[3] * 0.8], stickR: 115, travel: 45, tilt: M.schuin || 0, top: M.scherm, bot: M.touch, label: {},
  };
  for (const k of faces) o.glow[k] = [M[k][0], M[k][1], M[k][2] * 1.05, M[k][3] * 1.05];
  for (const k of ['l', 'r', 'zl', 'zr', 'select', 'home', 'start']) if (M[k]) {
    o.glow[k] = pill(k);
    const [, , w, h] = M[k];
    o.rect[k] = k.length < 3 ? area(M[k], w + 36, 200) : area(M[k], Math.max(w + 60, 190), Math.max(h + 60, 139));
  }
  // DS: Select and Start are small round buttons, so their names go next to them
  for (const k of ['select', 'start']) if (M[k][2] < 100) o.label[k] = [M[k][0] + 130, M[k][1], 170, 80];
  if (M.stick) { o.round.stick = [M.stick[0], M.stick[1], 130]; o.round.cstick = [M.cstick[0], M.cstick[1], 95]; }
  return o;
}
function retroTexts(kind) {
  const R = RETRO[kind], ext = '.' + R.ext.slice(0, kind === 'snes' ? 2 : 1).join(' / .');
  return {
    title: R.title, kicker: R.by + '   /   ' + tr('4K-opschaling', '4K upscaling', 'escalado 4K', '4K-Hochskalierung'),
    lead: tr(`Open je eigen ${R.short}-spellen. Ze blijven in deze browser, met je saves.`, `Open your own ${R.short} games. They stay in this browser, together with your saves.`, `Abre tus propios juegos de ${R.short}. Se quedan en este navegador, con tus partidas.`, `Öffne deine eigenen ${R.short}-Spiele. Sie bleiben mit deinen Spielständen in diesem Browser.`),
    tips: tr(`Kies een ${ext}-bestand (ook in een .zip). Het beeld wordt per spelpixel tot 9 keer verfijnd en daarna op je scherm gelegd. Bij Tandwiel > Opties kies je beeld, kleur, raster en beeldverhouding. Haalt je toestel dat niet op volle snelheid, dan schakelt PocketFold zelf naar een lichtere stand. Klap je Fold half dicht als een laptop: het spel komt boven de vouw en de knoppen eronder. Zit de skin niet precies op de vouw? Kies Scharnier uitlijnen. Saves worden elke 30 seconden en bij Spel verlaten bewaard.`,
      `Choose a ${ext} file (also inside a .zip). The picture is refined up to 9 times per game pixel and then fitted to your screen. Under Gear > Options you choose picture, colour, grid and aspect ratio. If your device cannot do that at full speed, PocketFold switches to a lighter setting by itself. Half-fold your Fold like a laptop: the game goes above the fold and the buttons below it. Is the skin not exactly on the fold? Choose Align hinge. Saves are kept every 30 seconds and when you leave the game.`,
      `Elige un archivo ${ext} (también dentro de un .zip). La imagen se refina hasta 9 veces por píxel y luego se ajusta a tu pantalla. En Engranaje > Opciones eliges imagen, color, rejilla y proporción. Si tu equipo no llega a la velocidad completa, PocketFold pasa solo a un modo más ligero. Dobla tu Fold a medias como un portátil: el juego queda sobre el pliegue y los botones debajo. ¿La skin no coincide con el pliegue? Elige Alinear bisagra. Las partidas se guardan cada 30 segundos y al salir del juego.`,
      `Wähle eine ${ext}-Datei (auch in einer .zip). Das Bild wird pro Spielpixel bis zu 9-fach verfeinert und dann an deinen Bildschirm angepasst. Unter Zahnrad > Optionen wählst du Bild, Farbe, Raster und Seitenverhältnis. Schafft dein Gerät das nicht in voller Geschwindigkeit, wechselt PocketFold selbst zu einer leichteren Stufe. Klappe dein Fold halb wie einen Laptop: das Spiel liegt über dem Knick, die Tasten darunter. Sitzt der Skin nicht genau auf dem Knick? Wähle Scharnier ausrichten. Spielstände werden alle 30 Sekunden und beim Verlassen gesichert.`),
    accept: [...R.ext, 'zip'].map((e) => '.' + e).join(','), modes: R.modes(),
  };
}
// Reads the header, so that a wrong file is refused with a clear message instead of a black screen.
async function retroInfo(kind, file) {
  const bad = (code) => Object.assign(new Error(code), { code });
  const bytes = async (at, n) => new Uint8Array(await file.slice(at, at + n).arrayBuffer());
  const name = file.name.replace(/\.[^.]+$/, ''), title = name.replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/_/g, ' ').trim() || name;
  const palName = /\((?:[^)]*\b)?(?:E|EUR?|Europe|PAL|Germany|France|Spain|Italy|Netherlands|Australia)\b[^)]*\)/i.test(file.name);
  if (kind === 'gb' || kind === 'gbc') {
    const h = await bytes(0x100, 0x50);
    if (h.length < 0x50 || h[4] !== 0xce || h[5] !== 0xed || h[6] !== 0x66 || h[7] !== 0x66) throw bad('not-gb');
    return { title, format: h[0x43] & 0x80 ? 'gbc' : 'gb', only: h[0x43] === 0xc0 };
  }
  if (kind === 'nes') {
    const h = await bytes(0, 16), id = String.fromCharCode(...h.subarray(0, 4));
    if (id === 'UNIF') return { title, format: 'nes', ext: 'unf', region: palName ? 'pal' : '' };
    if (id !== 'NES\x1a') throw bad('not-nes');
    const nes2 = (h[7] & 0x0c) === 0x08;
    return { title, format: 'nes', region: (nes2 ? (h[12] & 3) === 1 : palName) ? 'pal' : '' };
  }
  const skip = file.size % 1024 === 512 ? 512 : 0;
  if (file.size < 32768) throw bad('not-snes');
  let best = null;
  for (const at of [0x7fc0, 0xffc0, 0x40ffc0]) {
    const h = await bytes(skip + at, 0x40);
    if (h.length < 0x40) continue;
    const u16 = (i) => h[i] | h[i + 1] << 8;
    let score = (u16(0x1c) ^ u16(0x1e)) === 0xffff ? 4 : 0;
    if ((h[0x15] & 0xe0) === 0x20) score += 1;
    if (h[0x17] >= 5 && h[0x17] <= 13) score += 1;
    if ([...h.subarray(0, 21)].every((c) => c >= 32 || c === 0)) score += 1;
    if (u16(0x3c) >= 0x8000) score += 1;
    if (!best || score > best.score) best = { score, region: h[0x19] };
  }
  if (!best || best.score < 3) throw bad('not-snes');
  return { title, format: 'sfc', region: best.score >= 5 ? (best.region >= 2 && best.region <= 12 && best.region !== 7 ? 'pal' : '') : palName ? 'pal' : '' };
}
// Game Boy palettes of mGBA, with names people know.
const GB_COLOURS = () => [['Grayscale', tr('Grijs', 'Grey', 'Gris', 'Grau')], ['DMG Green', tr('Klassiek groen', 'Classic green', 'Verde clásico', 'Klassisches Grün')], ['GB Pocket', 'Game Boy Pocket'], ['GB Light', 'Game Boy Light'],
  ['GBC Brown ↑', tr('Bruin', 'Brown', 'Marrón', 'Braun')], ['GBC Red ↑A', tr('Rood', 'Red', 'Rojo', 'Rot')], ['GBC Blue ←', tr('Blauw', 'Blue', 'Azul', 'Blau')], ['GBC Green →', tr('Groen en rood', 'Green and red', 'Verde y rojo', 'Grün und Rot')], ['GBC Orange ↓A', tr('Oranje', 'Orange', 'Naranja', 'Orange')], ['GBC Pale Yellow ↓', tr('Pastel', 'Pastel', 'Pastel', 'Pastell')], ['GBC Reverse →B', tr('Omgekeerd', 'Reversed', 'Invertido', 'Umgekehrt')]];
