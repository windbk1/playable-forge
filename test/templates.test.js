import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initPlayable, listTemplates, build, validatePlayables, NETWORKS } from '../src/index.js';

const MB = 1024 * 1024;
for (const template of listTemplates()) {
  test(`template ${template} passes every network under 2 MB`, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pft-')), out = path.join(dir, 'out');
    initPlayable(path.join(dir, 'game'), { template });
    const built = build({ input: path.join(dir, 'game'), outDir: out, storeUrl: 'https://example.com/app' });
    assert.equal(built.length, Object.keys(NETWORKS).length);
    for (const r of [...built, ...await validatePlayables(out)]) {
      assert.deepEqual(r.issues, [], `${r.network}: ${JSON.stringify(r.issues)}`);
      assert.ok(r.bytes < 2 * MB);
    }
    fs.rmSync(dir, { recursive: true });
  });
}
