import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { analyzeVideo, initPlayable, build } from '../src/index.js';

let ff = true;
try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { ff = false; }

test('video -> spec -> init -> build', { skip: !ff && 'ffmpeg not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pfv-'));
  const mp4 = path.join(dir, 'v.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=360x640:rate=10:duration=4', '-pix_fmt', 'yuv420p', mp4]);
  const info = analyzeVideo(mp4, path.join(dir, 'work'), { frames: 8 });
  assert.equal(info.orientation, 'portrait');
  assert.equal(info.frames.length, 8);
  assert.ok(fs.statSync(path.join(dir, 'work/sheet.jpg')).size > 0);
  const game = path.join(dir, 'work/game');
  initPlayable(game, { spec: path.join(dir, 'work/spec.json') });
  assert.match(fs.readFileSync(path.join(game, 'spec.js'), 'utf8'), /window\.SPEC = /);
  const res = build({ input: game, outDir: path.join(dir, 'out') });
  assert.ok(res.every((r) => r.ok));
  const html = fs.readFileSync(res[0].file, 'utf8');
  assert.ok(!/<script src="(spec|runtime|game)\.js"/.test(html));
});
