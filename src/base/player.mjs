const $ = (id) => document.getElementById(id);
const kind =
  ["vita", "psp", "lab"].find((x) => location.search === "?" + x) || "lab";
const vita = kind === "vita";
const base = new URL("./", location.href);
const load = (file) => import(new URL(file, base));
const mib = (n) => (n / 1048576).toFixed(1) + " MiB";
const say = (t, error = false) => {
  $("status").textContent = t;
  $("status").classList.toggle("error", error);
};
const message = (t) => ($("message").textContent = t);
document.title = "PocketFold 10.4 · " + (vita ? "PS Vita" : kind.toUpperCase());
let leaving = false, vitaKey = "", folderButton, directFiles;
let active = false,
  session,
  cache,
  gpu,
  opfs,
  savePSP,
  stopTimer;
const fault = (e) => {
  clearTimeout(stopTimer);
  console.warn(e);
  const t = e?.message || String(e);
  if (active && vita) {vitaReport?.log(t); vitaReport?.set("Melding","Fout in de speler");}
  if (active) message(t);
  else say(t, true);
};
addEventListener("unhandledrejection", (e) => fault(e.reason));
function lock() {
  leaving = true;
  document.documentElement.hidden = true;
  location.replace("../index.php");
}
async function check() {
  try {
    if (
      !(
        await (
          await fetch("../api.php?route=admin/status", { cache: "no-store" })
        ).json()
      ).loggedIn
    )
      lock();
    else document.documentElement.hidden = false;
  } catch {
    // Geen verbinding: een spel dat al in beeld is loopt door. Alleen een verborgen pagina gaat op slot.
    if (document.documentElement.hidden) lock();
  }
}
addEventListener("storage", (e) => {
  if (e.key === "foldgba-lock") lock();
});
addEventListener("pagehide", () => {
  document.documentElement.hidden = true;
  leaving = true;
  session?.dispose();
});
addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) check();
  else savePSP?.().catch(fault);
});
setInterval(check, 60000);
document
  .querySelector('nav a[href="?' + kind + '"]')
  .setAttribute("aria-current", "page");
$("home").hidden = kind === "lab";
$("menu").hidden = vita;
$("sync").hidden = $("pad").hidden = true;
$("kicker").textContent = vita
  ? "Vita3K Web   /   Experimenteel"
  : "PPSSPP   /   WebAssembly";
$("title").textContent = vita ? "PS Vita" : "PSP";
$("lead").textContent = vita
  ? "Open je Vita-spel of importeer je firmwaremappen. Alles blijft in deze browser."
  : "Kies PSP/GAME of de map met je ISO- en CSO-bestanden op dit apparaat.";
$("tips").textContent = vita
  ? "Kies een ongecodeerde spelmap, VPK of ZIP met eboot.bin en sce_sys/param.sfo. Voor systeemsoftware kies je een map of ZIP met os0 en vs0 samen. Voor lettertypen kies je sa0. Bij PKG lees je alleen de pakketgegevens. Installatie van PKG, PUP en beveiligde pakketten wordt niet ondersteund. Fold gebruikt parallelle verwerking met een kleine leescache en één grafische opdrachtgroep tegelijk. Zuinig gebruikt één worker, een kleinere leescache en minder grafische opdrachten tegelijk. Raak het beeld aan voor voortouch. Het touchpad onderaan bedient standaard de achterkant."
  : "Map openen toont de spellen op je telefoon. Kies de bovenliggende map van je spellen of één spelmap met EBOOT.PBP. Bijbehorende bestanden blijven bij het spel. Gebruik een eigen ISO, CSO, PBP, ELF of PRX. Bij Zuinig leest PSP lokale blokken met een cache van 16 MiB. Dit kan haperen bij veel leesacties. De overige profielen laden het hele spel in het geheugen. De rechterstick bedient de richtingsknoppen. Kies bij voorkeur een klein bestand. Bewaar eerst in het spel en tik dan op Saves bewaren.";
$("file").accept = vita ? ".vpk,.zip,.pkg,.pup,.iso,.cso,.7z,.rar,application/zip,application/octet-stream" : ".iso,.cso,.pbp,.elf,.prx";
for (const [id, name] of vita
  ? [
      ["mt", "WebGPU · parallel"],
      ["single", "WebGPU · één worker"],
      ["light", "Zuinig · 1×"],
      ["fold", "Fold · parallel 1×"],
    ]
  : [
      ["mobile", "Mobiel · 1×"],
      ["skip", "Licht · frameskip"],
      ["stream", "Zuinig · blokken"],
      ["sharp", "Scherp · 2×"],
    ])
  $("mode").add(new Option(name, id));
let frameCount = 0,
  from = performance.now(),
  last = 0,
  intervals = [],
  screenMetric;
function tick() {
  const n = performance.now();
  if (last) intervals.push(n - last);
  last = n;
  frameCount++;
}
function renderStats() {
  const now = performance.now(),
    elapsed = now - from;
  if (elapsed < 900) return;
  const fps = (1000 * frameCount) / elapsed;
  const ms = intervals.length
    ? intervals.reduce((x, y) => x + y, 0) / intervals.length
    : 0;
  const heap = performance.memory?.usedJSHeapSize;
  if (active)
    $("stats").textContent =
      (vita ? "Vita " : "Loop ") +
      fps.toFixed(1) +
      " fps · " +
      (ms ? ms.toFixed(1) : "–") +
      " ms" +
      (heap ? " · JS " + Math.round(heap / 1048576) + " MiB" : "");
  else if (screenMetric)
    screenMetric.textContent =
      fps.toFixed(0) + " Hz · " + ms.toFixed(1) + " ms";
  from = now;
  frameCount = 0;
  intervals = [];
}
setInterval(renderStats, 1000);
function screenTick() {
  if (!active) {
    tick();
    requestAnimationFrame(screenTick);
  }
}
screenTick();
function metric(name, value) {
  const card = document.createElement("div"),
    strong = document.createElement("strong");
  strong.textContent = value;
  card.append(name, strong);
  $("metrics").append(card);
  return strong;
}
const available = (x) => (x ? "Beschikbaar" : "Ontbreekt");
const wasm = typeof WebAssembly !== "undefined";
const memory64 =
  wasm &&
  WebAssembly.validate(
    Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0, 5, 3, 1, 4, 0),
  );
const simd =
  wasm &&
  WebAssembly.validate(
    Uint8Array.of(
      0,
      97,
      115,
      109,
      1,
      0,
      0,
      0,
      1,
      5,
      1,
      96,
      0,
      1,
      123,
      3,
      2,
      1,
      0,
      10,
      10,
      1,
      8,
      0,
      65,
      0,
      253,
      15,
      253,
      98,
      11,
    ),
  );
const gl = document.createElement("canvas").getContext("webgl2");
let isolated = false;
function bounded(promise, ms = 5000) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, no) => {timer = setTimeout(() => no(Error("Time-out")), ms);}),
  ]).catch(() => null).finally(() => clearTimeout(timer));
}
async function sharedTest() {
  if (!globalThis.crossOriginIsolated || !globalThis.SharedArrayBuffer || !wasm || !window.Worker) return false;
  let url, worker;
  try {
    const memory = new WebAssembly.Memory({initial:1, maximum:1, shared:true});
    const code = "onmessage=e=>{Atomics.add(new Int32Array(e.data.buffer),0,1);postMessage(true)}";
    url = URL.createObjectURL(new Blob([code], {type:"text/javascript"}));
    worker = new Worker(url);
    const ok = await bounded(new Promise(resolve => {
      worker.onmessage = () => resolve(true);
      worker.onerror = e => {e.preventDefault(); resolve(false)};
      worker.postMessage(memory);
    }), 3500);
    return !!ok && Atomics.load(new Int32Array(memory.buffer),0) === 1;
  } catch { return false; }
  finally { worker?.terminate(); if (url) URL.revokeObjectURL(url); }
}
const busy = (b) => {
  for (const id of ["menu", "open", "test", "mode"]) $(id).disabled = b;
  if (folderButton) folderButton.disabled = b;
  $("items").inert = b;
};
async function probe() {
  busy(true);
  $("metrics").replaceChildren();
  let storage;
  [gpu, opfs, storage, isolated] = await Promise.all([
    bounded((async () => await navigator.gpu?.requestAdapter({powerPreference:"high-performance"})
      || await navigator.gpu?.requestAdapter())()),
    bounded((async () => navigator.storage.getDirectory())()),
    bounded((async () => navigator.storage.estimate())()),
    sharedTest()
  ]);
  metric(
    "WebGPU",
    gpu
      ? gpu.info?.isFallbackAdapter
        ? "Software"
        : "Beschikbaar"
      : "Geen adapter",
  );
  metric("WebGL 2", available(gl));
  metric("Memory64", available(memory64));
  metric("Wasm SIMD", available(simd));
  metric("Gedeeld geheugen", available(isolated));
  metric("Lokale opslag", opfs ? "OPFS" : "Geen OPFS");
  metric(
    "Vrij binnen sitequotum",
    storage?.quota
      ? ((storage.quota - storage.usage) / 1073741824).toFixed(1) + " GiB"
      : "Onbekend",
  );
  screenMetric = metric("Browserbeeld", "Meten…");
  metric("Pagina-isolatie", globalThis.crossOriginIsolated ? "Actief" : "Ontbreekt");
  metric("PocketFold", "10.4");
  if (kind !== "lab") {
    const issue =
      !wasm || !window.Worker
        ? "Deze browser mist WebAssembly of Workers."
        : vita
          ? !memory64
            ? "Vita vereist Memory64."
            : !gpu
              ? "Er is geen WebGPU-adapter beschikbaar."
              : !opfs
                ? "OPFS-opslag is niet beschikbaar."
                : !window.OffscreenCanvas
                  ? "OffscreenCanvas ontbreekt."
                  : ""
          : !isolated
            ? !window.isSecureContext ? "Open PocketFold via HTTPS."
            : !globalThis.crossOriginIsolated ? "Pagina-isolatie ontbreekt. Open PSP rechtstreeks in een nieuw tabblad en controleer de COOP- en COEP-headers."
            : "De geheugentest tussen twee processen is mislukt. Sluit andere spellen en test opnieuw."
            : !gl
              ? "WebGL 2 ontbreekt."
              : "";
    if (vita) $("items").inert = !!issue;
    if (vita) {
      $("mode").options[0].disabled = !isolated;
      $("mode").querySelector('[value="fold"]').disabled = !isolated;
    }
    if (vita && !isolated && ["mt","fold"].includes($("mode").value)) {
      $("mode").value = "single";

    }
    say(
      issue || (vita ? (folderButton ? "Kies Map openen voor één of meer uitgepakte spellen op je apparaat. Je kunt ook een VPK of ZIP openen." : "Open een VPK of ZIP met je spelmap.") : "ISO · CSO · PBP · ELF · PRX"),
      !!issue,
    );
    busy(!!issue);
    $("test").disabled = false;
    if (vita && !issue) {
      busy(true);
      try {
        cache = await load("vita/content_cache.js");
        await listVita();
        busy(false);
      } finally { $("test").disabled = false; }
    }
  } else busy(false);
}
$("test").onclick = () => probe().catch(fault);
$("open").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (vita) await installVita(file);
    else if (!/\.(iso|cso|pbp|elf|prx)$/i.test(file.name) || !file.size)
      throw Error("Kies een geldig PSP-bestand.");
    else if (file.size > 2 ** 31 - 1)
      throw Error("Dit bestand is te groot voor deze geheugenmodus.");
    else await startPSP(file);
  } catch (e) {
    fault(e);
  }
};
$("menu").onclick = () => startPSP().catch(fault);
function action(label, fn) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = async () => {
    try {
      await fn();
    } catch (e) {
      fault(e);
    }
  };
  return b;
}
// Alternate program entry for multi-executable collections. Only file references
// in the dedicated worker's temporary file list change. The source stays intact.
// Fixed labels only. The report never copies personal file paths or file bytes.
async function describeVitaFolder(files) {
  const tree = files.map(file => ({file,path:file.webkitRelativePath.toLowerCase()}));
  const boot = tree.filter(f => /\/eboot\.bin$/.test(f.path) && !/\/(os0|vs0|sa0|patch)\//.test(f.path));
  let root = boot.length===1 ? boot[0].path.slice(0,-9) : null;
  if (!root) {
    const sfo=tree.find(f=>f.path.endsWith("/sce_sys/param.sfo"));
    if (!sfo) return ["Geen unieke spelmap gevonden. Kies de map met eboot.bin en sce_sys/param.sfo."];
    root=sfo.path.slice(0,-"sce_sys/param.sfo".length);
  }
  const game = tree.filter(f=>f.path.startsWith(root));
  const index = new Map(game.map(f => [f.path.slice(root.length),f.file]));
  const lines = ["PocketFold 10.4 · Vita-mapcontrole",
    game.length+" bestanden · "+(game.reduce((n,f)=>n+f.file.size,0)/1048576).toFixed(1)+" MiB"];
  const markers = game.some(f=>/^sce_pfs\/|^sce_sys\/package\/work\.bin$/.test(f.path.slice(root.length)));
  if (markers) lines.push("Pakket met beveiligingsbestanden · niet ondersteund in PocketFold");
  else lines.push("Geen PFS-markering aangetroffen. Uitvoerbaarheid is niet getest.");
  const parts = index.has("gow1.self") || index.has("gow2.self");
  const items = [["eboot.bin","SELF"],["sce_sys/param.sfo","SFO"]];
  if (parts) {
    items.push(["gow1.self","SELF"],["gow2.self","SELF"],["System.psarc","PSAR"]);
    for (const n of [1,2]) {
      const match = [...index.keys()].find(path => path.startsWith("exec/gow"+n+"_psp2_") && path.endsWith(".psarc"));
      items.push([match || "exec/gow"+n+"_psp2_*.psarc","PSAR","Spelarchief "+n]);
    }
    items.push(["sce_module/libc.suprx","SELF"],["sce_module/libfios2.suprx","SELF"]);
  }
  for (const [name,kind,label] of items) {
    const file = index.get(name.toLowerCase());
    const prefix = (label || name)+" · ";
    if (!file || !file.size) {lines.push(prefix+(file ? "leeg":"ontbreekt")); continue;}
    try {
      const sig = Array.from(new Uint8Array(await file.slice(0,4).arrayBuffer())).join(",");
      const format = ({"83,67,69,0":"SELF","127,69,76,70":"ELF","80,83,65,82":"PSAR","0,80,83,70":"SFO"})[sig];
      const recognized = format===kind || (kind==="SELF" && format==="ELF");
      lines.push(prefix+(recognized ? format+"-header herkend" : "header niet herkend")+" · "+Math.ceil(file.size/1024)+" KiB");
    } catch {lines.push(prefix+"niet leesbaar");}
  }
  lines.push("Een herkende header bevestigt alleen het bestandstype.");
  if (markers) lines.push("De speler stopt vóór het laden van de engine. Laat de originele map intact.");
  return lines;
}

function showInspection(lines) {
  const msg=lines.join("\n");
  reportView.textContent=msg;
  reportView.parentElement.hidden=false;
  reportView.parentElement.open=true;
  try {sessionStorage.setItem(reportKey,msg);} catch {}
}
let altBoot = null, vitaReport, pfPower;
let rear = true;
if (vita) {
  try {rear = localStorage.getItem("pf.vita.rear") !== "0";} catch {}
  const label = document.createElement("label");
  const box = document.createElement("input");
  box.type = "checkbox"; box.checked = rear;
  const apply = () => {
    rear = box.checked;
    $("pad").textContent = rear ? "Achtertouch" : "Voortouch";
    try {localStorage.setItem("pf.vita.rear",rear ? "1" : "0");} catch {}
  };
  box.onchange = apply;
  apply();
  label.append(box, " Achtertouch via touchpad");
  label.style.cssText="font-size:14px;cursor:pointer;display:flex;gap:6px;align-items:center;margin:10px 0";
  $("status").before(label);
}
const reportKey = "pocketfold.vita.launch104";
const officialCodes = new Set(["PCSA00126","PCSF00438"]);
const reportLabels = {
  "-1":"Startconfiguratie of workerfout",
  "-2":"Initialisatie van geheugen of audio mislukt",
  "-3":"Kernel niet gestart",
  "-4":"Startbestand kon niet worden geladen",
  "-5":"Geen ingangspunt in het startbestand",
  "-6":"Hoofdthread kon niet worden aangemaakt",
  "-7":"Hoofdthread kon niet starten",
  "-8":"Programma afgebroken of systeemfunctie ontbreekt",
  "-9":"Fout in grafische verwerking, runtime of gastthread",
  "-10":"Module kon niet starten of tijdslimiet bereikt",
  "-11":"Gastthreads niet beschikbaar",
  "-12":"Vooraf compileren mislukt",
};
function makeReportBox() {
  const box = document.createElement("details");
  box.id = "pf-report";
  const summary = document.createElement("summary");
  summary.textContent = "Vita-startlog";
  const lines = document.createElement("pre");
  lines.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;color:#dbd5f7;font-size:13px;user-select:text";
  const copy = action("Kopieer startlog",async () => {
    try { await navigator.clipboard.writeText(lines.textContent); copy.textContent = "Gekopieerd"; }
    catch { copy.textContent = "Selecteer de tekst hierboven"; }
  });
  const clear = action("Wissen", () => {
    try {sessionStorage.removeItem(reportKey);} catch {}
    lines.textContent = "";
    box.hidden = true;
  });
  const bar = document.createElement("div");
  bar.className = "actions";
  bar.append(copy,clear);
  box.append(summary,lines,bar);
  let prev;
  try {prev=sessionStorage.getItem(reportKey);} catch {}
  lines.textContent = prev || "";
  box.hidden = !prev;
  $("help").before(box);
  return lines;
}
const reportView = vita ? makeReportBox() : null;
function startReport(game, mode, choice, firmware) {
  const start = performance.now(), values = new Map(), missing = new Set();
  const elapsed = () => ((performance.now()-start)/1000).toFixed(1)+" s";
  const write = () => {
    const lines = ["PocketFold 10.4 · PS Vita",...Array.from(values, ([k,v])=>k+" · "+v)];
    if (missing.size) lines.push("Ontbrekende systeemfuncties", ...missing);
    const msg = lines.join("\n");
    reportView.textContent = msg;
    reportView.parentElement.hidden = false;
    try {sessionStorage.setItem(reportKey,msg);} catch {}
  };
  const set = (k,v) => {if (values.get(k)!==v) {values.set(k,v);write();}};
  values.set("Titelcode", officialCodes.has(game.title) ? game.title : "andere titel");
  values.set("Bron", game.direct ? "map" : "bibliotheek");
  values.set("Programma", choice);
  values.set("Profiel", mode);
  values.set("Gedeeld geheugen", isolated ? "ja" : "nee");
  values.set("WebGPU", gpu ? "adapter gevonden" : "geen adapter");
  values.set("Firmware", firmware);
  values.set("Eerste frame","nog niet ontvangen");
  set("Fase","Speler voorbereiden");
  const log = line => {
    if (typeof line !== "string") return;
    const trace = /\[pf-failure\] tid=(\d+) nid=([0-9a-f]{8}) phase=(-?\d+)/i.exec(line);
    if(trace && values.size<45) set("Laatste aanroep thread "+trace[1],trace[2]+" · fase "+trace[3]);
    const call = /(?:guest import error \(|recent import #\d+ tid=\d+ )([A-Za-z0-9_]{2,90})/.exec(line);
    if(call)set("Laatste gastaanroep",call[1]);
    if (/GXM scene failed|GXM WebGPU initialization failed/i.test(line))set("Grafische stap",/scene failed/i.test(line)?"Scène verwerken":"GXM initialiseren");
    if (/stage-files failed|not in persistent storage|NotReadableError|staged size mismatch/i.test(line)) set("Invoer","Laden uit lokale opslag mislukt");
    if (/sceGxmDisplayQueueFinish/i.test(line) && /missing/i.test(line)) set("Beeldwachtrij","Probeer het profiel Fold als gedeeld geheugen beschikbaar is.");
    if (/missing function .*sceAvPlayer/i.test(line)) set("Video","Een videosysteemfunctie ontbreekt.");
    const m = /missing function ([a-z0-9_]{1,90}) \(NID=([0-9a-f]{8})\)/i.exec(line);
    if (m && missing.size < 18) {
      const item = m[1]+" · "+m[2];
      if (!missing.has(item)) {missing.add(item);write();}
    }
    if (/(?:sceAppMgrLoadExec|NID=(?:DC2F23E0|E6774ABC))/i.test(line) && /missing/i.test(line))
      set("Programmawissel","LoadExec ontbreekt. Probeer deel I of II rechtstreeks.");
    if (/load_module app0:.*\.(?:bin|self) ->/.test(line)) set("Startbestand","geladen");
    if (/load_module app0:.*\.(?:bin|self) failed/.test(line)) set("Startbestand","laden mislukt");
    if (/^\[gxm-device\] lost|graphics device lost|graphics queue stalled/i.test(line)) set("GPU","apparaat verloren of wachtrij vastgelopen");
    if (/watchdog: no presented frames|No new frames for/i.test(line)) set("Beeld","langer dan 15 s geen nieuw frame");
    if (/missing.*shader|shader.*(fail|invalid|unsupported)|pipeline.*(fail|invalid)/i.test(line)) set("Shader","shader- of pipelinefout gemeld");
    if (/memory access out of bounds|out of memory|allocation failed/i.test(line)) set("Geheugen","geheugenfout gemeld");
    if (/^worker error:/.test(line)) set("Worker","opstartfout");
    if (/^ready \(/.test(line)) set("Fase","Runtime geladen");
    if (/jit\[progress\]/.test(line) && !values.has("CPU")) set("CPU","JIT actief");
    const miss = /load_module (os0:kd\/(?:bootimage|sysmodule)\.skprx|app0:sce_module\/(?:libc|libfios2)\.suprx|vs0:sys\/external\/lib(?:SceFt2|pvf|http|ssl)\.suprx) failed/.exec(line);
    if (miss) set(miss[1],"niet geladen");
  };
  return {set,log,elapsed};
}
function firmwareNote(files) {
  const entries = new Set((files||[]).filter(f => f.size>0).map(f=>f.path));
  const names = ["os0/kd/bootimage.skprx","os0/kd/sysmodule.skprx","os0/kd/registry.db0"];
  const absent = names.filter(p=>!entries.has(p));
  if (![...entries].some(p=>p.startsWith("vs0/sys/external/"))) absent.push("vs0/sys/external");
  return absent.length ? "niet gevonden · "+absent.join(", ") : "basisbestanden aangetroffen";
}
function addParts(row,game,files) {
  const prefix = "ux0/app/"+game.app+"/";
  const appFiles = files.filter(f=>f.path.startsWith(prefix));
  const entries = appFiles.filter(f => /\/gow[12]\.self$/i.test(f.path));
  if (!entries.length && !officialCodes.has(game.title)) return;
  const panel = document.createElement("div");
  panel.className = "part-launch";
  panel.style.cssText = "flex:1 0 100%;min-width:0;padding:14px 0;display:flex;flex-wrap:wrap;gap:10px;align-items:center";
  const tip = document.createElement("span");
  tip.style.cssText = "flex:1 0 100%;color:#c6b8ee;font-size:14px";
  tip.textContent = "Start een deel rechtstreeks · experimenteel";
  panel.append(tip);
  for (const n of [1,2]) {
    const fileName = "GOW"+n+".self";
    const matches = entries.filter(f=>f.path.toLowerCase().endsWith("/"+fileName.toLowerCase()));
    const part = matches.length===1 && matches[0].size>0 ? matches[0] : null;
    const name = n===1 ? "God of War I" : "God of War II";
    if (!part) {
      const label = document.createElement("span");
      label.textContent = fileName+(matches.length>1 ? " meermaals gevonden" : " ontbreekt of is leeg");
      label.style.cssText = "font-size:13px;color:#c4c0d0";
      panel.append(label);
      continue;
    }
    const button = action(name, async () => {
      if (active || $("items").inert) return;
      busy(true);
      try {
        const file = part.file || await cache.cacheGetFile(cache.cacheKeyFor(game.title,game.app),part.path);
        if (!file || file.size!==part.size) throw Error(fileName+" is niet meer beschikbaar. Open de map opnieuw.");
        const sig = new Uint8Array(await file.slice(0,4).arrayBuffer());
        if (![[83,67,69,0],[127,69,76,70]].some(h=>h.every((v,i)=>sig[i]===v)))
          throw Error(fileName+" heeft geen herkenbare SELF- of ELF-header.");
        await startVita(game,{name:part.path.slice(prefix.length)});
      } finally { if (!active) busy(false); }
    });
    button.className = "primary";
    button.dataset.part = String(n);
    panel.append(button);
  }
  row.append(panel);
}

async function listVita() {
  $("items").replaceChildren();
  const firmware = await cache.cacheReadManifest(cache.FIRMWARE_KEY);
  if (firmware?.files?.length) {
    const p = document.createElement("p");
    p.textContent =
      "Firmwaremappen · " +
      [...new Set(firmware.files.map((f) => f.path.split("/")[0]))].join(", ");
    $("items").append(p);
  }
  if (!firmware?.files?.some(f => f.path.startsWith("os0/"))) {
    const p = document.createElement("p");
    p.textContent = "Systeemsoftware ontbreekt. Sommige spellen hebben os0 en vs0 nodig.";
    $("items").append(p);
  }
  for (const game of await cache.listCachedTitles()) {
    const row = document.createElement("div"),
      name = document.createElement("b");
    row.className = "item";
    let title;
    const sfo = await cache.cacheGetFile(cache.cacheKeyFor(game.title,game.app), "ux0/app/"+game.app+"/sce_sys/param.sfo");
    if (sfo && sfo.size < 1048576) {
      try { title = cache.readSfo(new Uint8Array(await sfo.arrayBuffer()))?.TITLE; } catch {}
    }
    name.textContent = (title ? title + " · " : "") + game.title + " · " + mib(game.bytes);
    row.append(
      name,
      action("Spelen", () => startVita(game)),
      action("Verwijder", async () => {
        if (!confirm(game.title + " verwijderen? Je saves blijven bewaard."))
          return;
        await cache.cacheClear(cache.cacheKeyFor(game.title, game.app));
        await cache.aotCacheClear(game.title);
        await listVita();
      }),
    );
    const manifest = await cache.cacheReadManifest(cache.cacheKeyFor(game.title,game.app));
    addParts(row,game,manifest?.files || []);
    $("items").append(row);
  }
}
// Group selected File objects without reading the full contents. Keep only
// the nearest matching game directory, including its own subdirectories.
function localGroups(files, boot) {
  const roots=new Map(), loose=[];
  const path=f=>f.webkitRelativePath;
  for (const f of files) {
    if (boot.test(path(f))) roots.set(path(f).slice(0,path(f).lastIndexOf("/")),[]);
  }
  for (const f of files) {
    let dir=path(f);
    while(dir.includes("/")) {
      dir=dir.slice(0,dir.lastIndexOf("/"));
      if(roots.has(dir))break;
    }
    (roots.get(dir)||loose).push(f);
  }
  return {roots,loose};
}
function phoneList(games,skipped,consoleName) {
  const host=$("items");
  const section=document.createElement("section");
  section.id="phoneGames";
  const head=document.createElement("div");
  head.style.cssText="display:flex;align-items:center;justify-content:space-between;margin:16px 0;gap:12px;flex-wrap:wrap";
  const title=document.createElement("strong");
  title.textContent="Op dit apparaat · "+games.length;
  head.append(title,action("Map sluiten",()=>{section.remove();say("Kies een andere map.");}));
  section.append(head);
  for(const game of games.sort((a,b)=>a.name.localeCompare(b.name,"nl",{numeric:true}))) {
    const row=document.createElement("div"),name=document.createElement("b"),sub=document.createElement("small");
    row.className="item"; name.textContent=game.name;
    sub.style.cssText="display:block;color:#b9b6cd;font-weight:400;margin-top:5px;text-transform:none;letter-spacing:normal;font-size:13px";
    sub.textContent=game.detail;
    name.append(sub); row.append(name);
    if(game.run) {
      const play=action(game.label||"Direct spelen",game.run);
      play.className="primary";
      row.append(play);
    }
    if(game.parts)game.parts(row);
    section.append(row);
  }
  host.querySelector("#phoneGames")?.remove();
  host.prepend(section);
  say(consoleName+" · Je leest rechtstreeks uit de gekozen map. Kies de map na afsluiten opnieuw."+(skipped?" Overgeslagen · "+skipped:""));
}
function listPspFolder(files) {
  const {roots,loose}=localGroups(files,/\/eboot\.pbp$/i);
  const games=[];
  let skipped=0;
  for (const [dir,group] of roots) {
    const boots=group.filter(f=>/^eboot\.pbp$/i.test(f.name));
    if(boots.length!==1||!boots[0].size||boots[0].size>0x7fffffff){skipped++;continue;}
    const main=boots[0],name=dir.split("/").pop();
    const assets=group.filter(f=>f!==main && !/^(?:Thumbs\.db|\.DS_Store|\._.*)$/i.test(f.name))
      .map(file=>({file,rel:cleanPath(file.webkitRelativePath.slice(dir.length+1))}));
    games.push({name,detail:"PSP/GAME · EBOOT.PBP · "+mib(group.reduce((sum,f)=>sum+f.size,0)),
      run:()=>startPSP(main,{name:cleanPath(name),assets})});
  }
  for(const f of loose) {
    if(!/\.(?:iso|cso|pbp|elf|prx)$/i.test(f.name))continue;
    if(!f.size || f.size>0x7fffffff){skipped++;continue;}
    games.push({name:f.name.replace(/\.[^.]+$/,""),detail:f.name.split(".").pop().toUpperCase()+" · "+mib(f.size),run:()=>startPSP(f)});
  }
  $("items").replaceChildren();
  if(!games.length)return say("Geen leesbaar PSP-spel gevonden. Kies PSP/GAME met EBOOT.PBP of een map met ISO, CSO of PBP.",true);
  phoneList(games,skipped,"PSP");
}
async function listVitaFolder(files) {
  const {roots,loose}=localGroups(files,/\/eboot\.bin$/i);
  const archives=loose.filter(f=>/\.(vpk|zip|pkg)$/i.test(f.name));
  if(!roots.size && files.some(f=>/(?:^|\/)(?:os0|vs0|sa0)\//i.test(f.webkitRelativePath)))return installVita(files);
  if(roots.size<=1&&!archives.length)return installVita(files);
  busy(true);
  try {
    await listVita();
    let skipped=0; const games=[];
    for (const [dir,group] of roots) {
      try {
        const pkg=await scanFolder(group);
        const names=new Set(pkg.files.map(f=>f.path));
        if(pkg.firmware||names.size!==pkg.files.length||!pkg.files.some(f=>f.path==="ux0/app/"+pkg.app+"/eboot.bin"&&f.size))throw Error("Geen geldig startbestand.");
        const game={title:pkg.title,app:pkg.app,direct:pkg.files};
        games.push({name:pkg.label,detail:pkg.title+" · "+mib(group.reduce((n,f)=>n+f.size,0)),
          run:()=>startVita(game),parts:row=>addParts(row,game,pkg.files)});
      } catch(e) {skipped++;games.push({name:dir.split("/").pop(),detail:e.message});}
    }
    for (const f of archives) {
      const pkg=/\.pkg$/i.test(f.name);
      games.push({name:f.name,detail:mib(f.size),label:pkg?"Gegevens":"Lokaal bewaren",run:()=>installVita(f)});
    }
    phoneList(games,skipped,"PS Vita");
  } finally {busy(false);}
}

if (vita || kind==="psp") {
  const dir = document.createElement("input");
  dir.type = "file";
  dir.id = "folder";
  dir.hidden = dir.multiple = true;
  if ("webkitdirectory" in dir) {
    dir.webkitdirectory = true;
    dir.onchange = async () => {
      const files = Array.from(dir.files);
      dir.value = "";
      if (files.length) try {
        if(vita)await listVitaFolder(files); else listPspFolder(files);
      } catch (e) {
        fault(e);
        if(!vita)return;
        const lines=await describeVitaFolder(files);
        showInspection([...lines,"Import gestopt. Controleer de melding boven de bibliotheek."]);
      }
    };
    folderButton = action("Map openen", () => dir.click());
    folderButton.id = "openFolder";
    $("open").after(folderButton, dir);
  }
  if(vita)$("file").accept += ",.bin";
}
function cleanPath(path) {
  if (!path || path.includes("\\") || path.includes(":") || path.includes("\0")
      || path.split("/").some(part => !part || part === "." || part === ".."))
    throw Error("Ongeldig pad in het spelpakket.");
  return path;
}
async function scanFolder(files) {
  const tree = files.map(file => ({file, path:cleanPath(file.webkitRelativePath), size:file.size}))
    .filter(f => !/(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|\._[^/]+)(\/|$)/i.test(f.path));
  const index = new Map(tree.map(f => [f.path.toLowerCase(), f]));
  const boot = tree.filter(f => /\/eboot\.bin$/i.test(f.path) && !/\/(os0|vs0|sa0|patch)\//i.test(f.path));
  const games = boot.map(f => f.path.slice(0,-9))
    .filter(root => index.has(root.toLowerCase()+"sce_sys/param.sfo"));
  if (!games.length) {
    if (boot.length) throw Error("eboot.bin gevonden. Controleer of sce_sys/param.sfo in dezelfde spelmap staat.");
    const system = [];
    for (const f of tree) {
      const match = /(?:^|\/)((?:os0|vs0|sa0)\/.+)$/.exec(f.path);
      if (match) system.push({...f, path:match[1]});
    }
    if (!system.length) throw Error("Kies de hele spelmap met eboot.bin en sce_sys/param.sfo.");
    if (system.some(f => f.path.startsWith("os0/")) !== system.some(f => f.path.startsWith("vs0/")))
      throw Error("Kies de bovenliggende map met os0 en vs0 samen.");
    return {firmware:true, title:cache.FIRMWARE_TITLE, app:cache.FIRMWARE_TITLE, files:system};
  }
  if (games.length > 1) throw Error("Meerdere spellen gevonden. Kies de map van één spel.");
  const root = games[0];
  if (tree.some(f => f.path.startsWith(root) && /\/(sce_pfs\/|sce_sys\/package\/work\.bin$)/i.test(f.path)))
    throw Error("Dit pakket bevat beveiligingsbestanden. PocketFold ondersteunt alleen ongecodeerde Vita-pakketten.");
  const sfo = index.get(root.toLowerCase()+"sce_sys/param.sfo").file;
  if (sfo.size > 1048576) throw Error("Ongeldige grootte van param.sfo.");
  const info = cache.readSfo(new Uint8Array(await sfo.arrayBuffer()));
  const title = info?.TITLE_ID;
  if (typeof title !== "string" || !/^[a-z0-9_-]{3,24}$/i.test(title) || title === cache.FIRMWARE_TITLE)
    throw Error("Geen geldige Vita-titelcode in sce_sys/param.sfo.");
  const prefix = "ux0/app/"+title+"/";
  const content = tree.filter(f => f.path.startsWith(root)).map(f => {
    const rel = f.path.slice(root.length).replace(/^eboot\.bin$/i,"eboot.bin")
      .replace(/^sce_sys\//i,"sce_sys/").replace(/^sce_sys\/param\.sfo$/i,"sce_sys/param.sfo");
    return {...f, path:prefix+rel};
  });
  return {title, app:title, files:content, label:info.TITLE || title};
}
async function inspectArchive(source) {
  if (/\.(iso|cso)$/i.test(source.name)) throw Error("Open PSP-spellen onder PSP. Vita gebruikt een spelmap, VPK of ZIP.");
  if (/\.bin$/i.test(source.name)) throw Error("Kies Map openen en selecteer de hele map waar eboot.bin in staat.");
  if (/\.pup$/i.test(source.name)) throw Error("Gebruik voor firmware een map of ZIP met os0 en vs0.");

  if (!/\.(vpk|zip)$/i.test(source.name)) throw Error("Kies een VPK, ZIP of een uitgepakte spelmap.");
  try { return await cache.packageContents(source); }
  catch(e) {
    if (/zip64/i.test(e.message)) throw Error("Pak deze ZIP64 uit en kies Map openen.");
    if (/no game found|sce_sys|title id/.test(e.message)) throw Error("Spel niet herkend. Kies de map met eboot.bin en sce_sys/param.sfo.");
    throw e;
  }
}
async function importContent(source, saveCopy = false) {
  say("Spelbestanden controleren…");
  const folder = Array.isArray(source);
  if (!folder && /\.pkg$/i.test(source.name)) {
    const header = new DataView(await source.slice(0,192).arrayBuffer());
    if(header.byteLength<192 || header.getUint32(0)!==0x7f504b47)
      throw Error("Dit bestand heeft geen geldige PlayStation PKG-header.");
    const size = header.getBigUint64(24), offset = header.getBigUint64(32), length = header.getBigUint64(40);
    const id = new TextDecoder().decode(new Uint8Array(header.buffer,48,48)).split("\0")[0];
    const title = /^[A-Z0-9]{6}-([A-Z0-9]{9})_/.exec(id)?.[1];
    const result = size!==BigInt(source.size) || offset+length>size || offset<192n ?
        "De bestandsgrootte of inhoudsgrens wijkt af." : "De bestandsgrootte klopt met de header.";
    return say("PKG · "+(title || "onbekende titelcode")+" · "+mib(source.size)+" · "+header.getUint32(20)+" bestanden. "+result+" Alleen pakketgegevens. Installeren en spelen vanuit PKG is niet beschikbaar.");
  }
  const pkg = folder ? await scanFolder(source) : await inspectArchive(source);
  if (!pkg.firmware && (!/^[a-z0-9_-]{3,24}$/i.test(pkg.title) || pkg.title === cache.FIRMWARE_TITLE))
    throw Error("Ongeldige titelcode.");
  const names = new Set();
  let bytes = 0;
  for (const f of pkg.files) {
    cleanPath(f.path);
    if (/(^|\/)(sce_pfs\/|sce_sys\/package\/work\.bin$)/i.test(f.path))
      throw Error("Dit pakket bevat beveiligingsbestanden. PocketFold ondersteunt alleen ongecodeerde Vita-pakketten.");
    if (names.has(f.path)) throw Error("Dubbel bestand in pakket. Kies één spelmap.");
    names.add(f.path);
    bytes += f.size;
  }
  if (!pkg.firmware) {
    const prefix = "ux0/app/"+pkg.app+"/";
    for (const name of ["eboot.bin","sce_sys/param.sfo"])
      if (!pkg.files.some(f => f.path===prefix+name && f.size>0))
        throw Error(name+" ontbreekt of is leeg. Controleer de spelmap.");
  }
  if (folder && !pkg.firmware && !saveCopy) {
    reportView.parentElement.open=false;
    const row = document.createElement("div"), name = document.createElement("b");
    row.className = "item";
    name.textContent = pkg.label+" · "+mib(bytes);
    row.append(name, action("Direct spelen", () => startVita({title:pkg.title, app:pkg.app, direct:pkg.files})),
      action("Mapcontrole",async () => { showInspection(await describeVitaFolder(source)); reportView.parentElement.scrollIntoView({block:"nearest"}); }),
      action("Lokaal bewaren", async () => {
        await installVita(source,true);
      }), action("Sluiten", () => { row.remove(); say("Kies een ander spel."); }));
    addParts(row,{title:pkg.title, app:pkg.app, direct:pkg.files},pkg.files);
    $("items").prepend(row);
    say("Map herkend · "+pkg.files.length+" bestanden. Direct spelen leest uit de map. Kies na afsluiten de map opnieuw.");
    return;
  }
  const key = cache.cacheKeyFor(pkg.title, pkg.app);
  const old = await cache.cacheReadManifest(key, {throwOnError:true});
  if (old && !pkg.firmware) {
    await listVita();
    say(pkg.title+" staat al in je bibliotheek. Kies Spelen of verwijder eerst de oude installatie. Saves blijven bewaard.");
    return;
  }
  const space = await navigator.storage.estimate();
  if (bytes > space.quota-space.usage) throw Error("Te weinig opslag. Nodig "+mib(bytes)+" · vrij "+mib(space.quota-space.usage)+".");
  const retained = old?.files || [];
  const known = new Set(retained.map(f => f.path));
  const added = pkg.files.filter(f => !known.has(f.path));
  if (!added.length) { say("Deze systeemsoftware is al aanwezig."); return; }
  if (old && added.length !== pkg.files.length)
    throw Error("Een deel van deze firmware bestaat al. Kies alleen de ontbrekende firmwaremap.");
  const stored = [];
  let done = 0, lastUpdate = 0;
  const progress = n => {
    done += n;
    if (performance.now()-lastUpdate<120) return;
    lastUpdate = performance.now();
    say("Lokale import · "+Math.min(99,Math.floor(done*100/Math.max(1,bytes)))+"% · "+mib(done)+" van "+mib(bytes));
  };
  if (!old) await cache.cacheClear(key);
  try {
    for (const f of added) {
      let size;
      if (folder) {
        const stream = f.file.stream().pipeThrough(new TransformStream({
          transform(chunk, controller) { progress(chunk.byteLength); controller.enqueue(chunk); }
        }));
        size = await cache.cacheWriteStream(key, f.path, stream);
      } else size = await cache.cacheWriteZipEntry(key, f.path, source, f.entry, progress);
      if (size !== f.size) throw Error("Onvolledig bestand · "+f.path);
      stored.push({path:f.path, size});
    }
    await cache.cacheWriteManifest(key, [...retained,...stored]);
  } catch(e) {
    if (!old) await cache.cacheClear(key);
    else for (const f of added) await cache.cacheRemovePath(key, f.path);
    if (e.name==="QuotaExceededError") throw Error("Onvoldoende browseropslag. De import is afgebroken.");
    if (/CRC|size mismatch/i.test(e.message)) throw Error("De inhoud van het archief is beschadigd of onvolledig.");
    throw e;
  }
  await listVita();
  say((pkg.firmware ? "Systeemsoftware" : pkg.title)+" lokaal opgeslagen · "+mib(bytes)+(pkg.firmware ? "" : " · Kies Spelen."));
}
async function installVita(source,saveCopy = false) {
  if (!cache || active || $("open").disabled) return;
  busy(true);
  try {
    await listVita();
    if (navigator.locks) await navigator.locks.request("pf-vita-import", () => importContent(source,saveCopy));
    else await importContent(source,saveCopy);
  } finally { busy(false); }
}
function adjust() {
  const seg = window.viewport?.segments || window.getWindowSegments?.();
  const rows = seg && [...seg].sort((a, b) => a.top - b.top);
  const y = rows?.length === 2 ? (rows[0].bottom + rows[1].top) / 2 : 0;
  $("play").style.setProperty(
    "--fold",
    y > innerHeight * 0.35 && y < innerHeight * 0.65 ? y + "px" : "50%",
  );
}
addEventListener("resize", adjust);
function begin() {
  active = true;
  frameCount = last = 0;
  intervals = [];
  from = performance.now();
  document.body.classList.add("playing");
  $("play").hidden = false;
  adjust();
  $("sync").hidden = vita;
  $("pad").hidden = !vita;
  message("Engine laden…");
  stopTimer = setTimeout(
    () =>
      message(
        "Nog geen beeld. Probeer een kleiner bestand of een ander profiel.",
      ),
    90000,
  );
}
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else
      await document.documentElement.requestFullscreen({
        navigationUI: "hide",
      });
  } catch {
    message("Volledig scherm is niet beschikbaar.");
  }
};
$("stop").onclick = async () => {
  if (
    !confirm(
      "Terug naar de bibliotheek? Niet opgeslagen voortgang gaat verloren.",
    )
  )
    return;
  try {
    await savePSP?.();
  } catch {
    if (!confirm("Opslaan mislukt. Toch sluiten?")) return;
  }
  leaving = true;
  session?.dispose();
  location.reload();
};
$("sync").onclick = async () => {
  try {
    if (!savePSP) return;
    if (!await savePSP()) {
      message("Geen saves gevonden. Sla eerst in het spel op.");
      setTimeout(() => { if ($("message").textContent.startsWith("Geen saves")) message(""); },2500);
      return;
    }
    message("Saves lokaal bewaard.");
    setTimeout(() => message(""), 1600);
  } catch (e) {
    fault(e);
  }
};
function canvas() {
  const c = document.createElement("canvas");
  c.id = "canvas";
  c.width = 960;
  c.height = 544;
  c.tabIndex = 0;
  $("picture").replaceChildren(c);
  c.focus();
  return c;
}
// PHP adds the isolation header even on hosts that serve static JS via nginx.
const NativeWorker = window.Worker;
if (NativeWorker) window.Worker = class extends NativeWorker {
  constructor(url, options) {
    const u = new URL(url, location.href);
    if (u.href.split("?")[0] === new URL("vita/worker.js", base).href)
      u.pathname = u.pathname.replace(/worker\.js$/, "worker.php");
    super(u, options);
    if (u.pathname.endsWith("/vita/worker.php")) {
      const send = this.postMessage.bind(this);
      this.addEventListener("message", e => {
        if (e.data?.type==="ready" && typeof e.data.diagnostics?.threaded==="boolean")
          vitaReport?.set("Werkelijke uitvoering",e.data.diagnostics.threaded ? "parallel" : "één worker");
      });
      this.postMessage = (data, ...rest) => {
        if (data?.type === "stage-files") {
          data = {...data, pfKey:vitaKey};
          if (directFiles) {
            const firmware = data.files.filter(f => /^(os0|vs0|sa0)\//.test(f.path));
            data.files = [...firmware, ...directFiles];
          }
          this.pfPaths = new Set(data.files.filter(f=>f.size>0).map(f=>f.path));
          vitaReport?.set("Fase","Bestanden beschikbaar maken");
        }
        if (data?.type === "run-app") {
          if (altBoot && !this.pfPaths?.has("ux0/app/"+(data.app||data.title)+"/"+altBoot.name))
            throw Error("Het volgende startbestand is niet beschikbaar.");
          data = {...data,pfProgram:altBoot?.name,pfArgs:altBoot?.args,pfPower};
          vitaReport?.set("Fase","Programma starten");
        }
        return send(data, ...rest);
      };
    }
  }
};
function controls(send, touch) {
  const held = new Map(),
    fingers = new Map();
  const update = () => {
    const buttons = new Set(),
      axes = [0, 0, 0, 0];
    for (const v of held.values())
      if (v.b) buttons.add(v.b);
      else {
        axes[v.i] = v.x;
        axes[v.i + 1] = v.y;
      }
    send(buttons, axes);
  };
  for (const [id, names, labels] of [
    ["arrows", ["up", "left", "right", "down"], "↑←→↓"],
    ["face", ["triangle", "square", "circle", "cross"], "△□○×"],
  ])
    names.forEach((b, i) => {
      const el = document.createElement("button");
      el.dataset.b = b;
      el.textContent = labels[i];
      el.ariaLabel = b;
      $(id).append(el);
    });
  for (const el of document.querySelectorAll("[data-b],.stick")) {
    const drag = (e) => {
      const id = e.pointerId;
      if (el.dataset.b) held.set(id, { b: el.dataset.b, el });
      else {
        const r = el.getBoundingClientRect(),
          dx = ((e.clientX - r.left) / r.width) * 2 - 1,
          dy = ((e.clientY - r.top) / r.height) * 2 - 1;
        const d = Math.max(1, Math.hypot(dx, dy)),
          x = dx / d,
          y = dy / d;
        el.firstChild.style.transform =
          "translate(" + x * 32 + "%," + y * 32 + "%)";
        held.set(id, { i: Number(el.dataset.stick) * 2, x, y, el });
      }
      update();
    };
    el.onpointerdown = (e) => {
      e.preventDefault();
      if (!el.dataset.b && el.classList.contains("active")) return;
      el.setPointerCapture(e.pointerId);
      el.classList.add("active");
      drag(e);
    };
    el.onpointermove = (e) => {
      if (held.has(e.pointerId) && !el.dataset.b) drag(e);
    };
    el.onpointerup =
      el.onlostpointercapture =
      el.onpointercancel =
        (e) => {
          if (!held.delete(e.pointerId)) return;
          if (![...held.values()].some((v) => v.el === el)) {
            el.classList.remove("active");
            if (!el.dataset.b) el.firstChild.style.transform = "";
          }
          update();
        };
  }
  if (touch)
    for (const el of [$("pad"), $("picture")]) {
      const handle = (e) => {
        const id = e.pointerId,
          r = el.getBoundingClientRect(),
          scale = Math.min(r.width / 960, r.height / 544);
        const w = el === $("pad") ? r.width : 960 * scale,
          h = el === $("pad") ? r.height : 544 * scale;
        const x = (e.clientX - r.left - r.width / 2) / w + 0.5,
          y = (e.clientY - r.top - r.height / 2) / h + 0.5;
        const phase =
          e.type === "pointerdown" ? 0 : e.type === "pointermove" ? 1 : 2;
        if (!phase) {
          if (x < 0 || x > 1 || y < 0 || y > 1 || fingers.size >= 6) return;
          const start = rear && el === $("pad") ? 8 : 0;
          let slot = start;
          while ([...fingers.values()].includes(slot)) slot++;
          if (slot >= start+(start ? 4 : 6)) return;
          fingers.set(id, slot);
          el.setPointerCapture(id);
          el.classList.add("active");
        }
        if (!fingers.has(id)) return;
        const clip = (a) => Math.min(1, Math.max(0, a));
        touch(fingers.get(id), phase, clip(x), clip(y));
        if (phase === 2) {
          fingers.delete(id);
          el.classList.remove("active");
        }
      };
      el.onpointerdown =
        el.onpointermove =
        el.onpointerup =
        el.onpointercancel =
        el.onlostpointercapture =
          handle;
    }
  addEventListener("blur", () => {
    held.clear();
    update();
    for (const n of fingers.values()) touch(n, 2, 0, 0);
    fingers.clear();
    document
      .querySelectorAll("#hands .active")
      .forEach((el) => el.classList.remove("active"));
    document
      .querySelectorAll(".stick i")
      .forEach((el) => (el.style.transform = ""));
  });
}
async function startVita(game, boot = null) {
  if (active) return;
  begin();
  vitaKey = cache.cacheKeyFor(game.title, game.app);
  directFiles = game.direct;
  altBoot = boot;
  // Snapshot at startup only, never persisted, sent to this worker only.
  if (navigator.getBattery) navigator.getBattery().then(b=>{
    pfPower=[Math.round(b.level*100),+b.charging,Number.isFinite(b.dischargingTime)?Math.floor(b.dischargingTime):-1];
  }).catch(()=>{});
  const fw = await cache.cacheReadManifest(cache.FIRMWARE_KEY);
  const report = vitaReport = startReport(game,$("mode").value, boot?.name || "eboot.bin", firmwareNote(fw?.files));
  const [api, p] = await Promise.all([
    load("vita/vita_session104.js"),
    load("vita/pad_input.js"),
  ]);
  const light = $("mode").value === "light";
  const foldMode = $("mode").value === "fold";
  const settings = {
    threads: isolated && ($("mode").value === "mt" || foldMode) ? "1" : "0",
    memory: "w64",
    scale: "1",
    buildAot: light ? "0" : "1",
    aotCache: (light || boot) ? "0" : "1",
    regionCache: (light || foldMode) ? "1024" : undefined,
    patches: false,
    asyncScene: light ? "0" : "1",
    maxInFlight: (light || foldMode) ? "1" : "2",
  };
  const pixels = document.createElement("canvas");
  pixels.hidden = true;
  const s = (session = api.createSession({
    settings,
    pixels,
    canvas: () => {
      const gpuCanvas = canvas();
      $("picture").append(pixels);
      return gpuCanvas;
    },
  }));
  let pixelFrames = 0;
  s.on("frame", (stats) => {
    pixels.hidden = stats.pixelFrames === pixelFrames;
    pixelFrames = stats.pixelFrames;
  });
  s.ensureAudio();
  controls(
    (buttons, axes) =>
      s.pad.set("fold", {
        buttons: [...buttons].reduce((v, b) => v | p.SCE_CTRL[b], 0),
        axes,
      }),
    s.touch,
  );
  p.createGamepadInput(s.pad);
  addEventListener("keydown", (e) => {
    if (p.keyMap[e.code] && !$("guest").open) {
      e.preventDefault();
      s.pad.set(e.code, p.keyMap[e.code]);
    }
  });
  addEventListener("keyup", (e) => s.pad.release(e.code));
  addEventListener("blur", () => s.pad.clear());
  const target = await api.resolveTarget(game);
  const retryButton = action("Opnieuw met Zuinig", () => {
    if (leaving || first || retry || !s.active || $("guest").open) return;
    if (!confirm("De start duurt lang. Het laden afbreken en opnieuw proberen met Zuinig?")) return;
    manualRetry = true;
    s.stop();
  });
  retryButton.hidden = true;
  retryButton.style.cssText = "position:absolute;bottom:6%;z-index:5";
  $("top").append(retryButton);
  let manualRetry = false;
  const slowTimer = setTimeout(() => {
    if (s.active && !retry && !first && !leaving && !light) retryButton.hidden = false;
  },30000);
  let problem = "", armed = false, first = false, retry = false, exited = false;
  s.on("started", () => {
    armed = true;
    report.set("Poging",(retry ? "2" : "1")+" · "+(settings.threads==="1" ? "parallel aangevraagd" : "één worker"));
    report.set("Fase","Worker starten");
  });
  s.on("launch", (v) => {
    if (v) message((retry ? "Herstel · Eén worker · " : "") + v.phase + " " + v.detail);
  });
  s.on("log", v => {report.log(v);console.debug(v);});
  s.on("notice", (v) => {
    report.log(v);
    if (directFiles && /^No content/.test(v)) return;
    if (/^No firmware/.test(v)) v = "Geen firmware gevonden. Importeer zo nodig een map of ZIP met os0 en vs0.";
    problem = v || "De Vita-worker kon niet starten.";
    message(problem);
    setTimeout(() => {
      if (s.running && $("message").textContent === v) message("");
    }, 6000);
  });
  s.on("first-frame", () => {
    report.set("Eerste frame",report.elapsed()); report.set("Fase","Frame ontvangen");
    first = true; problem = ""; clearTimeout(slowTimer); retryButton.remove();
    clearTimeout(stopTimer);
    message("");
  });
  s.on("frame", tick);
  let measured = false;
  s.on("frame", stats => {
    if (!measured && stats.frames >= 30) {
      measured = true;
      report.set("30 frames",report.elapsed());
    }
  });
  s.on("stopped", ({frames}) => {
    if (!armed || leaving || exited) return;
    armed = false;
    retryButton.remove(); clearTimeout(slowTimer);
    clearTimeout(stopTimer);
    if (!first && !frames && (settings.threads === "1" || manualRetry) && !retry) {
      retry = true;
      Object.assign(settings, {threads:"0", asyncScene:"0", aotCache:"0", maxInFlight:"1"});
      if (manualRetry) Object.assign(settings, {buildAot:"0", regionCache:"1024"});
      message(manualRetry ? "Opnieuw starten met Zuinig…" : "Parallel starten mislukt. Opnieuw met één worker…");
      pixelFrames = 0;
      pixels.hidden = true;
      problem = "";
      $("guest").close();
      setTimeout(() => {
        if (leaving || s.active) return;
        stopTimer = setTimeout(() => message("Nog geen beeld. Controleer de firmware en de spelcompatibiliteit."), 90000);
        s.start(target).catch(fault);
      }, 350);
      return;
    }
    report.set("Fase","Worker gestopt na "+report.elapsed());
    message(problem || "De Vita-engine is gestopt. Bekijk het startlog via Terug.");
  });
  let pending = null, switches = [];
  s.on("pf-relaunch", ({fileName:name,args}) => {
    if (typeof name !== "string" || !/\.(self|bin)$/.test(name) ||
        /[:\\\x00-\x1f]/.test(name) || name.split("/").some(part=>!part || part==="." || part==="..") ||
        !(args instanceof Uint8Array) || args.length>1024 || (args.length && args.at(-1)!==0)) return;
    pending = {name,args};
  });
  s.on("exit", d => {
    exited = true; clearTimeout(slowTimer); retryButton.remove();
    clearTimeout(stopTimer);
    if (d.exitCode===-9 && !first && !retry && !leaving && settings.threads==="1") {
      report.set("Parallel","Gestopt vóór beeld (-9) na "+report.elapsed());
      pending=null; exited=false; manualRetry=true;
      return; // the stopped handler schedules one local low-memory retry
    }
    if (pending && d.exitCode===0 && !leaving) {
      switches = switches.filter(t=>performance.now()-t<60000);
      if (switches.length >= 3) {
        report.set("Fase","Herhaalde programmawissel gestopt");
        message("Meer dan drie programmawissels in één minuut. Terug om opnieuw te starten.");
        return;
      }
      switches.push(performance.now());
      altBoot = pending; pending = null;
      report.set("Programmawissel",altBoot.name);
      report.set("Programma",altBoot.name);
      report.set("Startbestand","wisselen");
      message("Programma laden · "+altBoot.name);
      armed = false;
      setTimeout(()=>{
        if (leaving || s.active) return;
        problem = ""; pixelFrames = 0; pixels.hidden = true;
        first = measured = exited = manualRetry = false;
        settings.aotCache = "0";
        $("guest").close();
        stopTimer = setTimeout(()=>message("Nog geen beeld na programmawissel. Bekijk het startlog via Terug."),90000);
        s.start(target).catch(fault);
      },150);
      return;
    }
    const status = d.ok ? "Programma afgesloten" : reportLabels[d.exitCode] || "Onbekende afsluitcode";
    report.set("Fase",status+" ("+Number(d.exitCode)+") na "+report.elapsed());
    report.log(d.message);
    message(status+" ("+Number(d.exitCode)+"). Bekijk het startlog via Terug.");
  });
  for (const type of ["dialog", "ime"])
    s.on(type, (d) => {
      const modal = $("guest");
      modal.replaceChildren();
      if (d.state === "close") {
        modal.close();
        return;
      }
      modal.append(d.title || d.message || "PS Vita");
      if (type === "ime") {
        const input = document.createElement("input");
        input.value = d.text || "";
        const reply = (k) =>
          s.sendIme(d.id, k, input.value, input.selectionStart);
        input.oninput = () => reply(0);
        modal.append(
          input,
          action("OK", () => reply(1)),
          action("Sluiten", () => reply(2)),
        );
      } else {
        const enter =
          d.enterButton === "circle" ? p.SCE_CTRL.circle : p.SCE_CTRL.cross;
        (d.buttons || []).forEach((label, i) =>
          modal.append(
            action(label.label || label, () => s.pressDialog(d.id, enter, i)),
          ),
        );
        modal.append(
          action("Terug", () =>
            s.pressDialog(
              d.id,
              enter === p.SCE_CTRL.cross ? p.SCE_CTRL.circle : p.SCE_CTRL.cross,
              0,
            ),
          ),
        );
      }
      modal.oncancel = (e) => e.preventDefault();
      if (!modal.open) modal.showModal();
    });
  setTimeout(() => {
    if (s.active && !first && !leaving) report.set("Wachttijd","Na 30 s nog geen eerste frame");
  },30000);
  await s.start(target);
}
const roots = ["/home/web_user/.config/ppsspp", "/root/.config/ppsspp"];
async function pspStorage() {
  const db = await new Promise((ok, no) => {
    const req = indexedDB.open("pocketfold-psp-10", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("memory");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
  return (data) =>
    new Promise((ok, no) => {
      const t = db.transaction("memory", data ? "readwrite" : "readonly"),
        store = t.objectStore("memory");
      const r = data ? store.put(data, "saves") : store.get("saves");
      t.oncomplete = () => ok(r.result);
      t.onabort = () => no(t.error);
    });
}
function files(fs, path, out) {
  for (const n of fs.readdir(path)) {
    if (n === "." || n === "..") continue;
    const sub = path + "/" + n,
      m = fs.lstat(sub).mode;
    if (fs.isDir(m)) files(fs, sub, out);
    else if (
      fs.isFile(m) &&
      sub.match(/\/PSP\/(SAVEDATA|PPSSPP_STATE|GAME\/[^/]+\/SAVEDATA)\//i)
    )
      out.push([sub, fs.readFile(sub)]);
  }
}
// PPSSPP's MEMFS performs synchronous reads on the main thread. Limit this
// local-only Blob adapter to the optional profile. No remote URL is used.
function mountPSP(fs, path, file, shared = null) {
  function readLocal(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const req = new XMLHttpRequest();
      req.open("GET", url, false);
      req.overrideMimeType("text/plain; charset=x-user-defined");
      req.send();
      if (req.status!==200 || req.responseText.length!==blob.size)
        throw Error("Onvolledige lezing van het lokale PSP-bestand.");
      const text = req.responseText, bytes = new Uint8Array(text.length);
      for (let i=0; i<bytes.length; i++) bytes[i] = text.charCodeAt(i) & 255;
      return bytes;
    } finally {URL.revokeObjectURL(url);}
  }
  try {
    const test = Uint8Array.from({length:256}, (_,i)=>i);
    if (!readLocal(new Blob([test])).every((x,i)=>x===i)) return false;
    readLocal(file.slice(0,512));
  } catch {return false;}
  const block = 256 << 10;
  const blocks = shared || new Map();
  function get(index) {
    const key = shared ? path+"#"+index : index;
    let bytes = blocks.get(key);
    if (bytes) blocks.delete(key);
    else {
      bytes = readLocal(file.slice(index*block, (index+1)*block));
      if (blocks.size >= 64) blocks.delete(blocks.keys().next().value);
    }
    blocks.set(key, bytes);
    return bytes;
  }
  const node = fs.create(path, 0o444);
  node.usedBytes = file.size;
  node.stream_ops = {...node.stream_ops,
    read(stream, out, offset, length, position) {
      const count = Math.min(file.size-position,length);
      if (count<=0) return 0;
      let done = 0;
      try {
        while (done<count) {
          const pos = position+done, start = pos%block;
          const part = get(Math.floor(pos/block));
          const n = Math.min(part.length-start,count-done);
          if (n<=0) throw Error("leesfout");
          out.set(part.subarray(start,start+n), offset+done);
          done += n;
        }
        return count;
      } catch {
        message("Het PSP-bestand is niet meer leesbaar. Open het opnieuw met Mobiel.");
        throw new fs.ErrnoError(29);
      }
    },
    mmap() { throw new fs.ErrnoError(43); },
    write() { throw new fs.ErrnoError(63); },
  };
  if(!shared)document.addEventListener("visibilitychange", () => {if (document.hidden) blocks.clear();});
  return true;
}
async function startPSP(file, folder=null) {
  if (active) return;
  begin();
  $("sync").disabled = true;
  const c = canvas(),
    audio = new AudioContext({ latencyHint: "interactive" });
  const resume = () => {
    if (audio.state === "suspended") audio.resume().catch(() => {});
  };
  resume();
  addEventListener("pointerdown", resume);
  const store = await pspStorage(),
    saves = await store();
  const pad = {
    index: 0,
    id: "Xbox 360 Controller (XInput STANDARD GAMEPAD)",
    mapping: "standard",
    connected: true,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({
      pressed: false,
      touched: false,
      value: 0,
    })),
    timestamp: performance.now(),
  };
  const native = navigator.getGamepads?.bind(navigator);
  Object.defineProperty(navigator, "getGamepads", {
    configurable: true,
    value: () => {
      const pads = Array.from(native?.() || []);
      const first = pads[0];
      if (!first) return [pad, ...pads.slice(1)];
      const merged = {
        ...pad,
        buttons: pad.buttons.map((b, i) =>
          first.buttons[i]?.pressed ? first.buttons[i] : b,
        ),
        axes: pad.axes.map((a, i) => a || first.axes[i] || 0),
      };
      return [merged, ...pads.slice(1)];
    },
  });
  controls((buttons, axes) => {
    // The original PSP uses one analogue stick. Map the second to its D-pad.
    if (axes[2] < -0.48) buttons.add("left");
    if (axes[2] > 0.48) buttons.add("right");
    if (axes[3] < -0.48) buttons.add("up");
    if (axes[3] > 0.48) buttons.add("down");
    pad.axes = [axes[0], axes[1], 0, 0];
    pad.timestamp = performance.now();
    [
      "cross",
      "circle",
      "square",
      "triangle",
      "l",
      "r",
      "",
      "",
      "select",
      "start",
      "",
      "",
      "up",
      "down",
      "left",
      "right",
    ].forEach((key, i) => {
      const pressed = buttons.has(key);
      pad.buttons[i] = { pressed, touched: pressed, value: +pressed };
    });
  });
  const mode = $("mode").value;
  const args = ["--dpi", "1", "--xres", "960", "--yres", "544"];
  const folderPath = folder ? roots[0]+"/PSP/GAME/"+folder.name : null;
  const path = folder ? folderPath+"/EBOOT.PBP" : file
    ? "/games/disc." + file.name.split(".").pop().toLowerCase()
    : "";
  if (file) args.push(path);
  const init = async (fs) => {
    fs.mkdirTree("/games");
    for (const root of roots) {
      fs.mkdirTree(root + "/PSP/SYSTEM");
      fs.writeFile(
        root + "/PSP/SYSTEM/ppsspp.ini",
        "[General]\nCurrentDirectory = /games\n[Control]\nShowTouchControls = False\n[Graphics]\nInternalResolution = " +
          (mode === "sharp" ? 2 : 1) +
          "\nFrameSkip = " +
          (mode === "skip" ? 1 : 0) +
          "\nAutoFrameSkip = " +
          (mode === "skip" ? "True" : "False") +
          "\n[Sound]\nEnable = True\n",
      );
    }
    for (const [key, data] of saves || []) {
      if (
        key.includes("..") ||
        !roots.some((root) => key.startsWith(root + "/PSP/"))
      )
        continue;
      fs.mkdirTree(key.slice(0, key.lastIndexOf("/")));
      fs.writeFile(key, data);
    }
    const cacheBlocks = folder ? new Map() : null;
    if (folder) {
      fs.mkdirTree(folderPath);
      document.addEventListener("visibilitychange",()=>{if(document.hidden)cacheBlocks.clear();});
      let copied=0;
      for(const {file:asset,rel} of folder.assets) {
        const to=folderPath+"/"+rel;
        fs.mkdirTree(to.slice(0,to.lastIndexOf("/")));
        if(fs.analyzePath(to).exists)continue;
        if(asset.size>=512*1024 && mountPSP(fs,to,asset,cacheBlocks))continue;
        copied+=asset.size;
        if(copied>192*1048576)throw Error("Te veel losse bestanden voor het werkgeheugen van de PSP-speler.");
        fs.writeFile(to,new Uint8Array(await asset.arrayBuffer()),{canOwn:true});
      }
    }
    if (file && (mode === "stream" || (folder && file.size>=16*1048576)) && mountPSP(fs,path,file,cacheBlocks)) {
      console.debug("PocketFold · PSP-blokcache 16 MiB");
    } else if (file) {
      if (mode === "stream" && file.size > 256*1048576)
        throw Error("Bloklezen is niet beschikbaar. Probeer Mobiel als je voldoende geheugen hebt.");
      let bytes;
      try { bytes = new Uint8Array(file.size); }
      catch { throw Error("Onvoldoende vrij werkgeheugen voor dit PSP-bestand van " + mib(file.size) + ". Sluit andere tabbladen."); }
      for (let pos = 0; pos < file.size; pos += 8 * 1024 * 1024) {
        message("PSP laden · " + Math.floor((pos / file.size) * 100) + "%");
        bytes.set(
          new Uint8Array(
            await file.slice(pos, pos + 8 * 1024 * 1024).arrayBuffer(),
          ),
          pos,
        );
      }
      fs.writeFile(path, bytes, { canOwn: true });
    }
    message("PPSSPP starten…");
  };
  window.Module = {
    canvas: c,
    SDL2: { audioContext: audio },
    arguments: args,
    locateFile: (name) => new URL("psp/" + name, base).href,
    print: console.debug,
    printErr: console.debug,
    onAbort: (reason) => fault("PPSSPP · " + reason),
    preRun: [
      () => {
        window.ENV.SDL_EMSCRIPTEN_KEYBOARD_ELEMENT = "#canvas";
        window.addRunDependency("pocketfold");
        init(window.FS)
          .then(() => window.removeRunDependency("pocketfold"))
          .catch(fault);
      },
    ],
    onRuntimeInitialized() {
      clearTimeout(stopTimer);
      message("");
      window.MainLoop.postMainLoop.push(tick);
      $("sync").disabled = false;
      savePSP = async () => {
        const out = [];
        for (const r of roots) files(window.FS, r, out);
        if (out.length) await store(out);
        return out.length;
      };
      setInterval(() => savePSP().catch(fault), 30000);
    },
  };
  const script = document.createElement("script");
  script.src = "psp/core.php";
  script.onerror = () => fault("Kan de PSP-engine niet ophalen.");
  document.body.append(script);
}
probe().catch(fault);
