# CLI

## `playable-forge <build-dir>`
| option | default | |
|---|---|---|
| `-o, --out <dir>` | `playables` | output folder |
| `-n, --networks <list>` | all | comma list of [network keys](networks.md) |
| `-s, --store <url>` | `""` | store URL for networks without a native CTA call |
| `--entry <file>` | `index.html` | entry HTML inside the build dir |
| `--name <prefix>` | `playable` | output file prefix → `<prefix>-<network>.<html\|zip>` |

Exit codes: `0` all OK, `1` usage error, `2` at least one output over its size limit.

## `playable-forge video <file> [-o work] [--frames 12]`
Needs `ffmpeg`/`ffprobe`. Writes:
- `work/frames/NN.jpg`: evenly spaced frames (360 px wide)
- `work/sheet.jpg`: all frames tiled 4 per row in time order, one cheap image for a vision model
- `work/video.json`: size, duration, orientation and the timestamp of every frame
- `work/spec.json`: spec skeleton to fill (kept if it already exists)

## `playable-forge init <dir> [--spec spec.json] [--template basic]`
Copies a [template](templates.md) into an empty `dir` and writes the spec to `dir/spec.js`.
