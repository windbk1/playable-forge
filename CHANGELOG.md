# Changelog
Format: [Keep a Changelog](https://keepachangelog.com), versioning: [SemVer](https://semver.org).

## [Unreleased]

## [1.0.0] - 2026-12-23
First stable release. From here semver covers the CLI, the Node API and the template contract ([details](docs/api.md#stability)). 0.3.0 was never published; its changes are here.

### Added
- Templates `drag`, `swipe`, `merge`, `sort`, `aim`, `connect`, `runner-gates`, `match3`, `bubbles`, `blocks`, `stack`, `parking`, `slice`, `memory` and `hole`, with sound, effects, and win and lose end cards. `spec.template` picks one.
- `test` command: plays packages in headless Chrome with mocked ad APIs, writes `report.html` and `report.json`.
- Networks TikTok / Pangle, Liftoff, Moloco, Snapchat and Digital Turbine.
- Static rules on every build, and `--validate-only` for playables made by other tools.
- `video --crops`: sprites cut from the video, with background removal. The palette is read from the video into `spec.json`.
- `audio` command, `--target-size`, `--max-image`, `--orientation`.
- `playable-forge/core`: the packager without Node imports, and a demo site that uses it.
- `endCard.overlay` and `palette.hud` in `spec.json`: colours behind the end card and the top text.
- `R.sprite` and `R.cover` for drawing images. Every template now has its own bright art in `art/`.
- Showcase: three gameplay videos turned into playables.

### Changed
- `build` results have `issues`, and `ok` is false on any rule error, not only on size.
- Without `-n`, builds now write 11 files instead of 6.
- The template shell moved to `templates/_runtime` and draws on a fixed 360×640 stage. Games started with 0.2.0 keep their own copy and are not affected.

## [0.2.0] - 2026-12-23
### Added
- `video` command: frames, contact sheet, `video.json` and `spec.json` from a gameplay video (ffmpeg).
- `init` command and the `basic` template (runtime shell + tap game).
- `video-to-playable` agent skill, `AGENTS.md`, docs, TypeScript types, `hello` example.

## [0.1.0] - 2026-12-23
### Added
- Single-file inliner, shims for AppLovin, Unity Ads, ironSource, Mintegral, Google Ads and Meta, size checks, zip output, CLI.
