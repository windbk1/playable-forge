# Templates

A template is a small finished game: one mechanic, a tutorial hand, sound, a win and lose end card. Pick the closest one, then change its art, numbers and text.

<table>
<tr><td align="center"><img src="images/templates/basic.gif" width="180" alt="basic template"><br><code>basic</code></td><td align="center"><img src="images/templates/drag.gif" width="180" alt="drag template"><br><code>drag</code></td><td align="center"><img src="images/templates/swipe.gif" width="180" alt="swipe template"><br><code>swipe</code></td><td align="center"><img src="images/templates/merge.gif" width="180" alt="merge template"><br><code>merge</code></td></tr>
<tr><td align="center"><img src="images/templates/sort.gif" width="180" alt="sort template"><br><code>sort</code></td><td align="center"><img src="images/templates/aim.gif" width="180" alt="aim template"><br><code>aim</code></td><td align="center"><img src="images/templates/connect.gif" width="180" alt="connect template"><br><code>connect</code></td><td align="center"><img src="images/templates/runner-gates.gif" width="180" alt="runner-gates template"><br><code>runner-gates</code></td></tr>
<tr><td align="center"><img src="images/templates/match3.gif" width="180" alt="match3 template"><br><code>match3</code></td><td align="center"><img src="images/templates/bubbles.gif" width="180" alt="bubbles template"><br><code>bubbles</code></td><td align="center"><img src="images/templates/blocks.gif" width="180" alt="blocks template"><br><code>blocks</code></td><td align="center"><img src="images/templates/stack.gif" width="180" alt="stack template"><br><code>stack</code></td></tr>
<tr><td align="center"><img src="images/templates/parking.gif" width="180" alt="parking template"><br><code>parking</code></td><td align="center"><img src="images/templates/slice.gif" width="180" alt="slice template"><br><code>slice</code></td><td align="center"><img src="images/templates/memory.gif" width="180" alt="memory template"><br><code>memory</code></td><td align="center"><img src="images/templates/hole.gif" width="180" alt="hole template"><br><code>hole</code></td></tr>
</table>

| template | input | the player's one action |
|---|---|---|
| `basic` | tap | Tap targets before they fade |
| `drag` | drag | Drag each item onto its matching target |
| `swipe` | swipe | Swipe in the direction shown |
| `merge` | drag | Drag two equal items together to level up |
| `sort` | tap, tap | Tap a tube, then where to pour, until colors match |
| `aim` | pull and release | Pull back, let go, hit the targets |
| `connect` | draw | Draw a line between matching points |
| `runner-gates` | steer | Slide the crowd through + and × gates |
| `match3` | swipe | Swap two neighbours to line up three |
| `bubbles` | aim and release | Shoot a bubble to pop three of a color |
| `blocks` | drag | Drop shapes on the grid to fill a row |
| `stack` | tap | Drop each layer on the tower in time |
| `parking` | tap | Tap cars in the right order to empty the lot |
| `slice` | swipe | Slash the fruit, avoid the bombs |
| `memory` | tap, tap | Flip two cards to find a pair |
| `hole` | drag | Move the hole, swallow things, grow |

```bash
npx playable-forge init my-playable --template merge   # or set "template" in spec.json
npx serve my-playable                                  # play it
npx playable-forge my-playable -s <store-url>          # package it
npx playable-forge test playables                      # auto-play every output
```

Each template ships its own art in `art/`; a packaged template is 26–105 KB. Every template is tested on all 11 networks.

## Files
| file | |
|---|---|
| `spec.js` | `window.SPEC`: texts, colors, goal, time limit. Written by `init --spec` |
| `game.js` | the mechanic. **The file you change** |
| `runtime.js` | the shared shell: scaling, loop, input, tutorial hand, effects, end card, CTA. Leave it alone |
| `index.html` | loads the three files above |

## spec
```json
{
  "template": "merge",
  "title": "Bakery Merge",
  "orientation": "portrait",
  "storeUrl": "https://example.com/app",
  "palette": { "bg": "#1d2154", "primary": "#ffd84d", "text": "#ffffff" },
  "tutorial": "Drag two together!",
  "winAfterActions": 4,
  "maxSeconds": 30,
  "endCard": { "title": "Well done!", "lose": "Try again!", "cta": "PLAY NOW" }
}
```

`palette.hud` (optional) is the colour of the panel behind the top text. Default: `palette.bg`.

`endCard.overlay` (optional) is the colour laid over the game behind the end card, for example `"#ff6f91"`. Default: dark.

## `window.Game`
The game draws on a 360×640 stage that the shell scales and centers on any screen.

| method | |
|---|---|
| `init()` | set up the level |
| `update(dt)` | seconds since the last frame, not called after the end |
| `draw(ctx)` | draw one frame |
| `down(x, y)`, `move(x, y)`, `up(x, y)` | pointer input in stage coordinates |
| `tap(x, y)` | shortcut for games that only need taps |
| `hint()` | the best next move: `{ type: 'tap', x, y }` or `{ type: 'drag', path: [[x, y], …] }`, or `null` |

`hint()` does two jobs: it moves the tutorial hand, and it lets `playable-forge test` play the game to the end.

## `window.R`
| | |
|---|---|
| `R.w`, `R.h` | stage size, always 360 and 640 |
| `R.left`, `R.top`, `R.right`, `R.bottom` | visible area in stage units, larger than the stage on wide or tall screens |
| `R.t`, `R.spec`, `R.actions`, `R.tutorial`, `R.ended`, `R.won` | elapsed seconds and state |
| `R.action()` | count one success. Reaching `winAfterActions` wins |
| `R.end(won)` | end now |
| `R.text`, `R.fitText`, `R.box`, `R.ball`, `R.star`, `R.hand`, `R.shade` | drawing helpers |
| `R.sprite(img, x, y, width)`, `R.cover(img)` | an image centered on a point, an image filling the whole screen |
| `R.burst(x, y, color)`, `R.shake()`, `R.sfx('pick' \| 'good' \| 'miss' \| 'win')` | feedback |

## Your own art
Put images next to `game.js` and load them with a **literal** path, so the packer can find and inline them:
```js
const cake = new Image(); cake.src = 'art/cake.png';
// in draw(): R.sprite(cake, 180, 320, 72);
```
[The showcase](showcase.md) has three complete examples.
