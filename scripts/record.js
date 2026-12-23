// Dev tool: auto-play a game folder in headless Chrome and record it.
// node scripts/record.js <game-dir> <out.mp4|out.gif> [width] [height] [seconds] [pause-ms]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from '../src/browser.js';

const [dir, out, w = '360', h = '640', seconds = '20', pause = '300'] = process.argv.slice(2);
const width = Number(w), height = Number(h), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-rec-')), frames = [];
const browser = await launch();
try {
  const page = await browser.page((method, p, send) => {
    if (method === 'Runtime.exceptionThrown') { console.error(p.exceptionDetails.exception?.description); process.exitCode = 1; }
    if (method !== 'Page.screencastFrame') return;
    const file = path.join(tmp, `${frames.length}.jpg`);
    fs.writeFileSync(file, Buffer.from(p.data, 'base64')); frames.push({ file, t: p.metadata.timestamp });
    send('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {});
  });
  const mouse = (type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const evaluate = async (expression) => (await page.send('Runtime.evaluate', { expression, returnByValue: true })).result.value;
  await Promise.all([page.send('Page.enable'), page.send('Runtime.enable'), page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true })]);
  await page.send('Page.navigate', { url: pathToFileURL(path.resolve(dir, 'index.html')).href });
  await sleep(400);
  await page.send('Page.startScreencast', { format: 'jpeg', quality: 95, everyNthFrame: 2 });
  await sleep(1500);
  const until = Date.now() + Number(seconds) * 1000;
  while (Date.now() < until && !(await evaluate('PlayableTest.ended()'))) {
    const hint = await evaluate('PlayableTest.hint()');
    if (hint) {
      const pts = hint.type === 'tap' ? [[hint.x, hint.y]] : hint.path;
      await mouse('mousePressed', ...pts[0]); await sleep(60);
      for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 14; k++) { await mouse('mouseMoved', pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 14, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 14); await sleep(22); }
      if (pts.length > 1) await sleep(120);
      await mouse('mouseReleased', ...pts.at(-1));
    }
    await sleep(Number(pause));
  }
  await sleep(1800);
  await page.send('Page.stopScreencast');
  await page.close();
} finally { await browser.close(); }

const list = path.join(tmp, 'list.txt');
fs.writeFileSync(list, frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, (frames[i + 1]?.t ?? f.t + 0.05) - f.t).toFixed(4)}`).join('\n'));
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const gif = ['-vf', 'fps=12,split[a][b];[a]palettegen=max_colors=80:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle'];
const mp4 = ['-vf', 'fps=30', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...(out.endsWith('.gif') ? gif : mp4), out]);
fs.rmSync(tmp, { recursive: true });
console.log(`${out} ${(fs.statSync(out).size / 1024).toFixed(0)} KB, ${(frames.at(-1).t - frames[0].t).toFixed(1)} s, ${frames.length} frames`);
