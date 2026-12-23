# Examples

Every example is built for all 11 networks and played in headless Chrome by `playable-forge test`, against mocked ad APIs.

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
OK   AppLovin         1 KB /   5120 KB  out/hello/playable-applovin.html
OK   Unity Ads        1 KB /   5120 KB  out/hello/playable-unity.html
OK   ironSource       1 KB /   5120 KB  out/hello/playable-ironsource.html
OK   Mintegral        1 KB /   5120 KB  out/hello/playable-mintegral.zip
OK   Google Ads       2 KB /   5120 KB  out/hello/playable-google.zip
OK   Meta             1 KB /   2048 KB  out/hello/playable-meta.html
```
Open `out/hello/playable-meta.html` straight from disk. The CSS, JS and SVG are all inlined, so nothing else is loaded.

**Key point:** `index.html` stubs `Playable` for local dev with `window.Playable ??= {...}`. In packaged builds the network shim defines `Playable` first, so the stub is skipped.

## 2. Templates: sixteen small games

```bash
npx playable-forge init my-playable --template merge
npx serve my-playable                    # play it locally
npx playable-forge my-playable -s https://example.com/app
npx playable-forge test playables        # auto-play every output
```
Gallery and contract: [docs/templates.md](../docs/templates.md).

## 3. Showcase: gameplay video to playable
Bakery Merge, Reef Sort and UFO Sling, each with its video, crops and finished playable: [docs/showcase.md](../docs/showcase.md).

## Results
Tested 2026-12-23 in portrait and landscape:

| | packages | passed |
|---|---|---|
| 16 templates | 176 | 176 |
| 3 showcase playables | 33 | 33 |

The tests in `test/` repeat a smaller set on every commit. None of these files has been run through the ad networks' own preview tools.
