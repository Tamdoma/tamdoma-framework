# Browser Core — Dev Home

This directory is the **development home** for the `browser-core` skill. It runs from the repo checkout; no install step.

## Runtime vs dev-home files

| File | Runtime? | Purpose |
|------|----------|---------|
| `SKILL.md` | yes | Skill manifest — loaded by Claude Code and Codex on discovery |
| `scripts/cdp-core.mjs` | yes | CDP-first control path (Phase B) |
| `scripts/render.mjs` | yes | Internal managed-CDP render path (Phase C) |
| `README.md` | no | This file |
| `package.json` | no | Dev-only test / type-check deps |
| `jsconfig.json` | no | IDE type checking for `.mjs` + JSDoc |
| `tests/` | no | Unit and integration tests (`node --test`) |

Only `SKILL.md` and `scripts/` are the runtime surface. Everything else in the dev home is authoring and test support.

## Language choice

All shipped code is plain `.mjs` (ES Modules). No TypeScript, no bundler, no compile step. Types come from JSDoc annotations; IDE support via `jsconfig.json`. This matches the `chrome-cdp` reference skill and keeps source/install drift impossible: what you author is literally what ships.

## Managed render model

- **CDP path** — pure `.mjs`, zero npm dependencies at the install site. Runs on stock Node 22+ via built-in `WebSocket`. This is the default path.
- **Render path** — also CDP-backed. `render.mjs` discovers a local Chrome binary (override with `CHROME_PATH`), launches an isolated headless instance, attaches over CDP, renders the requested source, captures screenshots or prints PDF, and tears down.

The shipped skill now tells one engine story: live-tab control and synthetic rendering both run through CDP, but render owns its own isolated headless Chrome lifecycle.

## Local dev workflow

```bash
# From repo root
bun install                             # dev deps (no browser-core deps at root)
cd .claude/browser-core
npm install                             # browser-core dev deps
```

Iteration:

```bash
# Edit scripts/*.mjs
npm test                                # unit tests
npm run test:integration                # node:test integration lane
```

From the repo root, the same operations are available via:

```bash
bun run browser-core:test
```

## Status

Phase status lives in `SKILL.md`, which is the shipped source of truth for landed browser-core work.

Historical note: before issue `06-unify-render-engine`, `render.mjs` used an internal Playwright-backed path. The current dev home reflects the CDP-only render rewrite.
