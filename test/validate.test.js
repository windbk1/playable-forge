import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { validate, validatePlayables, zip } from '../src/index.js';

const bytes = (s) => new TextEncoder().encode(s);
const page = (body) => `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"><script src="mraid.js"></script></head><body>${body}</body></html>`;
const rules = (html, key = 'applovin') => validate({ files: new Map([['index.html', bytes(html)]]), bytes: html.length, format: 'html' }, key).map((i) => i.rule);

test('a clean MRAID page has no issues', () => assert.deepEqual(rules(page('<script>mraid.open("x")</script>')), []));
test('planted problems are reported', () => {
  assert.deepEqual(rules(page('<p>no store call</p>')), ['cta']);
  assert.ok(rules(page('<img src="https://cdn.example.com/a.png"><script>mraid.open("x")</script>')).includes('external-url'));
  assert.ok(rules(page('<script>mraid.open("x");fetch("data/level.json")</script>')).includes('missing-file'));
  assert.ok(rules(page('<script>mraid.open("x")</script>' + ' '.repeat(6 * 1024 * 1024))).includes('size'));
  assert.throws(() => rules('', 'nope'), /unknown network/);
});
test('zip packages: nested entry and missing TikTok config', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pfz-'));
  const put = (name, files) => fs.writeFileSync(path.join(dir, name), zip(Object.entries(files).map(([n, d]) => ({ name: n, data: Buffer.from(d) }))));
  put('a-google.zip', { 'build/index.html': page('') });
  put('a-tiktok.zip', { 'index.html': page('<script>openAppStore()</script>') });
  const [google, tiktok] = await validatePlayables(dir);
  assert.deepEqual(google.issues.map((i) => i.rule), ['zip-layout']);
  assert.ok(tiktok.issues.some((i) => i.rule === 'config') && !tiktok.ok);
  fs.rmSync(dir, { recursive: true });
});
