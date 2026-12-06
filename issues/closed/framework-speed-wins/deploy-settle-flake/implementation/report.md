# Implementation report: deploy-settle-flake

## Base and head

- Base: `d1eb01fc7788c92a819d1233239da5fef38db45c` (AKROGON_BASE after refresh)
- Committed head: `b3ea2a1b63896a34d164f9e673c0627acc233fbd`

Refreshes: opening refresh rebased `83889fabe7` onto `d1eb01fc77` (prior base `9ce906a3df`, prior head `59067ae9fa`); final refresh found the branch already on main, no move.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (commit `b3ea2a1b63`) — the one product fix the design's architecture line permits. Diagnosis (recorded in `plan.md` `## Implementation notes`): the race is in the capture itself. A probe of the forced run showed the first poll's main-frame regs `[]` (a pre-registration snapshot) merged in the same poll with the iframe's `[rejected]` entry, folding to bare `rejected` for `/sw.js` at the bound. Poll snapshots of different frames are differently aged reads treated as simultaneous, and no poll-only fix can exist because poll-2's evaluate never completes under the forcing. The register() wrapper now pushes each call's start and settlement events through a context `exposeBinding` channel riding the polls' own ordered CDP pipe; the per-poll fold and cross-poll memory for regs are deleted; counters, loadDone polling, the quiet condition and the attach-decision fence are unchanged in mechanism.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (commit `83889fabe7`, planning-era, rebased) — the forced reproduction harness, unchanged in implement.

## Commands run with results

### C1 — reproduction red (pre-fix record)

- Planning record: `check-criteria-red-1796555243322-604354.log` (exit 1), red with the logged signature `capture did not settle for route "/" at 390px within 1534567891ms; unfinished requests: http://127.0.0.1:35373/rejected-beacon` and no `/sw.js`.
- Re-confirmed on the rebased head before the fix: `akrogon run-check --name criteria-red-confirm` → exit 1, identical signature (`check-criteria-red-confirm-1796559979677-180074.log`). Wall time: seconds.

### C2 — same forcing green after fix, 20 consecutive passes

- Single forced run after the fix: `akrogon run-check --name criteria-green-single -- bun test --isolate --timeout=300000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture's settle bound survives a rejected sibling registration of the same URL"` on `b3ea2a1b63` → exit 0, 1 pass (`check-criteria-green-single-1796562041930-431154.log`). The harness was byte-identical between the red and green runs (D4 product-fix path). Wall time: ~1 s.
- 20-run streak on the final head: `akrogon run-check --name criteria-streak` looping the same exact-title command 20 times → exit 0, `streak summary: 0 failures of 20`, each run `1 pass` nonzero-confirmed (`check-criteria-streak-1796562198983-446675.log`). Wall time: ~1 minute.

### C3 — planted broken pending-registration tracker still red

- Plant: in-place edit making the binding callback drop `pending` events (`regCalls` never records a start), run once, reverted.
- Planted run: `akrogon run-check --name criteria-plant` → exit 1, red with a bounded test failure at the `/sw.js` assertion, not a hang or timeout, in 262 ms (`check-criteria-plant-1796562128808-438820.log`).
- Revert confirmed: plant reverted via `git checkout`, `git diff` empty; confirmation run exit 0, 1 pass (`check-criteria-plant-reverted-1796562135580-439521.log`).

### C4 — reproduction red precedes the product fix

- The red-before ordering is anchored by C1's planning-time record (`check-criteria-red-1796555243322-604354.log`) and the pre-fix re-confirmation, both predating fix commit `b3ea2a1b63`; `git log` order: `83889fabe7` (forced reproduction) then `b3ea2a1b63` (product fix). No test files changed in implement; no `Test-Change:` trailer owed.

### Regression check — full deploy-core file

- `akrogon run-check --name deploy-core-full -- bun test --isolate --timeout=300000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` on `b3ea2a1b63` → exit 0, 266 pass 0 fail in 28.19 s (`check-deploy-core-full-1796562172993-440484.log`). Covers the registration refusal tests (module worker F2 reproduction, page-side registration without attach event, settle-bound and quiet-epoch neighbors) plus the capture-settle suite.
- `bun run skills:typecheck` → clean.

### Verify and the cheap lane

- `akrogon verify` on committed head `b3ea2a1b63` → red: `verify cheap: 137` (`check-setup-1796562220227-451084.log` exit 0; `check-cheap-1796562332130-451084.log` exit 137).
- The red has no cause in the leaf's diff: zero `(fail)` lines in the log, every lane except `test:satellite-fixture-network` prints `Done in`; that lane prints `Signaled: SIGKILL` after `WORKING_TITLE_TEST PASS sites=4` — killed by its own `timeout --signal=KILL 75s` wrapper (package.json:223) under machine load (load average ~110–118). deploy-core is not a cheap-lane member and nothing in the lane reads the changed capture code.
- Retry (same command, same scope): `akrogon run-check --name cheap-retry` → red again, identical shape (`check-cheap-retry-1796562479990-487858.log` exit 137).
- `akrogon verify --known-red` on the committed head → `verify known-red b3ea2a1b63...: pass`; base run `check-cheap-1796562619864-523430.log` red with the identical shape (same lane SIGKILLed, zero failing tests). Judgment agrees: head and base logs read whole show no failure on the head the base lacks, no real test title fails anywhere (the red is a killed lane inside a runner that otherwise completed), and the leaf's diff holds no plausible cause. Wall times: each cheap run ~2 minutes.
- Base red filed: https://github.com/Tamdoma/tamdoma-framework/issues/1025 (lookups found no covering report).

## Known limitations and unverified criteria

- No unverified criteria: C1–C4 all proven above.
- Residual ordering tail: a binding event for a registration that begins fractions of a turn before the settle-bound timer fires can in principle still be in flight at the fire — a genuine race with no correct answer either way. The eliminated class is the demonstrated one: any registration whose call predates the polls' round-trips is recorded before the bound reads the record, because binding events share the polls' ordered CDP channel.
- A pending registration in a document the width loop navigates away from never settles page-side, so it conservatively holds the capture not-quiet (or is named at the bound) rather than being excused. This is the conservative direction: the browser's registration genuinely outlives the document and may still resolve, in which case the capture correctly refuses on the resolved event or the attach.
- `cheap` red is environmental (see above); the known-red judgment covers it for this leaf and the filing tracks the underlying lane defect.

## Worker returns

None — `implement: inline`, A implemented solo.
