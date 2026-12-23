import { createTouch } from './api.php?route=file&name=src/touch.mjs';
export function mountController({ el, input, onPress }) {
  const dpad = el.querySelector('#dpad');
  const buttons=el.querySelectorAll('[data-button]');
  const pinned=new Map();
  let direct=null;
  const hitTest = (x, y) => {
    if(direct)return {button:direct};
    const r = dpad.getBoundingClientRect(), radius = r.width / 2, dx = x - r.x - radius, dy = (y - r.y - r.height/2)*r.width/(r.height||1);
    if (r.width && Math.hypot(dx, dy) < radius * 1.25) return { dpad: { dx, dy, radius } };
    const b = document.elementFromPoint(x, y)?.closest?.('#controller [data-button]'); return b ? { button: b.dataset.button } : null;
  };
  const t = createTouch({ input: { set(s, b) { input.set(s, b); buttons.forEach(e => e.classList.toggle('down', b.includes(e.dataset.button))); } }, hitTest, onPress });
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    direct=e.target.closest?.('[data-button]')?.dataset.button;
    if(direct==='a'||direct==='b') pinned.set(e.pointerId,[e.clientX,e.clientY]);
    try { el.setPointerCapture(e.pointerId); } catch {}
    try {t.down(e.pointerId,e.clientX,e.clientY)} finally {direct=null}
  });
  el.addEventListener('pointermove', e => {
    const p=pinned.get(e.pointerId);
    if(p&&Math.hypot(e.clientX-p[0],e.clientY-p[1])<20)return;
    pinned.delete(e.pointerId);t.move(e.pointerId,e.clientX,e.clientY);
  });
  for (const n of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(n,e=>{
    if(n==='lostpointercapture'&&e.target!==el)return;
    pinned.delete(e.pointerId);t.up(e.pointerId);
  });
  el.addEventListener('contextmenu', e => e.preventDefault());
  return {...t,cancelAll(){pinned.clear();t.cancelAll()}};
}
