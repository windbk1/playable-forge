# playable-forge

[![ci](https://github.com/windbk1/playable-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/windbk1/playable-forge/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/playable-forge.svg)](https://www.npmjs.com/package/playable-forge)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Turn an HTML5 game, or just a gameplay video, into playable ads for every major ad network.**
No dependencies, one command, and an AI-agent workflow built in.

```text
$ npx playable-forge ./dist -s "https://apps.apple.com/app/id123"
OK   AppLovin      812 KB /   5120 KB  playables/playable-applovin.html
OK   Unity Ads     812 KB /   5120 KB  playables/playable-unity.html
OK   ironSource    812 KB /   5120 KB  playables/playable-ironsource.html
OK   Mintegral     812 KB /   5120 KB  playables/playable-mintegral.zip
OK   Google Ads    813 KB /   5120 KB  playables/playable-google.zip
FAIL Meta          812 KB /   2048 KB  playables/playable-meta.html
```

## Why
Every ad network wants something slightly different: a single HTML file or a zip, MRAID or `install()` or `ExitApi` or `FbPlayableAd`, and a 2 MB or 5 MB limit. Studios either pay a service or hand-patch six builds for every creative. playable-forge does that patching for you, and lets an AI agent build the playable itself from a gameplay video.

## Features
- **Single-file inliner**: scripts, styles, images, audio, fonts, JSON and wasm become data URIs.
- **6 networks**: AppLovin, Unity Ads, ironSource, Mintegral, Google Ads, Meta ([details](docs/networks.md)).
- **One runtime API** in your game: `Playable.onReady()`, `Playable.cta()`, `Playable.gameEnd()`.
- **Size gate**: exit code 2 when any output is over its network's limit, so it works in CI.
- **Video → playable**: `video` turns a gameplay clip into frames, a contact sheet and a spec. `init` scaffolds a game from a template. An [agent skill](skills/video-to-playable/SKILL.md) lets Claude Code, Codex or Cursor do the whole job.
- Zero dependencies, Node 18+, TypeScript types included.

## Quick start
```bash
# package an existing build
npx playable-forge ./dist -s <store-url>

# start a new playable from the template
npx playable-forge init my-playable && npx playable-forge my-playable

# read a gameplay video for an AI agent (needs ffmpeg)
npx playable-forge video gameplay.mp4 -o work
```

In your game:
```js
Playable.onReady(startGame);
installButton.onclick = () => Playable.cta();
```

## Examples
| | |
|---|---|
| <img src="docs/images/basic-play.png" width="180"> | <img src="docs/images/basic-endcard.png" width="180"> |

- [`examples/hello`](examples/hello): package an existing build in one command
- [`templates/basic`](templates/basic): full tap game with tutorial hand, timer and end card
- Video → playable walkthrough

All of these are tested on all 6 networks. Commands, outputs and test results are in [examples/README.md](examples/README.md).

## Docs
| | |
|---|---|
| [Getting started](docs/getting-started.md) | install, first build, wiring the CTA |
| [CLI](docs/cli.md) | every command and option |
| [Node API](docs/api.md) | `build`, `inlineBuild`, `analyzeVideo`, how inlining works |
| [Networks](docs/networks.md) | limits, CTA calls, adding a network |
| [Templates](docs/templates.md) | the runtime contract for template games |
| [Video → playable](docs/video-to-playable.md) | the AI agent workflow |
| [Roadmap](docs/roadmap.md) | milestones and open tasks |

## Roadmap
v0.3 adds mechanic templates, v0.4 headless auto-testing, v0.5 sprite extraction from video, v0.6 more networks and spec validation, and v1.0 a stable API and demo site. See [docs/roadmap.md](docs/roadmap.md) and the [milestones](https://github.com/windbk1/playable-forge/milestones).

## Contributing
Network rules change all the time, so spec updates are the most valuable PRs. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License
[MIT](LICENSE)
