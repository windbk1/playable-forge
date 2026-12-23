# Video → playable with an AI agent

playable-forge ships an agent skill ([`skills/video-to-playable/SKILL.md`](../skills/video-to-playable/SKILL.md)). Any coding agent can follow it: Claude Code, Codex, Cursor, Copilot. The agent reads your gameplay video, writes a spec, builds the playable from a template, tests it and packages it for every network.

## Use it
1. Install `ffmpeg` and Node 18+.
2. Open your agent in a folder containing the video and say:
   > Make a playable ad from `gameplay.mp4` using playable-forge. Store URL: https://…
3. Claude Code: copy the skill into your project's `.claude/skills/video-to-playable/` or `~/.claude/skills/video-to-playable/`. Other agents: point them at the `SKILL.md` file, or paste it into the chat.

## Pipeline
```
gameplay.mp4 ──video──▶ sheet.jpg + frames/ + spec.json (skeleton)
             ──crops──▶ sprites/*.png
                         │ agent looks at sheet, fills spec
spec.json ──init──▶ game/ (template) ── agent edits game.js, adds sprites
game/ ──build──▶ playables/*.html|zip  (checked per network)
playables/ ──test──▶ report.html (auto-played in Chrome, screenshots)
```

Three finished runs, with videos and sources: [showcase.md](showcase.md).

## Why a contact sheet
Vision models charge per image. The agent reads a whole 30 s video from one 4×3 tile image, and opens single frames only where it needs detail. That keeps the cost of a run down to a few cents.
