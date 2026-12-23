export function chooseLayout({ fullscreen, touch, width, height, rows, split }) {
  if (!fullscreen) return 'page';
  if (split === 'on') return 'fold'; if (!touch) return 'desktop';
  if (split === 'off') return 'overlay';
  if (split === 'on' || rows === 2) return 'fold';
  const r = width / height;
  return r < 0.8 ? 'stacked' : 'fold';
}
export function segmentInfo(list) {
  const tops = [...new Set(list.map(s => s.top))].sort((a, b) => a - b), lefts = new Set(list.map(s => s.left));
  const two = tops.length === 2;
  return { rows: Math.max(1, tops.length), cols: Math.max(1, lefts.size), foldTop: two ? list.find(s => s.top === tops[0]).bottom : null, foldBottom: two ? tops[1] : null };
}
export function splitGeometry({ height, rows, foldTop, foldBottom, splitPercent }) {
  if (rows === 2 && foldTop>=height*.32 && foldBottom>=foldTop && foldBottom<=height*.68 && foldBottom-foldTop<=height*.12) return { top: foldTop, gap: foldBottom - foldTop, bottom: height - foldBottom };
  const top = Math.round(height * splitPercent / 100);
  return { top, gap: 0, bottom: height - top };
}
export const foldHint = ({ rows, cols }) => cols === 2 && rows === 1 ? 'Draai je toestel voor scherm boven, knoppen onder.' : '';
// Waar de game komt, in px. Fold: het vak van de skin. Overlay en desktop: het hele scherm.
const BOX = { classic: [0.49, 0.721, 0.5028, 0.4673], wide: [0.95, 0.7756, 0.5006, 0.4532] };
export function gameBox({ layout, wide, width, height, half, fill }) {
  const [w, h, x, y] = layout === 'fold' ? BOX[wide ? 'wide' : 'classic'] : [1, 1, 0.5, 0.5], tall = layout === 'fold' ? half : height;
  const boxW = width * w, boxH = tall * h, game = Math.min(boxW, boxH * 1.5);
  return { game, cx: width * x, cy: tall * y, sx: fill ? boxW / game : 1, sy: fill ? boxH * 1.5 / game : 1 };
}
