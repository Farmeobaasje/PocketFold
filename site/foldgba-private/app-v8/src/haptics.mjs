// Trilpatronen in ms. Elke knopgroep voelt anders.
const BASE = { a: 18, b: 18, l: 24, r: 24, start: 12, select: 12, up: 10, down: 10, left: 10, right: 10, ui: 10, saved: [16, 50, 28] };
const FACTOR = { off: 0, light: 0.8, medium: 1.4, strong: 2.4 };
export function pattern(name, level) {
  const f = FACTOR[level] ?? 0, base = BASE[name];
  if (!f || !base) return null;
  return Array.isArray(base) ? base.map((v, i) => i % 2 ? v : Math.round(v * f)) : Math.round(base * f);
}
export function createHaptics({ navigator, getLevel }) {
  return {
    supported: typeof navigator.vibrate === 'function',
    tap(name) { const p = pattern(name, getLevel()); if (p && navigator.vibrate) navigator.vibrate(p); }
  };
}
