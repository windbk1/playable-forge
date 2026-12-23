import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inlineBuild, build } from '../src/index.js';
import { crc32 } from '../src/zip.js';

const fixture = new URL('./fixture/', import.meta.url).pathname;

test('inlines scripts, styles and assets', () => {
  const html = inlineBuild(fixture);
  assert.ok(!/src=["'](\.\/)?game\.js/.test(html));
  assert.ok(!html.includes('img/a.png'));
  assert.equal(html.match(/data:image\/png;base64,/g).length, 3);
  assert.ok(html.includes('<\\/script>'));
});

test('builds every network within size limits', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-'));
  const res = build({ input: fixture, outDir: out, storeUrl: "https://x.y/app?id='1'" });
  assert.equal(res.length, 11);
  for (const r of res) assert.ok(r.ok && fs.existsSync(r.file));
  const meta = fs.readFileSync(res.find((r) => r.network === 'meta').file, 'utf8');
  assert.ok(meta.includes('FbPlayableAd.onCTAClick'));
  const al = fs.readFileSync(res.find((r) => r.network === 'applovin').file, 'utf8');
  assert.ok(al.includes('mraid.js') && al.includes("id=\\'1\\'"));
  const z = fs.readFileSync(res.find((r) => r.network === 'mintegral').file);
  assert.equal(z.readUInt32LE(0), 0x04034b50);
});

test('crc32 matches known value', () => {
  assert.equal(crc32(Buffer.from('hello')), 0x3610a686);
});
