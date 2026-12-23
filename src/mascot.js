/* PocketFold mascotte · loopt, springt tussen panelen en verslaat af en toe een monster.
   10.23: een personage kan ook een energiebal afschieten (blast), en zijn monster kan zelf springen (foejump).
   Frames worden gekozen op afgelegde afstand, niet op tijd: daardoor glijden de voeten niet.
   Panelen die als vloer dienen krijgen data-pf-floor. Stopt tijdens spelen en bij "minder beweging". */
(() => {
  'use strict';
  const ASSETS = window.PF110_ASSETS || '';
  const H = innerWidth < 600 ? 56 : 72;                              // weergavehoogte in CSS-px
  const cell = m => Math.round(H * (m.w || 134 / 144)); // celbreedte volgt uit de platen: 134 × 144, of eigen verhouding w
  const STRIDE = H * 1.25;                   // afstand voor één volledige loopcyclus van 8 frames
  const SPEED = 150;                         // px per seconde
  const GRAVITY = 1700;                      // px/s²: hoger blok = langere sprong
  const FLOOR_SEL = '[data-pf-floor]';
  const OFF_KEY = 'pf.mascot', KIND_KEY = 'pf.mascot.kind';
  const BALL = 620;                          // px per seconde
  // Aanval met energiebal: [frame, seconden]. De bal vertrekt bij het eerste frame 4.
  const SHOT = [[0, .07], [1, .12], [2, .12], [3, .14], [2, .07], [3, .14], [4, .09], [5, .2], [6, .14], [7, .16]];
  const FIRE = .66, SHOT_END = SHOT.reduce((a, f) => a + f[1], 0);
  // Personages: [{id, name, files, monster, w, blast, foejump, foe}]. Het eerste is de standaard en levert het monster voor
  // wie er zelf geen heeft. Mascotte, energiebal en springend monster kijken in de plaat naar rechts, het monster naar links.
  const KINDS = window.PF_MASCOTS || [{ id: 'pocket', files: 'pf-', monster: true }];
  const kind = () => { let k = ''; try { k = localStorage.getItem(KIND_KEY); } catch {} return KINDS.find(m => m.id === k) || KINDS[0]; };
  const owner = (m, name) => name === 'monster' && !m.monster ? KINDS[0] : m;
  const sheetUrl = (m, name) => `${ASSETS}${owner(m, name).files}${name}.webp`;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const off = () => { try { return localStorage.getItem(OFF_KEY) === 'off'; } catch { return false; } };
  const playing = () => document.documentElement.classList.contains('fg-playing') ||
    (document.body && document.body.classList.contains('playing')) ||
    (() => { const p = document.getElementById('player'); return !!p && !p.hidden; })();

  const css = `
.pf-ml{position:absolute;left:0;top:0;width:0;height:0;z-index:2147483000;pointer-events:none}
.pf-ms{position:absolute;left:0;top:0;height:${H}px;will-change:transform}
.pf-ms>i{display:block;width:100%;height:100%;background-repeat:no-repeat}
.pf-mo{transition:opacity .25s}
@media print{.pf-ml{display:none}}`;

  let who = kind(), W = cell(who);

  function sprite(sheet) {
    const box = document.createElement('div');
    box.className = 'pf-ms';
    const img = document.createElement('i');
    box.appendChild(img);
    const s = { box, img, sheet: '', frame: -1, flip: false, w: 0,
      set(sheetName, frame, flip) {
        if (sheetName !== this.sheet) {
          this.sheet = sheetName; img.style.backgroundImage = `url("${sheetUrl(who, sheetName)}")`;
          const w = cell(owner(who, sheetName));
          if (w !== this.w) { this.w = w; this.frame = -1; box.style.width = `${w}px`; img.style.backgroundSize = `${w * 8}px ${H}px`; }
        }
        if (frame !== this.frame) { this.frame = frame; img.style.backgroundPosition = `${-frame * this.w}px 0`; }
        if (flip !== this.flip) { this.flip = flip; img.style.transform = flip ? 'scaleX(-1)' : ''; }
      },
      at(x, y) { box.style.transform = `translate3d(${x.toFixed(1)}px,${(y - H).toFixed(1)}px,0)`; } };
    s.set(sheet, 0, false);
    return s;
  }

  // Alleen blokken die nu in beeld zijn en waar hij met zijn hele lijf op past.
  function floors() {
    const sx = scrollX, sy = scrollY, out = [];
    for (const el of (window.PF110_FLOORS ? window.PF110_FLOORS() : document.querySelectorAll(FLOOR_SEL))) {
      if (!el || (innerWidth < 600 && el.hasAttribute('data-pf-top'))) continue;
      const r = el.getBoundingClientRect();
      if (r.width < W * 1.6 || r.height < 8) continue;
      const top = (el.dataset.pfFloor === 'bottom' || el.hasAttribute('data-pf-top')) ? r.bottom - 2 : r.top;
      if (top < H * 0.8 || top > innerHeight - 4) continue;
      if (getComputedStyle(el).visibility === 'hidden') continue;
      out.push({ el, y: top + sy, x0: Math.max(0, r.left) + sx + 6, x1: Math.min(innerWidth, r.right) + sx - W - 6 });
    }
    return out.filter(f => f.x1 > f.x0);
  }

  function start() {
    const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
    const layer = document.createElement('div'); layer.className = 'pf-ml'; layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    const hero = sprite('run'); layer.appendChild(hero.box);
    const mon = sprite('monster'); mon.box.classList.add('pf-mo'); mon.box.style.opacity = '0'; layer.appendChild(mon.box);
    const fx = sprite('run'); // de energiebal; krijgt zijn plaat bij het eerste schot
    fx.box.style.display = 'none'; layer.appendChild(fx.box);
    let kept = [];
    const load = names => { if (!off()) kept.push(...names.map(n => { const i = new Image(); i.src = sheetUrl(who, n); return i; })); };
    const loaded = () => kept.every(i => i.complete);
    // Eerst wat meteen te zien is. De platen voor het gevecht komen kort daarna.
    const preload = () => { kept = []; load(['run', 'jump']); const m = who; setTimeout(() => { if (who === m) load([m.blast ? 'blast' : 'slash', 'monster', ...(m.blast ? ['ball'] : []), ...(m.foejump ? ['foejump'] : [])]); }, 1500); };
    preload();
    function swap() { // ander personage gekozen: zelfde plek en houding, nieuwe platen
      const now = kind(); if (now === who) return;
      who = now; W = cell(who); kept = []; preload();
      foe = ball = null; nextFoe = 3; mon.box.style.opacity = '0'; fx.box.style.display = 'none';
      if (state === 'slash' || state === 'blast') { state = 'run'; t = 0; }
      hero.sheet = mon.sheet = fx.sheet = ''; hero.set(state === 'jump' ? 'jump' : 'run', Math.max(0, hero.frame), hero.flip);
      list = floors(); if (cur) cur = list.find(f => f.el === cur.el) || cur;
    }

    let list = floors(), cur = list[0], x = cur ? cur.x0 + 20 : 20, y = cur ? cur.y : 0, dir = 1;
    let state = 'run', t = 0, dist = 0, leg = 160, jump = null, foe = null, ball = null, nextFoe = 5 + Math.random() * 4, idleIn = 8 + Math.random() * 6;
    let last = performance.now(), raf = 0, scan = 0, seen = [];
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), between = (a, b) => a + Math.random() * (b - a);

    hero.at(x, y);
    const visible = () => layer.style.display = (off() || playing()) ? 'none' : '';

    // Echte worp: eerst omhoog tot de top, dan vallen. De top blijft in beeld.
    function arc(x0, y0, x1, y1, rise) {
      const hi = Math.min(y0, y1), top = scrollY + H + 4;
      let peak = hi - rise; if (peak < top) peak = Math.min(top, hi - 12);
      return time({ x0, y0, x1, y1, peak });
    }
    function time(j) { j.up = Math.sqrt(2 * (j.y0 - j.peak) / GRAVITY); j.d = j.up + Math.sqrt(2 * (j.y1 - j.peak) / GRAVITY); return j; }
    function along(j, s) {
      const v = s - j.up;
      return [j.x0 + (j.x1 - j.x0) * s / j.d, j.peak + (v < 0 ? j.y0 - j.peak : j.y1 - j.peak) * (v / (v < 0 ? j.up : j.d - j.up)) ** 2];
    }
    // Houding in de lucht volgt de worp: afzetten, uitstrekken, zweven, benen in op de top, vallen.
    const pose = (j, s) => s < j.up * 0.3 ? 1 : s < j.up * 0.7 ? 2 : s < j.up * 0.92 ? 3 : s < j.up + (j.d - j.up) * 0.4 ? 4 : 5;

    function jumpTo(target, tx, rise = H * between(0.7, 1.1)) {
      jump = arc(x, y, tx, target.y, rise); jump.to = target;
      if (Math.abs(tx - x) > 4) dir = tx > x ? 1 : -1;
      state = 'jump'; t = 0;
    }

    function land() { // na elke landing een kort stuk rennen, daarna weer springen
      seen = [cur.el, ...seen.filter(e => e !== cur.el)].slice(0, 4);
      const right = cur.x1 - x, left = x - cur.x0;
      if ((dir > 0 ? right : left) < 60) dir = right > left ? 1 : -1;
      leg = between(70, 300);
    }

    // Volgend blok: liefst een waar hij net niet was, en binnen sprongbereik.
    function nextJump() {
      const there = foe && foe.state === 'idle' && foe.floor !== cur && list.includes(foe.floor) && (!who.blast || foe.floor.x1 - foe.floor.x0 > W * 2.4) ? foe.floor : null;
      let best = there, score = -1;
      if (!best) for (const f of list) {
        if (f === cur || Math.abs(f.y - y) < 4 && f.x0 <= x && f.x1 >= x) continue;
        const gap = Math.max(0, f.x0 - x, x - f.x1);
        const s = Math.random() * (seen.includes(f.el) ? 0.25 : 1) / (1 + Math.abs(f.y - y) / 350 + gap / 250);
        if (s > score) { score = s; best = f; }
      }
      if (!best || (!there && Math.random() < 0.12)) best = cur;
      const reach = between(110, 340);
      let tx = there ? foe.x - dir * W * 1.6 : x + dir * reach;
      if (there && who.blast) { // met een energiebal op afstand blijven, aan de kant met de meeste ruimte
        const far = W * between(2.4, 4.5), left = foe.x - there.x0, right = there.x1 - foe.x;
        tx = (Math.min(left, far) >= Math.min(right, far) ? foe.x - far : foe.x + far);
      }
      if (tx < best.x0 || tx > best.x1) { const back = x - dir * reach; if (!there && back >= best.x0 && back <= best.x1) tx = back; }
      jumpTo(best, clamp(tx, best.x0, best.x1));
    }

    function spawnFoe() {
      const wide = list.filter(f => f.x1 - f.x0 > W * 3); if (!wide.length || !loaded()) return;
      const f = wide[Math.floor(Math.random() * wide.length)];
      let fx = between(f.x0, f.x1);
      if (f === cur && Math.abs(fx - x) < W * 2) fx = x - f.x0 > f.x1 - x ? f.x0 : f.x1;
      foe = { x: fx, y: f.y, floor: f, state: who.foejump ? 'in' : 'idle', t: 0, age: 0, hops: 0, show: Math.random() < 0.5 ? 1 : 2, wait: between(0.8, 1.5), flip: fx < x };
      mon.set('monster', who.foejump ? 7 : 0, foe.flip); mon.at(fx, f.y); mon.box.style.opacity = '1';
    }
    const foeTo = s => { foe.state = s; foe.t = 0; };
    const gone = () => { mon.box.style.opacity = '0'; foe = null; };

    // Het monster springt zelf naar een ander blok, liefst een eindje bij de mascotte vandaan.
    function foeHop() {
      let best = null, score = -1;
      for (const f of list) {
        const far = Math.max(0, f.x0 - foe.x, foe.x - f.x1) / 250 + Math.abs(f.y - foe.y) / 350;
        const s = Math.random() * (f === foe.floor ? 0.35 : 1) * (f.x1 - f.x0 > W * 2.4 ? 1 : 0.4) / (1 + far);
        if (s > score) { score = s; best = f; }
      }
      if (!best) return;
      foe.y = clamp(foe.y, scrollY, scrollY + innerHeight + H); foe.x = clamp(foe.x, scrollX, scrollX + innerWidth - W);
      const step = between(90, 320), away = foe.x > x ? 1 : -1;
      let tx = clamp(foe.x + away * step, best.x0, best.x1);
      if (Math.abs(tx - foe.x) < 40) tx = clamp(foe.x - away * step, best.x0, best.x1);
      foe.jump = arc(foe.x, foe.y, tx, best.y, H * between(0.7, 1.2)); foe.jump.to = best; foeTo('jump');
    }

    function foeStep(dt) {
      foe.t += dt; foe.age += dt;
      const s = foe.state, f = foe.t, near = Math.abs(foe.x - x);
      if (!who.foejump) { // het gewone monster: staat, wordt geraakt en verdwijnt
        if (s === 'idle') { foe.flip = foe.x < x; mon.set('monster', Math.floor(f * 7) % 4, foe.flip); if (f > 14 || !list.includes(foe.floor)) gone(); return; }
        mon.set('monster', 4 + Math.min(3, Math.floor(f * 9)), foe.flip);
        if (f > 0.75) mon.box.style.opacity = '0';
        if (f > 1.05) foe = null;
        return;
      }
      if (s === 'in') { mon.set('monster', 7, foe.flip); if (f > 0.3) foeTo('idle'); }
      else if (s === 'idle') {
        foe.flip = foe.x < x; mon.set('monster', [0, 1, 0, 2][Math.floor(f * 6) % 4], foe.flip);
        if (!list.includes(foe.floor)) { if (list.length) foeHop(); else return gone(); }
        else if (foe.age > 30 && !ball && state !== 'blast') foeTo('gone');
        else if (ball || state === 'blast') { /* kijkt naar wat er op hem afkomt */ }
        else if (state === 'run' && foe.floor === cur && near < W * 1.5 && f > 0.35) { // te dichtbij: uitval, de mascotte springt weg
          const to = clamp(foe.x + (x > foe.x ? 1 : -1) * W * 0.8, foe.floor.x0, foe.floor.x1);
          foe.jump = arc(foe.x, foe.y, to, foe.y, H * 0.35); foe.jump.to = foe.floor; foeTo('lunge');
          const back = x > to ? 1 : -1, tx = clamp(x + back * W * 2.2, cur.x0, cur.x1);
          if (Math.abs(tx - to) > W * 1.4) { jumpTo(cur, tx); dir = -back; } else { const o = list.filter(k => k !== cur); if (o.length) { const k = o[Math.floor(Math.random() * o.length)]; jumpTo(k, clamp(x + back * 160, k.x0, k.x1)); } }
        } else if (f > foe.wait) { foe.wait = between(1.1, 2.4); foeHop(); }
      } else if (s === 'jump') {
        const j = foe.jump, left = j.x1 < j.x0;
        if (f < 0.1) mon.set('foejump', 0, left);
        else if (f < 0.1 + j.d) { [foe.x, foe.y] = along(j, f - 0.1); mon.set('foejump', pose(j, f - 0.1), left); }
        else { foe.x = j.x1; foe.y = j.y1; foe.floor = j.to; mon.set('foejump', f < 0.2 + j.d ? 6 : 7, left); if (f > 0.3 + j.d) { foe.hops++; foeTo('idle'); } }
      } else if (s === 'lunge') {
        const j = foe.jump; mon.set('monster', 3, foe.flip);
        if (f < j.d) [foe.x, foe.y] = along(j, f); else { foe.x = j.x1; foe.y = j.y1; foeTo('idle'); foe.wait = between(1.1, 2); }
      } else if (s === 'hit') { // geraakt: vliegt achteruit, ligt duizelig en gaat op in rook
        const j = foe.jump;
        if (f < 0.12) mon.set('monster', 4, foe.flip);
        else if (f < 0.12 + j.d) { [foe.x, foe.y] = along(j, f - 0.12); mon.set('monster', 5, foe.flip); }
        else { foe.x = j.x1; foe.y = j.y1; foeTo('down'); }
      } else if (s === 'down') {
        mon.set('monster', 6, foe.flip); if (f > 0.9) foeTo('gone');
      } else {
        mon.set('monster', 7, foe.flip);
        if (f > 0.25) mon.box.style.opacity = '0';
        if (f > 0.55) return gone();
      }
      mon.at(foe.x, foe.y);
    }

    // De energiebal: x en y zijn het midden van de bal.
    function fire() {
      const bx = x + W * (dir > 0 ? 0.83 : 0.17), by = y - H * 0.49;
      const tx = foe ? foe.x + W / 2 : bx + dir * 400, ty = foe ? foe.y - H * 0.42 : by, d = Math.hypot(tx - bx, ty - by) || 1;
      ball = { x: bx, y: by, vx: (tx - bx) / d, vy: (ty - by) / d, t: 0, boom: false, miss: !foe, over: 0,
        dodge: !!foe && who.foejump && !foe.dodged && d > W * 3 && Math.random() < 0.4 };
      fx.box.style.display = '';
    }
    function ballStep(dt) {
      const b = ball; b.t += dt;
      const lo = scrollX + W * 0.55, hi = scrollX + innerWidth - W * 0.55;
      if (!b.boom) {
        const mine = foe && (foe.state === 'idle' || b.miss) ? foe : null;
        if (mine && !b.miss) {
          const tx = mine.x + W / 2 - b.x, ty = mine.y - H * 0.42 - b.y, d = Math.hypot(tx, ty) || 1;
          b.vx = tx / d; b.vy = ty / d;
          if (b.dodge && d < BALL * 0.2) { // op het nippertje eroverheen
            b.miss = true; b.vy = 0; b.vx = b.vx < 0 ? -1 : 1; mine.dodged = true; mine.wait = between(0.6, 1.2);
            mine.jump = arc(mine.x, mine.y, mine.x, mine.y, H * 1.5); mine.jump.to = mine.floor; foeTo('jump'); foe.t = 0.08;
          } else if (d <= BALL * dt + W * 0.2) {
            b.boom = true; b.t = 0; b.x += tx * 0.6; b.y += ty * 0.6;
            const back = b.vx < 0 ? -1 : 1, x1 = clamp(mine.x + back * between(80, 160), mine.floor.x0, mine.floor.x1);
            foe.flip = foe.x < x; foe.jump = arc(foe.x, foe.y, x1, foe.y, H * 1.3); foe.jump.to = foe.floor; foeTo('hit'); foe.cheer = true;
          }
        } else b.miss = true;
        if (!b.boom) {
          b.x += b.vx * BALL * dt; b.y += b.vy * BALL * dt;
          if (b.miss) b.over += BALL * dt;
          if (b.over > 260 || b.x < lo || b.x > hi) { b.boom = true; b.t = 0; b.x = clamp(b.x, lo, hi); }
        }
      }
      const f = Math.floor(b.t * (b.boom ? 12 : 16));
      if (b.boom && f > 3) { ball = null; fx.box.style.display = 'none'; return; }
      // Bij de ontploffing groter, maar nooit over de rand van het scherm: dat zou de pagina laten schuiven.
      const room = Math.min(b.x - scrollX, scrollX + innerWidth - b.x) * 2 / W, size = b.boom ? Math.min(1.5, Math.max(0.6, room)) : 1.1;
      fx.set('ball', b.boom ? 4 + f : f ? 1 + (f - 1) % 3 : 0, false);
      const turn = Math.atan2(b.vy, Math.abs(b.vx)), left = b.vx < 0;
      fx.img.style.transformOrigin = b.boom ? '50% 51%' : '68% 51%';
      fx.img.style.transform = `scale(${left ? -size : size},${size})` + (b.boom ? '' : ` rotate(${turn.toFixed(3)}rad)`);
      fx.at(b.x - W * (b.boom ? 0.5 : 0.68), b.y + H * 0.49);
    }

    // Vanaf hier raak te schieten: genoeg afstand, en het monster niet te ver boven of onder hem.
    function aim() {
      if (!who.blast || !foe || foe.state !== 'idle' || ball || foe.t < 0.25 || (foe.hops < foe.show && foe.age < 8)) return false; // het monster mag eerst zelf springen
      const dx = Math.abs(foe.x - x), dy = Math.abs(foe.y - y);
      return dx >= W * 1.7 && dx <= Math.min(700, innerWidth * 0.85) && dy <= dx * 0.42;
    }

    function step(dt) {
      t += dt;
      if (state !== 'jump' && !list.includes(cur)) { // blok weg of uit beeld gescrold: vanaf de rand terug in beeld springen
        y = clamp(y, scrollY, scrollY + innerHeight + H); x = clamp(x, scrollX, scrollX + innerWidth - W);
        const near = list.reduce((a, f) => Math.abs(f.y - y) < Math.abs(a.y - y) ? f : a);
        jumpTo(near, clamp(x + dir * 90, near.x0, near.x1));
      }
      if (state === 'run') {
        if (aim()) { dir = foe.x > x ? 1 : -1; state = 'blast'; t = 0; ball = null; }
        else if (foe && foe.cheer && foe.state === 'down') { foe.cheer = false; jumpTo(cur, x, H * 0.9); } // gewonnen: vreugdesprong
        else if (who.blast) { /* loopt en springt door tot hij goed staat */ }
        else if (foe && foe.state === 'idle' && foe.floor === cur) {
          dir = foe.x > x ? 1 : -1;
          if (Math.abs(foe.x - x) < W * 0.75) { state = 'slash'; t = 0; }
        }
        if (state === 'run') {
          const d = SPEED * dt; x += dir * d; dist += d; leg -= d;
          const edge = x >= cur.x1 || x <= cur.x0; x = clamp(x, cur.x0, cur.x1);
          if ((who.blast || !(foe && foe.floor === cur)) && (edge || leg <= 0)) nextJump();
          if (state === 'run') {
            hero.set('run', Math.floor(dist / STRIDE * 8) % 8, dir < 0);
            if (!foe && (idleIn -= dt) <= 0) { state = 'idle'; t = 0; }
            if (!foe && (nextFoe -= dt) <= 0) { nextFoe = who.foejump ? between(4, 9) : between(12, 22); spawnFoe(); }
          }
        }
      } else if (state === 'idle') {
        hero.set('jump', 7, dir < 0);
        if (t > 0.8) { idleIn = 9 + Math.random() * 8; nextJump(); }
      } else if (state === 'jump') {
        const j = jump, crouch = 0.09, settle = who.blast ? 0.16 : 0.1, fly = j.d;
        if (t < crouch) { hero.set('jump', 0, dir < 0); }
        else if (t < crouch + fly) {
          [x, y] = along(j, t - crouch);
          hero.set('jump', who.blast ? pose(j, t - crouch) : 1 + Math.min(5, Math.floor((t - crouch) / fly * 6)), dir < 0);
        } else if (t < crouch + fly + settle) { x = j.x1; y = j.y1; cur = j.to; hero.set('jump', who.blast && t < crouch + fly + 0.11 ? 6 : 7, dir < 0); }
        else { x = j.x1; y = j.y1; cur = j.to; state = 'run'; t = 0; jump = null; land(); }
      } else if (state === 'slash') {
        const f = Math.min(7, Math.floor(t * 14));
        hero.set('slash', f, dir < 0);
        if (f >= 5 && foe && foe.state === 'idle') { foe.state = 'hit'; foe.t = 0; }
        if (t >= 8 / 14) { state = 'run'; t = 0; }
      }
      else if (state === 'blast') {
        let k = 0, left = t; while (k < SHOT.length - 1 && left >= SHOT[k][1]) left -= SHOT[k++][1];
        if (foe && t < FIRE) dir = foe.x > x ? 1 : -1;
        hero.set('blast', SHOT[k][0], dir < 0);
        if (t >= FIRE && t - dt < FIRE) fire();
        if (t >= SHOT_END) { state = 'run'; t = 0; }
      }
      if (foe) foeStep(dt);
      if (ball) ballStep(dt);
      hero.at(x, y);
    }

    function loop(now) {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if ((scan += dt) > 0.5) { scan = 0; refresh(); }
      if (layer.style.display !== 'none' && list.length) step(dt);
      schedule();
    }
    function schedule() { if (!raf && !document.hidden && !reduce.matches && !off() && !playing()) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    function refresh() {
      list = floors();
      if (cur) { const same = list.find(f => f.el === cur.el); if (same) { if (state !== 'jump') { y = same.y; x = clamp(x, same.x0, same.x1); } cur = same; } }
      if (jump) { const to = list.find(f => f.el === jump.to.el); if (to) { jump.to = to; if (to.y !== jump.y1 && to.y > jump.peak) { jump.y1 = to.y; time(jump); } } }
      if (foe) { const ff = list.find(f => f.el === foe.floor.el); if (ff) { foe.floor = ff; if (!foe.jump || foe.state === 'idle' || foe.state === 'down') { foe.y = ff.y; foe.x = clamp(foe.x, ff.x0, ff.x1); } } mon.at(foe.x, foe.y); }
      if (foe && foe.jump && foe.state !== 'idle') { const to = list.find(f => f.el === foe.jump.to.el); if (to) { foe.jump.to = to; if (to.y !== foe.jump.y1 && to.y > foe.jump.peak) { foe.jump.y1 = to.y; time(foe.jump); } } }
      if (!cur && list.length) { cur = list[0]; x = cur.x0 + 20; y = cur.y; }
    }
    function still() { // minder beweging: rustig staand op de eerste vloer
      refresh(); if (!cur) return; hero.set('jump', 7, false); hero.at(cur.x0 + 20, cur.y); mon.box.style.opacity = '0';
    }

    function wake() { swap(); if (!kept.length && !off()) preload(); visible(); if (reduce.matches) still(); else schedule(); }
    document.addEventListener('visibilitychange', wake);
    reduce.addEventListener('change', wake);
    addEventListener('resize', () => { refresh(); if (reduce.matches) still(); });
    addEventListener('storage', e => { if (e.key === OFF_KEY || e.key === KIND_KEY) wake(); });
    new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(wake).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('click', e => {
      if (!e.target.closest('button, a, .game-cover, [data-pf-jump]')) return;
      if ((state === 'run' || state === 'idle') && cur) { jumpTo(cur, x); }
    }, true);

    window.PocketFoldMascot = { refresh: wake };
    wake();
    setInterval(() => { if (layer.style.display === 'none' || !raf) wake(); }, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
