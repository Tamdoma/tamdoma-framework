# Implementation report — gate-runs-outside-hooks

Delegated run (`implement: subagents`), 3 waves, 5 units. All worker worktrees created under `worktree_store` at the lane's committed HEAD, cherry-picked serially, worktrees removed after each wave.

## Changed files and reasons

Wave W1 — core (worker commit `58e341f322`, landed `3a821b536f`):

- `.claude/hooks/infrastructure/hook-state-core.ts` — `GateAttempt`, `GateRun` attempt fields + `outcome`, `gateRunKey` attempt suffix, `PendingInlineCompletion.gate_attempt`, `DeferredProgression.session_id`, `GATE_UNRUN` (D2, D7).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordGateRun` writes only (new optional `work.outcome`, trailing `attempt`); `consumeGateRunSideEffects` carries the retired tail under `gateRunCurrent` binding (D3); `putDeferredProgression` stamps `session_id`.
- `.claude/hooks/infrastructure/residue-triage.ts` — `runArtifactsCurrent` moved here; new `gateRunCurrent` (D4, D10).
- `.claude/hooks/infrastructure/verification-gates.ts` (new) — `resolveGateApplicability`, `executeVerificationGates` (per-gate record immediately, skips attempt-current runs), moved gate machinery (D4).
- `.claude/hooks/posttool/skill-completion.ts` — inline executor and `recordRunnerUnknown` removed; `consumeVerificationGates`, `gateRecoveryCommand`, ctx `gateAttempt`/`gateRecovery`, `GATE_UNRUN` result (D1, D5, D6, D12).
- `.claude/hooks/posttool/posttool-skill.ts` — `gate_attempt` capture (D7).
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-exports.
- `.claude/workflow/scripts/advance-phase.ts` — `uncoveredRequiredGates` outcome predicate; `runArtifactsCurrent` import (D10).

Wave W2 (landed `b49da27f73`, `33ad00d03a`, `201d368db4`):

- `.claude/hooks/scripts/run-verification-gates.ts` (new) — D9 CLI, `--handoff` live-record mode with both refusals, `--step/--session/--window/--opened_at` selector mode, no lease lock.
- `.claude/hooks/pretool/pretool-skill.ts` — `reconcileOneInline` passes `gateAttempt`/`gateRecovery`, re-stores the entry on `GATE_UNRUN` (D7).
- `.claude/hooks/scripts/recheck-completion.ts` — read-only resolve before `withLeaseLock`, executor under the record triple, re-resolve + existing completion inside the lock (D8).
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — executor under retained `gate_attempt`/deferred triple before each drain, outside the lock (D8).
- Nine test files adapted to consume-only semantics (U4: `residue-gate-runner`, `residue-verdicts`, `residue-disposition-branches`, `residue-repair`, `verification-gates`, `subagent-stop-completion`, `gate-declared-type-binding`, `gate-route-binding`, `gate-route-binding-live-list`), one `Test-Change:` trailer each.

Wave W3 (landed `d2ae13418b`): the seven `verification-gates.json` SKILL.md files each gained the D11 last-step runner line.

A-owned commits: `164d02e270` (red criterion tests at planning), `a7c3c0ef2` (t6 rewrite below), `59c2d0b76` (AREA.md note).

Base `06df22700d14236fc32b7358a25e769824d7944e` (post-refresh rebase onto `origin/main`; pre-refresh commits `b386e62e2b` → `52b0a96340` rebased cleanly). Head: `59c2d0b76`.

## Proof results

- `akrogon run-check --name 'gate-runs-outside-hooks' -- bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` on `33ad00d03a`-era head: **20 pass / 0 fail** (`check gate-runs-outside-hooks: 0 .../check-gate-runs-outside-hooks-1793267121043-3859902.log`), rerun green after rebase.
- Deliberate breaks (each reverted after evidence):
  - B1 (drop session/opened_at match in `gateRunCurrent`): `check B1-break: 1` — t5-foreign-attempt red as planned.
  - B2 (retire at `recordGateRun` write): `check B2-break: 1` — t6 red as planned.
  - B3 (buffer records to suite end): `check B3-break: 1` — t3-resume red as planned.
- `residue-verdicts` suite: `check residue-verdicts: 0` — 55/0.
- `gate-suites` (`verification-gates`, `subagent-stop-completion`, `effort-evidence-reconcile`): first run `check gate-suites: 1` — `lagging fork with persisted delivery reconciles without losing its delivery verdict` failed; retry `check ee-red-debug: 0` green in isolation, `check ee-rerun: 0` green on the full file — **inconsistent**, no cause in the leaf diff (both logs kept).
- `bun run hooks:typecheck` — clean on final head.
- `akrogon verify` on `a7c3c0ef2d` — **green** (`verify leaf a7c3c0ef2d4d6e18c63415afaee6ddd02e81c69e: green`).

## Done-criteria map

- C1 (no hook path executes gates): t1a–t1e green; consume never spawns (`consumeVerificationGates` has no `spawnSync`).
- C2 (runner resolves, executes, stamps, refuses): t2/t2b green.
- C3 (kill-safe resume): t3 green + B3 break.
- C4 (consume judges attempt-bound set, names recovery): t4/t4b/t4c green, t4d invariant green.
- C5 (foreign attempt not consumed): t5/t5b green + B1 break.
- C6 (retire at consume, not write): t6 green + B2 break.
- C7 (recordless inline retained evidence / named path): t7 green.
- C8 (recheck/reconcile execute outside the lock): t8a/t8b green.
- C9 (recordless direct + retained selector): t9/t9b green.

## Test correction record

t6 was rewritten during implement (`a7c3c0ef2`, `Test-Change:` trailer): the planned form seeded `gate_runs` directly, so B2's retire-at-write break could not be observed (the test never called `recordGateRun`). t6 now drives the real `run-verification-gates --handoff` executor — same criterion result observed (written run retires nothing; consume retires) at the same boundary, and the deliberate break now fails. Old expectation: seeded runs + marker absence only; new: executor writes → pending finding and checker problem stay live → consume retires. Guard evidence: `check t6-rewrite: 0` green; `check B2-break: 1` red under the break.

## Plan note added

`## Implementation notes` in `plan.md` records U4's expanded owned set (three `gate-*-binding` test files that exercised hook-path execution), flagged by the U1 worker; no locked decision changed.

## Known limitations / unverified

- `t7-retained` greens trivially pre-U3 (entry drains regardless); t9 covers the same mechanism meaningfully.
- Selector-mode `--step` for blueprint-phase steps resolves the skill from `handoff.skill` first; untested (fixtures are direct-mode).
- Worker-noted: `gateRecoveryCommand` `reconcile` branch exercised via t8b; `rerun skill` fallback exercised via t9b-adjacent unknowns (no live dispatch, no attempt).
- Open limitation preserved per plan: route-bound gates keep no `advance-phase` close coverage.
- The flaky `lagging fork` reconcile test marked `inconsistent` (above).

Wall time: criterion suite ~2–4s per run; `akrogon verify` ~9 min; wave wall time U1 ~20 min, W2 ~20 min, U5 ~2 min.

## 2026-10-29 check.repair

Slot B repaired F1–F3 in six commits ending at `8b350c2bfa3939692293a4a2d4511bba6bd45f01`. The three added reproductions were red before their separate fixes. The final criterion suite is 23/0, residue 55/0, declared-type/route suites 41/0, and akrogon verify is green on the committed head. The planned three-file auxiliary suite retains the same persisted-delivery base red documented in review-B.md. Direct recordless recovery now emits and consumes a retained executable selector. Full repair details and kept evidence are in review-B.md.

## 2026-10-29 rejected merge verification

Solo rebase onto `fcea18c2521792f916fe9596ee98c6331b13d7a1` resolved one effort-reconcile import conflict and produced `08d1970f3cd88a60c018d1ac177c356f52c87d57`. Full `akrogon verify --attempt edafe8bd-5fda-4bef-9ba2-3a4f9df71578` is red: hooks:selftest has 15 failures from remaining inline-gate fixture/expectation assumptions, the added retained session field, and the child-environment source scan. review-B.md records the exact command, target, rejected head, all failing sources and kept log. No push occurred. Handoff is to A for check.fix under the test-expectation correction exception.

## check.fix — red merge repair (2026-10-29)

Rejected merge run: `akrogon verify --attempt edafe8bd-5fda-4bef-9ba2-3a4f9df71578`, rebase target `fcea18c2521792f916fe9596ee98c6331b13d7a1`, rejected head `08d1970f3cd88a60c018d1ac177c356f52c87d57`. Failing output: hooks:selftest 4728 pass / 15 fail (kept log `check-verify-1793269944544-1038260.log`). B handed M1–M3 to A as test-expectation corrections.

Reproducing command (narrowest, per file B recorded): `bun test --timeout=30000 --isolate` over the 7 failing files — red 15/152 on the rejected head: `check checkfix-merge-red: 1` (log `check-checkfix-merge-red-1793270125141-1313551.log`).

Repairs on `fae564caa5`:
- M1: 12 expectations corrected to the consume-only boundary. `deferred-gates-enable`, `completion-result-notice`, `dispatch-outcome` run the real `executeVerificationGates` under the dispatch's attempt before `completeDispatch` (the outside-runner step the consume reads). `gate-input-sources` runs posttool, then the executable `run-verification-gates` command the unrun problems name, then the replayed consume; its unbound-value test now drives the real executor for the `GATE_INPUT_UNBOUND` refusal (preserved binder regression). `phase-advance-replays` replays through `recheck-completion`, which executes the evidence gate outside the lease lock.
- One product defect found through the repair: `uncoveredRequiredGates` excluded `outcome.kind === 'failed'` runs from close coverage, which made an accepted failed gate permanently uncloseable. A failed run counts as coverage at close; the pending finding blocks via the checker rule, matching base behavior. Removed the predicate.
- M2: `putDeferredProgression` test expects the derived `session_id` the helper stores.
- M3: the hermeticity scanner's 9-line window now sees `...process.env` on the probe's env construction (helper's sandbox bindings unchanged).

Rerun: same reproducing command on committed head `fae564caa505a40387a954343112ba09b46f7096`, base `fcea18c2521792f916fe9596ee98c6331b13d7a1`: **152 pass / 0 fail** — `check checkfix-repro-final: 0` (`check-checkfix-repro-final-1793270616887-1664410.log`).

Criterion proof: `bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — **23 pass / 0 fail** — `check gate-runs-outside-hooks: 0` (`check-gate-runs-outside-hooks-1793270593385-1660177.log`). `bun run hooks:typecheck` clean. `akrogon verify` on `fae564caa5`: green (receipt written).

## 2026-10-29 check.repair F4

B committed the real analytics CLI reproduction red as d88c68a612, then fixed close coverage separately as b009099092. A failed run now needs its own accepted-current checker finding. Completion and close share the unchanged finding-ID recipe. The new case and the existing accepted-failure close case pass. Criterion suite 23/0, residue 55/0, phase replays 42/0, hooks:typecheck and configured akrogon verify are green. The auxiliary three-file suite retains its single persisted-delivery failure, reproduced again on the current integration base fcea18c252. review-B.md contains the commits, red/green logs and completed base comparison. No handoff to A or operator action remains.

## 2026-10-29 rejected merge attempt 05befb5a

The command rebased the reviewed head b009099092 onto 66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a, producing top 6c9a21e5060a44c32cb2dc89334e500f5742af4d. Its full verify first failed in a browser-font test. The one exact unchanged-head retry cleared that test but failed test:variant-parity's fail-fallback-never-runs fixture because native tail reveal also failed. Both runs pass all 4792 hook tests. The required known-red comparison reused a complete green base receipt and exits 1 because the parity failure is absent on base. review-B.md records all commands, outputs, heads, logs and narrow reproducer. M4 is handed to A through check.fix. No push or broadcast occurred.

## check.fix — second red merge (M4), no-repair outcome (2026-10-29)

Rejected merge run: `akrogon verify --attempt 05befb5a-f847-426a-886e-b095563f4daf` on applied top `6c9a21e5060a44c32cb2dc89334e500f5742af4d` (base `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a`). Failing output: `[FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal` — the native reveal check reported opacity 0 where 1 was expected inside `verify-variant-parity.ts --self-test` (kept log `check-verify-1793273136969-3385154.log`). Known-red comparison against base `66bf99d1ae` disagreed (base parity green).

Reproducing command (the narrowest literal command B recorded): `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` under `akrogon run-check` — **green on the rejected head, twice**: `check checkfix-parity-red: 0` (`check-checkfix-parity-red-1793273447042-3646000.log`), `check checkfix-parity-red-2: 0` (`check-checkfix-parity-red-2-1793273512342-3769881.log`). No product or test cause in the leaf diff exists for a browser-opacity timing check inside a parallel verify run; the same command is timing-sensitive and failed only inside the loaded full-suite run. Under the check.fix rule a green narrow reproducer means no repair.

Proof: criterion command 23/23 green (`check gate-runs-outside-hooks: 0`, `check-gate-runs-outside-hooks-1793273525250-3813767.log`); `akrogon verify` on unchanged head `6c9a21e506` (the same `bun run framework:verify` pipeline that went red at merge): **green**, receipt written — test:variant-parity passes inside the full run. No commits made this pass; worktree clean.
