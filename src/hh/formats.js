// PocketFold 10.12 · reads DS and 3DS game headers in the browser. Only small slices of the file
// are read, so multi-gigabyte games never have to fit in memory. Nothing is decrypted.
const MU = 0x200;
const text = (bytes) => new TextDecoder('ascii').decode(bytes).replace(/\0.*$/s, '').trim();
const utf16 = (bytes) => {
  const v = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 1);
  let s = '';
  for (const c of v) { if (!c) break; s += String.fromCharCode(c); }
  return s.trim();
};
const align = (n, a) => Math.ceil(n / a) * a;
async function read(file, at, size) {
  if (at < 0 || at >= file.size) return new Uint8Array(0);
  return new Uint8Array(await file.slice(at, Math.min(file.size, at + size)).arrayBuffer());
}
const dv = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const u64 = (d, o, le = true) => d.getBigUint64(o, le);
const hex16 = (n) => n.toString(16).toUpperCase().padStart(16, '0');

export class FormatError extends Error {
  constructor(code, detail = '') { super(code + (detail ? ': ' + detail : '')); this.code = code; this.detail = detail; }
}

// ---------------------------------------------------------------- ZIP
// Read with the browser's own inflater (DecompressionStream). No eval, so it works under the strict
// page policy, and entries are streamed into Blobs instead of one big buffer.
export async function zipEntries(src) {
  const blob = src instanceof Blob ? src : new Blob([src]);
  const tail = await read(blob, Math.max(0, blob.size - 0x10016), 0x10016);
  let e = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tail[i] === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 5 && tail[i + 3] === 6) { e = i; break; }
  if (e < 0) throw new FormatError('bad-zip');
  const t = dv(tail);
  const count = t.getUint16(e + 10, true), cdSize = t.getUint32(e + 12, true), cdOff = t.getUint32(e + 16, true);
  if (count === 0xFFFF || cdOff === 0xFFFFFFFF) throw new FormatError('zip64');
  const cd = await read(blob, cdOff, cdSize), c = dv(cd), entries = [];
  for (let i = 0, p = 0; i < count; i++) {
    if (p + 46 > cd.length || c.getUint32(p, true) !== 0x02014b50) throw new FormatError('bad-zip');
    const nl = c.getUint16(p + 28, true);
    entries.push({ name: new TextDecoder().decode(cd.subarray(p + 46, p + 46 + nl)), flags: c.getUint16(p + 8, true), method: c.getUint16(p + 10, true),
      csize: c.getUint32(p + 20, true), size: c.getUint32(p + 24, true), at: c.getUint32(p + 42, true) });
    p += 46 + nl + c.getUint16(p + 30, true) + c.getUint16(p + 32, true);
  }
  return { blob, entries };
}
export async function zipRead({ blob }, entry) {
  if (entry.flags & 1) throw new FormatError('zip-locked');
  const h = await read(blob, entry.at, 30);
  if (h.length < 30 || dv(h).getUint32(0, true) !== 0x04034b50) throw new FormatError('bad-zip');
  const start = entry.at + 30 + dv(h).getUint16(26, true) + dv(h).getUint16(28, true);
  const part = blob.slice(start, start + entry.csize);
  if (entry.method === 0) return part;
  if (entry.method !== 8 || typeof DecompressionStream !== 'function') throw new FormatError('zip-method');
  return new Response(part.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
}

// ---------------------------------------------------------------- Nintendo DS
const NDS_LOGO_CRC = 0xCF56;
function crc16(bytes) {
  let crc = 0xFFFF;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ 0xA001 : crc >>> 1;
  }
  return crc;
}
export async function ndsInfo(file) {
  const h = await read(file, 0, 0x200);
  if (h.length < 0x170) throw new FormatError('short');
  const d = dv(h);
  const logoOk = d.getUint16(0x15C, true) === NDS_LOGO_CRC || crc16(h.subarray(0xC0, 0x15C)) === NDS_LOGO_CRC;
  const arm9 = d.getUint32(0x20, true), arm9size = d.getUint32(0x2C, true);
  if (!logoOk && !(arm9 >= 0x4000 && arm9size > 0 && arm9 + arm9size <= file.size)) throw new FormatError('not-nds');
  const info = { system: 'nds', title: text(h.subarray(0, 12)), code: text(h.subarray(12, 16)), names: {}, icon: null };
  const banner = d.getUint32(0x68, true);
  if (banner >= 0x200 && banner + 0x840 <= file.size) {
    const b = await read(file, banner, 0xA40);
    const bd = dv(b);
    const version = bd.getUint16(0, true);
    const langs = ['ja', 'en', 'fr', 'de', 'it', 'es', 'zh', 'ko'];
    const count = version >= 3 ? 8 : version >= 2 ? 7 : 6;
    for (let i = 0; i < count && 0x240 + (i + 1) * 0x100 <= b.length; i++) {
      const s = utf16(b.subarray(0x240 + i * 0x100, 0x240 + (i + 1) * 0x100));
      if (s) info.names[langs[i]] = s.replace(/\s*\n\s*/g, ' · ');
    }
    const pal = [];
    for (let i = 0; i < 16; i++) {
      const c = bd.getUint16(0x220 + i * 2, true);
      pal.push([(c & 31) * 255 / 31 | 0, ((c >> 5) & 31) * 255 / 31 | 0, ((c >> 10) & 31) * 255 / 31 | 0, i ? 255 : 0]);
    }
    const px = new Uint8ClampedArray(32 * 32 * 4);
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const i = 0x20 + ((ty * 4 + tx) * 32) + y * 4 + (x >> 1);
      const idx = x & 1 ? b[i] >> 4 : b[i] & 15;
      px.set(pal[idx], ((ty * 8 + y) * 32 + tx * 8 + x) * 4);
    }
    info.icon = { width: 32, height: 32, data: px };
  }
  return info;
}

// ---------------------------------------------------------------- Nintendo 3DS
const SMDH_LANGS = ['ja', 'en', 'fr', 'de', 'it', 'es', 'zh', 'ko', 'nl', 'pt', 'ru', 'tw'];
function smdh(b) {
  if (b.length < 0x36C0 || text(b.subarray(0, 4)) !== 'SMDH') return null;
  const names = {};
  for (let i = 0; i < SMDH_LANGS.length; i++) {
    const o = 0x8 + i * 0x200;
    const long = utf16(b.subarray(o + 0x80, o + 0x180)), short = utf16(b.subarray(o, o + 0x80));
    const s = (short || long).replace(/\s*\n\s*/g, ' ');
    if (s) names[SMDH_LANGS[i]] = s;
  }
  const d = dv(b), px = new Uint8ClampedArray(48 * 48 * 4);
  for (let t = 0; t < 36; t++) for (let k = 0; k < 64; k++) {
    const c = d.getUint16(0x24C0 + (t * 64 + k) * 2, true);
    const x = (t % 6) * 8 + ((k & 1) | ((k >> 1) & 2) | ((k >> 2) & 4));
    const y = Math.floor(t / 6) * 8 + (((k >> 1) & 1) | ((k >> 2) & 2) | ((k >> 3) & 4));
    px.set([((c >> 11) & 31) * 255 / 31 | 0, ((c >> 5) & 63) * 255 / 63 | 0, (c & 31) * 255 / 31 | 0, 255], (y * 48 + x) * 4);
  }
  return { names, icon: { width: 48, height: 48, data: px } };
}
// Reads one NCCH partition that starts at `at`. Returns its program id, encryption state and the
// SMDH metadata when the ExeFS is readable (it is only readable when the partition is decrypted).
async function ncch(file, at) {
  const h = await read(file, at, 0x200);
  if (h.length < 0x200 || text(h.subarray(0x100, 0x104)) !== 'NCCH') throw new FormatError('not-3ds');
  const d = dv(h);
  const flags7 = h[0x18F], contentType = h[0x18D];
  const encrypted = (flags7 & 0x4) === 0;
  const info = {
    programId: hex16(u64(d, 0x118)), product: text(h.subarray(0x150, 0x160)),
    encrypted, executable: (contentType & 0x2) !== 0, size: d.getUint32(0x104, true) * MU, names: {}, icon: null,
  };
  const exefs = d.getUint32(0x1A0, true) * MU, exefsSize = d.getUint32(0x1A4, true) * MU;
  if (!encrypted && exefs && exefsSize) {
    const eh = await read(file, at + exefs, 0x200);
    for (let i = 0; i < 10 && eh.length === 0x200; i++) {
      const name = text(eh.subarray(i * 16, i * 16 + 8));
      const off = dv(eh).getUint32(i * 16 + 8, true), size = dv(eh).getUint32(i * 16 + 12, true);
      if (name === 'icon' && size >= 0x36C0) {
        const meta = smdh(await read(file, at + exefs + 0x200 + off, 0x36C0));
        if (meta) Object.assign(info, meta);
      }
    }
  }
  return info;
}
const TMD_SIG = { 0x10000: 0x23C, 0x10001: 0x13C, 0x10002: 0x7C, 0x10003: 0x23C, 0x10004: 0x13C, 0x10005: 0x7C };
// CIA = installable package: certificates, ticket, TMD and then the contents. Content index 0 is
// the game's own NCCH (a .cxi). When that content is not encrypted it can run straight from its
// byte range inside the .cia, so nothing is converted or copied.
async function cia(file) {
  const h = await read(file, 0, 0x20);
  const d = dv(h);
  const hdr = d.getUint32(0, true), cert = d.getUint32(8, true), ticket = d.getUint32(12, true), tmd = d.getUint32(16, true);
  const tmdOff = align(hdr, 64) + align(cert, 64) + align(ticket, 64);
  let at = tmdOff + align(tmd, 64);
  const t = await read(file, tmdOff, Math.min(tmd, 0x9C4 + 0x23C + 4 + 0x30 * 64));
  const sig = dv(t).getUint32(0, false);
  if (!(sig in TMD_SIG)) throw new FormatError('bad-cia', 'tmd');
  const th = 4 + TMD_SIG[sig];
  const count = dv(t).getUint16(th + 0x9E, false);
  for (let i = 0; i < count; i++) {
    const r = th + 0x9C4 + i * 0x30;
    if (r + 0x30 > t.length) break;
    const rd = dv(t);
    const index = rd.getUint16(r + 4, false), type = rd.getUint16(r + 6, false);
    const size = Number(rd.getBigUint64(r + 8, false));
    if (index === 0) {
      if (type & 1) throw new FormatError('cia-encrypted');
      if (at + size > file.size) throw new FormatError('short');
      return { offset: at, size };
    }
    at += align(size, 16);
  }
  throw new FormatError('bad-cia', 'content 0');
}

export async function n3dsInfo(file) {
  const name = file.name.toLowerCase();
  const head = await read(file, 0, 0x200);
  const magic = text(head.subarray(0x100, 0x104));
  if (text(head.subarray(0, 4)) === '3DSX') {
    const d = dv(head), hsize = d.getUint16(4, true);
    const info = { system: '3ds', format: '3dsx', range: null, encrypted: false, executable: true, names: {}, icon: null, programId: '' };
    if (hsize > 0x20) {
      const off = d.getUint32(0x20, true), size = d.getUint32(0x24, true);
      if (size >= 0x36C0) Object.assign(info, smdh(await read(file, off, 0x36C0)) || {});
    }
    return info;
  }
  if (magic === 'NCSD') {
    const d = dv(head);
    const unit = MU << head[0x188 + 6];
    const off = d.getUint32(0x120, true) * unit;
    const part = await ncch(file, off);
    return { system: '3ds', format: 'cci', range: null, ...part };
  }
  if (magic === 'NCCH') return { system: '3ds', format: 'cxi', range: null, ...(await ncch(file, 0)) };
  if (name.endsWith('.cia') || dv(head).getUint32(0, true) === 0x2020) {
    const range = await cia(file);
    const part = await ncch(file, range.offset);
    return { system: '3ds', format: 'cia', range, ...part };
  }
  throw new FormatError('not-3ds');
}

export function iconURL(icon, size = 96) {
  if (!icon) return '';
  const c = document.createElement('canvas');
  c.width = icon.width; c.height = icon.height;
  c.getContext('2d').putImageData(new ImageData(icon.data, icon.width, icon.height), 0, 0);
  const o = document.createElement('canvas');
  o.width = o.height = size;
  const g = o.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(c, 0, 0, size, size);
  return o.toDataURL('image/png');
}
