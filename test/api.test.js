import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as api from '../src/index.js';
import * as core from '../src/core.js';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the public API is frozen: removing or renaming an export is a major release', () => {
  assert.deepEqual(Object.keys(api).sort(), ['NETWORKS', 'analyzeVideo', 'applyNetwork', 'build', 'createOptimizer', 'cropSprites', 'dropSpecks', 'encodePng', 'initPlayable', 'inlineBuild',
    'listTemplates', 'maskCircle', 'optimizeToSize', 'palette', 'probe', 'removeBackground', 'specSkeleton', 'testPlayables', 'trim', 'trimAudio', 'unzip', 'validate', 'validatePlayables', 'writeSpec', 'zip'].sort());
  assert.deepEqual(Object.keys(core).sort(), ['NETWORKS', 'applyNetwork', 'inlineFiles', 'networkOf', 'pack', 'unzip', 'validate', 'zip']);
});

test('types and docs cover every export and network', () => {
  const types = read('types/index.d.ts') + read('types/core.d.ts'), docs = read('docs/api.md'), table = read('docs/networks.md');
  for (const name of new Set([...Object.keys(api), ...Object.keys(core)])) assert.match(types, new RegExp(`\\b${name}\\b`), `types: ${name}`);
  for (const name of Object.keys(api)) assert.match(docs, new RegExp(`\\b${name}\\b`), `docs/api.md: ${name}`);
  for (const [key, n] of Object.entries(api.NETWORKS)) {
    const row = table.split('\n').find((l) => l.startsWith(`| \`${key}\``));
    assert.ok(row, `docs/networks.md: ${key}`);
    assert.ok(row.includes(n.verified ?? 'unverified'), `${key}: verified date`);
    if (n.doc) assert.ok(row.includes(n.doc), `${key}: spec link`);
    assert.match(types, new RegExp(`'${key}'`));
  }
});

test('the browser core imports nothing from Node', () => {
  for (const f of ['core', 'inline', 'networks', 'validate', 'zip']) assert.doesNotMatch(read(`src/${f}.js`), /from 'node:|\bprocess\./, f);
});
