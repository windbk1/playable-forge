# Getting started

Requirements: Node 18+. `ffmpeg` only for `video` and `audio`, Chrome only for `test`.

```bash
npm i -D playable-forge        # or run with npx
```

## 1. Package an existing HTML5 build
```bash
npx playable-forge ./dist -s "https://apps.apple.com/app/id123"
```
Produces one file per network in `./playables` and exits with code 2 if any breaks that network's [rules](networks.md#static-rules).

Then play them all automatically:
```bash
npx playable-forge test playables     # screenshots in playable-report/report.html
```

## 2. Wire the CTA in your game
```js
Playable.onReady(start);          // ad is visible
button.onclick = () => Playable.cta();
onWin(() => Playable.gameEnd());
```
`Playable` exists only in packaged builds. In dev, stub it:
```js
window.Playable ??= { cta(){}, gameEnd(){}, onReady(f){ addEventListener('load', f) } };
```

## 3. Start from a template instead
```bash
npx playable-forge init my-playable --template merge
npx serve my-playable          # play it
npx playable-forge my-playable
```

Sixteen mechanics to choose from: [templates.md](templates.md).

## 4. From a gameplay video, with an AI agent
See [video-to-playable.md](video-to-playable.md).

## Examples
Runnable examples with screenshots and test results: [examples/README.md](../examples/README.md).
