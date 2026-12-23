# For AI agents

- Turning a gameplay video into a playable: follow `skills/video-to-playable/SKILL.md`.
- Code: `src/` (`core.js` and what it imports must run in the browser: no `node:` imports), CLI in `bin/cli.js`, games in `templates/`, shared shell in `templates/_runtime/`, demo site in `site/`. Zero runtime deps — keep it that way.
- Test: `npm test` (tests that need ffmpeg or Chrome are skipped without them).
- Network specs change: when editing `src/networks.js` cite the network's doc in the PR.
- Examples and videos: original games only, never footage or art from a commercial game.
- Public exports, CLI flags and the template contract are frozen by `test/api.test.js` and `docs/api.md`.
- Working docs (plans, notes, reports): `docs/agents/`, local only and gitignored; create it if missing. Public docs stay in `docs/`.
