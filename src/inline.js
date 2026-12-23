import fs from 'node:fs';
import path from 'node:path';

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.json': 'application/json', '.atlas': 'text/plain', '.txt': 'text/plain',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary',
};
const TEXT = new Set(['.html', '.htm', '.js', '.mjs', '.css']);

function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out);
    else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

export function dataUri(file) {
  const ext = path.extname(file).toLowerCase();
  const mime = MIME[ext] ?? 'application/octet-stream';
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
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

/** Turn a build folder (entry html + js/css/assets) into one self-contained HTML string. */
export function inlineBuild(dir, entry = 'index.html') {
  const files = walk(dir);
  if (!files.includes(entry)) throw new Error(`entry "${entry}" not found in ${dir}`);
  const assets = files
    .filter((f) => !TEXT.has(path.extname(f).toLowerCase()))
    .sort((a, b) => b.length - a.length) // longest first so "a/b.png" wins over "b.png"
    .map((f) => [f, dataUri(path.join(dir, f))]);
  const read = (rel) => fs.readFileSync(path.join(dir, rel), 'utf8');
  const exists = (rel) => files.includes(rel);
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
