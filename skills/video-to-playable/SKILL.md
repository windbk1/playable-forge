---
name: video-to-playable
description: Turn a gameplay video into a working playable ad for AppLovin, Unity, Google, Meta, TikTok, Mintegral and other ad networks. Use when the user gives a gameplay/ad video and asks for a playable ("make a playable from this video", "làm playable từ video").
---

# Video -> playable

Tools: `npx playable-forge` (Node 18+), `ffmpeg` on PATH, and Chrome or chrome-headless-shell for the test step. Work in a `work/` folder.

1. **Read the video cheaply**
   `npx playable-forge video <video.mp4> -o work`
   Look at `work/sheet.jpg` first (one image, tiles left-to-right in time order; each tile's time is in `work/video.json`). Open single `work/frames/NN.jpg` only where the sheet is unclear. Don't send the video or every frame to a model.

2. **Write the spec** — fill every TODO in `work/spec.json`:
   - `template`: the closest of `basic` (tap), `drag`, `swipe`, `merge`, `sort`, `aim`, `connect`, `runner-gates`, `match3`, `bubbles`, `blocks`, `stack`, `parking`, `slice`, `memory`, `hole`.
   - `hook`: what grabs attention in the first 3 s.
   - `mechanic`: the ONE core action and what counts as success.
   - `winAfterActions`: successes until the end card (3–8; playables are 15–30 s).
   - `palette`: already read from the video, adjust only if text is hard to read; `endCard.title`/`lose`/`cta`; `storeUrl` if the user gave one.
   Show the user the spec in 5 lines and continue unless they object.

3. **Scaffold**: `npx playable-forge init work/game --spec work/spec.json`

4. **Cut sprites** from frames where the object is fully visible and nothing overlaps it. Write `work/crops.json` (boxes are in the pixels of `work/frames/NN.jpg`):
   `[{ "name": "cake", "frame": 3, "box": [x, y, w, h], "background": "remove" }]` (`circle` for round objects, `keep` for a plain crop)
   `npx playable-forge video <video.mp4> -o work --crops work/crops.json`
   Look at `work/sprites/*.png` once. Leftover background: raise `tolerance` (default 28). Holes: lower it. Then copy them to `work/game/art/`.
   Use only footage and art the user has the rights to.

5. **Adapt the template** — edit only `work/game/game.js`; the contract is in [docs/templates.md](https://github.com/windbk1/playable-forge/blob/main/docs/templates.md).
   - Keep the mechanic code; change art, level data and numbers. Load sprites with a literal path: `img.src = 'art/cake.png'`.
   - Call `R.action()` on every success and `R.end(false)` on a fail. The shell handles timer, tutorial hand, end card and CTA.
   - Keep `hint()` correct: it drives the tutorial hand and the auto-test.
   - Aim for under 1.5 MB so Meta (2 MB) passes.

6. **Package**: `npx playable-forge work/game -o work/out -s <storeUrl>`. All lines must say OK. If one is too big, add `--target-size 1900` (KB).

7. **Test**: `npx playable-forge test work/out -o work/report`. Fix every FAIL, then look at one start, mid and end screenshot in `work/report/shots`, in portrait and landscape.

8. **Report**: list the files in `work/out`, the test result, and what is not verified: each network's own preview tool, a real phone, and the networks marked unverified in [docs/networks.md](https://github.com/windbk1/playable-forge/blob/main/docs/networks.md).
