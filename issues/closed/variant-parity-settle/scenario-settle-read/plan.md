# Plan: scenario-settle-read

Base: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0`. Test-first head: `08c5dde9b8` (late-reveal fixture commit). Branch: `scenario-settle-read`, worktree `/home/ivan/.akrogon/worktrees/framework/scenario-settle-read`.

Env: `akrogon status` prints no `Missing:` lines; the design names no credentials. No grants used; all proof commands are local Playwright runs under the operator account (readiness proofs confirm the toolchain).

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` — `runScenario` (~L154–183), `readProp` (L150), scenario loop in `runParity` (~L232–245), `selfTest` (~L307+).
- `.claude/skills/dev-build-astro/test/variant-parity-fixtures/scroll-reveal/` — pass-fixture shape the new fixture copies.
- `.claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-end-state/` — the never-matching-end case for criterion 3; `expect.json` field `scenario:faq/open`.
- `.claude/skills/dev-build-astro/test/variant-parity-fixtures/{fail-fallback-never-runs,fail-double-init,fail-unresolvable-target}/` — named negatives; expect fields `forced-fallback:scenario:tail/reveal`, `scenario:nav/init-count`, `scenario:hero/ghost-reveal`.
- `.claude/skills/design-create-components/kit/contracts.md` — `_motion-record.json Schema` section (~L269–310).
- `docs/reference-index.md` — grounding index; no deeper AREA file covers this checker.
- `learnings/LESSONS.md` — read; no lesson changes this leaf (nearest: 2026-09-26 doc-gate, applied by grepping every doc for parity-read claims below).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — Gate 3 consumer; reads exit code and report path only, unchanged.

## Decisions

- **D1.** `runParity`'s scenario loop drops `await page.waitForTimeout(200)` after `page.goto`; `runScenario(page, sc, startedAt, deadlineAt)` receives `startedAt = Date.now()` and `deadlineAt = startedAt + 5000 + sum of the scenario's `wait` action `ms`, taken inside `runScenario` at entry — i.e. started after navigation, covering start poll, action replay and end poll. `sectionBoxes` and the reduced-motion/js-off visibility sleeps stay.
- **D2.** One snapshot helper replaces `readProp` and is deleted: `page.locator(sc.target).first().evaluate((el, props) => props.map((p) => getComputedStyle(el).getPropertyValue(p)), sc.observe.map((o) => o.property))` — one evaluate call per poll reading every observed property synchronously. Per-property awaited reads are not allowed (locked fork Q1).
- **D3.** One `pollProps(page, sc, expected[i], tol, deadlineAt)` for both reads: snapshot first, judge expiry after the read, return `{ bad: string[], observed }`. On match it returns immediately; on expiry each failing property pushes `<prop> <phase>: expected <expected>, got <observed>, elapsed <ms>ms` where `ms = Date.now() - startedAt`. Elapsed sits per failing property so both `start:` and `end:` failures name it. Between polls `page.waitForTimeout(100)`, capped by remaining time (`Math.min(100, deadlineAt - Date.now())`); when the deadline has passed the call returns after its single snapshot.
- **D4.** `runScenario` order: target-exists check → `pollProps(start)` → replay `sc.actions` unchanged (own Playwright timeouts kept, browser errors propagate as today) → `pollProps(end)` → join `start.bad + end.bad`. Actions replay even when the start poll exhausted the deadline; the end poll then takes exactly one snapshot (D3's read-before-expiry rule).
- **D5.** Fixture `late-reveal/` (committed at `08c5dde9b8`): scroll-reveal's shape; `dist/index.html` scroll listener is `setTimeout(() => bar.classList.add('on'), 1500)`, record waits 300 ms, observes `opacity` 0.25→1. Both modes share one code path (no `CSS.supports` fork), so the forced-fallback run exercises the same delay. No `expect.json` → `expect: "pass"`.
- **D6.** `contracts.md` `_motion-record.json Schema` gets one sentence naming the read rule, placed after the intro paragraph: the parity checker reads the declared start after load and the declared end after the actions as the value the target reaches within its deadline, with actions and wait durations replayed as written.
- **D7.** Waves: wave 1 holds U1 (late-reveal fixture, already committed by A during planning) and U2 (contracts.md sentence) — disjoint paths, no shared resource. Wave 2 holds U3 (verify-variant-parity.ts edit) — its green proof requires the U1 fixture landed. Config `implement: subagents` applies.
- **D8.** Criterion-1 red is proven during planning on the real checker, not the base commit: `late-reveal` fails `scenario:hero/bar-fill` on both modes under today's single read (log cited below). The report shows the same.

No `Open for the plan:` questions exist in the design; all fork questions are `Taken` and locked above.

## Units

| Unit | Owns | Shared test resource | Lands after |
|------|------|---------------------|-------------|
| U1 late-reveal fixture | `test/variant-parity-fixtures/late-reveal/` | Playwright self-test suite | — (done at planning) |
| U2 contract sentence | `design-create-components/kit/contracts.md` | none | — |
| U3 polling read | `dev-build-astro/scripts/verify-variant-parity.ts` | Playwright self-test suite | U1 |

## Done-criteria → observation

### C1. `late-reveal` passes in `bun run test:variant-parity`; fails on the base head on native `scenario` end read

- Observation: `bun run test:variant-parity` exit 0 on the committed head (boundary: real Playwright self-test over all fixture dirs), plus the planning-era red for the fixture on the unmodified checker.
- Command: `akrogon run-check --name test-variant-parity -- bun run test:variant-parity`.
- Size: minutes. Rerun trigger: any change to `verify-variant-parity.ts`, `variant-parity-fixtures/`, Playwright or its lockfile. No model or outside stage, so no recorded-output replay.
- Red shown at planning: `check settle-read-red-fixture: 1` — `[FAIL] native:scenario:hero/bar-fill — opacity end: expected 1, got 0.25` and the forced-fallback twin; `[FAIL] fixture late-reveal: expected pass`. Log: `implementation/check-settle-read-red-fixture-1794217204092-1636008.log`.

### C2. Named negatives still fail on their `expect.json` fields; launch-budget, import-safety and CLI failure-output checks still pass

- Observation: same `bun run test:variant-parity` output shows `[PASS] fixture fail-end-state (expected failure on scenario:faq/open)`, `fail-fallback-never-runs` on `forced-fallback:scenario:tail/reveal`, `fail-double-init` on `scenario:nav/init-count`, `fail-unresolvable-target` on `scenario:hero/ghost-reveal`, plus `[PASS] launch budget`, `[PASS] import launches no browser`, `[PASS] parity failure prints variant and differing values`.
- Command: same as C1. Size: minutes. Rerun trigger: same as C1.
- Condition check (accepts-anything violation, decision D3/D4): temp edit `return null` after the target check made the three scenario negatives report `expected failure, got pass`; suite exit 1. Red output: `check settle-read-stub-violation: 1` (`[FAIL] fixture fail-double-init: expected failure, got pass`, `fail-end-state`, `fail-fallback-never-runs`; `fail-unresolvable-target` still failed on target-not-found, `late-reveal` passed). Edit reverted before commit. Log: `implementation/check-settle-read-stub-violation-1794217232759-1690347.log`.
- Rejects-matching violation (deadline too short / stale read) is the same direction already shown red by the C1 fixture run: one snapshot at wait-end reads `0.25`.
- Traced, no case: budget/import/CLI checks read no scenario state — launch count is `launchStats.attempts`, import safety spawns a bare import, CLI check runs `fail-layout-box` whose failure is layout diff, so D1–D4 cannot reach them.

### C3. Never-matching state fails with property, expected, last observed and elapsed ms in check detail and `parity.log`

- Observation: direct CLI run on `fail-end-state` exits 1; `parity.log` and the `[FAIL] …scenario:faq/open` line quote `opacity end: expected 1, got 0.5, elapsed <N>ms` (both modes).
- Command: `akrogon run-check --name parity-fail-end-state -- bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --variant <fail-end-state>/variant.html --dist <fail-end-state>/dist --code <fail-end-state>/manifest.json --record <fail-end-state>/record.json --out <scratch>` then `grep "scenario:" <scratch>/parity.log`, quoted in the report.
- Size: seconds-to-minutes (~40–70 s: 5.4 s deadline × 2 modes plus browser launch). Rerun trigger: change to `runScenario`/`pollProps` failure wording.
- Condition check (detail names elapsed): base run red — `check settle-read-elapsed-base: 1`, `parity.log` line `[FAIL] native:scenario:faq/open — opacity end: expected 1, got 0.5` carries no elapsed. The fixed string under D3 adds `, elapsed <ms>ms`. Log: `implementation/check-settle-read-elapsed-base-1794217241551-1716876.log`.
- Traced, no case: the single-snapshot conjunction is locked with an accepted false-pass risk (fork Q6, B F2); actions-replay fidelity is locked unchanged code; a deadline-less or per-phase poll cannot reach this criterion because `pollProps` judges `Date.now() >= deadlineAt` after every snapshot and both polls share the one `deadlineAt`.

### C4. `contracts.md` `_motion-record.json Schema` states the read rule

- Observation: `grep -n "within" .claude/skills/design-create-components/kit/contracts.md` plus read of the section shows the D6 sentence.
- Command: same `grep`. Size: seconds. Rerun trigger: contracts.md edit.
- Condition check: no code decision reaches a doc sentence; the red form (sentence absent) is exit 1 of that grep at planning.

## Implementation notes

2026-11-09: wave 1's U1 unit landed during plan.synthesis (commit `08c5dde9b8`), so the remaining units U2 and U3 each hold their own wave — a serial-solo run per implement-issue (every wave holds exactly one unit), implemented by A without workers. Refines D7, no locked decision changes.

2026-11-09 (check.fix F1): D1/D3 prescribed `Date.now()`; corrected to the monotonic `performance.now()` — Q3 and the leaf architecture say “one monotonic deadline,” and review-B F1 reproduced a clock-step expiry on the live checker. The reproduction is committed as a `clock-step` case inside `selfTest` (implements-issue's proven-bug exception, shown red pre-fix); design Q6's “only new test” line is narrowed by that exception and this conflict is recorded for review.

2026-11-09 (check.fix F4): the C4 contracts.md sentence moved `design-create-components`'s skill tree, which `checkShapeInlineTrace`'s `revision-mismatch` guard binds to `HEAD` — the committed recording was made against the old input (`transcript` line 59 reads contracts.md), so standing-design's recorded-output rule demands a fresh capture, which requires a covering grant none of `grants[]` provides. Proof-contract correction recorded for review; the leaf is blocked on an operator capture grant (report.md).

## Docs affected

- `.claude/skills/design-create-components/kit/contracts.md` — D6 sentence (U2).
- `component-construction.md` only references the schema by name (L172, L179, L237, L257) — no claim about read timing, unchanged.
- `dev-build-astro/SKILL.md`, `subroutines/phases/post-build-gate.md`, `dev-build-astro` AREA entries — grep shows they describe the CLI invocation and exit-code gate, not read timing; unchanged. No other doc is affected.

## Notes

- Fork lock (2026-10-11): fixed sleep → bounded wait on state, one deadline, 100 ms polls, elapsed recorded; no retries/quarantine. Honored by D1–D4.
- Accepted limits from the fork: eventual-match proof only (an animation crossing the end and settling elsewhere still passes); a revert to single reads passes the fixture only if the host stalls the read past 1.2 s.
- Failure identities `<mode>:scenario:<section>/<id>` unchanged; `start:`/`end:` wording kept inside the detail so `selfTest` field substrings still match.
- No restart boundaries needed: every proof is a bounded local run under `run-check` (not a slow/live run), and `runParity` writes its report idempotently per invocation.
- Launch count lines: none — no grant-covered or paid operation runs in this leaf.
