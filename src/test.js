import fs from 'node:fs';
import path from 'node:path';
import { NETWORKS } from './networks.js';
import { validate, networkOf } from './validate.js';
import { listPlayables, readPlayable } from './files.js';
import { launch } from './browser.js';
import { installMocks, mraidMock } from './mocks.js';
import { writeReport } from './report.js';

const ORIGIN = 'https://playable.test/';
const VIEWS = { portrait: [390, 844], landscape: [844, 390] };
const CTA_CALLS = {
  mraid: ['mraid.open'], mintegral: ['install'], exitapi: ['ExitApi.exit'], fb: ['FbPlayableAd.onCTAClick'], pangle: ['openAppStore'],
  liftoff: ['postMessage:download'], none: ['window.open', 'mraid.open'],
};
const END_CALLS = { mintegral: 'gameEnd', liftoff: 'postMessage:complete' };
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', webp: 'image/webp', mp3: 'audio/mpeg' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function play(browser, { files, entry, api, hosts, orientation, timeout, shot }) {
  const [w, h] = VIEWS[orientation], errors = [], external = new Set(), shots = {};
  const reply = (s, requestId, body, type, code = 200) => s('Fetch.fulfillRequest', {
    requestId, responseCode: code, responseHeaders: [{ name: 'Content-Type', value: type }, { name: 'Access-Control-Allow-Origin', value: '*' }], body: Buffer.from(body).toString('base64'),
  });
  const page = await browser.page((method, p, s) => {
    if (method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description?.split('\n')[0] ?? p.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
    if (method === 'Fetch.requestPaused') {
      const { url } = p.request, local = url.startsWith(ORIGIN) ? decodeURIComponent(url.slice(ORIGIN.length).split(/[?#]/)[0]) : null;
      let done;
      if (local === 'mraid.js' && api === 'mraid') done = reply(s, p.requestId, `(${mraidMock})()`, MIME.js);
      else if (local !== null && files.has(local)) done = reply(s, p.requestId, files.get(local), MIME[local.split('.').pop()] ?? 'application/octet-stream');
      else if (hosts.includes(url)) done = reply(s, p.requestId, api === 'exitapi' ? "window.ExitApi={exit(){__pf.calls.push({name:'ExitApi.exit',args:[],inputs:__pf.inputs,t:performance.now()})}}" : '', MIME.js);
      else {
        if (local === null) external.add(url);
        else if (local !== 'favicon.ico') errors.push(`missing file: ${local}`);
        done = reply(s, p.requestId, '', 'text/plain', 404);
      }
      done.catch(() => {}); // the page may close while a request is in flight
    }
  });
  const run = async (expression) => {
    const r = await page.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const mouse = (type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const tap = async (x, y) => { await mouse('mousePressed', x, y); await sleep(30); await mouse('mouseReleased', x, y); };
  const drag = async (pts) => {
    await mouse('mousePressed', ...pts[0]);
    for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 6; k++) {
      await mouse('mouseMoved', pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 6, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 6); await sleep(16);
    }
    await mouse('mouseReleased', ...pts.at(-1));
  };
  const snap = async (name) => {
    const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
    shots[name] = shot(`${orientation}-${name}`, Buffer.from(data, 'base64'));
  };
  const calls = () => run('__pf.calls');
  const ctas = CTA_CALLS[api], isCta = (c) => ctas.includes(c.name);

  try {
    await Promise.all([
      page.send('Page.enable'), page.send('Runtime.enable'), page.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] }),
      page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }),
      page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${installMocks})(${JSON.stringify(api)})` }),
    ]);
    await page.send('Page.navigate', { url: ORIGIN + entry });
    let firstFrame = null;
    for (const until = Date.now() + 5000; firstFrame === null && Date.now() < until; await sleep(50)) firstFrame = await run(`performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null`);
    await sleep(500);
    await snap('start');
    const early = (await calls()).filter(isCta);

    const guided = await run('!!window.PlayableTest'), deadline = Date.now() + timeout;
    let ended = false, mid = false;
    if (guided) {
      while (Date.now() < deadline) {
        const s = await run('({ ended: PlayableTest.ended(), progress: PlayableTest.progress(), hint: PlayableTest.hint() })');
        if (s.ended) { ended = true; break; }
        if (!mid && s.progress >= 0.4) { await snap('mid'); mid = true; }
        if (s.hint) await (s.hint.type === 'tap' ? tap(s.hint.x, s.hint.y) : drag(s.hint.path));
        await sleep(120);
      }
    } else {
      // Unknown game: press visible buttons, then tap and swipe over a grid until the store or end event fires.
      const buttons = await run(`[...document.querySelectorAll('button,a,[onclick],[role=button]')].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height).map(r=>[r.x+r.width/2,r.y+r.height/2])`);
      const grid = Array.from({ length: 35 }, (_, i) => [(i * 3 % 5 + 0.5) * w / 5, (i * 2 % 7 + 0.5) * h / 7]);
      const until = Math.min(deadline, Date.now() + 15000);
      for (let i = 0; Date.now() < until && !(await calls()).some(isCta); i++) {
        const at = i < buttons.length ? buttons[i] : grid[(i - buttons.length) % grid.length];
        if (i % 3 === 2) await drag([at, [w / 2, h / 2]]);
        else { await tap(...at); await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at[0], y: at[1] }] }); await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
        if (i === 4) { await snap('mid'); mid = true; }
        await sleep(60);
      }
      ended = (await calls()).some((c) => c.name === 'Playable.gameEnd' || c.name === END_CALLS[api]);
    }
    if (!mid) await snap('mid');
    await sleep(700);
    await snap('end');
    if (guided && ended) { const [x, y] = await run('PlayableTest.cta()'); await tap(x, y); await sleep(150); }

    const log = await calls(), checks = [];
    const check = (name, ok, detail, level = 'error') => checks.push({ name, ok, level: ok ? 'ok' : level, detail: ok ? '' : detail });
    const slow = firstFrame === null || firstFrame > 3000;
    check('no console errors', !errors.length, [...new Set(errors)].slice(0, 5).join(' | '));
    check('no external requests', !external.size, [...external].slice(0, 5).join(' | '));
    check('first frame under 1 s', firstFrame !== null && firstFrame < 1000, firstFrame === null ? 'nothing painted in 5 s' : `${Math.round(firstFrame)} ms`, slow ? 'error' : 'warn');
    if (guided) check('reaches the end card', ended, `not reached in ${timeout / 1000} s of auto-play`);
    check('store never opens by itself', !early.length, `${early[0]?.name} called with no input`);
    check('CTA opens the store', log.some((c) => isCta(c) && c.inputs > 0), `${ctas.join(' / ')} was never called`);
    const native = END_CALLS[api];
    check('gameEnd fired', log.some((c) => c.name === (native ?? 'Playable.gameEnd')), `${native ?? 'Playable.gameEnd'} was never called`, native ? 'error' : 'warn');
    return { orientation, firstFrame: firstFrame && Math.round(firstFrame), guided, checks, calls: log, shots, ok: checks.every((c) => c.level !== 'error') };
  } finally { await page.close(); }
}

/** Play packaged playables in headless Chrome with mocked ad APIs. Writes report.html, report.json and shots/ to outDir. */
export async function testPlayables(target, { outDir = 'playable-report', network, orientations = Object.keys(VIEWS), concurrency = 4, timeout = 60000, chrome } = {}) {
  const jobs = [], results = [];
  fs.mkdirSync(path.join(outDir, 'shots'), { recursive: true });
  for (const file of listPlayables(target)) {
    const key = network ?? networkOf(file), n = NETWORKS[key], p = await readPlayable(file);
    const issues = key ? validate(p, key) : [];
    const result = { file, network: key, label: n?.label ?? 'Generic HTML', bytes: p.bytes, maxBytes: n?.maxBytes ?? null, issues, runs: [], ok: true };
    results.push(result);
    const entry = p.format === 'html' ? 'index.html' : n?.entry ?? 'index.html';
    if (!p.files.has(entry)) continue;
    orientations.forEach((orientation, i) => jobs.push(async (browser) => {
      const shot = (name, data) => { const rel = `shots/${path.basename(file).replace(/\W+/g, '-')}-${name}.jpg`; fs.writeFileSync(path.join(outDir, rel), data); return rel; };
      result.runs[i] = await play(browser, { files: p.files, entry, api: n?.api ?? 'none', hosts: n?.hosts ?? [], orientation, timeout, shot });
    }));
  }
  if (jobs.length) {
    const browser = await launch(chrome);
    try { await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, async () => { while (jobs.length) await jobs.shift()(browser); })); }
    finally { await browser.close(); }
  }
  for (const r of results) r.ok = !r.issues.some((i) => i.level === 'error') && r.runs.every((x) => x.ok);
  const report = { ok: results.every((r) => r.ok), generated: new Date().toISOString(), results };
  writeReport(outDir, report);
  return report;
}
