#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { build, NETWORKS } from '../src/index.js';
import { analyzeVideo } from '../src/video.js';
import { initPlayable } from '../src/init.js';

const USAGE = `playable-forge — HTML5 game -> playable ads

  playable-forge <build-dir> [options]        package a build for ad networks
    -o, --out <dir>         output folder (default: playables)
    -n, --networks <list>   ${Object.keys(NETWORKS).join(',')} (default: all)
    -s, --store <url>       store URL where the network has no native CTA
        --entry <file>      entry html (default: index.html)
        --name <prefix>     output file prefix (default: playable)

  playable-forge video <file.mp4> [-o work] [--frames 12]
                            frames + contact sheet + spec.json skeleton for an AI to read (needs ffmpeg)

  playable-forge init <dir> [--spec spec.json] [--template basic]
                            start a playable from a template, baked with the spec

AI workflow (video -> playable): see skills/video-to-playable/SKILL.md`;

const [cmd, ...rest] = process.argv.slice(2);
const opts = {
  out: { type: 'string', short: 'o' }, networks: { type: 'string', short: 'n' }, entry: { type: 'string', default: 'index.html' },
  store: { type: 'string', short: 's', default: '' }, name: { type: 'string', default: 'playable' },
  frames: { type: 'string', default: '12' }, spec: { type: 'string' }, template: { type: 'string', default: 'basic' },
  help: { type: 'boolean', short: 'h' },
};
const sub = ['video', 'init'].includes(cmd);
const { values: v, positionals: pos } = parseArgs({ args: sub ? rest : process.argv.slice(2), options: opts, allowPositionals: true });

if (v.help || pos.length !== 1) { console.log(USAGE); process.exit(v.help ? 0 : 1); }

if (cmd === 'video') {
  const out = v.out ?? 'work';
  const info = analyzeVideo(pos[0], out, { frames: Number(v.frames) });
  console.log(`${info.width}x${info.height} ${info.duration.toFixed(1)}s ${info.orientation}
-> ${out}/sheet.jpg (contact sheet), ${out}/frames/, ${out}/video.json, ${out}/spec.json (fill the TODOs)`);
} else if (cmd === 'init') {
  initPlayable(pos[0], { template: v.template, spec: v.spec });
  console.log(`-> ${pos[0]} : edit game.js, open index.html to test, then: playable-forge ${pos[0]}`);
} else {
  const results = build({
    input: pos[0], outDir: v.out ?? 'playables', entry: v.entry, storeUrl: v.store, name: v.name,
    networks: v.networks?.split(',').map((s) => s.trim()),
  });
  const kb = (b) => (b / 1024).toFixed(0).padStart(6) + ' KB';
  for (const r of results) console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${NETWORKS[r.network].label.padEnd(11)} ${kb(r.bytes)} / ${kb(r.maxBytes)}  ${r.file}`);
  process.exit(results.every((r) => r.ok) ? 0 : 2);
}
