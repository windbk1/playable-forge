---
name: video-to-playable
description: Turn a gameplay video into a working playable ad for AppLovin, Unity, ironSource, Mintegral, Google and Meta. Use when the user gives a gameplay/ad video and asks for a playable ("make a playable from this video", "làm playable từ video").
---

# Video -> playable

Tools: `npx playable-forge` (Node 18+) and `ffmpeg` on PATH. Work in a `work/` folder.

1. **Read the video cheaply**
   `npx playable-forge video <video.mp4> -o work`
   Look at `work/sheet.jpg` first (one image, tiles left-to-right in time order; each tile's time is in `work/video.json`). Open single `work/frames/NN.jpg` only where the sheet is unclear. Don't send the video or every frame to a model.

2. **Write the spec** — fill every TODO in `work/spec.json`:
   - `hook`: what grabs attention in the first 3 s.
   - `mechanic`: the ONE core action (tap / drag / swipe / connect / merge / aim) and what counts as success.
   - `winAfterActions`: successes until the end card (3–8; playables are 15–30 s).
   - `palette`: colors sampled from the frames; `endCard.title`/`cta`; `storeUrl` if the user gave one.
   Show the user the spec in 5 lines and continue unless they object.

3. **Scaffold**: `npx playable-forge init work/game --spec work/spec.json`

4. **Implement the mechanic** — edit only `work/game/game.js` (`init/update/draw/tap`).
   - Call `R.action()` on every success; `R.end()` on win/fail. The shell handles timer, end card and CTA.
   - Show `R.hand(x, y)` on the first target while `R.tutorial` is true; first interaction must be obvious within 1 s.
   - Art: draw shapes/emoji, or crop sprites from `work/frames/*.jpg` into `work/game/img/` and load with `new Image()` using a literal relative path (`'img/x.png'`) so the packer can inline it.
   - Keep it small: no frameworks unless needed; target < 1.5 MB so Meta (2 MB) passes.

5. **Test**: serve `work/game` (`npx serve work/game`) and play it in a phone-sized viewport: tutorial shows, actions count, end card appears, tapping CTA calls `Playable.cta()`, no console errors.

6. **Package**: `npx playable-forge work/game -o work/out -s <storeUrl>`. All lines must say OK; on FAIL shrink images (webp, smaller size) or audio and rebuild.

7. **Report**: list files in `work/out`, what was verified, what wasn't (each network's own preview tool).
