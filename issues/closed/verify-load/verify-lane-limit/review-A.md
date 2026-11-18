# Review A: verify-lane-limit

Base: `d96cde15e4dd56df4be5aad6db93b954631658f8`. Reviewed head: `1c379a51b780f24c77210592db5bcbb9cf2c8f63` (commits `8e9a11e290` tests, `1c379a51b7` runner). Diff: `run-verify-stages.ts` +176/−15, `run-with-root-state-guard.test.ts` +166/−8, `verify-aliases.test.ts` +14/−7.

Evidence read: `plan.md`, `design.md`, `brief.md`, `implementation/report.md`, cited check logs (`impl-guard-tests`, `c3-head`, `c3-sequential`, `final-verify`, `plan-tests-red3`), the `akrogon verify` green receipt on `1c379a51b7`, and live probes of the runner in `/tmp` fixtures.

## Verdict: fix

### Fixes

**F1 — SIGTERM/SIGINT aimed at the runner PID leaves running lanes alive, violating criterion 2.** The old handlers forwarded the signal to the stage child (`currentChild?.kill(sig)`); the diff replaced that with handlers that only set `trappedSignal` on the assumption every signal arrives via the process group. Group delivery covers the `killStagedRun` proof path (detached group, `kill(-pid)`), but nothing guarantees it: a caller that signals the runner's own PID (a timeout wrapper, `akrogon stop-run`-style targeted kill, a parent that kills the runner directly) traps the signal in the runner, stops queued lanes, but leaves every running lane untouched until it finishes on its own — a 4-second lane completed and wrote `a-done.txt` after the runner had already reported `verify-lane lane-a signal=SIGTERM` (probe: `TAMDOMA_VERIFY_JOBS=1 bun run-verify-stages.ts -- bun run par`, `kill -TERM <runner-pid>`; output `verify-lane lane-a signal=SIGTERM`, `verify-stage par … signal=SIGTERM`, runner exit 143, yet `a-done.txt` exists). Realistic source: a real user action (signalling the verify process) and any supervising caller that kills the wrapper without `-pid`. Consequence today: a "stopped" verify keeps its heavyweight lanes running after the runner has already exited, and the same hole exists for the single-child path since `.kill` was removed there too. Criterion hit: done-criterion 2, "SIGINT or SIGTERM during a limited run stops every running lane". Repair: restore signal forwarding — `for (const child of runningChildren) child.kill(signal)` inside `onTerm`/`onInt` (harmless under group delivery since children are already dead or dying).

### Nits

**N1 — `firstFailedOutcome` is picked in lane-finish order, not lane-list order.** plan.md D3 says "the first failing lane's exit code in lane-list order"; the code takes whichever failing lane settles first. With two differently-coded lane failures the stage exit code is nondeterministic (still non-zero, so the gate holds). Deferred: every in-scope scenario uses one failing lane and bun's own `--parallel` picks one code too; a concrete break needs two lanes with distinct non-zero codes racing, and no criterion names the pick order. Promoting evidence: a caller asserting a specific code with multiple failing lanes.

**N2 — Lane-name prefix only as strong as `bun run`'s own.** `verify-lane <lane>` lines are unqualified by stage, so two stages listing the same script name emit identically named lane lines (only lane-name output lines were required to keep the lane name, and the suite's stage names are unique). Deferred: no reader of the output was found and the stage line still carries the stage name. Promoting evidence: a consumer parsing `verify-lane` lines across stages.

**N3 — `without TAMDOMA_VERIFY_JOBS` test inherits a set env.** `runStageRunner` merges `{...process.env, ...env}`; running the suite with `TAMDOMA_VERIFY_JOBS` exported makes the "unset" case run limited (peak 3 → fails) and the signal fixture's `TAMDOMA_VERIFY_JOBS: '1'` env is deliberate. Fix-shaped concern but folded into F1's repair scope implicitly: the repair should pass `TAMDOMA_VERIFY_JOBS: undefined` in that test's env so the suite is correct for the operator who exports the variable — the exact audience this leaf serves. Recorded as Nit because the leaf's own proof path never exports it; a consumer running `bun test` with the var set sees a false red. (Verified: `TAMDOMA_VERIFY_JOBS: undefined` in spawn env unsets it in the child.)

## Docs

`README.md`, `.claude/docs/validation.md`, `.claude/docs/framework-overview.md`, `.claude/hooks/README.md` were checked against the changed behavior: no documented claim changes — the runner's stage/`verify-stage` output format and signal result are unchanged at the documented surface, and `TAMDOMA_VERIFY_JOBS` is a consumer env knob with no doc mention to keep or update. No doc diff needed.

## Proof audit

- `Test-Change:` trailers list both touched test files with sources (brief criteria 1–2, design lock 4a) — conforms.
- Planned proofs ran through the named commands; the deliberate-break red is recorded (`plan-tests-red3`, peak 4 > 2). The `c3-sequential` proof ran both suites on a scratch worktree with the `--sequential` form — matches the criterion's letter.
- No count lines needed (no paid/grant operation); `checks` receipt green at `1c379a51b7`.
