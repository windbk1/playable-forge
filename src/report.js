import fs from 'node:fs';
import path from 'node:path';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ICON = { ok: '✓', warn: '!', error: '✗' };
const line = (level, text) => `<li class="${level}"><b>${ICON[level]}</b> ${esc(text)}</li>`;

export function writeReport(dir, report) {
  fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 2));
  const cards = report.results.map((r) => `<section><h2><span class="tag ${r.ok ? 'ok' : 'error'}">${r.ok ? 'PASS' : 'FAIL'}</span> ${esc(r.label)}
<small>${esc(path.basename(r.file))} · ${(r.bytes / 1024).toFixed(0)} KB${r.maxBytes ? ` of ${r.maxBytes / 1024} KB` : ''}</small></h2>
<ul>${r.issues.map((i) => line(i.level, `${i.rule}: ${i.message}`)).join('')}</ul>
<div class="runs">${r.runs.map((x) => `<div><h3>${x.orientation} <small>first frame ${x.firstFrame ?? '–'} ms</small></h3>
<div class="shots ${x.orientation}">${Object.entries(x.shots).map(([k, f]) => `<figure><img loading="lazy" src="${esc(f)}" alt="${k}"><figcaption>${k}</figcaption></figure>`).join('')}</div>
<ul>${x.checks.map((c) => line(c.level, c.name + (c.detail ? `: ${c.detail}` : ''))).join('')}</ul></div>`).join('')}</div></section>`).join('');
  fs.writeFileSync(path.join(dir, 'report.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Playable report</title>
<style>:root{color-scheme:light dark}body{font:15px/1.5 system-ui;margin:24px auto;max-width:1100px;padding:0 16px}section{border:1px solid #8884;border-radius:12px;padding:16px;margin:16px 0}
h1,h2,h3{margin:0 0 8px}h2{font-size:18px}h3{font-size:14px;text-transform:capitalize}small{font-weight:400;opacity:.65}ul{list-style:none;padding:0;margin:8px 0}
.runs{display:flex;flex-wrap:wrap;gap:24px}.shots{display:flex;gap:8px}.shots figure{margin:0}.shots img{display:block;border-radius:8px;height:240px}.landscape img{height:110px}figcaption{font-size:12px;opacity:.65}
li.ok b{color:#1a9c4b}li.warn b,li.warn{color:#b7791f}li.error b,li.error{color:#d43c3c}.tag{color:#fff;border-radius:6px;padding:2px 8px;font-size:12px}.tag.ok{background:#1a9c4b}.tag.error{background:#d43c3c}</style></head>
<body><h1>${report.ok ? 'All playables passed' : 'Some playables failed'}</h1><p>${report.results.filter((r) => r.ok).length} of ${report.results.length} passed · ${esc(report.generated)}</p>${cards}</body></html>`);
}
