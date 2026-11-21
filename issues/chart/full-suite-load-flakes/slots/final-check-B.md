# Final check B: final-shape.md

Slot B, 2026-11-19. Defects only. Astro paths are under `.temp/url-rule-national/consumer/node_modules/astro/dist/cli/` (7.3.3, the fixture's pinned version).

## F1 git-fixture

none

## F2 suite-floors

none. Checked: the `no-test-respawn` guard scans `.claude/skills` and `.claude/workflow` only (`write-satellite-content/test/no-test-respawn.test.ts`, `TEST_DIRS`), so `chainTest` in `.claude/workspaces/.../site-design-chain.test.ts` stays allowed.

## F3 routes-teardown

none

## F4 astro-readiness

- X1 The pick cannot work as written when an agent runs it. `dev/index.js:85-90`: `agentDetected = !process.env.ASTRO_DEV_BACKGROUND && isRunByAgent()`, then `wantsBackground = flags.background || agentDetected && !ignoreLock`. A plain `bunx astro dev` started under an agent session re-enters `background()` and its 30 s cap (`server.js:148`). Merge verify runs under agents, and so do operators using the kit from Claude Code. So `ASTRO_DEV_BACKGROUND=1` on the child is required, not "open for the plan". The other switch, `--ignore-lock`, writes no usable lock, which breaks the kept `astro dev stop/status/logs`. The leaf should state this as a fact with the citation.
- X2 The proof cannot be built as written, for two reasons.
  - `bunx` resolves the project's `node_modules/.bin` before PATH (checked 2026-11-19 with a same-named stub in both places: the local one ran). The test fixture installs Astro (`local-dev.test.ts:13-18`, `installs: ["."]`), so a stub on PATH never runs.
  - At base the 30 s cap lives inside real Astro. A stub has no cap, so "rejects at base" would only test the stub.
  - Buildable form: real Astro with a fixture `astro.config.mjs` that awaits 31 s at top level. Base: the background launcher exits 1 at 30 s. Head: the start resolves. The plan must confirm the parent `background()` does not load the config itself (it reads only `getRootURL(flags)` before spawning, `server.js` `background`).
- X3 The proof must run with an agent env var set (for example `CLAUDECODE=1`) or it will not cover X1. Merge verify sets one, a local shell may not.

## Off route / recorded only

none

## Split

none

## Most important

F4 needs two changes before handoff: make `ASTRO_DEV_BACKGROUND=1` a stated requirement (X1), and replace the PATH stub proof with a slow real config (X2).
