import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { inlineFiles } from './inline.js';
import { unzip } from './zip.js';

/** Read a folder into Map<relative path, bytes>. */
export function readDir(dir) {
  const files = new Map();
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else files.set(path.relative(dir, p).split(path.sep).join('/'), fs.readFileSync(p));
    }
  })(dir);
  return files;
}

/** Turn a build folder (entry html + js/css/assets) into one self-contained HTML string. */
export function inlineBuild(dir, entry = 'index.html', options) {
  const files = readDir(dir);
  if (!files.has(entry)) throw new Error(`entry "${entry}" not found in ${dir}`);
  return inlineFiles(files, entry, options);
}

/** Open a packaged playable (.html or .zip). */
export async function readPlayable(file) {
  const data = fs.readFileSync(file), isZip = file.toLowerCase().endsWith('.zip');
  return { bytes: data.length, format: isZip ? 'zip' : 'html', files: isZip ? await unzip(data, inflateRawSync) : new Map([['index.html', data]]) };
}

/** Playables in a folder (or the single file given). */
export function listPlayables(target) {
  if (!fs.statSync(target).isDirectory()) return [target];
  const list = fs.readdirSync(target).filter((f) => /\.(html|zip)$/i.test(f) && f !== 'report.html').sort().map((f) => path.join(target, f));
  if (!list.length) throw new Error(`no .html or .zip playables in ${target}`);
  return list;
}
