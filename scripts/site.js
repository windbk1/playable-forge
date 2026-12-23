// Build the static demo site: node scripts/site.js [out-dir]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.resolve(process.argv[2] ?? '_site');
const CORE = ['core', 'inline', 'networks', 'validate', 'zip'];
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'site'), out, { recursive: true });
fs.cpSync(path.join(root, 'templates'), path.join(out, 'templates'), { recursive: true });
// A static host cannot list folders, so the page reads the art file names from here.
const names = fs.readdirSync(path.join(root, 'templates')).filter((t) => !t.startsWith('_') && !t.startsWith('.'));
fs.writeFileSync(path.join(out, 'templates/art.json'), JSON.stringify(Object.fromEntries(names.map((t) => [t, fs.readdirSync(path.join(root, 'templates', t, 'art')).map((f) => `art/${f}`)]))));
fs.mkdirSync(path.join(out, 'src')); fs.mkdirSync(path.join(out, 'showcase'));
for (const f of CORE) fs.copyFileSync(path.join(root, `src/${f}.js`), path.join(out, `src/${f}.js`));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-site-'));
try {
  execFileSync(process.execPath, [path.join(root, 'scripts/showcase.js'), '', tmp], { stdio: 'inherit' });
  // The Meta build is the one that loads nothing from outside.
  for (const name of fs.readdirSync(tmp)) fs.copyFileSync(path.join(tmp, name, `${name}-meta.html`), path.join(out, 'showcase', `${name}.html`));
} finally { fs.rmSync(tmp, { recursive: true }); }
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`site: ${out}`);
