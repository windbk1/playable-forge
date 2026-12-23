# Networks

| key | network | output | size limit | CTA call | ready signal |
|---|---|---|---|---|---|
| `applovin` | AppLovin | html | 5 MB | `mraid.open(storeUrl)` | MRAID `viewableChange` |
| `unity` | Unity Ads | html | 5 MB | `mraid.open(storeUrl)` | MRAID `viewableChange` |
| `ironsource` | ironSource | html | 5 MB | `mraid.open(storeUrl)` | MRAID `viewableChange` |
| `mintegral` | Mintegral | zip | 5 MB | `window.install()` | `window.gameReady()` sent on boot |
| `google` | Google Ads | zip | 5 MB | `ExitApi.exit()` | `load` |
| `meta` | Meta | html | 2 MB | `FbPlayableAd.onCTAClick()` | `load` |

`Playable.gameEnd()` calls `window.gameEnd()` on Mintegral. On the other networks it does nothing.

**Networks change their rules.** Before a campaign, run each output through the network's own preview or validator tool. If a row here is outdated, open a "network spec" issue or a PR that links the network's documentation.

## Adding a network
Add an entry in `src/networks.js` (`label`, `maxBytes`, `format`, `head`, `shim: core({ cta, end?, boot })`), add a row here and a test, then open a PR.
