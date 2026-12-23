// Image and audio shrinking through cwebp / ffmpeg when they are installed.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readDir } from './files.js';
import { inlineFiles, extname } from './inline.js';

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
const works = (cmd, args) => { try { return run(cmd, args).toString() || ' '; } catch { return ''; } };
const QUALITIES = [90, 82, 74, 66, 58, 50, 42, 34];

let found;
/** Which encoder is installed: 'cwebp', 'ffmpeg-webp', 'ffmpeg-jpeg' or null. */
export function imageEncoder() {
  if (found === undefined) {
    const ff = works('ffmpeg', ['-v', 'error', '-encoders']);
    found = works('cwebp', ['-version']) ? 'cwebp' : / libwebp /.test(ff) ? 'ffmpeg-webp' : ff ? 'ffmpeg-jpeg' : null;
  }
  return found;
}

function hasAlpha(b) {
  if (b[0] === 0x89) return b[25] === 4 || b[25] === 6 || b.includes('tRNS');
  return b[0] !== 0xff; // JPEG has none; assume WebP may
}

/** optimize hook for inlineFiles: re-encodes images at `quality`, WAV as MP3. An asset is kept when the result is not smaller. */
export function createOptimizer({ quality = 82, maxImage } = {}) {
  const enc = imageEncoder();
  if (!enc) throw new Error('image optimisation needs cwebp or ffmpeg on PATH');
  return (file, bytes) => {
    const ext = extname(file), image = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext);
    if (!image && ext !== '.wav') return;
    const data = Buffer.from(bytes), alpha = image && hasAlpha(data);
    if (image && enc === 'ffmpeg-jpeg' && alpha) return;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-media-'));
    try {
      const src = path.join(dir, 'in' + ext), out = path.join(dir, image ? (enc === 'ffmpeg-jpeg' ? 'out.jpg' : 'out.webp') : 'out.mp3');
      fs.writeFileSync(src, data);
      const scale = maxImage ? ['-vf', `scale='min(${maxImage},iw)':'min(${maxImage},ih)':force_original_aspect_ratio=decrease`] : [];
      if (!image) run('ffmpeg', ['-v', 'error', '-i', src, '-ac', '1', '-b:a', '64k', out]);
      else if (enc === 'cwebp') {
        const [w, h] = maxImage ? imageSize(data) : [0, 0], big = maxImage && Math.max(w, h) > maxImage;
        run('cwebp', ['-quiet', '-m', '6', '-q', String(quality), ...(big ? ['-resize', ...(w >= h ? [String(maxImage), '0'] : ['0', String(maxImage)])] : []), src, '-o', out]);
      } else run('ffmpeg', ['-v', 'error', '-i', src, ...scale, ...(enc === 'ffmpeg-webp' ? ['-c:v', 'libwebp', '-quality', String(quality)] : ['-q:v', String(Math.round(2 + (100 - quality) / 4))]), '-frames:v', '1', out]);
      const small = fs.readFileSync(out);
      if (small.length < data.length) return { bytes: small, mime: image ? (enc === 'ffmpeg-jpeg' ? 'image/jpeg' : 'image/webp') : 'audio/mpeg' };
    } finally { fs.rmSync(dir, { recursive: true }); }
  };
}

/** [width, height] of a PNG, JPEG or WebP. */
export function imageSize(b) {
  if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff) for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  const type = b.toString('latin1', 12, 16);
  if (type === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (type === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (type === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + (v >> 14 & 0x3fff)]; }
  throw new Error('unknown image format');
}

/**
 * Inline a build with the highest image quality that fits targetBytes. maxImage caps the longest side in pixels
 * (off by default: it changes naturalWidth, which breaks games that cut sprite sheets by pixel).
 * Returns { html, bytes, quality, fits }.
 */
export function optimizeToSize(dir, entry = 'index.html', { targetBytes = Infinity, maxImage } = {}) {
  const files = readDir(dir), at = (quality) => {
    const html = inlineFiles(files, entry, { optimize: createOptimizer({ quality, maxImage }) }), bytes = Buffer.byteLength(html);
    return { html, bytes, quality, fits: bytes <= targetBytes };
  };
  if (!maxImage) { const html = inlineFiles(files, entry), bytes = Buffer.byteLength(html); if (bytes <= targetBytes) return { html, bytes, quality: null, fits: true }; }
  let best, lo = 0, hi = QUALITIES.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1, r = at(QUALITIES[mid]);
    if (r.fits) { best = r; hi = mid - 1; } else lo = mid + 1;
  }
  return best ?? at(QUALITIES.at(-1));
}

/** Cut and compress a sound from an audio or video file. */
export function trimAudio(input, output, { start = 0, duration, kbps = 64 } = {}) {
  const fade = duration ? ['-af', `afade=t=out:st=${Math.max(0, duration - 0.05)}:d=0.05`] : [];
  fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
  run('ffmpeg', ['-y', '-v', 'error', '-ss', String(start), ...(duration ? ['-t', String(duration)] : []), '-i', input, '-vn', ...fade, '-ac', '1', '-b:a', `${kbps}k`, output]);
  return { file: output, bytes: fs.statSync(output).size };
}
