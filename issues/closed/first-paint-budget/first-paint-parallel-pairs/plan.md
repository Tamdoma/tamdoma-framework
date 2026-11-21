# Plan: first-paint-parallel-pairs

Slot A synthesis, plan.synthesis, 2026-11-20. Leaf: `issues/open/first-paint-budget/first-paint-parallel-pairs`. Worktree: `/home/ivan/.akrogon/worktrees/framework/first-paint-parallel-pairs`. Source of truth for the port: Buffalo Exterminators commit `f772a0b07` (read-only), file `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`.

## Decisions

- **D1 — Port the pair pool only.** `verify-first-paint.js` hoists the per-route×viewport body into `checkPair(route, vp)`, builds `const pairs = routes.flatMap((route) => VIEWPORTS.map((vp) => ({ route, vp })))`, adds `const PARALLEL_PAIRS = 4` beside the helpers, and runs `await Promise.all(Array.from({ length: Math.min(PARALLEL_PAIRS, pairs.length) }, worker))` where each `worker` claims `pairs[nextPair]` under `while (sentinelFailure === null && nextPair < pairs.length)`. `sentinelFailure = code; return` replaces main's `sentinelFailure = code; break`. Shared `findings`, `reportedMissing`, `blocked` are safe: JS is single-threaded, pairs use isolated contexts.
- **D2 — Port excludes (2a adaptation).** Buffalo's `openRouteVerdicts`, `toRun`, `relFor`, `failedRoutes`, `summary`, `verdicts.pass/save` and the `route-verdicts` mirror line are `first-paint-reuse`'s scope — dropped. Buffalo's pass-A font hold and `document.fonts.ready` wait are already on main (motion-arms-after-fonts consumed) — not re-ported. Buffalo's copy lacks main's `motion-observer.js` re-copy hint after `findings.length > 0` — main's block stays.
- **D3 — Registry budget.** `verification-gates.json` first-paint `timeout_ms` → `600000`; description names the source (the agent Bash tool's foreground maximum, 600000 ms) and the measured rate (about 1.3 s per route at 4 pairs on Buffalo), not "2,000 routes".
- **D4 — Timeout failure line.** In `executeVerificationGates`'s script-gate `result.status !== 0` branch, `output` gets one appended line when `result.error` carries `code === 'ETIMEDOUT'`: `Gate "<gateId>" killed at its timeout_ms of <timeout>`. One line, gate id + timeout value; the pre-kill stderr+stdout stays first.
- **D5 — Findings order (design "Open for the plan").** Not sorted. Findings print live during the run — a long gate shows progress — and the recorded failure output is read as a set by the test suite and by triage (no reader parses order; design: no reader parses the GateRun failure text). Interface contract: pooled findings equal the serial findings as a set; order may differ.
- **D6 — Proof commands.** C1 proof = committed `test/hero-first-paint/scale-run.mjs` (generator + the executor's exact spawn, `timeout` read from the live registry JSON). C2 = `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` (`bun run test:sb-hero-first-paint`). C3 = `bun test --isolate ./.claude/hooks/tests/gate-timeout-failure.test.ts`.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — port target; serial loop lives in `main()` after browser launch.
- Buffalo `f772a0b07:.claude/skills/dev-build-astro/scripts/verify-first-paint.js` lines 207, 437–507 — `PARALLEL_PAIRS`, `checkPair`, `worker`, `Promise.all` pool (verbatim reference; exclude the verdicts/toRun hunks).
- `.claude/skills/dev-build-astro/verification-gates.json` — first-paint entry ~line 316 (`timeout_ms: 110000`).
- `.claude/hooks/infrastructure/verification-gates.ts` — `executeVerificationGates` ~line 789–808 (`spawnSync` timeout, `result.status !== 0` failure branch; `result.error.code` is `ETIMEDOUT` on a timeout kill, readiness O8).
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` — suite to extend (cases, `expectFinding`, `makeDist`, registry case).
- `.claude/hooks/tests/verification-gates.test.ts` ~lines 981–1110 — dist-probe fixture pattern (`createTempProjectRoot`, fixture skill + `verification-gates.json`, `process.chdir` + `resetRepoRootCache` + `invalidateSkillCache`, `executeVerificationGates` + `readHookState(true).gate_runs`).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — first-paint line (no timeout stated; unchanged).
- `issues/config.yaml`, `package.json` `test:sb-hero-first-paint` — runner contracts.

## Needed interfaces

- `spawnSync(process.execPath, [scriptPath, ...resolvedArgs], { timeout, stdio: 'pipe', cwd, shell: false })` — the executor's spawn; `result.error.code === 'ETIMEDOUT'`, `result.status === null` on kill, stderr/stdout preserved (readiness O8).
- `openRouteVerdicts` — **not** imported; belongs to `first-paint-reuse`.
- `launchTestBrowser(chromium, { channel: 'chromium', headless: true })`, `serveStatic(distRoot, null)` — unchanged.
- `GateRun` outcome `{kind:'failed', output}` — the appended line lands in `output`.

## Units and waves

| Unit | Owns | Shared test resource | Lands first |
|------|------|----------------------|-------------|
| U1 | `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`, `.claude/skills/dev-build-astro/verification-gates.json` | browser suite (read-only at implement) | — |
| U2 | `.claude/hooks/infrastructure/verification-gates.ts` | none | — |

Wave 1: U1 + U2 — disjoint owned paths, no shared test resource, no dependency. (Test files listed below land in this pass before product code.)

## File / criterion checklist

- `test/hero-first-paint/run.js` — add cases `simultaneous-findings`, `sentinel-stops-pairs`; extend registry case to `timeout_ms === 600000`. (C2, C3-of-pool conditions; `Test-Change` trailer)
- `test/hero-first-paint/scale-run.mjs` — new: temp project + generated 195-route dist + the executor's spawn form. (C1)
- `.claude/hooks/tests/gate-timeout-failure.test.ts` — new: fixture gate that outlives a small `timeout_ms` + a fast-failing gate negative. (C3)
- `scripts/verify-first-paint.js` — D1/D2 pool port. (C1, C2)
- `verification-gates.json` — D3. (C1)
- `.claude/hooks/infrastructure/verification-gates.ts` — D4. (C3)
- Docs: `post-build-gate.md` states no timeout value — no doc change. One line: no agent or human doc is affected.

## Criterion verification

### C1 — 195-route dist exits 0 with the ok line, inside the gate's time limit

- Observation: real boundary = `spawnSync(process.execPath, [verify-first-paint.js, <proj>, '--dist-root', <dist>], { timeout: <registry timeout_ms> })`, the same spawn `executeVerificationGates` makes; state before = fresh temp project, generated 195-route dist, no stored verdicts; after = `status === 0`, stdout contains `first-paint: ok (195 routes x 2 viewports)`, and exactly 390 `*-passA.zip` traces exist (proves every pair was measured — the ok count alone is self-reported). Product failure caught: a pool that drops pairs or outlives the registry timeout. Command: `bun .claude/skills/dev-build-astro/test/hero-first-paint/scale-run.mjs` via `akrogon run-check`. Size: minutes (~4 min at ~0.6 s/pair ÷ 4). Rerun: gate script or registry timeout changes; deterministic inputs = the generated dist + registry file. Slow-run restart boundary: the whole run is the boundary (atomic, temp data regenerated per run).
- Conditions checked: (a) *within the time limit* — the spawn's `timeout` is read from the live `verification-gates.json`, so a killed child (`status === null`, `error.code ETIMEDOUT`) fails the proof; (b) *no stored verdicts* — main has no verdicts mechanism and each run regenerates the temp project, so nothing can reuse (traced, not a case); (c) *every route runs* — the 390-trace assertion (a pool dropping pairs fails it).
- Red at planning: on the un-ported head with `timeout_ms` still 110000 the run dies at ~110 s — recorded below.

### C2 — Pooled gate reports the same findings and exit as main's serial gate

- Observation: real boundary = the gate script CLI on real-browser dist subsets; before = fixture dist with simultaneous defects on several routes; after = the `FIRST_PAINT_*` line set and exit code equal the serial expectations. Product failure caught: dropped, duplicated or reordered-mispaired findings under the pool. Command: `bun run test:sb-hero-first-paint` via `akrogon run-check`. Size: minutes (~2–3 min). Rerun: `run.js` or gate script changes; deterministic (real browser, fixed fixture).
- Existing cases = serial expectations; all must stay green under the pool (set equality is the contract, D5).
- New case `simultaneous-findings`: routes `/hidden-reveal`, `/hidden-keyframe-delay`, `/hidden-scroll-io`, `/hidden-bg` in one dist; exit ≠ 0, exactly 8 `FIRST_PAINT_HIDDEN:` lines, all named route×viewport×marker pairs present.
- New case `sentinel-stops-pairs`: dist with `/aaa` (renamed `sentinel-kill.html`) + 39 copies of built `pass.html` as `r001`…`r039` (80 pairs); asserts `FIRST_PAINT_PASS_A_SENTINEL_MISSING`, exit ≠ 0, and ≤ 40 measured pass-A traces (claims race detection while it loads; bound has slack, comment records the pick). Condition *a sentinel failure stops new pairs* — case fails on the violation.
- Condition *same set, same exit on a clean build* — covered by existing `pass` case under the pool.
- Red at planning: (a) temp edit "pool drops every route's findings after the first finding" turns `simultaneous-findings` red; (b) temp edit removing the sentinel break turns `sentinel-stops-pairs` red (all 80 measured); (c) registry case red on `timeout_ms === 110000` in the same red run.

### C3 — A gate killed at its timeout_ms records a failure naming gate id and timeout, keeping pre-kill output

- Observation: real boundary = in-process `executeVerificationGates` over a fixture skill (`createTempProjectRoot` + `chdir`/`resetRepoRootCache`/`invalidateSkillCache` pattern); before = fixture gate script printing `GATE_TIMEOUT_PARTIAL` then sleeping past `timeout_ms: 500`; after = `gate_runs` holds `{kind:'failed', output}` containing `GATE_TIMEOUT_PARTIAL`, the gate id `slow-gate`, and `500`. Product failure caught: #757's silent FAIL — a killed gate recording no reason. Command: `bun test --isolate ./.claude/hooks/tests/gate-timeout-failure.test.ts` via `akrogon run-check`. Size: seconds. Rerun: `verification-gates.ts` failure branch changes; deterministic (no time injection needed — the timeout is a deliberate bound, not a wall-clock expectation).
- Conditions checked in the same file: (a) *names gate and timeout* — asserted above; (b) *keeps pre-kill output* — `GATE_TIMEOUT_PARTIAL` assertion; (c) *only on timeout* — second fixture gate exits 1 instantly with `ORDINARY_FAIL`: output keeps the child's text and must not contain the timeout line (`result.error` is set only on spawn error, not non-zero exit).
- Red at planning: the new file fails on main (no appended line) — recorded below.

## Notes

- Design wins over brief: none conflicted; the standing-design interpretation names `run-verification-gates.ts`'s lack of a gate filter, so C1's proof uses the executor's own spawn form on the registry's args/timeout.
- Held disagreement recorded only: D prefers per-route saves; a cold site above ~460–520 routes can still time out (stated limit).
- No credentials: `env_names` empty, no `Missing:` lines in `akrogon status`.
- Serial-solo does not apply (wave 1 holds two units).

## Implementation notes

- 2026-11-21: C1 proof-command corrected in check.fix (review-B F3): `scale-run.mjs` now spawns the registry entry's resolved script/args/timeout from the repo root instead of hardcoded literals. Record under the proof-command correction rule in `implementation/report.md`.

## Pass results

- Env check: `env_names: []`, no `Missing:` lines in `akrogon status` — no credential blockers, no grants consumed (no paid launches).
- Test commit (before product code): `f09366d1c` — `run.js` (Test-Change trailer), `gate-timeout-failure.test.ts`, `scale-run.mjs`.
- C3 red: `check c3-gate-timeout-red: 1` — `gate-timeout-failure.test.ts` fails on the un-ported head: `the failure names the gate id: Expected to contain "slow-gate", Received: "GATE_TIMEOUT_PARTIAL\n"`; the ordinary-fail case passes (no line expected yet). Log: `implementation/check-c3-gate-timeout-red-1795215228861-1941491.log`.
- C2 red (temp edits, reverted): `check c2-pool-red2: 1` — with a global find-drop edit, `simultaneous-findings` fails `hidden=1` (expected 8) plus the six existing hidden cases fail on their dropped 1440x900 findings; with sentinel breaks removed, `sentinel-stops-pairs` fails `measured=80/80` (bound 40); registry case fails on `timeout_ms` still 110000. Log: `implementation/check-c2-pool-red2-1795216014184-2064825.log`. First red attempt `c2-pool-red` kept only a per-pair first finding and proved toothless (each pair yields ≤1 finding) — replaced by the global drop; an earlier suite launch hit the 120 s shell cap and its partial run was discarded.
- C1 red: `check c1-scale-red: 1` — `scale-run.mjs` on the serial gate with registry `timeout_ms` 110000: `status=1 error=ETIMEDOUT passA-traces=66` after 110.3 s, the live #757 failure shape. Log: `implementation/check-c1-scale-red-1795216131904-2355985.log`.
- Reverted temp edits verified by `git status` — only the three test files were dirty at commit; product files clean.

## Implementation notes

2026-11-21 — C2 in the brief requires the serial finding set, including a sentinel failure. The browser suite now exercises a published photo on a slower mobile viewport and a build with findings before and after a failed sentinel in serial pair order.
