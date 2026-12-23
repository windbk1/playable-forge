#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { build, NETWORKS } from '../src/index.js';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', short: 'o', default: 'playables' },
    networks: { type: 'string', short: 'n' },
    entry: { type: 'string', default: 'index.html' },
    store: { type: 'string', short: 's', default: '' },
    name: { type: 'string', default: 'playable' },
    help: { type: 'boolean', short: 'h' },
  },
});

if (values.help || positionals.length !== 1) {
  console.log(`Usage: playable-forge <build-dir> [options]
  -o, --out <dir>         output folder (default: playables)
  -n, --networks <list>   comma list: ${Object.keys(NETWORKS).join(',')} (default: all)
  -s, --store <url>       store URL used where the network has no native CTA
      --entry <file>      entry html inside build-dir (default: index.html)
      --name <prefix>     output file prefix (default: playable)`);
  process.exit(values.help ? 0 : 1);
}

const results = build({
  input: positionals[0], outDir: values.out, entry: values.entry, storeUrl: values.store, name: values.name,
  networks: values.networks?.split(',').map((s) => s.trim()),
});
const kb = (b) => (b / 1024).toFixed(0).padStart(6) + ' KB';
for (const r of results) console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${NETWORKS[r.network].label.padEnd(11)} ${kb(r.bytes)} / ${kb(r.maxBytes)}  ${r.file}`);
process.exit(results.every((r) => r.ok) ? 0 : 2);
