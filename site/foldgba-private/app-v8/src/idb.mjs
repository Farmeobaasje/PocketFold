// BESCHERMD. IndexedDB-backend met dezelfde functies als de geheugen-backend:
// get(table,key) put(table,key,value) delete(table,key) all(table) -> [[key,value]]
const TABLES = ['roms', 'states', 'settings'];
export function createIdbBackend(name = 'gba-fold') {
  const opened = new Promise((ok, fail) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => TABLES.forEach(t => r.result.createObjectStore(t));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  const run = async (table, mode, work) => {
    const tx = (await opened).transaction(table, mode);
    const req = work(tx.objectStore(table));
    return new Promise((ok, fail) => {
      tx.oncomplete = () => ok(req.result);
      tx.onerror = tx.onabort = () => fail(tx.error);
    });
  };
  return {
    get: (t, k) => run(t, 'readonly', s => s.get(k)),
    put: async (t, k, v) => { await run(t, 'readwrite', s => s.put(v, k)); },
    delete: async (t, k) => { await run(t, 'readwrite', s => s.delete(k)); },
    all: async t => {
      const [keys, values] = await Promise.all([run(t, 'readonly', s => s.getAllKeys()), run(t, 'readonly', s => s.getAll())]);
      return keys.map((k, i) => [k, values[i]]);
    }
  };
}
