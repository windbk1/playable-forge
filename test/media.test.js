import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { removeBackground, dropSpecks, maskCircle, trim, palette, encodePng, analyzeVideo, cropSprites, optimizeToSize, trimAudio } from '../src/index.js';
import { imageSize } from '../src/media.js';

let ff = true;
try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { ff = false; }
const skip = !ff && 'ffmpeg not installed';
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args]);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pfm-'));

function image(width, height, colorAt) {
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set([...colorAt(i % width, Math.floor(i / width)), 255], i * 4);
  return { data, width, height };
}
const alpha = (img, x, y) => img.data[(y * img.width + x) * 4 + 3];
const red = [230, 40, 40], blue = [40, 60, 200];

test('background removal keeps the sprite, enclosed holes and drops corner specks', () => {
  const inside = (x, y) => x >= 10 && x < 30 && y >= 10 && y < 30, hole = (x, y) => x >= 18 && x < 22 && y >= 18 && y < 22;
  const img = image(40, 40, (x, y) => (x < 2 && y < 2 ? [0, 200, 0] : inside(x, y) && !hole(x, y) ? red : blue));
  const cut = dropSpecks(removeBackground(img));
  assert.equal(alpha(cut, 5, 5), 0);
  assert.equal(alpha(cut, 0, 0), 0);
  assert.equal(alpha(cut, 14, 14), 255);
  assert.equal(alpha(cut, 20, 20), 255);
  const t = trim(cut);
  assert.ok(t.width >= 20 && t.width <= 24 && t.height === t.width);
});
test('circle mask, palette and PNG header', () => {
  const m = maskCircle(image(20, 20, () => red));
  assert.equal(alpha(m, 0, 0), 0);
  assert.equal(alpha(m, 10, 10), 255);
  const p = palette(image(40, 40, (x) => (x < 30 ? blue : red)));
  assert.equal(p.colors.length, 2);
  assert.ok(p.colors[0].share > p.colors[1].share);
  assert.match(p.bg, /^#[0-9a-f]{6}$/);
  assert.deepEqual(imageSize(encodePng(m)), [20, 20]);
});
test('crops a sprite from the chosen video frame', { skip }, () => {
  const dir = tmp(), mp4 = path.join(dir, 'v.mp4');
  ffmpeg('-f', 'lavfi', '-i', 'color=0x2838c8:s=360x640:r=10:d=4', '-vf', "drawbox=x=100:y=200:w=60:h=80:color=0xe62828:t=fill:enable='gte(t,2)'", '-pix_fmt', 'yuv420p', mp4);
  analyzeVideo(mp4, dir, { frames: 8, width: 180 });
  const [s] = cropSprites(dir, [{ name: 'box', frame: 7, box: [45, 95, 40, 50], background: 'remove' }]);
  assert.ok(Math.abs(s.width - 60) <= 4 && Math.abs(s.height - 80) <= 4, `${s.width}x${s.height}`);
  assert.throws(() => cropSprites(dir, [{ name: 'x', frame: 99, box: [0, 0, 5, 5] }]), /no frame 99/);
  assert.throws(() => cropSprites(dir, [{ name: 'x', frame: 1, box: [170, 0, 50, 5] }]), /outside the frame/);
  fs.rmSync(dir, { recursive: true });
});
test('shrinks images to a target size', { skip }, () => {
  const dir = tmp();
  ffmpeg('-f', 'lavfi', '-i', 'mandelbrot=s=640x640', '-frames:v', '1', '-pix_fmt', 'rgb24', path.join(dir, 'a.png'));
  fs.writeFileSync(path.join(dir, 'index.html'), '<!DOCTYPE html><img src="a.png">');
  const full = optimizeToSize(dir), target = Math.round(full.bytes * 0.5), small = optimizeToSize(dir, 'index.html', { targetBytes: target });
  assert.ok(full.quality === null && small.fits && small.bytes <= target && small.quality > 0);
  assert.ok(!optimizeToSize(dir, 'index.html', { targetBytes: 100 }).fits);
  assert.ok(optimizeToSize(dir, 'index.html', { maxImage: 64 }).bytes < small.bytes);
  fs.rmSync(dir, { recursive: true });
});
test('trims audio to a short mp3', { skip }, () => {
  const dir = tmp(), wav = path.join(dir, 'a.wav'), out = path.join(dir, 'a.mp3');
  ffmpeg('-f', 'lavfi', '-i', 'sine=d=4', wav);
  trimAudio(wav, out, { start: 1, duration: 1 });
  const d = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]));
  assert.ok(d > 0.9 && d < 1.2, String(d));
  fs.rmSync(dir, { recursive: true });
});
