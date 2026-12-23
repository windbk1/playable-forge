import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATES = fileURLToPath(new URL('../templates/', import.meta.url));

export function listTemplates() {
  return fs.readdirSync(TEMPLATES, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('_')).map((e) => e.name);
}

/** Copy the shared runtime + a template into dir and bake spec.json into spec.js. */
export function initPlayable(dir, { template, spec } = {}) {
  const data = spec ? JSON.parse(fs.readFileSync(spec, 'utf8')) : null;
  const name = template ?? data?.template ?? 'basic';
  if (!listTemplates().includes(name)) throw new Error(`template "${name}" not found (known: ${listTemplates().join(', ')})`);
  if (fs.existsSync(dir) && fs.readdirSync(dir).length) throw new Error(`${dir} is not empty`);
  fs.cpSync(path.join(TEMPLATES, '_runtime'), dir, { recursive: true });
  fs.cpSync(path.join(TEMPLATES, name), dir, { recursive: true });
  if (data) writeSpec(dir, { ...data, template: name });
  return dir;
}

export function writeSpec(dir, spec) {
  fs.writeFileSync(path.join(dir, 'spec.js'), `window.SPEC = ${JSON.stringify(spec, null, 2)};\n`);
}
