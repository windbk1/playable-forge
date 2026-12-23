// Tiny Chrome DevTools Protocol client over --remote-debugging-pipe: no websocket, no puppeteer.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

function findIn(dir, names, depth = 5) {
  if (depth < 0 || !fs.existsSync(dir)) return null;
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => b.name.localeCompare(a.name, 'en', { numeric: true }));
  const hit = entries.find((e) => e.isFile() && names.includes(e.name));
  if (hit) return path.join(dir, hit.name);
  for (const e of entries) if (e.isDirectory()) { const f = findIn(path.join(dir, e.name), names, depth - 1); if (f) return f; }
  return null;
}

export function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = path.join(os.homedir(), '.cache'), shell = ['chrome-headless-shell', 'chrome-headless-shell.exe'];
  const cached = findIn(path.join(cache, 'chrome-headless-shell'), shell) ?? findIn(path.join(cache, 'puppeteer', 'chrome-headless-shell'), shell);
  if (cached) return cached;
  const onPath = (process.env.PATH ?? '').split(path.delimiter).flatMap((d) => ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map((n) => path.join(d, n)));
  const found = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', ...onPath,
  ].find((f) => fs.existsSync(f));
  if (!found) throw new Error('Chrome not found. Set CHROME_PATH or run: npx @puppeteer/browsers install chrome-headless-shell@stable --path ~/.cache/chrome-headless-shell');
  return found;
}

const FLAGS = `--headless --remote-debugging-pipe --mute-audio --disable-audio-output --no-first-run --no-default-browser-check
--disable-background-networking --disable-component-update --disable-sync --disable-extensions --disable-default-apps --disable-breakpad
--disable-crash-reporter --disable-domain-reliability --disable-client-side-phishing-detection --disable-background-timer-throttling
--disable-renderer-backgrounding --disable-backgrounding-occluded-windows
--disable-features=Translate,OptimizationHints,MediaRouter,AutofillServerCommunication,CertificateTransparencyComponentUpdater,InterestFeedContentSuggestions
--metrics-recording-only --password-store=basic --use-mock-keychain --hide-scrollbars`.split(/\s+/);

export async function launch(chrome = findChrome()) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-chrome-'));
  const args = [...FLAGS, `--user-data-dir=${profile}`];
  if (process.platform === 'darwin') args.push('--use-angle=metal', '--enable-gpu');
  // CI containers and root have no usable sandbox.
  if (process.platform === 'linux' && (process.env.CI || process.getuid() === 0)) args.push('--no-sandbox', '--disable-dev-shm-usage');
  const child = spawn(chrome, [...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const [, , , input, output] = child.stdio, pending = new Map(), listeners = new Map();
  let id = 0, chunks = [], dead = null;
  const fail = (e) => { dead ??= e; for (const p of pending.values()) p.reject(dead); pending.clear(); };
  child.on('error', fail);
  child.on('exit', (code) => fail(new Error(`browser exited (${code})`)));
  input.on('error', fail);
  output.on('data', (d) => {
    for (let i; (i = d.indexOf(0)) >= 0; d = d.subarray(i + 1)) {
      chunks.push(d.subarray(0, i));
      const m = JSON.parse(Buffer.concat(chunks).toString()); chunks = [];
      if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p?.reject(new Error(`${p.method}: ${m.error.message}`)) : p?.resolve(m.result); }
      else listeners.get(m.sessionId)?.(m.method, m.params);
    }
    chunks.push(d);
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (dead) return reject(dead);
    pending.set(++id, { resolve, reject, method });
    input.write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });

  return {
    async page(onEvent) {
      const { browserContextId } = await send('Target.createBrowserContext');
      const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const s = (method, params) => send(method, params, sessionId);
      listeners.set(sessionId, (method, params) => onEvent(method, params, s));
      return { send: s, async close() { listeners.delete(sessionId); await send('Target.disposeBrowserContext', { browserContextId }); } };
    },
    async close() {
      if (!dead) {
        const gone = new Promise((r) => child.once('exit', r)), timer = setTimeout(() => child.kill('SIGKILL'), 3000);
        send('Browser.close').catch(() => {}); // the pipe closes before a reply arrives
        await gone; clearTimeout(timer);
      }
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    },
  };
}
