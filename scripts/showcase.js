// Rebuild examples/showcase: gameplay.mp4 -> sprites -> template + game.js -> 11 network files.
// node scripts/showcase.js [name] [out-dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeVideo, cropSprites, initPlayable, build } from '../src/index.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../examples/showcase');
const [only, out = 'playables/showcase'] = process.argv.slice(2);
for (const name of only ? [only] : fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'crops.json')))) {
  const src = path.join(root, name), work = path.join(out, name, 'work'), game = path.join(out, name, 'game');
  fs.rmSync(path.join(out, name), { recursive: true, force: true });
  analyzeVideo(path.join(src, 'gameplay.mp4'), work);
  cropSprites(work, JSON.parse(fs.readFileSync(path.join(src, 'crops.json'), 'utf8')));
  initPlayable(game, { spec: path.join(src, 'playable/spec.json') });
  fs.copyFileSync(path.join(src, 'playable/game.js'), path.join(game, 'game.js'));
  fs.cpSync(path.join(src, 'art'), path.join(game, 'art'), { recursive: true });
  fs.cpSync(path.join(work, 'sprites'), path.join(game, 'art'), { recursive: true });
  const results = build({ input: game, outDir: path.join(out, name), name, storeUrl: 'https://example.com/app' });
  console.log(`${name}: ${results.filter((r) => r.ok).length}/${results.length} networks, ${Math.max(...results.map((r) => r.bytes)) >> 10} KB max`);
}
