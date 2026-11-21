# Final-Shape Check: full-suite-load-flakes (Slot C)

## F1 git-fixture

none

## F2 suite-floors

none

## F3 routes-teardown

none

## F4 astro-readiness

Two concrete defects as written:

1. **`ASTRO_DEV_BACKGROUND=1` cannot be "open for the plan" — omitting it breaks both the 30 s fix under agent envs and `astro dev logs`.**
   - In `node_modules/astro/dist/cli/dev/index.js` (`dev()`), `const agentDetected = !process.env.ASTRO_DEV_BACKGROUND && isRunByAgent()` feeds `wantsBackground = !!flags.background || agentDetected && !ignoreLock`. Without `ASTRO_DEV_BACKGROUND=1`, spawning `bunx astro dev` under an agent environment (e.g. Claude Code) re-enters Astro's `background()` helper and hits the exact same hardcoded 30 s timeout.
   - In the same function, `writeLockFile` records `background: !!process.env.ASTRO_DEV_BACKGROUND`. In `node_modules/astro/dist/cli/server.js` (`logs()`), `!existing.background` exits 1 (`The running dev server was not started with astro dev --background`), violating F4's requirement that `astro dev stop/status/logs` work on the started server.
   - Fix: lock `ASTRO_DEV_BACKGROUND=1` on the spawned child (and redirect child stdout/stderr to `.astro/dev.log` so `astro dev logs` reads it).

2. **The proof ("a stub `astro` on PATH that listens after 31 s rejects at base and resolves at head") cannot prove base red.**
   - `bunx astro` prefers `projectPath/node_modules/.bin/astro` over `PATH`, so a `PATH` stub is ignored in any installed fixture.
   - Even in a fixture without `node_modules`, replacing the `astro` binary bypasses `node_modules/astro/dist/cli/server.js`'s 30 s `background()` loop, so a stub sleeping 31 s never triggers Astro's 30 s timeout at base.
   - Fix: prove red-first through the real `astro` binary using a minimal fixture whose `astro.config.mjs` awaits a 31 s timer before exporting config (hits Astro's real 30 s cap at base with `Dev server failed to start within 30s.`, resolves at head).

## Split / Off route

none
