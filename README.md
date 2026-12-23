# playable-forge

[![ci](https://github.com/windbk1/playable-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/windbk1/playable-forge/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/playable-forge.svg)](https://www.npmjs.com/package/playable-forge)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Turn an HTML5 game, or just a gameplay video, into playable ads for every major ad network.**
No dependencies, one command, and an AI-agent workflow built in.

| gameplay video in | playable out |
|---|---|
| <img src="docs/images/showcase/bakery-merge-video.gif" width="200" alt="gameplay video"> | <img src="docs/images/showcase/bakery-merge-playable.gif" width="200" alt="playable made from it"> |

[Three complete runs, with sources](docs/showcase.md). Or package a game you already have:

```text
$ npx playable-forge ./dist -s "https://apps.apple.com/app/id123"
OK   AppLovin      812 KB /   5120 KB  playables/playable-applovin.html
OK   Unity Ads     812 KB /   5120 KB  playables/playable-unity.html
OK   ironSource    812 KB /   5120 KB  playables/playable-ironsource.html
OK   Mintegral     812 KB /   5120 KB  playables/playable-mintegral.zip
OK   Google Ads    813 KB /   5120 KB  playables/playable-google.zip
FAIL Meta          812 KB /   2048 KB  playables/playable-meta.html
…five more networks
```

## Why
Every ad network wants something slightly different: a single HTML file or a zip, MRAID or `install()` or `ExitApi` or `FbPlayableAd`, and a 2 MB or 5 MB limit. Studios either pay a service or hand-patch a build per network for every creative. playable-forge does that patching for you, and lets an AI agent build the playable itself from a gameplay video.

## Features
- **Single-file inliner**: scripts, styles, images, audio, fonts, JSON and wasm become data URIs.
- **11 networks**: AppLovin, Unity Ads, ironSource, Mintegral, Google Ads, Meta, TikTok / Pangle, Liftoff, Moloco, Snapchat, Digital Turbine. [Which specs are verified](docs/networks.md).
- **One runtime API** in your game: `Playable.onReady()`, `Playable.cta()`, `Playable.gameEnd()`.
- **Rule checks**: size, zip layout, external URLs, required tags and store calls, per network. Also checks playables made by other tools (`--validate-only`).
- **Auto-test**: `test` plays every output in headless Chrome, taps the CTA, and writes a report with screenshots. Exit code 2 on failure, so it works in CI.
- **8 game templates**: tap, drag, swipe, merge, sort, aim, connect, runner. [See them move](docs/templates.md).
- **Video → playable**: `video` turns a gameplay clip into a contact sheet, a color palette, a spec and cut-out sprites. An [agent skill](skills/video-to-playable/SKILL.md) lets Claude Code, Codex or Cursor do the whole job.
- **Fits the limit**: `--target-size` finds the best image quality for a size you give.
- Zero dependencies, Node 18+, TypeScript types included.

## Quick start
```bash
# package an existing build
npx playable-forge ./dist -s <store-url>

# start a new playable from a template
npx playable-forge init my-playable --template merge && npx playable-forge my-playable

# auto-play every output in headless Chrome
npx playable-forge test playables

# read a gameplay video for an AI agent (needs ffmpeg)
npx playable-forge video gameplay.mp4 -o work
```

In your game:
```js
Playable.onReady(startGame);
installButton.onclick = () => Playable.cta();
```

## Templates
<table>
<tr><td align="center"><img src="docs/images/templates/basic.gif" width="180" alt="basic template"><br><code>basic</code></td><td align="center"><img src="docs/images/templates/drag.gif" width="180" alt="drag template"><br><code>drag</code></td><td align="center"><img src="docs/images/templates/swipe.gif" width="180" alt="swipe template"><br><code>swipe</code></td><td align="center"><img src="docs/images/templates/merge.gif" width="180" alt="merge template"><br><code>merge</code></td></tr>
<tr><td align="center"><img src="docs/images/templates/sort.gif" width="180" alt="sort template"><br><code>sort</code></td><td align="center"><img src="docs/images/templates/aim.gif" width="180" alt="aim template"><br><code>aim</code></td><td align="center"><img src="docs/images/templates/connect.gif" width="180" alt="connect template"><br><code>connect</code></td><td align="center"><img src="docs/images/templates/runner-gates.gif" width="180" alt="runner-gates template"><br><code>runner-gates</code></td></tr>
<tr><td align="center"><img src="docs/images/templates/match3.gif" width="180" alt="match3 template"><br><code>match3</code></td><td align="center"><img src="docs/images/templates/bubbles.gif" width="180" alt="bubbles template"><br><code>bubbles</code></td><td align="center"><img src="docs/images/templates/blocks.gif" width="180" alt="blocks template"><br><code>blocks</code></td><td align="center"><img src="docs/images/templates/stack.gif" width="180" alt="stack template"><br><code>stack</code></td></tr>
<tr><td align="center"><img src="docs/images/templates/parking.gif" width="180" alt="parking template"><br><code>parking</code></td><td align="center"><img src="docs/images/templates/slice.gif" width="180" alt="slice template"><br><code>slice</code></td><td align="center"><img src="docs/images/templates/memory.gif" width="180" alt="memory template"><br><code>memory</code></td><td align="center"><img src="docs/images/templates/hole.gif" width="180" alt="hole template"><br><code>hole</code></td></tr>
</table>

## Examples
- [`examples/showcase`](examples/showcase): three gameplay videos turned into playables
- [`examples/hello`](examples/hello): package an existing build in one command

Commands and test results: [examples/README.md](examples/README.md).

## Docs
| | |
|---|---|
| [Getting started](docs/getting-started.md) | install, first build, wiring the CTA |
| [CLI](docs/cli.md) | every command and option |
| [Node API](docs/api.md) | every function, browser build, stability promise |
| [Networks](docs/networks.md) | limits, CTA calls, checks, spec links, adding a network |
| [Testing](docs/testing.md) | what `test` checks and how it plays |
| [Templates](docs/templates.md) | gallery and the contract for template games |
| [Video → playable](docs/video-to-playable.md) | the AI agent workflow |
| [Showcase](docs/showcase.md) | three videos turned into playables |
| [Roadmap](docs/roadmap.md) | milestones and open tasks |

## Roadmap
Everything planned up to v1.0 is done. See [docs/roadmap.md](docs/roadmap.md).

## Contributing
Network rules change all the time, so spec updates are the most valuable PRs. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License
[MIT](LICENSE)
