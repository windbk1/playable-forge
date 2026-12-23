# For AI agents

- Turning a gameplay video into a playable: follow `skills/video-to-playable/SKILL.md`.
- Code: `src/` (inline, networks, zip, video, init), CLI in `bin/cli.js`, template in `templates/basic/`. Zero runtime deps — keep it that way.
- Test: `npm test` (video test is skipped without ffmpeg).
- Network specs change: when editing `src/networks.js` cite the network's doc in the PR.
