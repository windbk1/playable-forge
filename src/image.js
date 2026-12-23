// Raw RGBA image tools in plain JS. An image is { data: Uint8Array (RGBA), width, height }.
import { deflateSync } from 'node:zlib';
import { crc32 } from './zip.js';

const dist = (d, i, c) => Math.max(Math.abs(d[i] - c[0]), Math.abs(d[i + 1] - c[1]), Math.abs(d[i + 2] - c[2]));

/** Most common color along the image border. */
function borderColor({ data: d, width: w, height: h }) {
  const bins = new Map();
  const add = (x, y) => {
    const i = (y * w + x) * 4, k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4, b = bins.get(k) ?? [0, 0, 0, 0];
    b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; bins.set(k, b);
  };
  for (let x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
  for (let y = 0; y < h; y++) { add(0, y); add(w - 1, y); }
  const b = [...bins.values()].sort((p, q) => q[3] - p[3])[0];
  return [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
}

/**
 * Make a flat background transparent by flooding inwards from the border, so the same color inside the sprite survives.
 * tolerance: 0-255 distance per channel still treated as background. Edge pixels get partial alpha and lose the background tint.
 */
export function removeBackground(img, { tolerance = 28, color } = {}) {
  const { width: w, height: h } = img, d = Uint8Array.from(img.data), bg = color ?? borderColor(img), seen = new Uint8Array(w * h), stack = [];
  const visit = (x, y) => {
    const p = y * w + x;
    if (x < 0 || y < 0 || x >= w || y >= h || seen[p]) return;
    const k = dist(d, p * 4, bg);
    if (k <= tolerance) { seen[p] = 1; stack.push(p); } else if (k < tolerance * 3) seen[p] = 2;
  };
  for (let x = 0; x < w; x++) { visit(x, 0); visit(x, h - 1); }
  for (let y = 0; y < h; y++) { visit(0, y); visit(w - 1, y); }
  while (stack.length) { const p = stack.pop(), x = p % w, y = (p - x) / w; visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1); }
  for (let p = 0, i = 0; p < seen.length; p++, i += 4) {
    if (seen[p] === 1) d[i + 3] = 0;
    else if (seen[p] === 2) {
      const a = Math.min(1, Math.max(0.05, (dist(d, i, bg) - tolerance) / (tolerance * 2)));
      for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, (d[i + c] - bg[c] * (1 - a)) / a));
      d[i + 3] = Math.round(a * 255);
    }
  }
  return { data: d, width: w, height: h };
}

/** Cut fully transparent borders, keeping `pad` pixels. */
export function trim({ data: d, width: w, height: h }, pad = 1) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y; }
  if (x1 < 0) throw new Error('nothing left after background removal: lower the tolerance or keep the background');
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const width = x1 - x0 + 1, height = y1 - y0 + 1, data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) data.set(d.subarray(((y + y0) * w + x0) * 4, ((y + y0) * w + x0 + width) * 4), y * width * 4);
  return { data, width, height };
}

const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const saturation = (c) => { const m = Math.max(...c); return m ? (m - Math.min(...c)) / m * (m / 255) : 0; };
const luma = (c) => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;

/** Dominant colors: { colors: [{ hex, share }], bg, primary, text }. */
export function palette({ data: d }, count = 8) {
  const bins = new Map(), total = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const k = (d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | d[i + 2] >> 5, b = bins.get(k) ?? [0, 0, 0, 0];
    b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; bins.set(k, b);
  }
  const groups = [];
  for (const b of [...bins.values()].sort((p, q) => q[3] - p[3])) {
    const c = [b[0] / b[3], b[1] / b[3], b[2] / b[3]], near = groups.find((g) => Math.max(...g.c.map((v, i) => Math.abs(v - c[i]))) < 40);
    if (near) near.n += b[3]; else groups.push({ c, n: b[3] });
  }
  groups.sort((p, q) => q.n - p.n);
  const bg = groups[0].c, far = (c) => Math.max(...c.map((v, i) => Math.abs(v - bg[i])));
  const accents = groups.slice(1).filter((g) => g.n / total > 0.002 && far(g.c) > 60);
  const primary = accents.sort((p, q) => saturation(q.c) * Math.sqrt(q.n) - saturation(p.c) * Math.sqrt(p.n))[0]?.c ?? [255, 204, 0];
  return { colors: groups.slice(0, count).map((g) => ({ hex: hex(g.c), share: +(g.n / total).toFixed(3) })), bg: hex(bg), primary: hex(primary), text: luma(bg) > 150 ? '#1b1b2a' : '#ffffff' };
}

/** Encode RGBA as PNG. */
export function encodePng({ data, width, height }) {
  const raw = Buffer.alloc((width * 4 + 1) * height), stride = width * 4;
  for (let y = 0; y < height; y++) {
    const o = y * (stride + 1);
    raw[o] = y ? 2 : 0; // "up" filter: much smaller than unfiltered for flat art
    for (let x = 0; x < stride; x++) raw[o + 1 + x] = data[y * stride + x] - (y ? data[(y - 1) * stride + x] : 0);
  }
  const chunk = (type, body) => {
    const b = Buffer.concat([Buffer.alloc(4), Buffer.from(type), body, Buffer.alloc(4)]);
    b.writeUInt32BE(body.length, 0); b.writeUInt32BE(crc32(b.subarray(4, 8 + body.length)), 8 + body.length);
    return b;
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Keep only the ellipse that fills the image, with a one pixel soft edge. */
export function maskCircle({ data, width, height }) {
  const out = Buffer.from(data), rx = width / 2, ry = height / 2;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const edge = (1 - Math.hypot((x + 0.5 - rx) / rx, (y + 0.5 - ry) / ry)) * Math.min(rx, ry);
    out[(y * width + x) * 4 + 3] *= Math.min(1, Math.max(0, edge));
  }
  return { data: out, width, height };
}

/** Erase opaque islands smaller than `share` of the biggest one: bits of neighbouring art left in the corners of a crop. */
export function dropSpecks({ data, width, height }, share = 0.05) {
  const out = Buffer.from(data), seen = new Uint8Array(width * height), islands = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || !out[start * 4 + 3]) continue;
    const island = [start]; seen[start] = 1;
    for (let i = 0; i < island.length; i++) {
      const p = island[i], x = p % width;
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
        if (q >= 0 && q < seen.length && !seen[q] && out[q * 4 + 3]) { seen[q] = 1; island.push(q); }
      }
    }
    islands.push(island);
  }
  const biggest = Math.max(0, ...islands.map((i) => i.length));
  for (const island of islands) if (island.length < biggest * share) for (const p of island) out[p * 4 + 3] = 0;
  return { data: out, width, height };
}
