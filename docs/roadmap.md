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

## v0.3: Mechanic templates
Goal: the agent picks a proven template instead of writing a game from scratch.
- [ ] Shared `runtime.js` moved to `templates/_runtime/`, copied in by `init`
- [ ] `drag`: drag item to target (fit/place/feed)
- [ ] `swipe`: swipe direction to move or slice
- [ ] `merge`: drag same items together to level up
- [ ] `sort`: tap source then target (liquid/ball/screw sort)
- [ ] `aim`: pull-and-release aim and shoot
- [ ] `connect`: draw a line between matching points
- [ ] `runner-gates`: steer through +/× gates
- [ ] `spec.template` field + `init` picks the template from the spec
- [ ] Template gallery page in `docs/templates.md` with a GIF per template

**Done when:** each template plays in a browser, packs for all 6 networks under 2 MB, and has a test.

## v0.4: Auto-test (`playable-forge test`)
Goal: the agent can check its own output with no human looking.
- [ ] Headless runner (optional peer dep `puppeteer-core`, uses any installed Chrome or chrome-headless-shell)
- [ ] Mocks for `mraid`, `window.install`/`gameReady`, `ExitApi`, `FbPlayableAd` that record calls
- [ ] Auto-play script: tap or drag at spec hints until the end card shows
- [ ] Checks: no console errors, no external network requests, CTA reachable, `gameEnd` fired, first frame under 1 s
- [ ] Screenshots at 0 s, mid-game and end card in portrait and landscape → `report.html`
- [ ] JSON report + exit code for CI

**Done when:** `playable-forge test playables/` passes on every template and fails on a planted bug.

## v0.5: Art from video
- [ ] `video --crops`: crop regions from chosen frames into sprites
- [ ] Background removal for flat/solid backgrounds (pure JS, no model)
- [ ] Palette extraction into `spec.palette`
- [ ] Image optimisation: resize + WebP/JPEG quality search to hit a target size
- [ ] Audio trim/transcode via ffmpeg

## v0.6: Networks & validation
- [ ] TikTok / Pangle, Liftoff (Vungle), Moloco, Snap, AdColony/Digital Turbine
- [ ] Per-network static rules: forbidden external URLs, required meta tags, zip layout
- [ ] Each network row in `docs/networks.md` links its official spec, with a "last verified" date
- [ ] `--validate-only` mode for builds made by other tools

## v1.0: Stable
- [ ] Freeze CLI flags and Node API (semver from here)
- [ ] Demo site on GitHub Pages: upload a build, download playables (runs fully in the browser)
- [ ] Before/after showcase: 3 real gameplay videos → playables
- [ ] Launch posts: r/gamedev, HTML5GameDevs, Phaser/Pixi communities

## Out of scope
- Hosting or ad-network upload APIs
- Engines that need a server at runtime
