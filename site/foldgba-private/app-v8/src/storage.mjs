const DEFAULTS = { split: 'auto', splitPercent: 50, buttonSize: 'M', haptics: 'medium', filter: 'crisp', skin: 'blue', fit: 'fill', autoFull: true, speed: 2, colors: true, muted: false };
const bool = v => typeof v === 'boolean';
const VALID = { split: v => ['auto', 'on', 'off'].includes(v), manualHinge: bool, splitPercent: v => Number.isFinite(v) && v >= 35 && v <= 65, buttonSize: v => ['S', 'M', 'L'].includes(v), haptics: v => ['off', 'light', 'medium', 'strong'].includes(v), filter: v => ['crisp', 'smooth', 'lcd', 'crt'].includes(v), skin: v => ['blue', 'purple', 'red', 'white', 'black', 'chibi', 'anime', 'chibired', 'cosmic', 'dark', 'umbreon', 'venusaur', 'charizap', 'gengar', 'mewtodragonite', 'dragonball', 'naruto', 'pfblastoise','pfcharizard','pfgarchomp','pfgreninja','pflucario','pflugia','pfmewtwo','pfpikachu','pfrayquaza','pfvenusaur', 'custom'].includes(v), fit: v => ['original', 'fill'].includes(v), autoFull: bool, speed: v => [1.5,2,2.5,3,3.5,4,4.5,5,6,7,8,9,10].includes(v), colors: bool, muted: bool };
export function validateRom(name, bytes) {
  if (!/\.gba$/i.test(name)) return 'Kies een bestand dat eindigt op .gba.';
  if (bytes.length < 192 || bytes.length > 33554432) return 'Dit bestand heeft geen geldige grootte voor een GBA-ROM.';
  return bytes[0xB2] === 0x96 ? null : 'Dit bestand is geen geldige GBA-ROM.';
}
export async function romId(bytes) {
  if (!globalThis.crypto?.subtle) throw new Error('Open de app via https of localhost.');
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
}
export function createStore(db, siteDefaults = {}) {
  const defaults = { ...DEFAULTS }; for (const k in VALID) if (k in siteDefaults && VALID[k](siteDefaults[k])) defaults[k] = siteDefaults[k];
  let writes=Promise.resolve();
  const store = {
    async addRom(name, bytes) {
      const fout = validateRom(name, bytes); if (fout) throw new Error(fout);
      const id = await romId(bytes), meta = { id, name, size: bytes.length, addedAt: Date.now() };
      await db.put('roms', id, { ...meta, bytes }); return meta;
    },
    listRoms: async () => (await db.all('roms')).map(([, { bytes, ...m }]) => m).sort((a, b) => a.name.localeCompare(b.name, 'nl')),
    getRomBytes: async id => (await db.get('roms', id))?.bytes ?? null,
    async removeRom(id) { await db.delete('roms', id); await db.delete('states', id + ':state'); await db.delete('states', id + ':sram'); await db.delete('states', id + ':auto'); },
    saveState: (id, b) => db.put('states', id + ':state', b), loadState: async id => await db.get('states', id + ':state') ?? null,
    saveSram: (id, b) => db.put('states', id + ':sram', b), loadSram: async id => await db.get('states', id + ':sram') ?? null,
    saveAuto: (id, b) => db.put('states', id + ':auto', b), loadAuto: async id => await db.get('states', id + ':auto') ?? null, clearAuto: id => db.delete('states', id + ':auto'),
    getSettings: async () => ({ ...defaults, ...await db.get('settings', 'main') }),
    setSettings(p) {
      const op=writes.then(async()=>{
      const s = await store.getSettings();
      for (const k in VALID) if (k in p && VALID[k](p[k])) s[k] = p[k];
      await db.put('settings', 'main', s); return s;
      });writes=op.catch(()=>{});return op;
    }
  };
  return store;
}
