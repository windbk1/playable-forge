# Node API

```js
import { build, inlineBuild, applyNetwork, NETWORKS, zip, analyzeVideo, initPlayable } from 'playable-forge';
```

| function | returns |
|---|---|
| `build({ input, outDir, networks?, entry?, storeUrl?, name? })` | `[{ network, file, bytes, maxBytes, ok }]` |
| `inlineBuild(dir, entry = 'index.html')` | single self-contained HTML string |
| `applyNetwork(html, networkKey, { storeUrl? })` | HTML with the network's tags + `Playable` shim |
| `zip([{ name, data: Buffer }])` | `Buffer` (stored, uncompressed zip) |
| `analyzeVideo(file, outDir, { frames?, width? })` | video info; writes frames, sheet, `video.json`, `spec.json` |
| `initPlayable(dir, { template?, spec? })` | `dir` |
| `NETWORKS` | `{ [key]: { label, maxBytes, format: 'html'\|'zip', head, shim } }` |

Full types: [`types/index.d.ts`](../types/index.d.ts).

## How inlining works
- `<script src>` and `<link rel="stylesheet">` pointing at local files are replaced by inline tags; remote URLs are left alone.
- Any other file in the build dir is turned into a data URI wherever its relative path appears in quotes or `url()` in HTML, JS or CSS (`'img/a.png'`, `"./img/a.png"`, `url(img/a.png)`).
- Paths built at runtime (`'img/' + name + '.png'`) are **not** found. Use literal paths, or a manifest object of literal paths.
