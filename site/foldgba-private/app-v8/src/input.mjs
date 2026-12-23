const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyX: 'a', KeyZ: 'b', KeyA: 'l', KeyS: 'r', Enter: 'start', ShiftRight: 'select' };
const PAD = { 0: 'b', 1: 'a', 4: 'l', 5: 'r', 8: 'select', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
export function createInput(target) {
  // Deliver the first edge immediately. Keep short taps across a render
  // opportunity, even when Android dispatched down/up in the same task.
  const channels = new Map();
  function send(b,down){
    const emit=v=>v?target.press(b):target.release(b);
    if(b!=='a'&&b!=='b'){emit(down);return}
    let c=channels.get(b);
    if(!c){c={queue:[],on:false};channels.set(b,c)}
    function commit(v){
      emit(v);c.on=v;c.frames=0;c.until=performance.now()+(v?34:17);
      c.raf=requestAnimationFrame(step);
    }
    function step(now){
      if(++c.frames<2||now<c.until){c.raf=requestAnimationFrame(step);return}
      c.raf=null;
      if(c.queue.length)commit(c.queue.shift());
    }
    if(c.raf==null)commit(down);
    else c.queue.push(down);
  }
  const sources = new Map(); let held = new Set();
  const update = () => {
    const next = new Set([...sources.values()].flat());
    for (const b of held) if (!next.has(b)) send(b,false);
    for (const b of next) if (!held.has(b)) send(b,true);
    held = next;
  };
  return { set(s, b) { sources.set(s, [...b]); update(); }, releaseAll() { sources.clear();
    for(const b of held)if(!channels.has(b))target.release(b);
    for(const [b,c] of channels){if(c.raf!=null)cancelAnimationFrame(c.raf);if(c.on)target.release(b)}
    held.clear();channels.clear(); } };
}
export function dpadButtons(dx, dy, radius) {
  if (Math.hypot(dx, dy) < radius * 0.25) return [];
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return { 0: ['right'], 1: ['right', 'down'], 2: ['down'], 3: ['down', 'left'], 4: ['left'], '-4': ['left'], '-3': ['left', 'up'], '-2': ['up'], '-1': ['up', 'right'] }[a];
}
export const keyButton = c => KEYS[c] ?? null;
export function gamepadButtons(p) {
  const s = new Set(); p.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) s.add(PAD[i]); });
  const [x = 0, y = 0] = p.axes;
  if (x < -0.5) s.add('left'); if (x > 0.5) s.add('right'); if (y < -0.5) s.add('up'); if (y > 0.5) s.add('down');
  return [...s];
}
