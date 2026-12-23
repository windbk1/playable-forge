# Roadmap

Each milestone matches a [GitHub milestone](https://github.com/windbk1/playable-forge/milestones), and every task is an issue there. A milestone ships as one minor release.

## ✅ v0.1: Packager
- [x] Single-file inliner (scripts, styles, assets)
- [x] Shims for AppLovin, Unity Ads, ironSource, Mintegral, Google Ads, Meta
- [x] Size check per network, zip output, CLI

## ✅ v0.2: Video → playable foundation
- [x] `video` command: frames, contact sheet, `video.json`, spec skeleton
- [x] `init` command + `basic` tap template
- [x] Agent skill `video-to-playable`, `AGENTS.md`
- [x] Docs, types, examples, CI, release workflow

## ✅ v0.3: Mechanic templates
Goal: the agent picks a proven template instead of writing a game from scratch.
- [x] Shared `runtime.js` moved to `templates/_runtime/`, copied in by `init`
- [x] `drag`: drag item to target (fit/place/feed)
- [x] `swipe`: swipe direction to move or slice
- [x] `merge`: drag same items together to level up
- [x] `sort`: tap source then target (liquid/ball/screw sort)
- [x] `aim`: pull-and-release aim and shoot
- [x] `connect`: draw a line between matching points
- [x] `runner-gates`: steer through +/× gates
- [x] `match3`: swap neighbours to match three
- [x] `bubbles`: aim and shoot to pop three of a color
- [x] `blocks`: drag shapes to fill a row
- [x] `stack`: tap to drop layers on a tower
- [x] `parking`: tap cars in the right order to clear the lot
- [x] `slice`: swipe through fruit, avoid bombs
- [x] `memory`: flip cards to find pairs
- [x] `hole`: steer a growing hole to swallow things
- [x] `spec.template` field + `init` picks the template from the spec
- [x] Template gallery page in `docs/templates.md` with a GIF per template

**Done when:** each template plays in a browser, packs for all 6 networks under 2 MB, and has a test.

## ✅ v0.4: Auto-test (`playable-forge test`)
Goal: the agent can check its own output with no human looking.
- [x] Headless runner (uses any installed Chrome or chrome-headless-shell; talks to it directly, so `puppeteer-core` was not needed)
- [x] Mocks for `mraid`, `window.install`/`gameReady`, `ExitApi`, `FbPlayableAd` that record calls
- [x] Auto-play script: tap or drag at spec hints until the end card shows
- [x] Checks: no console errors, no external network requests, CTA reachable, `gameEnd` fired, first frame under 1 s
- [x] Screenshots at 0 s, mid-game and end card in portrait and landscape → `report.html`
- [x] JSON report + exit code for CI

**Done when:** `playable-forge test playables/` passes on every template and fails on a planted bug.

## ✅ v0.5: Art from video
- [x] `video --crops`: crop regions from chosen frames into sprites
- [x] Background removal for flat/solid backgrounds (pure JS, no model)
- [x] Palette extraction into `spec.palette`
- [x] Image optimisation: resize + WebP/JPEG quality search to hit a target size
- [x] Audio trim/transcode via ffmpeg

## ✅ v0.6: Networks & validation
- [x] TikTok / Pangle, Liftoff (Vungle), Moloco, Snapchat, Digital Turbine
- [x] Per-network static rules: forbidden external URLs, required meta tags, zip layout
- [x] Each network row in `docs/networks.md` links its official spec, with a "last verified" date. Six rows have no readable official spec yet and are marked unverified
- [x] `--validate-only` mode for builds made by other tools

## ✅ v1.0: Stable
- [x] Freeze CLI flags and Node API (semver from here), written in [api.md](api.md#stability) and tested
- [x] [Demo site](https://windbk1.github.io/playable-forge/) on GitHub Pages: upload a build, download playables (runs fully in the browser)
- [x] Before/after showcase: 3 gameplay videos → playables ([showcase](showcase.md), recorded from original games)
- [ ] Launch posts: r/gamedev, HTML5GameDevs, Phaser/Pixi communities

## Out of scope
- Hosting or ad-network upload APIs
- Engines that need a server at runtime
