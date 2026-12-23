import fs from 'node:fs';
import path from 'node:path';

const TEMPLATES = new URL('../templates/', import.meta.url).pathname;

/** Copy a playable template into dir and bake spec.json into spec.js. */
export function initPlayable(dir, { template = 'basic', spec } = {}) {
  const src = path.join(TEMPLATES, template);
  if (!fs.existsSync(src)) throw new Error(`template "${template}" not found`);
  if (fs.existsSync(dir) && fs.readdirSync(dir).length) throw new Error(`${dir} is not empty`);
  fs.cpSync(src, dir, { recursive: true });
  if (spec) writeSpec(dir, JSON.parse(fs.readFileSync(spec, 'utf8')));
  return dir;
}

export function writeSpec(dir, spec) {
  fs.writeFileSync(path.join(dir, 'spec.js'), `window.SPEC = ${JSON.stringify(spec, null, 2)};\n`);
}
