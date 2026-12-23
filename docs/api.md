# Node API

```js
import { build, testPlayables } from 'playable-forge';

build({ input: 'dist', outDir: 'playables', storeUrl: 'https://…' });
const report = await testPlayables('playables');
if (!report.ok) process.exit(2);
```

| function | |
|---|---|
| `build({ input, outDir, networks?, entry?, storeUrl?, name?, orientation?, targetBytes?, maxImage? })` | package a folder. Returns `[{ network, file, bytes, maxBytes, issues, ok }]` |
| `validatePlayables(target, { network? })` | static checks on finished files (async) |
| `testPlayables(target, options?)` | play finished files in Chrome, write a report (async) |
| `validate({ files, bytes, format }, network)` | static checks on a package in memory |
| `initPlayable(dir, { template?, spec? })`, `listTemplates()`, `writeSpec(dir, spec)` | start from a template |
| `analyzeVideo(file, outDir, { frames?, width? })`, `probe(file)`, `specSkeleton(info)` | read a video |
| `cropSprites(outDir, crops)` | cut sprites, after `analyzeVideo` |
| `removeBackground`, `dropSpecks`, `maskCircle`, `trim`, `palette`, `encodePng` | work on `{ data, width, height }` RGBA images |
| `optimizeToSize(dir, entry?, { targetBytes?, maxImage? })`, `createOptimizer(options?)`, `trimAudio(input, output, options?)` | shrink media |
| `inlineBuild(dir, entry?)`, `applyNetwork(html, network, { storeUrl? })`, `zip(entries)`, `unzip(bytes)` | the building blocks |
| `NETWORKS` | every network's limits, shim and spec link |

Full types: [`types/index.d.ts`](../types/index.d.ts).

## In the browser
`playable-forge/core` has no Node imports. The [demo site](../site) runs on it.
```js
import { inlineFiles, pack } from 'playable-forge/core';

const html = inlineFiles(new Map([['index.html', bytes]]));   // path → Uint8Array
const { data, issues, ok } = pack(html, 'applovin', { storeUrl });
```

## Stability
From 1.0, semver covers everything on this page, the [CLI](cli.md) options and exit codes, the `Playable` object, `PlayableTest`, and the [template contract](templates.md). Not covered: network limits and shims, which follow the networks and may change in a minor release, wording of messages, and files under `src/` imported directly.

## How inlining works
- `<script src>` and `<link rel="stylesheet">` pointing at local files are replaced by inline tags; remote URLs are left alone.
- Any other file in the build dir is turned into a data URI wherever its relative path appears in quotes or `url()` in HTML, JS or CSS (`'img/a.png'`, `"./img/a.png"`, `url(img/a.png)`).
- Paths built at runtime (`'img/' + name + '.png'`) are **not** found. Use literal paths, or a manifest object of literal paths.
