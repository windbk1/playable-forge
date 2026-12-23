#!/usr/bin/env node
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { build, validatePlayables, testPlayables, analyzeVideo, cropSprites, trimAudio, initPlayable, listTemplates, NETWORKS } from '../src/index.js';

const USAGE = `playable-forge — HTML5 game -> playable ads

  playable-forge <build-dir> [options]        package a build for ad networks
    -o, --out <dir>         output folder (default: playables)
    -n, --networks <list>   ${Object.keys(NETWORKS).join(',')} (default: all)
    -s, --store <url>       store URL where the network has no native CTA
        --entry <file>      entry html (default: index.html)
        --name <prefix>     output file prefix (default: playable)
        --orientation <o>   both | portrait | landscape, for networks that ask (default: both)
        --target-size <KB>  shrink images (and WAV) to the best quality that fits (needs cwebp or ffmpeg)
        --max-image <px>    also cap the longest side of every image
        --validate-only     check finished .html/.zip playables from any tool, write nothing
                            (network read from the file name, or -n when it is not there)

  playable-forge test <file|dir> [-o playable-report] [-n network] [--concurrency 4] [--timeout 60]
                            auto-play finished playables in headless Chrome -> report.html + report.json

  playable-forge video <file.mp4> [-o work] [--frames 12]
                            frames + contact sheet + spec.json skeleton for an AI to read (needs ffmpeg)

  playable-forge video <file.mp4> --crops crops.json [-o work]
                            also cut sprites out of the video -> work/sprites/*.png

  playable-forge audio <file> -o sfx.mp3 [--start 0] [--duration 2] [--kbps 64]
                            cut and compress a sound from an audio or video file (needs ffmpeg)

  playable-forge init <dir> [--spec spec.json] [--template <name>]
                            start a playable from a template, baked with the spec
                            templates: ${listTemplates().join(', ')}

AI workflow (video -> playable): see skills/video-to-playable/SKILL.md`;

const [cmd, ...rest] = process.argv.slice(2);
const opts = {
  out: { type: 'string', short: 'o' }, networks: { type: 'string', short: 'n' }, entry: { type: 'string', default: 'index.html' },
  store: { type: 'string', short: 's', default: '' }, name: { type: 'string', default: 'playable' },
  frames: { type: 'string', default: '12' }, spec: { type: 'string' }, template: { type: 'string' },
  orientation: { type: 'string' }, 'validate-only': { type: 'boolean' }, concurrency: { type: 'string', default: '4' }, timeout: { type: 'string', default: '60' },
  'target-size': { type: 'string' }, 'max-image': { type: 'string' }, crops: { type: 'string' },
  start: { type: 'string', default: '0' }, duration: { type: 'string' }, kbps: { type: 'string', default: '64' },
  help: { type: 'boolean', short: 'h' },
};
const sub = ['video', 'audio', 'init', 'test'].includes(cmd);
const { values: v, positionals: pos } = parseArgs({ args: sub ? rest : process.argv.slice(2), options: opts, allowPositionals: true });

if (v.help || pos.length !== 1) { console.log(USAGE); process.exit(v.help ? 0 : 1); }

const kb = (b) => (b / 1024).toFixed(0).padStart(6) + ' KB';
const list = v.networks?.split(',').map((s) => s.trim());
const print = (results) => {
  for (const r of results) {
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${(NETWORKS[r.network]?.label ?? 'Generic').padEnd(16)} ${kb(r.bytes)}${r.maxBytes ? ' / ' + kb(r.maxBytes) : ''}  ${r.file}`);
    for (const i of r.issues) console.log(`       ${i.level}: ${i.rule}: ${i.message}`);
    for (const x of r.runs ?? []) for (const c of x.checks) if (!c.ok) console.log(`       ${c.level}: ${x.orientation}: ${c.name}: ${c.detail}`);
  }
};
const one = () => { if (list?.length > 1) throw new Error('pass a single network with -n'); return list?.[0]; };

if (cmd === 'video') {
  const out = v.out ?? 'work';
  const info = analyzeVideo(pos[0], out, { frames: Number(v.frames) });
  console.log(`${info.width}x${info.height} ${info.duration.toFixed(1)}s ${info.orientation}
-> ${out}/sheet.jpg (contact sheet), ${out}/frames/, ${out}/video.json, ${out}/spec.json (fill the TODOs)
   palette ${info.palette.bg} ${info.palette.primary} ${info.palette.text}`);
  if (v.crops) for (const s of cropSprites(out, JSON.parse(fs.readFileSync(v.crops, 'utf8')))) console.log(`-> ${s.file} ${s.width}x${s.height}${kb(s.bytes)}`);
} else if (cmd === 'audio') {
  if (!v.out) throw new Error('audio needs -o <file.mp3>');
  const r = trimAudio(pos[0], v.out, { start: Number(v.start), duration: v.duration && Number(v.duration), kbps: Number(v.kbps) });
  console.log(`-> ${r.file}${kb(r.bytes)}`);
} else if (cmd === 'init') {
  initPlayable(pos[0], { template: v.template, spec: v.spec });
  console.log(`-> ${pos[0]} : edit game.js, open index.html to test, then: playable-forge ${pos[0]}`);
} else if (cmd === 'test') {
  const out = v.out ?? 'playable-report';
  const report = await testPlayables(pos[0], { outDir: out, network: one(), concurrency: Number(v.concurrency), timeout: Number(v.timeout) * 1000 });
  print(report.results);
  console.log(`-> ${out}/report.html`);
  process.exit(report.ok ? 0 : 2);
} else if (v['validate-only']) {
  const results = await validatePlayables(pos[0], { network: one() });
  print(results);
  process.exit(results.every((r) => r.ok) ? 0 : 2);
} else {
  const results = build({ input: pos[0], outDir: v.out ?? 'playables', entry: v.entry, storeUrl: v.store, name: v.name, networks: list, orientation: v.orientation,
    targetBytes: v['target-size'] && Number(v['target-size']) * 1024, maxImage: v['max-image'] && Number(v['max-image']) });
  print(results);
  process.exit(results.every((r) => r.ok) ? 0 : 2);
}
