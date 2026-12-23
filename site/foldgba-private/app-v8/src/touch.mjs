import { dpadButtons } from './api.php?route=file&name=src/input.mjs';
export function createTouch({ input, hitTest, onPress = () => {} }) {
  const fingers = new Map(); let before = new Set();
  const update = () => {
    const now = new Set([...fingers.values()].flat());
    if(now.size===before.size&&[...now].every(b=>before.has(b)))return;
    input.set('touch',[...now]);
    for (const b of now) if (!before.has(b)) onPress(b);
    before=now;
  };
  const at = (x, y) => { const h = hitTest(x, y); return h?.dpad ? dpadButtons(h.dpad.dx, h.dpad.dy, h.dpad.radius) : h?.button ? [h.button] : []; };
  return {
    down(id, x, y) { fingers.set(id, at(x, y)); update(); },
    move(id, x, y) { if (fingers.has(id)) { fingers.set(id, at(x, y)); update(); } },
    up(id) { if (fingers.delete(id)) update(); },
    cancelAll() { fingers.clear(); update(); }
  };
}
