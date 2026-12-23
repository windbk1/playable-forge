// Minimal STORE-only zip writer and a reader for stored/deflated entries. Works in Node and browsers.
const table = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const DOS_DATE = 0x21; // 1980-01-01: fixed, so the same input always gives the same zip

export function zip(entries) {
  const names = entries.map((e) => new TextEncoder().encode(e.name));
  const size = entries.reduce((n, e, i) => n + 76 + names[i].length * 2 + e.data.length, 22);
  const out = new Uint8Array(size), dv = new DataView(out.buffer);
  let p = 0;
  const w16 = (v) => { dv.setUint16(p, v, true); p += 2; }, w32 = (v) => { dv.setUint32(p, v, true); p += 4; };
  const bytes = (b) => { out.set(b, p); p += b.length; };
  const meta = entries.map(({ data }, i) => {
    const m = { crc: crc32(data), offset: p };
    w32(0x04034b50); w16(20); w16(0x800); w16(0); w16(0); w16(DOS_DATE); w32(m.crc); w32(data.length); w32(data.length); w16(names[i].length); w16(0);
    bytes(names[i]); bytes(data);
    return m;
  });
  const start = p;
  entries.forEach(({ data }, i) => {
    w32(0x02014b50); w16(20); w16(20); w16(0x800); w16(0); w16(0); w16(DOS_DATE); w32(meta[i].crc); w32(data.length); w32(data.length);
    w16(names[i].length); w16(0); w16(0); w16(0); w16(0); w32(0); w32(meta[i].offset);
    bytes(names[i]);
  });
  const cd = p - start;
  w32(0x06054b50); w16(0); w16(0); w16(entries.length); w16(entries.length); w32(cd); w32(start); w16(0);
  return globalThis.Buffer ? Buffer.from(out.buffer) : out;
}

async function inflate(data) {
  const s = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** Read a zip into Map<path, Uint8Array>. Pass inflateRawSync from node:zlib on Node 18, which lacks deflate-raw streams. */
export async function unzip(buf, inflateRaw = inflate) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), files = new Map();
  let e = buf.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip file');
  let p = dv.getUint32(e + 16, true);
  for (let i = dv.getUint16(e + 10, true); i > 0; i--) {
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nameLen = dv.getUint16(p + 28, true);
    const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nameLen)), at = dv.getUint32(p + 42, true);
    const from = at + 30 + dv.getUint16(at + 26, true) + dv.getUint16(at + 28, true), raw = buf.subarray(from, from + size);
    if (method !== 0 && method !== 8) throw new Error(`${name}: unsupported zip compression ${method}`);
    if (!name.endsWith('/')) files.set(name, method ? new Uint8Array(await inflateRaw(raw)) : raw);
    p += 46 + nameLen + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  return files;
}
