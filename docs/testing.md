# Testing playables

```bash
npx playable-forge test playables     # a folder, or one .html / .zip
```
Opens every package in headless Chrome, plays it in portrait and landscape, and writes `playable-report/report.html` (screenshots at the start, middle and end), `report.json` and the shots. Works on playables made by any tool.

Needs Chrome, Chromium or chrome-headless-shell. Set `CHROME_PATH` to choose one, or install:
```bash
npx @puppeteer/browsers install chrome-headless-shell@stable --path ~/.cache/chrome-headless-shell
```

## Checks
| check | fails when |
|---|---|
| no console errors | an exception, `console.error` or a missing file |
| no external requests | anything loads from the internet, except the SDK script the network itself requires |
| first frame under 1 s | warning over 1 s, error over 3 s |
| reaches the end card | auto-play cannot finish the game in `--timeout` seconds |
| store never opens by itself | the store opens with no input |
| CTA opens the store | the network's own call never happens, for example `mraid.open` or `ExitApi.exit` |
| gameEnd fired | warning, or an error on Mintegral and Liftoff, which listen for it |

The [static rules](networks.md#static-rules) run too. Exit code `2` means at least one error; warnings don't fail the run. First-frame time depends on the machine, so rerun with `--concurrency 1` before acting on that warning.

## How it plays
Templates define `window.PlayableTest`, and the test follows it to the end card. Add it to your own game to get the same:
```js
window.PlayableTest = {
  ended: () => state === 'end',
  progress: () => score / goal,                            // 0 to 1
  hint: () => ({ type: 'tap', x: 180, y: 300 }),           // or { type: 'drag', path: [[x, y], …] }, or null
  cta: () => [180, 420],                                   // where the install button is
};
```
Coordinates are screen pixels. Without it, the test presses visible buttons, then taps and swipes around for up to 15 s. That is enough for simple ads, but a harder game may never reach its store button.

## In CI
```yaml
- run: npx @puppeteer/browsers install chrome-headless-shell@stable --path ~/.cache/chrome-headless-shell
- run: npx playable-forge ./dist -s "$STORE_URL" && npx playable-forge test playables
```

## What it does not prove
The ad APIs are mocks and the browser is desktop Chrome. Before a campaign, still run each file through the network's own preview tool and on a real phone.
