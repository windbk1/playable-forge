// Browser-safe entry point: everything here runs without Node (used by the demo site).
import { inlineFiles } from './inline.js';
import { NETWORKS, applyNetwork } from './networks.js';
import { validate, networkOf } from './validate.js';
import { zip, unzip } from './zip.js';

export { inlineFiles, NETWORKS, applyNetwork, validate, networkOf, zip, unzip };

/** Package one inlined HTML string for a network. Returns { network, format, data, bytes, maxBytes, issues, ok }. */
export function pack(base, network, { storeUrl = '', orientation = 'both' } = {}) {
  if (!['both', 'portrait', 'landscape'].includes(orientation)) throw new Error(`orientation must be both, portrait or landscape, got "${orientation}"`);
  const enc = (s) => new TextEncoder().encode(s), html = enc(applyNetwork(base, network, { storeUrl })), n = NETWORKS[network];
  const files = new Map([[n.format === 'zip' ? n.entry ?? 'index.html' : 'index.html', html]]);
  for (const [name, text] of Object.entries(n.files?.({ orientation }) ?? {})) files.set(name, enc(text));
  const data = n.format === 'zip' ? zip([...files].map(([name, d]) => ({ name, data: d }))) : html;
  const issues = validate({ files, bytes: data.length, format: n.format }, network);
  return { network, format: n.format, data, bytes: data.length, maxBytes: n.maxBytes, issues, ok: !issues.some((i) => i.level === 'error') };
}
