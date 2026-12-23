const enc = b => { if (!b) return null; let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const dec = v => { if (v === null) return null; if (typeof v !== 'string') throw new Error('De back-up is beschadigd.'); return Uint8Array.from(atob(v), c => c.charCodeAt(0)); };
export async function exportBackup(store, id) {
  const rom = (await store.listRoms()).find(r => r.id === id); if (!rom) throw new Error('Deze game staat niet in de lijst.');
  return JSON.stringify({ format: 'gba-fold-backup', version: 1, romId: id, name: rom.name, state: enc(await store.loadState(id)), sram: enc(await store.loadSram(id)) });
}
export async function importBackup(store, text) {
  let d, state, sram;
  try { d = JSON.parse(text); } catch { throw new Error('Dit is geen geldig back-upbestand.'); }
  if (d?.format !== 'gba-fold-backup' || d.version !== 1) throw new Error('Dit is geen back-up van deze app.');
  if (!(await store.listRoms()).some(r => r.id === d.romId)) throw new Error('Voeg eerst de game toe waar deze back-up bij hoort.');
  try { state = dec(d.state); sram = dec(d.sram); } catch { throw new Error('De back-up is beschadigd.'); }
  if (state) await store.saveState(d.romId, state); if (sram) await store.saveSram(d.romId, sram);
  return d.romId;
}
