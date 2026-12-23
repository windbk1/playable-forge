import fs from 'node:fs';
import path from 'node:path';
import { inlineBuild } from './inline.js';
import { NETWORKS, applyNetwork } from './networks.js';
import { zip } from './zip.js';

export { inlineBuild, NETWORKS, applyNetwork, zip };

/** Build one playable per network. Returns [{network, file, bytes, maxBytes, ok}]. */
export function build({ input, outDir, networks = Object.keys(NETWORKS), entry = 'index.html', storeUrl = '', name = 'playable' }) {
  const base = inlineBuild(input, entry);
  fs.mkdirSync(outDir, { recursive: true });
  return networks.map((key) => {
    const n = NETWORKS[key];
    const html = Buffer.from(applyNetwork(base, key, { storeUrl }));
    const data = n.format === 'zip' ? zip([{ name: 'index.html', data: html }]) : html;
    const file = path.join(outDir, `${name}-${key}.${n.format}`);
    fs.writeFileSync(file, data);
    return { network: key, file, bytes: data.length, maxBytes: n.maxBytes, ok: data.length <= n.maxBytes };
  });
}
export { analyzeVideo, probe, specSkeleton } from './video.js';
export { initPlayable, writeSpec } from './init.js';
