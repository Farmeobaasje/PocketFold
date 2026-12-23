// Zwevende knop: tikken doet onTap, slepen verplaatst hem. De plek wordt per stand onthouden.
const load = KEY => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export function createFab({ name, el, root, start, onTap }) {
  const KEY = 'foldgba8-' + name; let drag = null, moved = false;
  const clamp = (v, half, max) => Math.min(Math.max(v, half + 4), max - half - 4);
  const place = (x, y) => { const r = root.getBoundingClientRect(), s = el.offsetWidth / 2; el.style.left = clamp(x * r.width, s, r.width) + 'px'; el.style.top = clamp(y * r.height, s, r.height) + 'px'; };
  const reset = () => { const l = root.dataset.layout; if (l === 'page') return; const p = load(KEY)[l]; place(...(Array.isArray(p) && p.every(v => v >= 0 && v <= 1) ? p : start(l))); };
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; moved = false; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (!drag || (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10)) return;
    moved = true; const r = root.getBoundingClientRect(); place((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => {
    if (drag && moved) { const r = root.getBoundingClientRect(), all = load(KEY); all[root.dataset.layout] = [parseFloat(el.style.left) / r.width, parseFloat(el.style.top) / r.height]; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} }
    const tap = drag && !moved && n === 'pointerup'; drag = null;
    if (tap) onTap();
  });
  // De tik zit al in pointerup; de losse click erna telt alleen voor het toetsenbord.
  el.addEventListener('touchend', e => e.preventDefault());
  el.addEventListener('click', e => { if (!e.detail) onTap(); });
  return { reset };
}
