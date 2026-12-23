import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome, launch } from '../src/browser.js';
import { NETWORKS, unzip, zip } from '../src/index.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const has = (cmd) => { try { execFileSync(cmd, ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } };
const chrome = (() => { try { return findChrome(); } catch { return null; } })();
const skip = process.env.PF_REQUIRE_CHROME ? false : !chrome ? 'no Chrome' : !has('ffmpeg') && 'no ffmpeg';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

test('demo site packages a sample, a nested zip and rejects a bad one', { skip }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-site-test-')), site = path.join(tmp, 'site');
  execFileSync(process.execPath, [path.join(root, 'scripts/site.js'), site]);
  const server = http.createServer((req, res) => {
    const file = path.join(site, req.url === '/' ? 'index.html' : req.url);
    if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await launch(), errors = [];
  try {
    const page = await browser.page((method, p) => {
      if (method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      if (method === 'Network.responseReceived' && p.response.status >= 400) errors.push(`${p.response.status} ${p.response.url}`);
    });
    const run = async (expression) => (await page.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
    const until = async (expression) => { for (let i = 0; i < 100; i++) { if (await run(expression)) return; await new Promise((r) => setTimeout(r, 50)); } assert.fail(`timed out: ${expression}; status: ${await run('document.getElementById("status").textContent')}`); };
    const upload = async (name, entries) => {
      const file = path.join(tmp, name);
      fs.writeFileSync(file, zip(entries));
      const { root: doc } = await page.send('DOM.getDocument'), { nodeId } = await page.send('DOM.querySelector', { nodeId: doc.nodeId, selector: '#file' });
      await page.send('DOM.setFileInputFiles', { nodeId, files: [file] });
    };
    for (const domain of ['Page', 'Runtime', 'Network', 'DOM']) await page.send(`${domain}.enable`);
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 2000, deviceScaleFactor: 1, mobile: true });
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
    const total = Object.keys(NETWORKS).length, status = 'document.getElementById("status").textContent';
    await until('document.querySelectorAll("#samples button").length > 0');
    await run('document.querySelector("#samples button").click()');
    await until(`${status}.includes("${total} of ${total} networks OK")`);

    await run('window.saved = []; URL.createObjectURL = (b) => { saved.push(b); return "data:,"; }; document.getElementById("all").click()');
    const all = await unzip(Buffer.from(await run('saved[0].arrayBuffer().then((b) => btoa(Array.from(new Uint8Array(b), (c) => String.fromCharCode(c)).join("")))'), 'base64'));
    assert.equal(all.size, total);

    const html = Buffer.from('<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body><script src="js/a.js"></script></body></html>');
    await upload('nested.zip', [{ name: 'dist/index.html', data: html }, { name: 'dist/js/a.js', data: Buffer.from('Playable.onReady(() => Playable.cta());') }]);
    await until(`${status}.startsWith("nested.zip: ${total} of ${total}")`);
    await upload('bad.zip', [{ name: 'readme.txt', data: Buffer.from('x') }]);
    await until(`${status}.includes("no index.html")`);
    assert.equal(await run('document.getElementById("all").disabled'), true);

    assert.equal(await run('document.querySelectorAll("#showcase iframe").length'), 3);
    assert.equal(await run('document.documentElement.scrollWidth <= innerWidth'), true, 'no sideways scroll on a phone');
    if (process.env.PF_SHOT) {
      await run('document.querySelector("#samples button").click()');
      await new Promise((r) => setTimeout(r, 1500));
      fs.writeFileSync(process.env.PF_SHOT, Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'));
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); fs.rmSync(tmp, { recursive: true }); }
});
