<?php
header("Cache-Control: no-store");
header('Content-Type: text/javascript; charset=utf-8');
header('Cross-Origin-Embedder-Policy: require-corp');
?>
const SystemWorker = globalThis.Worker;
globalThis.Worker = class extends SystemWorker {
 constructor(url, options) {
   const u = new URL(url, self.location.href);
   u.pathname = u.pathname.replace(/\/vita3k_web_jit_mt\.js$/, '/thread.php');
   super(u, options);
 }
};
import {cacheGetFile} from './content_cache.js';
<?php
// PocketFold 10.2. Use the existing read-only range cache for local Vita files.
// Match the tested Vita3K Web version only. Other versions keep their own staging.
$src = file_get_contents(__DIR__.'/worker.js');
if (hash('sha256', $src) === '88ca69a143e352130fd4ca12a498742c93a53eaab7194f2b8b73d09bf806d4db') {
    $src = str_replace("w64: 'wasm64/'", "w64: 'pf104/'", $src);
    $src = str_replace("import('./save_sync.js')", "import('./pf104/save_sync.js')", $src);
    $src = str_replace("watchSaves(module.FS,", "pfFinishSaves = watchSaves(module.FS,", $src);
    $src = str_replace('globalThis.vita3kWebOnExit = (code) => {', <<<'JS'
let pfFinishSaves;
globalThis.vita3kWebOnExit = (code) => {
  try {
    if (code >= 0) pfFinishSaves?.();
    if (code === 0 && module?._vita3k_web_read_exec) {
      const ptr = module.vita3kHostPointer(module._vita3k_web_alloc_input(2048));
      if (!ptr) throw Error('Onvoldoende ruimte voor programmawissel.');
      try {
        const n = module._vita3k_web_read_exec(ptr, 2048);
        if (n > 0) {
          const buf = new Uint8Array(module.vita3kHostBytes(ptr, n));
          const end = buf.indexOf(0);
          if (end < 1 || end > 255) throw Error('Startpad ongeldig.');
          const fileName = new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,end));
          post({type:'pf-relaunch',fileName,args:buf.slice(end+1)});
        }
      } finally { module._vita3k_web_free_input(ptr); }
    }
  } catch (e) { post({type:'log',message:'PocketFold: '+e.message}); code = -4; }
JS, $src);
    $src = str_replace('module.vita3kTitleId = data.title;', <<<'JS'
      module.vita3kTitleId = data.title;
      if (!module._vita3k_web_set_exec) throw Error('De PocketFold 10.4-kern ontbreekt. Herlaad de pagina.');
      if (data.pfPower) module._vita3k_web_power(...data.pfPower);
      if (data.pfProgram) {
        const bytes = data.pfArgs || new Uint8Array(0);
        if (module.ccall('vita3k_web_set_exec','number',['string','array','number'],
            [data.pfProgram,bytes,bytes.length]) !== 0) throw Error('Ongeldige programmawissel.');
      }
JS, $src);
    $src = str_replace('const useContentCache = data.useContentCache === true;',
        'const useContentCache = data.useContentCache === true; let pfSmall = 0;', $src);
    $local = <<<'JS'
        const direct = entry.file instanceof Blob;
        if (!entry.url && sizeOf(entry) > (128 << 20) && typeof FileReaderSync !== 'function')
          throw new Error('Deze browser kan grote lokale bestanden niet in blokken lezen.');
        if (!entry.url && data.pfKey && (direct || useContentCache) && sizeOf(entry) > 0
            && (sizeOf(entry) >= pfThreshold || pfSmall + sizeOf(entry) > pfBudget)
            && typeof FileReaderSync === 'function' && path.startsWith('ux0/app/')) {
          const local = direct ? entry.file : await cacheGetFile(data.pfKey, path);
          if (!local || local.size !== sizeOf(entry))
            throw new Error('Bestand ontbreekt of is gewijzigd. Importeer het spel opnieuw. ' + path);
          const target = root + '/' + path;
          fs.mkdirTree(target.slice(0, target.lastIndexOf('/')));
          stageLazyFile(fs, target, local, local.size);
          report(path, local.size, local.size, true, 'cache');
          cachedFiles++; files++; cachedBytes += local.size; bytes += local.size;
          if (cachedFiles < 5) post({ type:'log', message:'PocketFold · lokaal in blokken · ' + local.size + ' bytes' });
          continue;
        }
JS;
    $anchor = 'if (entry.url && sizeOf(entry) >= LAZY_STAGE_BYTES) {';
    $src = str_replace($anchor, $local."\n        ".$anchor, $src);
    $src = str_replace('if (useContentCache) payload = await requestCachedBytes(path, sizeOf(entry));', <<<'JS'
        if (path.startsWith('ux0/app/')) pfSmall += sizeOf(entry);
        if (direct) {
          if (entry.file.size !== sizeOf(entry)) throw new Error('Bestand gewijzigd. Kies de spelmap opnieuw.');
          payload = new Uint8Array(await entry.file.arrayBuffer());
        } else if (useContentCache) payload = await requestCachedBytes(path, sizeOf(entry));
JS, $src);
    $src = str_replace('if (!force && now - lastReport < 120) return;', 'if (files > 0 && files + 1 < list.length && now - lastReport < 120) return;', $src);
    $src = str_replace('const xhr = new XMLHttpRequest();', <<<'JS'
if (url instanceof Blob) {
        bytes = new Uint8Array(new FileReaderSync().readAsArrayBuffer(url.slice(from, to + 1)));
      } else {
      const xhr = new XMLHttpRequest();
JS, $src);
    $src = str_replace('bytes = new Uint8Array(xhr.response);', 'bytes = new Uint8Array(xhr.response); }', $src);
    $src = str_replace('const LAZY_CACHE_BYTES = 64 << 20;', 'const LAZY_CACHE_BYTES = (pfLight ? 12 : 32) << 20;', $src);
    $src = str_replace('const LAZY_CHUNK = 1 << 20;', <<<'JS'
const pfLight = workerParams.get('regionCache') === '1024';
  const pfBudget = (pfLight ? 24 : 64) << 20;
  const pfThreshold = pfLight ? (512 << 10) : (4 << 20);
  const LAZY_CHUNK = pfLight ? (512 << 10) : (1 << 20);
JS, $src);
}
echo $src;
