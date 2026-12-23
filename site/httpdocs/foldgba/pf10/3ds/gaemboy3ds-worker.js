// PocketFold 10.18: GAEMBOY 3DS worker (GPLv3). Changed: asset version 118, a file system fallback in
// preRun, display-paced frames drawn straight into the page's two screens (see pf below), and a
// shader cache per game (see pfShader), direct game reads (see pfRom), and totals for the page's
// measurements.
// Hosts the Emscripten module in a dedicated worker so the user's game file can be mounted with
// WORKERFS: the core reads it lazily (FileReaderSync on slices), nothing is copied into memory or
// uploaded anywhere. Saves live in IDBFS (IndexedDB) and are flushed periodically.
import createGaemboy3DS from './gaemboy3ds.js?v=118';
import { createSaveArchive } from './gaemboy3ds-archive.js?v=118';
const ASSET_VERSION = '118';

const SAVES = '/gaemboy/3ds/saves';
// libctru homebrew only start NDSP if sdmc:/3ds/dspfirm.cdc exists; Azahar's HLE DSP ignores
// its content, so an empty placeholder (no Nintendo code) is enough. Retail games don't need it.
const DSP_PLACEHOLDER = `${SAVES}/Azahar/sdmc/3ds/dspfirm.cdc`;
const SYNC_MS = 10000;
const MAX_BACKUP_BYTES = 512 * 1024 * 1024;
const SLOT_COUNT = 12; // Historical quick saves; legacy slots 1-3 remain compatible.

const post = (type, data = {}, transfer) => self.postMessage({ type, ...data }, transfer);
let mod = null;
let gameKey = '';
let storageError = null;
let syncQueue = Promise.resolve();
let commandQueue = Promise.resolve();

// Core logs are batched: a game spamming warnings must not flood the page's main thread.
const LOG_MAX_PER_FLUSH = 200;
let logBuffer = [];
let logDropped = 0;
let logTotal = 0;
const logLine = (line) => {
  logTotal++;
  if (logBuffer.length < LOG_MAX_PER_FLUSH) logBuffer.push(line);
  else logDropped++;
};
setInterval(() => {
  if (!logBuffer.length && !logDropped) return;
  post('logs', { lines: logBuffer, dropped: logDropped, total: logTotal });
  logBuffer = [];
  logDropped = 0;
}, 250);

// ---------------------------------------------------------------- perf breakdown
// Lightweight per-second breakdown of where the emulator thread spends time: WebGL calls by
// category (shader compile/link stalls surface in the blocking calls or the first draw with a new
// program), lazy reads of the game file and the duration of each frame tick. Single calls over
// LONG_CALL_MS are reported by name so freezes can be attributed.
const LONG_CALL_MS = 25;
const PNAME = { 0x91B1: 'COMPLETION_STATUS', 0x8B82: 'LINK_STATUS', 0x8B81: 'COMPILE_STATUS', 0x8B84: 'INFO_LOG_LENGTH',
  0x8B86: 'ACTIVE_UNIFORMS', 0x8B89: 'ACTIVE_ATTRIBUTES', 0x8A36: 'ACTIVE_UNIFORM_BLOCKS' };
const GL_CATEGORY = {
  shader: ['createShader', 'shaderSource', 'compileShader', 'attachShader', 'createProgram', 'linkProgram',
    'getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'deleteShader',
    'deleteProgram', 'detachShader', 'bindAttribLocation', 'getUniformLocation', 'getUniformBlockIndex',
    'uniformBlockBinding', 'getAttribLocation', 'useProgram', 'getActiveUniform', 'getActiveAttrib'],
  draw: ['drawArrays', 'drawElements', 'drawRangeElements', 'drawArraysInstanced', 'drawElementsInstanced', 'clear',
    'clearBufferfv', 'clearBufferiv', 'clearBufferuiv', 'clearBufferfi'],
  upload: ['bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'texImage3D',
    'texSubImage3D', 'compressedTexImage2D', 'copyTexSubImage2D', 'copyBufferSubData', 'generateMipmap'],
  sync: ['readPixels', 'getError', 'finish', 'flush', 'fenceSync', 'clientWaitSync', 'getSyncParameter',
    'getBufferSubData', 'checkFramebufferStatus', 'getParameter'],
  fbo: ['blitFramebuffer', 'framebufferTexture2D', 'framebufferRenderbuffer', 'bindFramebuffer',
    'invalidateFramebuffer', 'createFramebuffer', 'createTexture', 'deleteTexture', 'renderbufferStorage'],
};
const perf = { gl: {}, glCount: {}, file: 0, fileBytes: 0, fileCalls: 0, fileHits: 0, mirrorHits: 0, ticks: 0, tickMs: 0, tickMax: 0, long: [] };
const resetPerf = () => {
  perf.gl = {}; perf.glCount = {};
  perf.file = perf.fileBytes = perf.fileCalls = perf.fileHits = perf.mirrorHits = perf.ticks = perf.tickMs = perf.tickMax = 0;
  perf.long = [];
};
const noteLong = (name, dt) => { if (perf.long.length < 20) perf.long.push(`${name} ${dt.toFixed(0)}ms`); };
// PocketFold 10.16: the calls that can wait for the browser, plus texture uploads.
const PF_TIMED = new Set(['compileShader', 'linkProgram', 'getProgramParameter', 'getShaderParameter', 'getProgramInfoLog',
  'readPixels', 'getError', 'finish', 'fenceSync', 'clientWaitSync', 'getSyncParameter', 'getBufferSubData',
  'checkFramebufferStatus', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'compressedTexImage2D']);
function instrumentGL() {
  const P = self.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
  if (!P) return;
  const cat = {};
  for (const [c, names] of Object.entries(GL_CATEGORY)) for (const n of names) cat[n] = c;
  for (const name of Object.getOwnPropertyNames(P)) {
    const d = Object.getOwnPropertyDescriptor(P, name);
    if (!d || typeof d.value !== 'function' || name === 'constructor') continue;
    const fn = d.value;
    const c = cat[name] || 'other';
    if (!PF_TIMED.has(name)) continue;
    P[name] = function (...args) {
      const t0 = performance.now();
      const r = fn.apply(this, args);
      const dt = performance.now() - t0;
      perf.gl[c] = (perf.gl[c] || 0) + dt;
      if (c === 'shader' && (name === 'linkProgram' || name === 'compileShader')) {
        perf.glCount[name] = (perf.glCount[name] || 0) + 1;
      }
      const pname = (name === 'getProgramParameter' || name === 'getShaderParameter') ? args[1] : 0;
      if (pname === 0x91B1) {
        // COMPLETION_STATUS_KHR: shows whether the browser really links in the background.
        const k = r ? 'completionDone' : 'completionPending';
        perf.glCount[k] = (perf.glCount[k] || 0) + 1;
      }
      if (dt > LONG_CALL_MS) noteLong(pname ? `${name}(${PNAME[pname] || '0x' + pname.toString(16)})` : name, dt);
      return r;
    };
  }
}
function instrumentFileReads() {
  if (!self.FileReaderSync) return;
  const P = FileReaderSync.prototype;
  const fn = P.readAsArrayBuffer;
  // iOS Safari occasionally fails a read of a large picked file with NotReadableError (the file
  // provider is momentarily busy); a failed read would abort the core, so retry with a short
  // blocking backoff before giving up with an actionable message.
  const sleeper = new Int32Array(new SharedArrayBuffer(4));
  const RETRY_MS = [20, 50, 100, 200, 400, 800];
  P.readAsArrayBuffer = function (blob) {
    const t0 = performance.now();
    let r;
    for (let attempt = 0; ; attempt++) {
      try {
        r = fn.call(this, blob);
        if (attempt) noteLong(`fileRead riuscita dopo ${attempt} tentativi`, performance.now() - t0);
        break;
      } catch (err) {
        if (err?.name !== 'NotReadableError' || attempt >= RETRY_MS.length) {
          if (err?.name === 'NotReadableError') {
            throw new Error('Safari non riesce più a leggere il file del gioco (NotReadableError). ' +
              'Ricarica la pagina e riapri il gioco; se succede spesso copia la ROM in «Sul mio iPhone».');
          }
          throw err;
        }
        Atomics.wait(sleeper, 0, 0, RETRY_MS[attempt]);
      }
    }
    const dt = performance.now() - t0;
    perf.file += dt;
    perf.fileCalls++;
    perf.fileBytes += blob.size || 0;
    if (dt > LONG_CALL_MS) noteLong(`fileRead ${((blob.size || 0) / 1024).toFixed(0)}KB`, dt);
    return r;
  };
}
// Picked files on Android (and sometimes iOS) cost ~80 ms per FileReaderSync call regardless of
// size, so the core's many small reads stalled whole frames. Read the ROM in aligned 1 MB blocks
// and keep the most recent ones (LRU) so nearby reads are served from memory.
const ROM_BLOCK = 1 << 20;
const ROM_CACHE_BLOCKS = 64;
// Large ROMs are also mirrored into the origin private file system (OPFS), whose synchronous
// reads take ~1 ms: a helper worker copies the picked file in the background and the copy is kept
// for the next sessions. Needs concurrent sync handles (Chrome 121+); elsewhere a mirror is only
// used once it is complete, otherwise reads keep going to the picked file.
const MIRROR_DIR = 'gaemboy-rom-mirror';
const MIRROR_MIN_SIZE = 32 << 20;
let romMirror = null;
async function openRomMirror(file, key) {
  if (file.size < MIRROR_MIN_SIZE || !navigator.storage?.getDirectory || !self.FileSystemSyncAccessHandle) return null;
  const concurrent = 'mode' in FileSystemSyncAccessHandle.prototype;
  const total = Math.ceil(file.size / ROM_BLOCK);
  const control = new SharedArrayBuffer(16 + 4 * Math.ceil(total / 32));
  const ctl = new Int32Array(control);
  const bits = ctl.subarray(4);
  ctl[3] = total;
  const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(MIRROR_DIR, { create: true });
  try {
    const saved = await (await (await dir.getFileHandle(`${key}.map`)).getFile()).arrayBuffer();
    if (saved.byteLength === 8 + bits.byteLength && new Float64Array(saved, 0, 1)[0] === file.size) {
      bits.set(new Int32Array(saved, 8));
    }
  } catch { /* no saved progress */ }
  for (let i = 0; i < total; i++) if ((bits[i >> 5] >>> (i & 31)) & 1) ctl[1]++;
  const complete = ctl[1] === total;
  if (!complete && !concurrent) return null;
  if (!complete && !(await makeRoomForMirror(dir, key, file.size))) {
    logLine('[gaemboy] spazio insufficiente per la copia locale della ROM');
    return null;
  }
  const handle = await (await dir.getFileHandle(`${key}.bin`, { create: true }))
    .createSyncAccessHandle(concurrent ? { mode: 'readwrite-unsafe' } : undefined);
  if (handle.getSize() !== file.size) handle.truncate(file.size);
  const mirror = {
    file, handle, ctl, bits, total, writable: concurrent,
    has: (i) => (Atomics.load(bits, i >> 5) >>> (i & 31)) & 1,
    mark(i) {
      if (!(Atomics.or(bits, i >> 5, 1 << (i & 31)) & (1 << (i & 31)))) Atomics.add(ctl, 1, 1);
    },
  };
  if (complete) {
    ctl[2] = 1;
    logLine('[gaemboy] ROM letta dalla copia locale (nessuna lettura lenta dal file)');
  } else {
    logLine(`[gaemboy] avvio copia locale della ROM (${ctl[1]}/${total} MB già copiati)`);
    const copier = new Worker(new URL(`gaemboy3ds-rommirror.js?v=${ASSET_VERSION}`, self.location));
    copier.onmessage = ({ data }) => { logLine(data.line); copier.terminate(); };
    copier.onerror = (e) => { logLine(`[gaemboy] copia locale della ROM fallita: ${e.message}`); Atomics.store(ctl, 2, 2); };
    copier.postMessage({ file, dir: MIRROR_DIR, key, control, block: ROM_BLOCK });
  }
  return mirror;
}
// Keeps the mirror directory within quota by deleting the least recently used other mirrors.
// Application-level cap for disposable ROM mirrors. Save states are in IDBFS and are never touched.
const ROM_MIRROR_LIMIT = 3 * 1024 * 1024 * 1024;
const ROM_MIRROR_RESERVE = 64 * 1024 * 1024;
async function makeRoomForMirror(dir, key, size) {
  // An oversized ROM can still be played from the user-selected File without caching it.
  if (size > ROM_MIRROR_LIMIT) {
    logLine('[gaemboy] ROM oltre il limite cache: avvio senza copia locale');
    return false;
  }
  const groups = new Map();
  for await (const [name, entry] of dir.entries()) {
    if (entry.kind !== 'file' || !/\.(bin|map)$/.test(name)) continue;
    const k = name.replace(/\.(bin|map)$/, '');
    const f = await entry.getFile();
    if (!groups.has(k)) groups.set(k, { key: k, bytes: 0, used: 0 });
    const g = groups.get(k);
    g.bytes += f.size;
    g.used = Math.max(g.used, f.lastModified);
  }
  const current = groups.get(key)?.bytes || 0;
  let used = [...groups.values()].reduce((sum, g) => sum + g.bytes, 0);
  // Existing incomplete mirror files are preallocated to full size. Do not double-count them.
  const projected = Math.max(size, current) + 4096;
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  let free = Math.max(0, quota - usage);
  const neededFree = Math.max(0, projected - current) + ROM_MIRROR_RESERVE;
  const others = [...groups.values()].filter(g => g.key !== key).sort((a, b) => a.used - b.used);
  while ((used - current + projected > ROM_MIRROR_LIMIT || free < neededFree) && others.length) {
    const old = others.shift();
    for (const ext of ['bin', 'map']) {
      await dir.removeEntry(`${old.key}.${ext}`).catch(err => {
        if (err?.name !== 'NotFoundError') throw err;
      });
    }
    used -= old.bytes;
    free += old.bytes;
    logLine(`[gaemboy] cache ROM: rimossa copia meno recente (${(old.bytes / 1048576).toFixed(0)} MB); salvataggi conservati`);
  }
  return used - current + projected <= ROM_MIRROR_LIMIT && free >= neededFree;
}

function cacheWorkerfsReads(WORKERFS) {
  const ops = WORKERFS.stream_ops;
  if (ops.__gbCached) return;
  ops.__gbCached = true;
  const caches = new WeakMap();
  const block = (blob, index) => {
    let cache = caches.get(blob);
    if (!cache) caches.set(blob, (cache = new Map()));
    let data = cache.get(index);
    if (data) {
      cache.delete(index);
      perf.fileHits++;
    } else {
      const start = index * ROM_BLOCK;
      const end = Math.min(blob.size, start + ROM_BLOCK);
      const mirror = romMirror?.file === blob ? romMirror : null;
      if (mirror?.has(index)) {
        data = new Uint8Array(end - start);
        mirror.handle.read(data, { at: start });
        perf.mirrorHits++;
      } else {
        if (mirror) Atomics.store(mirror.ctl, 0, index + 1);
        data = new Uint8Array(WORKERFS.reader.readAsArrayBuffer(blob.slice(start, end)));
        if (mirror?.writable) {
          try {
            mirror.handle.write(data, { at: start });
            mirror.mark(index);
          } catch { /* the background copy will fill it */ }
        }
      }
      if (cache.size >= ROM_CACHE_BLOCKS) cache.delete(cache.keys().next().value);
    }
    cache.set(index, data);
    return data;
  };
  ops.read = (stream, buffer, offset, length, position) => {
    const blob = stream.node.contents;
    if (position >= blob.size) return 0;
    const end = Math.min(blob.size, position + length);
    let pos = position;
    while (pos < end) {
      const index = Math.floor(pos / ROM_BLOCK);
      const data = block(blob, index);
      const from = pos - index * ROM_BLOCK;
      const n = Math.min(data.length - from, end - pos);
      buffer.set(data.subarray(from, from + n), offset + (pos - position));
      pos += n;
    }
    return end - position;
  };
}
// ---------------------------------------------------------------- PocketFold 10.16: direct game reads
// The page keeps games in the browser's private file system. Reading them through a File costs a round
// trip to the browser process for every block; a read-only access handle on the same file reads
// straight from storage. The page says where the game is (data.opfs), and when the handle is not
// available the block cache on the File stays in use.
const PF_READ_BLOCK = 128 * 1024; // small reads: one block, the most recent ones are kept
const PF_READ_BLOCKS = 512;
let pfRom = null;
async function pfOpenRom(spec, file) {
  if (!Array.isArray(spec?.path) || !navigator.storage?.getDirectory || !self.FileSystemSyncAccessHandle) return;
  // Without modes a handle locks the file for the whole browser.
  if (!('mode' in FileSystemSyncAccessHandle.prototype)) return;
  let handle = null;
  try {
    let dir = await navigator.storage.getDirectory();
    for (const part of spec.path.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
    handle = await (await dir.getFileHandle(spec.path.at(-1))).createSyncAccessHandle({ mode: 'read-only' });
    const base = Number(spec.offset) || 0;
    // The same bytes at both ends as in the File, otherwise it is not this game.
    const n = Math.min(4096, file.size);
    for (const at of [0, file.size - n]) {
      const a = new Uint8Array(n), b = new Uint8Array(await file.slice(at, at + n).arrayBuffer());
      if (handle.read(a, { at: base + at }) !== n || a.some((v, i) => v !== b[i])) throw new Error('andere inhoud');
    }
    pfRom = { file, handle, base, size: file.size, cache: new Map() };
    logLine('[pocketfold] spel wordt rechtstreeks uit de opslag gelezen');
  } catch (err) {
    try { handle?.close(); } catch { /* already closed */ }
    logLine(`[pocketfold] rechtstreeks lezen niet beschikbaar: ${err?.name || ''} ${err?.message || err}`);
  }
}
function pfReadAt(out, at) {
  const t0 = performance.now();
  let done = 0;
  while (done < out.length) {
    const n = pfRom.handle.read(done ? out.subarray(done) : out, { at: pfRom.base + at + done });
    if (!(n > 0)) throw new Error('Het spelbestand kon niet worden gelezen.');
    done += n;
  }
  const dt = performance.now() - t0;
  perf.file += dt;
  perf.fileCalls++;
  perf.fileBytes += out.length;
  if (dt > LONG_CALL_MS) noteLong(`fileRead ${(out.length / 1024).toFixed(0)}KB`, dt);
}
function pfBlock(index) {
  const { cache } = pfRom;
  let data = cache.get(index);
  if (data) {
    cache.delete(index);
    perf.fileHits++;
  } else {
    const start = index * PF_READ_BLOCK, size = Math.min(PF_READ_BLOCK, pfRom.size - start);
    if (cache.size >= PF_READ_BLOCKS) {
      const oldest = cache.keys().next().value;
      data = cache.get(oldest); // its memory is used again
      cache.delete(oldest);
    }
    if (data?.length !== size) data = new Uint8Array(size);
    pfReadAt(data, start);
  }
  cache.set(index, data);
  return data;
}
function pfDirectReads(WORKERFS) {
  if (!pfRom) return;
  const ops = WORKERFS.stream_ops, through = ops.read;
  ops.read = (stream, buffer, offset, length, position) => {
    if (stream.node.contents !== pfRom.file) return through(stream, buffer, offset, length, position);
    if (position >= pfRom.size) return 0;
    const end = Math.min(pfRom.size, position + length);
    let pos = position;
    while (pos < end) {
      const index = Math.floor(pos / PF_READ_BLOCK), from = pos - index * PF_READ_BLOCK;
      // Whole blocks that are not in memory yet go straight to their destination.
      if (from === 0 && end - pos >= PF_READ_BLOCK && !pfRom.cache.has(index)) {
        let blocks = 1;
        while (end - pos >= (blocks + 1) * PF_READ_BLOCK && !pfRom.cache.has(index + blocks)) blocks++;
        const n = blocks * PF_READ_BLOCK, to = offset + (pos - position);
        pfReadAt(buffer.subarray(to, to + n), pos);
        pos += n;
        continue;
      }
      const data = pfBlock(index), n = Math.min(data.length - from, end - pos);
      buffer.set(from || n !== data.length ? data.subarray(from, from + n) : data, offset + (pos - position));
      pos += n;
    }
    return end - position;
  };
}
// The frontend schedules each frame through self.__gb3ds_mc (MessageChannel); wrap its handler
// once it exists to time whole ticks (emulation + GL submission + throttle wait).
// UX15: cap the requested emulation rate without rebuilding Azahar. This does not
// guarantee that heavy games can reach 8x; it only prevents exceeding the target.
let gb15SpeedTarget = 1;
let gb15LastFrameStart = 0;
// UX23: pause the actual emulation tick, not just user inputs or rendering.
let gb23MenuPaused = false;
let gb23TickEpoch = 0;
let gb23ScheduledTimer = null;
function gb23SetMenuPause(value) {
  const next = !!value;
  if (gb23MenuPaused === next) return;
  gb23MenuPaused = next;
  ++gb23TickEpoch;
  if (gb23ScheduledTimer !== null) {
    clearTimeout(gb23ScheduledTimer);
    gb23ScheduledTimer = null;
  }
  if (!next) {
    gb15LastFrameStart = 0; // skip any catch-up delay after a long pause
    pf.credit = 0;
    pf.lastRaf = 0;
    // The last scheduled frame was deliberately dropped during pause.
    // Schedule exactly one new frame to restart the core-owned tick chain.
    self.__gb3ds_mc?.port2?.postMessage(0);
  }
}
function gb15SetSpeed(value) {
  const n=Number(value);
  gb15SpeedTarget=Number.isFinite(n) ? Math.min(8,Math.max(.5,Math.round(n*2)/2)) : 1;
  gb15LastFrameStart=0;
  // PocketFold: a timer of the old speed must not start an extra frame.
  ++gb23TickEpoch;
  if (gb23ScheduledTimer !== null) {
    clearTimeout(gb23ScheduledTimer);
    gb23ScheduledTimer = null;
  }
  pfThrottle();
  pfSchedule();
}
// ---------------------------------------------------------------- PocketFold 10.14: display-paced frames
// The page hands over its two screen canvases (top and touchscreen). Right after the core drew a
// frame it is copied once into `store`; at the next display refresh (requestAnimationFrame in this
// worker) the stored frame is drawn into both screens. The browser shows it on the refresh after
// that, so every frame appears exactly one refresh after it was made, whatever the frame cost.
// Frames are also started on the refresh: on every refresh of a 60 Hz screen, on every second one
// at 120 Hz. The 3DS makes 59.83 frames a second, so locked to a 60 Hz display a game runs 0.3%
// fast; the audio worklet absorbs that with rate control. When the refresh rate is no multiple of
// 60 Hz, frames follow the 3DS clock instead. Each refresh adds credit for the frames that are due
// (counted from the display's frame times), so a refresh the browser skips is made up with an extra
// frame and the game keeps its speed. Fast forward keeps the timer pacing below.
//
// 10.16: while the browser builds new shader programs its graphics side does nothing else. Frames then
// go on without the display: a timer starts them when the refresh does not come (pfWatch), and the
// picture is not copied while that would wait for the programs (pfCapture). So a new effect costs a
// late picture and no game time.
const PF_FRAME_MS = 1000 / 59.83;
const PF_OFF = { frameSeq: 4, fbWidth: 8, fbHeight: 12, throttle: 20 };
const pf = {
  on: false, // screens handed over and display pacing available
  top: null, bot: null, ctxT: null, ctxB: null,
  store: null, ctxS: null, tmp: null, ctxX: null,
  filter: 'smooth', has: false, fresh: false, yielded: -1, made: 0, shown: 0, seq: -1,
  handler: null, pending: false, running: false, queued: false, rafOn: false, kick: new MessageChannel(),
  period: 1000 / 60, deltas: [], lastRaf: 0, credit: 0, tickAvg: 0,
  base: 0, i32: null, capMs: 0, drawMs: 0, capAt: 0,
  watch: null, watched: 0,
  // cost of a copy: normally, and while programs are being built (measured again now and then)
  copyAvg: 0, busyCopy: 0, busyAt: 0, held: 0, heldRow: 0, heldAll: 0,
};
// Totals the engine keeps (struct PfStats in the frontend), all doubles.
const PF_STATS = ['frames', 'total', 'cpu', 'gpu', 'hle', 'swap', 'gameFrames', 'links', 'skipped', 'waited',
  'waitMs', 'warmLeft', 'linkMs', 'clock', 'parallel', 'max', 'busy', 'useMs',
  // 10.18: the time per part (Part in common/pf_timers.h): of its own (p) and as far as the emulated
  // processor caused it (c); then what the frames with fine timers saw, and counters
  'endMs', ...Array.from({ length: 12 }, (_, i) => 'p' + i), ...Array.from({ length: 12 }, (_, i) => 'c' + i),
  'sDraw', 'sBuffers', 'sCalls', 'draws', 'cpuDraws', 'cpuVertices', 'reads', 'readBytes', 'uploads',
  'uploadBytes', 'copies', 'targets', 'bufferBytes', 'surfaces', 'configs', 'texts'];
let pfF64 = null;
function pfStat(name) {
  if (!mod?._gb3ds_pf_stats) return 0;
  const buffer = mod.wasmMemory.buffer;
  if (!pfF64 || pfF64.buffer !== buffer) pfF64 = new Float64Array(buffer);
  return pfF64[(mod._gb3ds_pf_stats() >> 3) + PF_STATS.indexOf(name)];
}
function pfStats() {
  if (!mod?._gb3ds_pf_stats) return null;
  const out = {};
  for (const k of PF_STATS) out[k] = Math.round(pfStat(k) * 100) / 100;
  return out;
}
pf.kick.port1.onmessage = () => {
  pf.queued = false;
  if (gb15SpeedTarget !== 1) gb15LastFrameStart = performance.now();
  pfRun();
};
function pfView() {
  const buffer = mod.wasmMemory.buffer;
  if (!pf.i32 || pf.i32.buffer !== buffer) pf.i32 = new Int32Array(buffer);
  return pf.i32;
}
const pfRead = (key) => Atomics.load(pfView(), (pf.base + PF_OFF[key]) >> 2);
function pfSetup(screens, size) {
  [pf.top, pf.bot] = screens;
  pf.ctxT = pf.top.getContext('2d', { alpha: false });
  pf.ctxB = pf.bot.getContext('2d', { alpha: false });
  pf.store = new OffscreenCanvas(1, 1);
  pf.ctxS = pf.store.getContext('2d', { alpha: false });
  pf.tmp = new OffscreenCanvas(1, 1);
  pf.ctxX = pf.tmp.getContext('2d', { alpha: false });
  if (size) pfResize(size);
  // The frontend asks for its next frame through self.__gb3ds_mc.port2.postMessage (a MessageChannel
  // it creates on first use). A stand-in put there before the core starts notes the request at once,
  // without a message round trip, and the scheduler decides when the frame runs.
  self.__gb3ds_mc = { pf: true, port1: {}, port2: { postMessage: () => pfRequest() } };
}
function pfRequest() {
  if (gb23MenuPaused) return; // dropped while paused; resuming asks again
  pf.pending = true;
  if (!pf.running) pfSchedule();
}
// Pixel sizes of the two screens and the picture filter, sent by the page after every layout change.
function pfResize(d) {
  if (!pf.top) return;
  pf.filter = d.filter === 'sharp' ? 'sharp' : 'smooth';
  const fit = (v) => Math.max(1, Math.min(8192, Math.round(Number(v)) || 1));
  for (const [c, w, h] of [[pf.top, d.tw, d.th], [pf.bot, d.bw, d.bh]]) {
    if (c.width !== fit(w)) c.width = fit(w);
    if (c.height !== fit(h)) c.height = fit(h);
  }
  if (pf.has) pfPresent(); // redraw the last frame at once at the new size
}
function pfGpuName() {
  try {
    const gl = mod.canvas.getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch { return ''; }
}
// 10.16: the known shader programs of this game are built before its first frame, when nothing has to
// keep running yet. After PF_PREPARE_MS the game starts anyway and the rest follows during play.
const PF_PREPARE_MS = 15000;
async function pfPrepare() {
  if (!mod._gb3ds_pf_prepare) return;
  const t0 = performance.now();
  let total = 0, left = 0, told = 0;
  try {
    while ((left = mod._gb3ds_pf_prepare()) > 0) {
      total = Math.max(total, left);
      const now = performance.now();
      if (now - t0 > PF_PREPARE_MS || pf.skip) break;
      if (now - told > 150) {
        told = now;
        post('prepare', { done: total - left, total });
      }
      await new Promise((r) => setTimeout(r, 4));
    }
  } catch (err) {
    logLine(`[pocketfold] shaders klaarzetten: ${err}`);
  }
  if (total) logLine(`[pocketfold] ${total - left} van ${total} shaders klaargezet in ${Math.round(performance.now() - t0)} ms`);
  post('prepare', { done: total - left, total, ready: true, ms: Math.round(performance.now() - t0) });
}
function pfStart() {
  pf.base = mod._gb3ds_state();
  pf.on = typeof self.requestAnimationFrame === 'function';
  pf.handler = () => mod._gb3ds_tick();
  pfThrottle();
  pfSchedule();
}
// The core's own limiter (sleeping until the next 59.83 Hz deadline) is only used when nothing else
// paces the frames: normal speed without display pacing.
function pfThrottle() {
  if (!mod || !pf.base) return;
  Atomics.store(pfView(), (pf.base + PF_OFF.throttle) >> 2, (pf.on || gb15SpeedTarget !== 1) ? 0 : 1);
}
// The refresh period is the mean of the single-refresh intervals of the last few seconds: a busy
// worker only makes intervals longer (skipped refreshes), and the mean evens out jitter in the time
// stamps. Too short an estimate is harmless, as refreshes are counted in units of it; too long would
// run the game fast.
function pfNotePeriod(t) {
  const d = t - pf.lastRaf;
  pf.lastRaf = t;
  if (!(d > 3 && d < 60)) return;
  pf.deltas.push(d);
  if (pf.deltas.length > 240) pf.deltas.shift();
  const m = Math.min(...pf.deltas) * 1.5;
  let sum = 0, k = 0;
  for (const x of pf.deltas) if (x < m) { sum += x; k++; }
  pf.period = sum / k;
}
function pfInterval() {
  const p = pf.period, n = Math.max(1, Math.round(PF_FRAME_MS / p));
  const locked = Math.abs(PF_FRAME_MS / (n * p) - 1) < 0.02;
  return { p, n, locked, iv: locked ? n * p : PF_FRAME_MS };
}
function pfLoop() {
  if (!pf.on || pf.rafOn || gb23MenuPaused) return;
  pf.rafOn = true;
  requestAnimationFrame(pfFrame);
  if (pf.watch === null && gb15SpeedTarget === 1) pf.watch = setTimeout(pfWatch, PF_LATE_MS);
}
// The refresh is late: start the frames that are due by the clock. What is started here is taken off
// the credit the next refresh brings, so the speed stays exact.
const PF_LATE_MS = 26;
const PF_FF_PICTURE_MS = 45;
function pfWatch() {
  pf.watch = null;
  if (!pf.on || !pf.rafOn || gb23MenuPaused || gb15SpeedTarget !== 1 || !pf.lastRaf) return;
  const late = performance.now() - pf.lastRaf;
  if (late < PF_LATE_MS - 2) {
    pf.watch = setTimeout(pfWatch, PF_LATE_MS - late);
    return;
  }
  if (late < 1000 && pf.pending && !pf.running && !pf.queued && pf.credit + late / PF_FRAME_MS >= 1.4) {
    pf.credit -= 1;
    pf.watched++;
    pfKick();
  }
  pf.watch = setTimeout(pfWatch, 4);
}
function pfFrame(t) {
  pf.rafOn = false;
  if (!pf.on) return;
  const dt = pf.lastRaf ? t - pf.lastRaf : 0;
  pfNotePeriod(t);
  if (pf.fresh) pfPresent();
  if (gb23MenuPaused) { pf.lastRaf = 0; return; } // resuming restarts the loop
  pfLoop();
  if (pf.yielded >= 0) pfYieldEnd();
  if (gb15SpeedTarget !== 1) { pf.credit = 0; return; }
  const { p, n, locked } = pfInterval();
  // The first refresh after a start or a pause counts as one.
  const span = dt > 0 && dt < 1000 ? dt : p;
  pf.credit = Math.min(3, pf.credit + (locked ? Math.max(1, Math.round(span / p)) / n : span / PF_FRAME_MS));
  pfDue();
}
// Starts a frame when one is owed and the core is waiting for it. The frame runs in a task of its
// own: the screens drawn in the refresh callback are handed over when that callback ends, not after
// the emulation.
function pfDue() {
  if (!pf.pending || pf.running || pf.queued || gb23MenuPaused || gb15SpeedTarget !== 1) return;
  const { p, locked } = pfInterval();
  if (pf.credit < (locked ? 0.999 : 1 - p / (2 * PF_FRAME_MS))) return;
  pf.credit -= 1;
  pfKick();
}
function pfKick() {
  if (pf.queued) return;
  pf.queued = true;
  pf.kick.port2.postMessage(0);
}
// Called when the core asks for its next frame, and after a change of speed or pause.
function pfSchedule() {
  if (!pf.pending || gb23MenuPaused || pf.running || !pf.handler) return;
  if (pf.on && gb15SpeedTarget === 1) { pfLoop(); pfDue(); return; } // paced by the refresh
  // Fast forward (or no display pacing): one frame per 1/(59.83 x speed) s, as before.
  const epoch = gb23TickEpoch;
  const wait = (gb15SpeedTarget !== 1 && gb15LastFrameStart)
    ? Math.max(0, gb15LastFrameStart + 1000 / (59.83 * gb15SpeedTarget) - performance.now()) : 0;
  if (pf.on && pf.fresh && pf.lastRaf && performance.now() - pf.lastRaf > PF_FF_PICTURE_MS) {
    // The work does not fit in the chosen speed. Frame after frame would then keep the refresh
    // callback from running at all and the picture would freeze: let it go first, about 20 times a
    // second. Speed comes before pictures here.
    pf.yielded = epoch;
    gb23ScheduledTimer = setTimeout(pfYieldEnd, 20);
  } else if (wait > 1) {
    gb23ScheduledTimer = setTimeout(() => {
      gb23ScheduledTimer = null;
      if (!gb23MenuPaused && epoch === gb23TickEpoch) pfKick();
    }, Math.ceil(wait));
  } else pfKick();
  pfLoop(); // keeps presenting during fast forward
}
// The refresh came, or stayed away for 20 ms. After a pause or a change of speed (new epoch) the
// waiting timer is already gone and the frame is scheduled again elsewhere.
function pfYieldEnd() {
  const epoch = pf.yielded;
  pf.yielded = -1;
  if (epoch !== gb23TickEpoch) return;
  clearTimeout(gb23ScheduledTimer);
  gb23ScheduledTimer = null;
  if (!gb23MenuPaused) pfKick();
}
function pfRun() {
  if (!pf.pending || gb23MenuPaused || pf.running || !pf.handler) return;
  pf.pending = false;
  pf.running = true;
  const t0 = performance.now();
  try {
    pf.handler();
  } finally {
    pf.running = false;
  }
  const dt = performance.now() - t0;
  perf.ticks++;
  perf.tickMs += dt;
  if (dt > perf.tickMax) perf.tickMax = dt;
  pf.tickAvg = pf.tickAvg ? pf.tickAvg * 0.9 + dt * 0.1 : dt;
  if (pf.top) {
    const seq = pfRead('frameSeq');
    if (seq !== pf.seq) {
      pf.seq = seq;
      pfCapture();
      if (!pf.on) pfPresent(); // without display pacing: straight to the screens
    }
  }
  if (performance.now() - lastPerfFlush >= 1000) {
    if (perf.ticks && mod._gb3ds_pf_extra) mod._gb3ds_pf_extra(Math.min(6, (pf.capMs + pf.drawMs) / perf.ticks));
    flushPerf();
  }
  if (pf.pending) pfSchedule(); // the core asked for its next frame during this one
}
// Copies the frame the core just drew (same task, so the WebGL buffer is still intact). During fast
// forward only about one frame per refresh is copied: the others would never be shown.
function pfCapture() {
  const src = mod.canvas, w = pfRead('fbWidth'), h = pfRead('fbHeight');
  if (!src || w <= 0 || h <= 0 || w > 8192 || h > 8192) return;
  const now = performance.now();
  if (gb15SpeedTarget !== 1 && pf.on && (pf.fresh || now - pf.capAt < pf.period * 0.75)) return;
  pf.capAt = now;
  // The core draws at the size it reports; a different canvas size cut the frame off, so the canvas
  // follows and the next frame fits.
  const busy = pfStat('busy') === 1;
  if (busy && pf.busyCopy > 8 && pf.busyCopy > pf.copyAvg * 2 && pf.heldRow < 30 && now - pf.busyAt < 20000) {
    pf.heldRow++;
    pf.held++;
    return;
  }
  pf.heldRow = 0;
  if (src.width !== w || src.height !== h) {
    src.width = w;
    src.height = h;
    return;
  }
  if (pf.store.width !== w || pf.store.height !== h) {
    pf.store.width = w;
    pf.store.height = h;
  }
  pf.ctxS.drawImage(src, 0, 0);
  const cost = performance.now() - now;
  if (busy) {
    pf.busyCopy = cost;
    pf.busyAt = now;
  } else pf.copyAvg = pf.copyAvg ? pf.copyAvg * 0.95 + cost * 0.05 : cost;
  pf.capMs += cost;
  pf.has = true;
  pf.fresh = true;
  pf.made++;
}
// The core lays out the top screen (400 x 240 per step) above the centred touchscreen (320 x 240).
function pfPresent() {
  pf.fresh = false;
  if (!pf.has) return;
  const s = pf.store, w = s.width, h = s.height, t0 = performance.now();
  pfBlit(pf.ctxT, pf.top, s, 0, 0, w, h / 2);
  pfBlit(pf.ctxB, pf.bot, s, w * 0.1, h / 2, w * 0.8, h / 2);
  pf.drawMs += performance.now() - t0;
  pf.shown = pf.made;
}
function pfBlit(ctx, dst, src, sx, sy, sw, sh) {
  const W = dst.width, H = dst.height;
  if (W < 2 || H < 2) return;
  const k = Math.floor(Math.min(W / sw, H / sh));
  if (pf.filter === 'sharp' && k >= 2) {
    // Sharp: enlarge by a whole number with hard pixels first, then a smooth final step. Every
    // pixel keeps the same size, without the shimmer of plain nearest-neighbour scaling.
    const tw = Math.round(sw * k), th = Math.round(sh * k);
    if (pf.tmp.width < tw || pf.tmp.height < th) {
      pf.tmp.width = Math.max(pf.tmp.width, tw);
      pf.tmp.height = Math.max(pf.tmp.height, th);
    }
    pf.ctxX.imageSmoothingEnabled = false;
    pf.ctxX.drawImage(src, sx, sy, sw, sh, 0, 0, tw, th);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(pf.tmp, 0, 0, tw, th, 0, 0, W, H);
    return;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, W, H);
}
// Without handed-over screens (an older page) the frontend's own MessageChannel stays in use; its
// handler is taken over so fast forward and pausing still go through the scheduler above.
function instrumentTicks() {
  const mc = self.__gb3ds_mc;
  if (!mc || mc.pf || mc.__gbWrapped) return;
  const handler = mc.port1.onmessage;
  if (!handler) return;
  mc.__gbWrapped = true;
  pf.handler = () => handler.call(mc.port1, { data: 0 });
  if (!pf.base && mod) pf.base = mod._gb3ds_state();
  pfThrottle();
  mc.port1.onmessage = () => pfRequest();
}

instrumentGL();
instrumentFileReads();
let lastPerfFlush = performance.now();
let pfSpan = 0;
function flushPerf() {
  pfSpan = performance.now() - lastPerfFlush;
  lastPerfFlush = performance.now();
  const gl = {};
  for (const [k, v] of Object.entries(perf.gl)) gl[k] = Math.round(v * 10) / 10;
  post('perf', {
    ticks: perf.ticks,
    tickMs: Math.round(perf.tickMs),
    tickMax: Math.round(perf.tickMax),
    gl,
    compiles: perf.glCount,
    fileMs: Math.round(perf.file),
    fileKB: Math.round(perf.fileBytes / 1024),
    fileCalls: perf.fileCalls,
    fileHits: perf.fileHits,
    mirrorHits: perf.mirrorHits,
    romCopy: romMirror ? Math.floor((100 * Atomics.load(romMirror.ctl, 1)) / romMirror.total) : null,
    long: perf.long,
    pace: pf.top ? { hz: Math.round(1000 / pf.period), on: pf.on, locked: pfInterval().locked, tick: Math.round(pf.tickAvg * 10) / 10, copyMs: Math.round(pf.capMs), drawMs: Math.round(pf.drawMs), shown: pf.shown, held: pf.heldAll += pf.held } : null,
    pf: pfStats(),
    span: Math.round(pfSpan),
    direct: !!pfRom,
  });
  resetPerf();
  pf.capMs = pf.drawMs = pf.held = 0;
}
// Safari can starve worker timers while the frame loop saturates the MessageChannel, so the
// tick wrapper also flushes; the interval covers idle periods and installs the tick wrapper.
setInterval(() => {
  instrumentTicks();
  if (performance.now() - lastPerfFlush >= 1000) flushPerf();
}, 1000);

function syncSaves(reason) {
  const run = async () => {
    try {
      if (!mod || storageError) throw new Error(storageError || 'Emulatore non disponibile.');
      await new Promise((resolve, reject) => {
        mod.FS.syncfs(false, (err) => err ? reject(err) : resolve());
      });
      post('saved', { ok: true, reason });
    } catch (err) {
      post('saved', { ok: false, reason, error: String(err) });
      throw err;
    }
  };
  syncQueue = syncQueue.then(run, run);
  return syncQueue;
}

function ensurePath(FS, dir) {
  let cur = '';
  for (const part of dir.split('/').filter(Boolean)) {
    cur += `/${part}`;
    if (!FS.analyzePath(cur).exists) FS.mkdir(cur);
    if (!FS.isDir(FS.stat(cur).mode)) throw new Error(`Non è una cartella: ${cur}`);
  }
}

async function fingerprint(file) {
  const sampleSize = Math.min(file.size, 128 * 1024);
  const positions = file.size <= sampleSize
    ? [0]
    : Array.from({ length: 9 }, (_, i) => Math.floor((file.size - sampleSize) * i / 8));
  const samples = await Promise.all(positions.map((start) => file.slice(start, start + sampleSize).arrayBuffer()));
  const bytes = new Uint8Array(8 + samples.reduce((size, sample) => size + sample.byteLength, 0));
  new DataView(bytes.buffer).setBigUint64(0, BigInt(file.size), true);
  let offset = 8;
  for (const sample of samples) {
    bytes.set(new Uint8Array(sample), offset);
    offset += sample.byteLength;
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------- PocketFold 10.15: shaders per game
// The engine remembers the shader programs it has built and builds them again, newest first, right
// after the next start, so they are ready before the game needs them. PocketFold gives every game a
// file of its own (the engine reads its path from PF_SHADER_CACHE), so a start only prepares the
// shaders of the game being played. The first time, the shared file of earlier versions becomes the
// file of the game that is started.
const PF_SHADER_DIR = `${SAVES}/pf-shaders`;
const PF_SHADER_SHARED = `${SAVES}/web-shader-cache-v1.bin`;
const pfShaderPath = () => `${PF_SHADER_DIR}/${gameKey}.bin`;

function pfShaderEnv(m) {
  // An engine without PF_SHADER_CACHE support keeps using the shared file, so nothing is moved then.
  if (!m.ENV || !/^[0-9a-f]{16,}$/.test(gameKey)) return false;
  m.ENV.PF_SHADER_CACHE = pfShaderPath();
  return true;
}

function pfShaderSetup(FS) {
  try {
    try {
      FS.stat(PF_SHADER_DIR);
      return;
    } catch {
      ensurePath(FS, PF_SHADER_DIR);
    }
    let shared;
    try {
      shared = FS.readFile(PF_SHADER_SHARED);
    } catch {
      return;
    }
    FS.writeFile(pfShaderPath(), shared);
    FS.unlink(PF_SHADER_SHARED);
    logLine(`[pocketfold] gedeelde shadercache (${shared.length} bytes) overgenomen voor dit spel`);
  } catch (err) {
    logLine(`[pocketfold] shadercache: ${err}`);
  }
}

// The engine reports its warm-up in its log; the page shows the count once the shaders are ready.
let pfShaderInfo = null;
function pfLog(line) {
  const text = String(line);
  let m = /Warming up (\d+) previously seen web shader programs \((\w+)/.exec(text);
  if (m) {
    pfShaderInfo = { count: Number(m[1]), done: m[2] !== 'batched', failed: 0 };
    post('shaders', pfShaderInfo);
  }
  m = /Web shader warm-up finished: (\d+) queued, (\d+) failed/.exec(text);
  if (m && pfShaderInfo) {
    pfShaderInfo = { ...pfShaderInfo, done: true, failed: Number(m[2]) };
    post('shaders', pfShaderInfo);
  }
  logLine(line);
}

function callWithStrings(strings, callback) {
  const pointers = [];
  try {
    for (const text of strings) {
      const bytes = new TextEncoder().encode(text);
      const pointer = mod._malloc(bytes.length + 1);
      if (!pointer) throw new Error('Memoria insufficiente.');
      pointers.push(pointer);
      const heap = new Uint8Array(mod.wasmMemory.buffer);
      heap.set(bytes, pointer);
      heap[pointer + bytes.length] = 0;
    }
    return callback(...pointers);
  } finally {
    for (const pointer of pointers) mod._free(pointer);
  }
}

const stateDir = () => `${SAVES}/web-states/${gameKey}`;
const cheatPath = () => `${SAVES}/web-cheats/${gameKey}.json`;
function slotPath(slot) {
  if (!Number.isInteger(slot) || slot < 1 || slot > SLOT_COUNT) throw new Error('Slot non valido.');
  return `${stateDir()}/slot-${slot}.gb3dsstate`;
}

const previewPath = (slot) => `${stateDir()}/slot-${slot}.preview.webp`;
function listSlots() {
  return Array.from({ length: SLOT_COUNT }, (_, index) => {
    const slot = index + 1;
    const path = slotPath(slot);
    if (!mod.FS.analyzePath(path).exists) return { slot, exists: false };
    const stat = mod.FS.stat(path);
    return { slot, exists: true, size: stat.size, modified: stat.mtime.getTime(), hasPreview: mod.FS.analyzePath(previewPath(slot)).exists };
  });
}

function listCheats() {
  const count = mod._gb3ds_cheat_count();
  if (count < 0) throw new Error('Gioco non in esecuzione.');
  return Array.from({ length: count }, (_, index) => ({
    name: mod.UTF8ToString(mod._gb3ds_cheat_name(index)),
    code: mod.UTF8ToString(mod._gb3ds_cheat_code(index)),
    enabled: !!mod._gb3ds_cheat_enabled(index),
  }));
}

function addCheat(cheat, validateOnly = false) {
  if (!cheat || typeof cheat.name !== 'string' || typeof cheat.code !== 'string' ||
      typeof cheat.enabled !== 'boolean' || cheat.name.length > 128 ||
      cheat.code.length > 65536 || !cheat.name.trim()) {
    throw new Error('Nome o codice cheat non valido.');
  }
  const ok = callWithStrings([cheat.name, cheat.code], (name, code) =>
    mod._gb3ds_cheat_add(name, code, validateOnly ? -1 : Number(cheat.enabled)));
  if (!ok) throw new Error(`Codice Gateway non valido: ${cheat.name}.`);
}

function restoreCheats() {
  const path = cheatPath();
  if (!mod.FS.analyzePath(path).exists) return;
  const data = JSON.parse(mod.FS.readFile(path, { encoding: 'utf8' }));
  if (data.version !== 1 || data.gameKey !== gameKey || !Array.isArray(data.cheats) ||
      data.cheats.length > 256) throw new Error('Il file dei cheat non è valido.');
  for (const cheat of data.cheats) addCheat(cheat, true);
  mod._gb3ds_cheat_clear();
  for (const cheat of data.cheats) addCheat(cheat);
}

async function persistCheats() {
  const path = cheatPath();
  try {
    ensurePath(mod.FS, path.slice(0, path.lastIndexOf('/')));
    const temporary = `${path}.tmp`;
    mod.FS.writeFile(temporary, JSON.stringify({ version: 1, gameKey, cheats: listCheats() }, null, 2));
    mod.FS.rename(temporary, path);
    await syncSaves('cheat');
  } catch (err) {
    throw new Error(`Cheat applicati, ma non salvati nel browser: ${err}`);
  }
}

function collectBackupEntries() {
  const entries = [];
  let bytes = 0;
  const excluded = new Set([
    'web-shader-cache-v1.bin', 'web-shader-cache-v1.bin.tmp',
    'Azahar/shaders', 'Azahar/cache', 'Azahar/log', 'pf-shaders',
  ]);
  function visit(relative) {
    if (excluded.has(relative)) return;
    const absolute = relative ? `${SAVES}/${relative}` : SAVES;
    const stat = mod.FS.lstat(absolute);
    if (mod.FS.isLink(stat.mode)) throw new Error(`Link simbolico non esportabile: ${relative}`);
    if (mod.FS.isDir(stat.mode)) {
      for (const name of mod.FS.readdir(absolute)) {
        if (name !== '.' && name !== '..') visit(relative ? `${relative}/${name}` : name);
      }
    } else if (mod.FS.isFile(stat.mode)) {
      if (relative.endsWith('.tmp')) return;
      bytes += stat.size;
      if (bytes > MAX_BACKUP_BYTES) throw new Error('Backup oltre il limite di 512 MB.');
      if (entries.length >= 65535) throw new Error('Troppi file nel backup.');
      entries.push({ name: relative, data: mod.FS.readFile(absolute), modified: stat.mtime });
    } else {
      throw new Error(`Tipo di file non esportabile: ${relative}`);
    }
  }
  visit('');
  return entries;
}

async function command(action, data) {
  if (!mod) throw new Error('Emulatore non ancora pronto.');
  if (storageError) throw new Error(`Salvataggi non disponibili: ${storageError}`);
  switch (action) {
    case 'sync-saves':
      await syncSaves('cambio gioco');
      return {};
    case 'slots':
      return { slots: listSlots() };
    case 'save-state': {
      const path = slotPath(data.slot);
      ensurePath(mod.FS, stateDir());
      const temporary = `${path}.tmp`;
      const ok = callWithStrings([temporary], (name) => mod._gb3ds_save_state_file(name));
      if (!ok) {
        if (mod.FS.analyzePath(temporary).exists) mod.FS.unlink(temporary);
        throw new Error('Il core non è riuscito a creare lo stato. Controlla il log.');
      }
      mod.FS.rename(temporary, path);
      // Screenshots are optional; state persistence always takes priority.
      const imagePath = previewPath(data.slot);
      if (mod.FS.analyzePath(imagePath).exists) mod.FS.unlink(imagePath);
      if (data.preview && data.preview.byteLength > 0 && data.preview.byteLength <= 2 * 1024 * 1024) {
        try {
          const bytes = data.preview instanceof Uint8Array ? data.preview : new Uint8Array(data.preview);
          mod.FS.writeFile(imagePath, bytes);
        } catch (err) { logLine(`[gaemboy] anteprima non salvata: ${err.message || err}`); }
      }
      try {
        await syncSaves('save state');
      } catch (err) {
        throw new Error(`Stato creato, ma non salvato nel browser: ${err}`);
      }
      return { slots: listSlots() };
    }
    case 'capture-preview': {
      // GPU path: OffscreenCanvas is owned by this worker. May fail in certain
      // browsers/WebGL contexts, so the page also has a CPU fallback.
      try {
        const surface = pf.has ? pf.store : mod.canvas;
        if (!surface || typeof surface.convertToBlob !== 'function') return { preview: null };
        const blob = await surface.convertToBlob({ type: 'image/webp', quality: 0.78 });
        return { preview: blob && blob.size < 2 * 1024 * 1024 ? blob : null };
      } catch (err) {
        logLine(`[gaemboy] snapshot GPU non disponibile: ${err.message || err}`);
        return { preview: null };
      }
    }
    case 'slot-preview': {
      const path = previewPath(data.slot);
      if (!mod.FS.analyzePath(path).exists) return { preview: null };
      return { preview: mod.FS.readFile(path) };
    }
    case 'load-state': {
      const path = slotPath(data.slot);
      if (!mod.FS.analyzePath(path).exists) throw new Error('Slot vuoto.');
      const ok = callWithStrings([path], (name) => mod._gb3ds_load_state_file(name));
      if (!ok) throw new Error('Stato incompatibile o danneggiato. Controlla il log.');
      return { slots: listSlots() };
    }
    case 'delete-state': {
      const path = slotPath(data.slot);
      if (!mod.FS.analyzePath(path).exists) throw new Error('Slot vuoto.');
      mod.FS.unlink(path);
      const imagePath = previewPath(data.slot);
      if (mod.FS.analyzePath(imagePath).exists) mod.FS.unlink(imagePath);
      try {
        await syncSaves('eliminazione stato');
      } catch (err) {
        throw new Error(`Stato eliminato nella sessione, ma non nel browser: ${err}`);
      }
      return { slots: listSlots() };
    }
    case 'cheats':
      return { cheats: listCheats() };
    case 'validate-cheat':
      // Dry-run native Gateway parser. Does not modify or persist the cheat list.
      addCheat({ name: String(data.name || '').trim(), code: String(data.code || ''), enabled: false }, true);
      return { valid: true };
    case 'add-cheat':
      if (mod._gb3ds_cheat_count() >= 256) throw new Error('Limite di 256 cheat raggiunto.');
      addCheat({ name: data.name.trim(), code: data.code, enabled: !!data.enabled });
      await persistCheats();
      return { cheats: listCheats() };
    case 'toggle-cheat':
      if (!mod._gb3ds_cheat_set_enabled(data.index, Number(!!data.enabled))) {
        throw new Error('Cheat non trovato.');
      }
      await persistCheats();
      return { cheats: listCheats() };
    case 'delete-cheat':
      if (!mod._gb3ds_cheat_remove(data.index)) throw new Error('Cheat non trovato.');
      await persistCheats();
      return { cheats: listCheats() };
    case 'export-saves': {
      await syncSaves('backup');
      const entries = collectBackupEntries();
      return { archive: createSaveArchive(entries), files: entries.length };
    }
    default:
      throw new Error(`Operazione sconosciuta: ${action}`);
  }
}


// iOS Safari sometimes cannot reserve the 1 GB shared WebAssembly memory right away (memory
// pressure from other tabs or a just-closed session); the allocation fails before any module
// side effect, so wait and retry before reporting a clear error.
const MEMORY_RETRY_MS = [300, 700, 1500, 3000];
async function createWithMemoryRetry(options) {
  for (let attempt = 0; ; attempt++) {
    try {
      const m = await createGaemboy3DS(options);
      if (attempt) logLine(`[gaemboy] memoria allocata al tentativo ${attempt + 1}`);
      return m;
    } catch (err) {
      const isMemory = err instanceof RangeError || /\bMemory\b|out of memory/i.test(String(err?.stack || err));
      if (!isMemory) throw err;
      if (attempt >= MEMORY_RETRY_MS.length) {
        throw new Error('Safari non ha concesso la memoria necessaria (1 GB). Chiudi le altre schede, ' +
          'chiudi e riapri Safari, poi riprova.');
      }
      logLine(`[gaemboy] allocazione memoria fallita, nuovo tentativo tra ${MEMORY_RETRY_MS[attempt]} ms`);
      await new Promise((r) => setTimeout(r, MEMORY_RETRY_MS[attempt]));
    }
  }
}

self.onmessage = async ({ data }) => {
  if (data.type === 'menu-pause') { gb23SetMenuPause(data.paused); instrumentTicks(); return; }
  if (data.type === 'screen-size') { pfResize(data); return; }
  if (data.type === 'prepare-skip') { pf.skip = true; return; }
  if (data.type === 'set-speed') { gb15SetSpeed(data.value); instrumentTicks(); return; }
  if (data.type === 'sync') {
    syncSaves('richiesta').catch((err) => logLine(`[gaemboy] sincronizzazione fallita: ${err}`));
    return;
  }
  if (data.type === 'microphone-buffer') {
    self.__gb3dsMic = data.buffer ? {
      control: new Int32Array(data.buffer, 0, 3),
      samples: new Int16Array(data.buffer, 12),
    } : null;
    if (self.__gb3dsMic && mod) {
      Atomics.store(self.__gb3dsMic.control, 2, mod._gb3ds_microphone_active());
    }
    return;
  }
  if (data.type === 'command') {
    const run = async () => {
      try {
        const result = await command(data.action, data);
        post('response', { id: data.id, ok: true, result });
      } catch (err) {
        post('response', { id: data.id, ok: false, error: String(err.message || err) });
      }
    };
    commandQueue = commandQueue.then(run, run);
    return;
  }
  if (data.type !== 'boot' || mod) return;
  const file = data.file;
  const romName = file.name.replace(/[^\w.\- ]/g, '_');
  try {
    gameKey = await fingerprint(file);
    try {
      romMirror = data.managedCache ? null : await openRomMirror(file, gameKey);
    } catch (err) {
      logLine(`[gaemboy] copia locale della ROM non disponibile: ${err?.name || ''} ${err?.message || err}`);
    }
    await pfOpenRom(data.opfs, file);
    let coreCanvas = data.canvas || undefined;
    if (Array.isArray(data.screens) && data.screens.length === 2) {
      // PocketFold: the core draws into a canvas of its own, sized for the chosen internal resolution
      // (400 x 480 per step); the worker copies its two screens into the page's canvases.
      const factor = Number(/citra_resolution_factor=(\d+)/.exec((data.extraArgs || []).join(' '))?.[1]) || 1;
      coreCanvas = new OffscreenCanvas(400 * Math.min(4, Math.max(1, factor)), 480 * Math.min(4, Math.max(1, factor)));
      pfSetup(data.screens, data.size);
    }
    mod = await createWithMemoryRetry({
      canvas: coreCanvas,
      locateFile: (path, prefix) =>
        path.endsWith('.wasm') ? `${prefix}${path}?v=${ASSET_VERSION}` : `${prefix}${path}`,
      arguments: [`/rom/${romName}`, ...(data.extraArgs || [])],
      print: pfLog,
      printErr: pfLog,
      preRun: [(m) => {
        const { FS } = m;
        // PocketFold: newer Emscripten builds expose the file systems on the module instead.
        if (!FS.filesystems) FS.filesystems = { WORKERFS: m.WORKERFS, IDBFS: m.IDBFS };
        FS.mkdir('/rom');
        FS.mount(FS.filesystems.WORKERFS, { blobs: [{ name: romName, data: file }] }, '/rom');
        cacheWorkerfsReads(FS.filesystems.WORKERFS);
        pfDirectReads(FS.filesystems.WORKERFS);
        ensurePath(FS, SAVES);
        FS.mount(FS.filesystems.IDBFS, {}, SAVES);
        const pfOwnShaders = pfShaderEnv(m);
        m.addRunDependency('gb3ds-idbfs');
        FS.syncfs(true, (err) => {
          if (err) {
            storageError = String(err);
            logLine(`[gaemboy] IDBFS non disponibile: ${err}`);
          }
          if (data.dspPlaceholder !== false) {
            try {
              FS.stat(DSP_PLACEHOLDER);
            } catch {
              ensurePath(FS, DSP_PLACEHOLDER.slice(0, DSP_PLACEHOLDER.lastIndexOf('/')));
              FS.writeFile(DSP_PLACEHOLDER, new Uint8Array(0x400));
            }
          }
          if (pfOwnShaders) pfShaderSetup(FS);
          m.removeRunDependency('gb3ds-idbfs');
        });
      }],
    });
    post('ready', {
      memory: mod.wasmMemory,
      state: mod._gb3ds_state(),
      stateSize: mod._gb3ds_state_size(),
      cameraBuffer: mod._gb3ds_camera_buffer(),
      storageError,
      romName,
      romSize: file.size,
      gameKey,
      gpu: pfGpuName(),
    });
    if (pf.top) {
      await pfPrepare();
      pfStart();
    }
    if (!storageError && Atomics.load(new Int32Array(mod.wasmMemory.buffer), mod._gb3ds_state() >> 2) === 2) {
      try {
        restoreCheats();
      } catch (err) {
        post('warning', { message: `Impossibile ripristinare i cheat: ${err.message || err}` });
      }
    }
    setInterval(() => {
      syncSaves('periodico').catch((err) => logLine(`[gaemboy] sincronizzazione fallita: ${err}`));
    }, SYNC_MS);
  } catch (err) {
    post('error', { message: err?.message ? `${err.name}: ${err.message}\n${err.stack || ''}`.trim() : String(err) });
  }
};
