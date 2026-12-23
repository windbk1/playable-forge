# Contributing

Thanks for helping! PRs of every size are welcome.

## Setup
```bash
git clone https://github.com/windbk1/playable-forge && cd playable-forge
npm test            # node --test, no install needed (zero dependencies)
node bin/cli.js examples/hello -o /tmp/out
```

## Good first contributions
- **Network spec updates**: a limit or CTA API changed? Update `src/networks.js` and `docs/networks.md`, and link the network's doc.
- **Unverified networks**: do you have the official spec for one marked unverified in `docs/networks.md`? Link it and correct the row.
- **New network** (see `docs/networks.md#adding-a-network`).
- **New template**: a folder in `templates/` with `game.js` and `spec.js`. The contract is in `docs/templates.md`; it needs a working `hint()` so the auto-test can finish it.
- Bug reports with a minimal build folder that fails to inline.

## Rules
- Zero runtime dependencies.
- Node 18+ standard library only; ES modules.
- Every change ships with a test in `test/` and a `CHANGELOG.md` line under `## [Unreleased]`.
