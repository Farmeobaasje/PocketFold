export async function diagnose(out){
 out.textContent='';
 const line=t=>out.textContent+=t+'\n';
 for(const [name,fn] of [
 ['JavaScript',()=>true],
 ['Beveiligde verbinding',()=>isSecureContext&&!!crypto.subtle],
 ['WebAssembly',()=>typeof WebAssembly==='object'],
 ['Opslag',async()=>{const db=await new Promise((ok,no)=>{const a=indexedDB.open('foldgba-check',1);a.onupgradeneeded=()=>a.result.createObjectStore('t');a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error)});await new Promise((ok,no)=>{const tx=db.transaction('t','readwrite');tx.objectStore('t').put(1,'ok');tx.oncomplete=ok;tx.onabort=no});db.close();indexedDB.deleteDatabase('foldgba-check');return true}],
 ...['loader.js','emulator.min.js','cores/mgba-wasm.data','cores/mgba-legacy-wasm.data','compression/extract7z.js'].map(path=>[path,async()=>{const r=await fetch('api.php?route=file&name=vendor/emulatorjs/'+path);return r.ok&&(await r.arrayBuffer()).byteLength>(path.endsWith('.data')?1000000:5000)}])
 ]){
 try{line((await fn()?'✓ ':'✗ ')+name)}catch(e){line('✗ '+name+' · '+(e.message||'niet beschikbaar'))}
 }
 line(innerWidth+' × '+innerHeight+' · '+navigator.maxTouchPoints+' aanraakpunten');
}
