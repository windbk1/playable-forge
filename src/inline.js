// Browser-safe inliner: no fs, no Buffer required.
const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.json': 'application/json', '.atlas': 'text/plain', '.txt': 'text/plain',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary',
};
const TEXT = new Set(['.html', '.htm', '.js', '.mjs', '.css']);

export const extname = (f) => /\.[^./]+$/.exec(f)?.[0].toLowerCase() ?? '';

function base64(bytes) {
  if (globalThis.Buffer) return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function dataUri(name, bytes, mime = MIME[extname(name)] ?? 'application/octet-stream') {
  return `data:${mime};base64,${base64(bytes)}`;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Never let inlined code close the surrounding <script> tag.
const safeScript = (s) => s.replace(/<\/script/gi, '<\\/script');

// Replace every quoted/url() reference to an asset path (with optional ./ prefix) by its data URI.
function inlineAssets(text, assets) {
  for (const [rel, uri] of assets) {
    const re = new RegExp(`(["'\`(])(?:\\./)?${esc(rel)}(["'\`)])`, 'g');
    text = text.replace(re, (_, a, b) => `${a}${uri}${b}`);
  }
  return text;
}

/**
 * Turn a build (Map of path -> bytes) into one self-contained HTML string.
 * optimize(path, bytes) may return { bytes, mime } to replace an asset, or nothing to keep it.
 */
export function inlineFiles(files, entry = 'index.html', { optimize } = {}) {
  if (!files.has(entry)) throw new Error(`entry "${entry}" not found`);
  const assets = [...files.keys()]
    .filter((f) => !TEXT.has(extname(f)))
    .sort((a, b) => b.length - a.length) // longest first so "a/b.png" wins over "b.png"
    .map((f) => { const o = optimize?.(f, files.get(f)); return [f, dataUri(f, o?.bytes ?? files.get(f), o?.mime)]; });
  const read = (rel) => new TextDecoder().decode(files.get(rel));
  const exists = (rel) => files.has(rel);
  const strip = (src) => src.replace(/^\.\//, '').split(/[?#]/)[0];

  let html = read(entry);
  html = html.replace(/<script([^>]*?)\ssrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (m, pre, src, post) => {
    const rel = strip(src);
    if (/^(https?:)?\/\//.test(src) || !exists(rel)) return m;
    return `<script${pre}${post}>${safeScript(inlineAssets(read(rel), assets))}</script>`;
  });
  html = html.replace(/<link([^>]*?)rel=["']stylesheet["']([^>]*?)>/gi, (m) => {
    const href = /href=["']([^"']+)["']/i.exec(m)?.[1];
    if (href === undefined) return m;
    const rel = strip(href);
    if (!exists(rel)) return m;
    return `<style>${inlineAssets(read(rel), assets)}</style>`;
  });
  return inlineAssets(html, assets);
}
