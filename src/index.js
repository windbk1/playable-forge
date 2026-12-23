import fs from 'node:fs';
import path from 'node:path';
import { NETWORKS, pack, validate, networkOf } from './core.js';
import { inlineBuild, listPlayables, readPlayable } from './files.js';
import { optimizeToSize } from './media.js';

/** Build one playable per network. Returns [{ network, file, bytes, maxBytes, issues, ok }]. */
export function build({ input, outDir, networks = Object.keys(NETWORKS), entry = 'index.html', storeUrl = '', name = 'playable', orientation = 'both', targetBytes, maxImage }) {
  const base = targetBytes || maxImage ? optimizeToSize(input, entry, { targetBytes, maxImage }).html : inlineBuild(input, entry);
  fs.mkdirSync(outDir, { recursive: true });
  return networks.map((key) => {
    const { data, format, ...result } = pack(base, key, { storeUrl, orientation });
    const file = path.join(outDir, `${name}-${key}.${format}`);
    fs.writeFileSync(file, data);
    return { ...result, file };
  });
}

/** Run the static network rules on packaged playables made by any tool. */
export async function validatePlayables(target, { network } = {}) {
  const out = [];
  for (const file of listPlayables(target)) {
    const key = network ?? networkOf(file);
    if (!key) throw new Error(`cannot tell the network of ${file}: name it like playable-applovin.html or pass --networks`);
    const p = await readPlayable(file), issues = validate(p, key);
    out.push({ network: key, file, bytes: p.bytes, maxBytes: NETWORKS[key].maxBytes, issues, ok: !issues.some((i) => i.level === 'error') });
  }
  return out;
}

export { NETWORKS, applyNetwork, validate, zip, unzip } from './core.js';
export { inlineBuild } from './files.js';
export { testPlayables } from './test.js';
export { analyzeVideo, cropSprites, probe, specSkeleton } from './video.js';
export { removeBackground, dropSpecks, maskCircle, trim, palette, encodePng } from './image.js';
export { createOptimizer, optimizeToSize, trimAudio } from './media.js';
export { initPlayable, listTemplates, writeSpec } from './init.js';
