# Networks

| key | network | output | limit | CTA call | end event | spec | last verified |
|---|---|---|---|---|---|---|---|
| `applovin` | AppLovin | html | 5 MB | `mraid.open(url)` | | [spec](https://support.applovin.com/en/growth/promoting-your-apps/creatives/best-practices-and-guidelines) | 2026-12-23 |
| `unity` | Unity Ads | html | 5 MB | `mraid.open(url)` | | [spec](https://docs.unity.com/en-us/user-acquisition/creatives/specifications/playable) | 2026-12-23 |
| `google` | Google Ads | zip, ≤512 files | 5 MB | `ExitApi.exit()` | | [spec](https://support.google.com/google-ads/answer/9981650) | 2026-12-23 |
| `meta` | Meta | html | 2 MB | `FbPlayableAd.onCTAClick()` | | [spec](https://developers.facebook.com/docs/app-ads/formats/playable-ad) | 2026-12-23 |
| `tiktok` | TikTok / Pangle | zip + `config.json` | 5 MB | `openAppStore()` | | [spec](https://ads.tiktok.com/help/article/how-to-create-tiktok-pangle-playable-ads) | 2026-12-23 |
| `ironsource` | ironSource | html | 5 MB | `mraid.open(url)` | | none found | **unverified** |
| `mintegral` | Mintegral | zip | 5 MB | `install()` | `gameEnd()` | none found | **unverified** |
| `liftoff` | Liftoff (Vungle) | zip with `ad.html` | 5 MB | `postMessage('download')` | `postMessage('complete')` | [page](https://support.vungle.com/hc/en-us/articles/360061060131) | **unverified** |
| `moloco` | Moloco | html | 2 MB | `FbPlayableAd.onCTAClick()` | | [page](https://help.moloco.com/hc/articles/24124525963799) | **unverified** |
| `snapchat` | Snapchat | html | 5 MB | `snapchatCta()` → `mraid.open(url)` | | [PlayCanvas docs](https://developer.playcanvas.com/user-manual/editor/publishing/playable-ads/snapchat-playable-ads/) | **unverified** |
| `digitalturbine` | Digital Turbine | html | 2 MB | `mraid.open(url)` | | [docs home](https://docs.digitalturbine.com) | **unverified** |

**Unverified** means no official page with the full rules could be read, so the row comes from third-party tools and docs. Those packages pass our own tests, but ask your account manager for the current spec before you spend on them.

Notes:
- Meta also takes a zip up to 5 MB with at most 100 files. We build the 2 MB html; `--validate-only` accepts both.
- Mintegral also expects `gameReady()`, which the package sends on boot.
- On Liftoff, never send `complete` and `download` at the same moment. `Playable.gameEnd()` belongs at the end of play, not in the CTA handler.
- **Networks change their rules.** Run each output through the network's own preview tool before a campaign. If a row is outdated, open an issue or PR that links the network's page.

## Static rules
Every build is checked against these, and so is any finished playable with `playable-forge <file|dir> --validate-only`:

| rule | |
|---|---|
| `size`, `format`, `file-count` | over the limit, wrong file type, too many files |
| `zip-layout` | the entry file is not at the zip root |
| `external-url`, `missing-file` | loads something from the internet, or a file that is not in the package |
| `cta`, `game-end` | the network's store or end call is nowhere in the code |
| `sdk-tag`, `mraid-tag` | the network's script tag is missing, or `mraid.js` is used where it does not belong |
| `doctype`, `html-tags`, `ad-meta` | Google only |
| `config` | TikTok only: `config.json` with `playable_orientation` |
| `viewport` | warning: no viewport meta tag |

These read the code without running it, so URLs built at runtime are only caught by [`playable-forge test`](testing.md).

## Adding a network
1. Add an entry in `src/networks.js`: `label`, `maxBytes`, `format`, `api`, `cta`, `head`, `shim`, `doc` and `verified` (the date you read the page, or `null`).
2. If its store call is new, add a mock in `src/mocks.js` and the call name in `src/test.js`.
3. Add a row here and open a PR that links the network's page. The tests cover every entry automatically.
