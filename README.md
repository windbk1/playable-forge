# playable-forge

Turn any HTML5 game build (Phaser, PixiJS, Three.js, Cocos, Unity WebGL-lite, plain canvas…) into
ready-to-upload **playable ads** for every major network — with one command and zero dependencies.

```
npx playable-forge ./dist -s "https://apps.apple.com/app/id123"
OK   AppLovin      812 KB /   5120 KB  playables/playable-applovin.html
OK   Unity Ads     812 KB /   5120 KB  playables/playable-unity.html
OK   ironSource    812 KB /   5120 KB  playables/playable-ironsource.html
OK   Mintegral     812 KB /   5120 KB  playables/playable-mintegral.zip
OK   Google Ads    813 KB /   5120 KB  playables/playable-google.zip
FAIL Meta          812 KB /   2048 KB  ...   (exit code 2 when any build is over limit)
```

## What it does
1. **Inlines** every `<script src>`, stylesheet and asset (images, audio, fonts, json, wasm) into one HTML file as data URIs.
2. **Injects a per-network shim** (MRAID, `install()`/`gameEnd()`, `ExitApi`, `FbPlayableAd`) behind one tiny API.
3. **Checks size limits** per network and **zips** where the network wants a zip.

## One API in your game
```js
Playable.onReady(() => startGame());   // fires when the ad is viewable
Playable.cta();                        // "Install" button — routed to the right network call
Playable.gameEnd();                    // tell the network the playable finished (where supported)
```

## Networks
| key | network | output | limit |
|---|---|---|---|
| applovin | AppLovin | html + mraid | 5 MB |
| unity | Unity Ads | html + mraid | 5 MB |
| ironsource | ironSource | html + mraid | 5 MB |
| mintegral | Mintegral | zip | 5 MB |
| google | Google Ads | zip + ExitApi | 5 MB |
| meta | Meta | html | 2 MB |

Network specs change — PRs updating a shim or limit are very welcome.

## Programmatic
```js
import { build } from 'playable-forge';
build({ input: 'dist', outDir: 'playables', networks: ['applovin', 'meta'], storeUrl });
```

## Limits (v0.1)
- Asset references are found by exact relative path in quotes or `url()`; paths built at runtime by string concat are not rewritten.
- Zips are stored (uncompressed); networks measure the unpacked size anyway.

MIT
