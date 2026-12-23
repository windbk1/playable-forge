# CLI

## `playable-forge <build-dir>`
| option | default | |
|---|---|---|
| `-o, --out <dir>` | `playables` | output folder |
| `-n, --networks <list>` | all | comma list of [network keys](networks.md) |
| `-s, --store <url>` | `""` | store URL for networks without a native CTA call |
| `--entry <file>` | `index.html` | entry HTML inside the build dir |
| `--name <prefix>` | `playable` | output file prefix → `<prefix>-<network>.<html\|zip>` |
| `--orientation <o>` | `both` | `both`, `portrait` or `landscape`, for networks that ask |
| `--target-size <KB>` | | re-encode images and WAV at the best quality that fits this size. Needs `cwebp` or `ffmpeg` |
| `--max-image <px>` | | cap the longest side of every image |

### `--validate-only`
`playable-forge <file|dir> --validate-only [-n network]` checks finished `.html` and `.zip` playables from any tool and writes nothing. The network is read from the file name (`…-applovin.html`); pass `-n` when it isn't there.

## `playable-forge test <file|dir>`
Auto-plays finished playables in headless Chrome. See [testing.md](testing.md).

| option | default | |
|---|---|---|
| `-o, --out <dir>` | `playable-report` | report folder |
| `-n <network>` | from the file name | |
| `--concurrency <n>` | `4` | pages at once |
| `--timeout <s>` | `60` | time allowed to reach the end card |

## `playable-forge video <file> [-o work] [--frames 12] [--crops crops.json]`
Needs `ffmpeg` and `ffprobe`. Writes:
- `work/sheet.jpg`: all frames tiled 4 per row in time order, one cheap image for a vision model
- `work/frames/NN.jpg`: the same frames, 360 px wide
- `work/video.json`: size, duration, orientation, palette and the time of every frame
- `work/spec.json`: spec skeleton to fill (kept if it already exists)
- `work/sprites/<name>.png`: with `--crops`, sprites cut from the full-resolution video

```json
[
  { "name": "ufo", "frame": 1, "box": [33, 207, 84, 54], "background": "remove" },
  { "name": "planet", "frame": 3, "box": [160, 346, 39, 39], "background": "circle" }
]
```
| field | |
|---|---|
| `frame` | frame number, as in `frames/NN.jpg` |
| `box` | `[x, y, width, height]` in the pixels of that jpg |
| `background` | `remove`: erase the flat color around the sprite and trim. `circle`: keep the round part. `keep` (default): plain crop |
| `tolerance` | for `remove`, default 28. Raise it if background is left over, lower it if the sprite gets holes |
| `width` | output width in pixels, default is the video's own resolution |

Background removal works on flat or gently shaded backgrounds. Pick a frame where nothing overlaps the sprite.

## `playable-forge audio <file> -o sfx.mp3 [--start 0] [--duration 2] [--kbps 64]`
Cuts and compresses a sound from an audio or video file. Needs `ffmpeg`.

## `playable-forge init <dir> [--spec spec.json] [--template <name>]`
Copies a [template](templates.md) into an empty `dir` and writes the spec to `dir/spec.js`. The template is `--template`, else `spec.template`, else `basic`.

## Exit codes
`0` all OK, `1` usage error or crash, `2` at least one playable failed a check.
