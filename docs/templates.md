# Templates

A template is a folder in `templates/` that runs as-is in a browser and is packed by `playable-forge`.

## `basic`
- `spec.js`: `window.SPEC` (title, palette, tutorial text, `winAfterActions`, `maxSeconds`, end card)
- `runtime.js`: the shell. Handles canvas/DPR sizing, the game loop, input, the timer, the tutorial hand, and the end card with a pulsing CTA
- `game.js`: **the only file you change**. Defines `window.Game = { init, update(dt), draw(ctx), tap(x, y) }`

Helpers available to the game through `window.R`:
| | |
|---|---|
| `R.w`, `R.h`, `R.t` | viewport size (CSS px) and elapsed seconds |
| `R.action()` | count one success; reaching `SPEC.winAfterActions` ends the game |
| `R.end()` | show the end card now |
| `R.tutorial` | `true` until the first `R.action()` |
| `R.hand(x, y)` | draw the pulsing tutorial hand |
| `R.text(str, x, y, size, color?)` | centered bold text |

Planned: drag, swipe, merge, sort, aim/shoot, connect, runner-gates. See the [roadmap](../README.md#roadmap).
