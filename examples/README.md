# Examples

Every example below is tested in headless Chrome against mocked network APIs, with all 6 network outputs checked. See [Results](#results).

## 1. `hello`: package an existing build

The smallest possible build: HTML, CSS, JS and one image.

<img src="../docs/images/hello.png" width="210" alt="hello example">

```
examples/hello/
├── index.html      # <link href="style.css">, <img src="img/logo.svg">, <script src="main.js">
├── style.css
├── main.js         # Playable.onReady(() => cta.onclick = () => Playable.cta())
└── img/logo.svg
```

Run it from the repo root:
```bash
npx playable-forge examples/hello -o out/hello -s https://example.com/app
```
```text
OK   AppLovin         2 KB /   5120 KB  out/hello/playable-applovin.html
OK   Unity Ads        2 KB /   5120 KB  out/hello/playable-unity.html
OK   ironSource       2 KB /   5120 KB  out/hello/playable-ironsource.html
OK   Mintegral        2 KB /   5120 KB  out/hello/playable-mintegral.zip
OK   Google Ads       2 KB /   5120 KB  out/hello/playable-google.zip
OK   Meta             2 KB /   5120 KB  out/hello/playable-meta.html
```
Open `out/hello/playable-meta.html` straight from disk. The CSS, JS and SVG are all inlined, so nothing else is loaded.

**Key point:** `index.html` stubs `Playable` for local dev with `window.Playable ??= {...}`. In packaged builds the network shim defines `Playable` first, so the stub is skipped.

## 2. `templates/basic`: full tap game with tutorial and end card

| Playing | End card |
|---|---|
| <img src="../docs/images/basic-play.png" width="210" alt="gameplay"> | <img src="../docs/images/basic-endcard.png" width="210" alt="end card"> |

```bash
npx playable-forge init my-playable      # copy the template
npx serve my-playable                    # play it locally
npx playable-forge my-playable -s https://example.com/app
```
- `spec.js`: title, colors, tutorial text, `winAfterActions: 5`, `maxSeconds: 25`, end card text
- `game.js`: tap the stars. Each hit calls `R.action()`, and after 5 hits the end card shows
- The **PLAY NOW** button calls `Playable.cta()`, which routes to the right API for each network

Change the mechanic by editing only `game.js`. See [docs/templates.md](../docs/templates.md).

## 3. From a gameplay video

```bash
npx playable-forge video gameplay.mp4 -o work      # frames + sheet.jpg + spec.json
# fill work/spec.json (or let an AI agent do it, see docs/video-to-playable.md)
npx playable-forge init work/game --spec work/spec.json
npx playable-forge work/game -o work/out -s <store-url>
```

## Results
Each playable was opened at 390×844 with mocked `mraid`, `install`/`gameReady`/`gameEnd`, `ExitApi` and `FbPlayableAd`. The test then played it (5 taps for `basic`) and clicked the CTA:

| network | hello CTA call | basic calls | console errors |
|---|---|---|---|
| AppLovin | `mraid.open` | `mraid.open` | 0 |
| Unity Ads | `mraid.open` | `mraid.open` | 0 |
| ironSource | `mraid.open` | `mraid.open` | 0 |
| Mintegral | `gameReady`, `install` | `gameReady`, `gameEnd`, `install` | 0 |
| Google Ads | `ExitApi.exit` | `ExitApi.exit` | 0 |
| Meta | `FbPlayableAd.onCTAClick` | `FbPlayableAd.onCTAClick` | 0 |

The only external request is `exitapi.js` in the Google build, which Google requires. This check becomes the `playable-forge test` command in [v0.4](../docs/roadmap.md).
