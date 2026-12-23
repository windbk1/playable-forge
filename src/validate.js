import { NETWORKS } from './networks.js';

const isExternal = (u) => /^(https?:)?\/\//i.test(u);
const kb = (b) => `${Math.ceil(b / 1024)} KB`;

/**
 * Static network rules for a packaged playable. files: Map of path -> bytes, bytes: size of the uploaded file.
 * Returns [{ level: 'error' | 'warn', rule, message }].
 */
export function validate({ files, bytes, format }, key) {
  const n = NETWORKS[key], issues = [];
  if (!n) throw new Error(`unknown network "${key}" (known: ${Object.keys(NETWORKS).join(', ')})`);
  const add = (level, rule, message) => issues.push({ level, rule, message });
  const max = format === 'zip' ? n.maxZipBytes ?? n.maxBytes : n.maxBytes;
  if (bytes > max) add('error', 'size', `${kb(bytes)} is over the ${kb(max)} limit`);
  if (format && format !== n.format && !(n.maxZipBytes && format === 'zip')) add('error', 'format', `expected a .${n.format} file, got .${format}`);

  const entry = format === 'html' ? 'index.html' : n.entry ?? 'index.html';
  if (!files.has(entry)) {
    const nested = [...files.keys()].find((f) => f.endsWith('/' + entry));
    add('error', 'zip-layout', `${entry} must be at the zip root${nested ? ` (found ${nested})` : ''}`);
    return issues;
  }
  if (n.maxFiles && files.size > n.maxFiles) add('error', 'file-count', `${files.size} files, limit is ${n.maxFiles}`);

  const text = (f) => new TextDecoder().decode(files.get(f)).replace(/data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+/g, 'data:,');
  const html = text(entry), scripts = [];
  const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi, (_, tag, body) => { scripts.push(body); return tag; });
  const code = [...scripts, ...[...files.keys()].filter((f) => /\.m?js$/i.test(f)).map(text)].join('\n');
  const styles = [...files.keys()].filter((f) => /\.css$/i.test(f)).map(text).join('\n') + markup;

  const refs = [...markup.matchAll(/<(?!a\b)[a-z][^>]*?\s(?:src|href|poster)\s*=\s*["']?([^"'\s>]+)/gi)].map((m) => m[1]);
  for (const m of styles.matchAll(/url\(\s*["']?([^"')]+)/gi)) refs.push(m[1]);
  for (const m of code.matchAll(/\b(?:fetch|import|importScripts|WebSocket|EventSource)\s*\(\s*["'`]([^"'`]+)/g)) refs.push(m[1]);
  for (const m of code.matchAll(/\.open\(\s*["'](?:GET|POST)["']\s*,\s*["'`]([^"'`]+)/gi)) refs.push(m[1]);
  for (const ref of new Set(refs)) {
    if (/^(data:|blob:|#|about:|javascript:)/i.test(ref)) continue;
    if (isExternal(ref) || /^wss?:/i.test(ref)) { if (!n.hosts?.includes(ref)) add('error', 'external-url', `loads ${ref}`); }
    else if (/(^|\/)mraid\.js$/.test(ref)) { if (n.api !== 'mraid') add('error', 'mraid-tag', `${n.label} does not use mraid.js`); }
    else if (!files.has(ref.replace(/^\.?\//, '').split(/[?#]/)[0])) add('error', 'missing-file', `${ref} is not in the package`);
  }

  const all = html + code;
  if (!n.cta.test(all)) add('error', 'cta', `no call to the ${n.label} store-open API found`);
  if (n.end && !n.end.test(all)) add('error', 'game-end', `no call to the ${n.label} end event found`);
  for (const h of n.hosts ?? []) if (!html.includes(h)) add('error', 'sdk-tag', `missing <script src="${h}">`);
  if (n.api === 'mraid' && !/mraid\.js/.test(html)) add('warn', 'mraid-tag', 'no <script src="mraid.js"> tag');
  if (!/<meta[^>]+name=["']?viewport/i.test(html)) add('warn', 'viewport', 'no viewport meta tag');
  if (key === 'google') {
    if (!/^\s*<!doctype html>/i.test(html)) add('error', 'doctype', 'must start with <!DOCTYPE html>');
    for (const t of ['html', 'body']) if (!new RegExp(`<${t}[\\s>]`, 'i').test(html)) add('error', 'html-tags', `missing <${t}> tag`);
    if (!/<meta[^>]+name=["']?ad\.(orientation|size)/i.test(html)) add('error', 'ad-meta', 'missing ad.orientation or ad.size meta tag');
  }
  if (key === 'tiktok') {
    if (!files.has('config.json')) add('error', 'config', 'missing config.json');
    else if (![0, 1, 2].includes(JSON.parse(text('config.json')).playable_orientation)) add('error', 'config', 'config.json needs playable_orientation 0, 1 or 2');
  }
  return issues;
}

/** Guess the network from a file name such as playable-applovin.html. */
export const networkOf = (file) => Object.keys(NETWORKS).find((k) => new RegExp(`(^|[-_./\\\\])${k}\\.(html|zip)$`, 'i').test(file)) ?? null;
