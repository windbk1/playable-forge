import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initPlayable, build, testPlayables } from '../src/index.js';
import { findChrome } from '../src/browser.js';

// CI sets PF_REQUIRE_CHROME so a missing browser fails instead of skipping.
let chrome = true;
try { findChrome(); } catch (e) { if (process.env.PF_REQUIRE_CHROME) throw e; chrome = false; }
const skip = !chrome && 'chrome-headless-shell not installed';

async function run(networks, edit = (js) => js, options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pfb-')), game = path.join(dir, 'game'), js = path.join(game, 'game.js');
  initPlayable(game, { template: 'basic' });
  fs.writeFileSync(js, edit(fs.readFileSync(js, 'utf8')));
  build({ input: game, outDir: path.join(dir, 'out'), networks, storeUrl: 'https://example.com/app' });
  const report = await testPlayables(path.join(dir, 'out'), { outDir: path.join(dir, 'report'), orientations: ['portrait'], ...options });
  assert.ok(fs.existsSync(path.join(dir, 'report/report.html')));
  fs.rmSync(dir, { recursive: true });
  return report;
}
const failed = (report) => report.results.flatMap((r) => r.runs.flatMap((x) => x.checks.filter((c) => c.level === 'error').map((c) => c.name)));

test('one playable per ad API plays to the end and opens the store', { skip }, async () => {
  const report = await run(['applovin', 'mintegral', 'google', 'meta', 'tiktok', 'liftoff', 'snapchat']);
  assert.deepEqual(failed(report), []);
  assert.ok(report.ok && report.results.every((r) => r.runs[0].guided));
});
test('planted bugs fail', { skip }, async () => {
  const [crash, auto, external, stuck] = await Promise.all([
    run(['applovin'], (js) => js + '\nsetTimeout(() => { throw new Error("planted"); }, 50);'),
    run(['applovin'], (js) => js + '\nsetTimeout(() => Playable.cta(), 100);'),
    run(['applovin'], (js) => js + '\nnew Image().src = ["https:/", "cdn.example.com", "x.png"].join("/");'),
    run(['applovin'], (js) => js + '\nsetTimeout(() => { PlayableTest.hint = () => null; }, 0);', { timeout: 2000 }),
  ]);
  assert.ok(failed(crash).includes('no console errors'));
  assert.ok(failed(auto).includes('store never opens by itself'));
  assert.ok(failed(external).includes('no external requests'));
  assert.ok(failed(stuck).includes('reaches the end card'));
  for (const r of [crash, auto, external, stuck]) assert.equal(r.ok, false);
});
test('games without PlayableTest are played by tapping around', { skip }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pfh-'));
  build({ input: new URL('../examples/hello/', import.meta.url).pathname, outDir: dir, networks: ['applovin'], storeUrl: 'https://example.com/app' });
  const report = await testPlayables(dir, { outDir: path.join(dir, 'report'), orientations: ['portrait'] });
  assert.deepEqual(failed(report), []);
  assert.equal(report.results[0].runs[0].guided, false);
  fs.rmSync(dir, { recursive: true });
});
