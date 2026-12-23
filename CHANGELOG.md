# Changelog
Format: [Keep a Changelog](https://keepachangelog.com), versioning: [SemVer](https://semver.org).

## [Unreleased]
### Fixed
- `basic` template crashed on MRAID networks: start waits for the DOM so `game.js` is loaded first.

## [0.2.0] - 2026-12-23
### Added
- `video` command: frames, contact sheet, `video.json` and `spec.json` from a gameplay video (ffmpeg).
- `init` command and the `basic` template (runtime shell + tap game).
- `video-to-playable` agent skill, `AGENTS.md`, docs, TypeScript types, `hello` example.

## [0.1.0] - 2026-12-23
### Added
- Single-file inliner, shims for AppLovin, Unity Ads, ironSource, Mintegral, Google Ads and Meta, size checks, zip output, CLI.
