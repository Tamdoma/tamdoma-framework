# Implementation report: drop-log-collision-guard

Serial-solo run (every wave in plan.md holds one unit). No workers, no sub-briefs, no paid or live operations, no credentials involved.

## Base and head

- Base: `650ef456267dd88c9f4ff160bf20ce7f11358bc0` (origin/main after refresh)
- Head: `2f64facc29` (implementation head `7faaa08145` plus one trailer-only empty commit the phase move required: the fixture capture scripts sit under `tests/` so their comment edits needed `Test-Change:` citations)
- Refresh: branch rebased `538f99ce310f` → `650ef456267d` after the sibling leaf drop-source-text-pins landed mid-pass; the two added commits replayed with no conflicts. The base delta touched only `hook-runtime-overhead.test.ts` and `verification-gates.test.ts` — no overlap with this leaf's surfaces. All proofs rerun on the rebased head.

## Changed files and reasons

Product code:

- `.claude/hooks/pretool/pretool-skill.ts` — the `log-collision` guard block in `runAdmission` deleted (criteria 1, 4). With it: the guard-only `DONE_LOG_RESULTS`/`DONE_LOG_STATUSES` sets, the `extractFrontmatter`/`isFrontmatterError`/`readLogFacts` imports (no other use in the file), and the `replayCommand` import (its only pretool use was the replay hint). `replayCommand` the function stays — live callers in `posttool-skill.ts`, `skill-completion.ts`, `subagentstop-skill.ts`. `retired_completion_notices` stays — read by `completionNoticeRecords` for `takeCompletionNotices`.

Tests (planned in plan.synthesis, committed first in `ed3020ec38`):

- `.claude/hooks/tests/pretool-skill.test.ts` — six guard-specific tests deleted as false expectations or vacuous passes; one criterion-1 admission test added.
- `.claude/hooks/tests/dispatch-outcome.test.ts` — T-C2a/T-C2b added (criterion 2) plus the `.claude/schemas` copy in `beforeAll` the real pretool admission spawn needs.
- `.claude/hooks/tests/block-ledger.test.ts` — cross-worktree case moved to the surviving `resume-dispatch` block (criterion 3).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — collision-refusal replay test deleted (false expectation).
- `.claude/hooks/tests/unit-verdict-blocks.test.ts` — T-I0 deleted (premise was the guard's blocked-owner carve-out).
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — comment reworded to the staleness rule.

Comment corrections (no behavior change, no re-capture):

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (2 comments)
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (3 comments)
- `.claude/workflow/scripts/lib/blueprint-run.ts`, `run-analytics-preflight-inputs-proof.ts`, `run-satellite-cadence-capture.ts` (4 comments)
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts`, `finished-site-review/scripts/capture.ts`, `client-voice-spine/scripts/capture-verify.ts` (3 comments — the client-voice-spine one surfaced during implementation, same correction class, proof rerun below)

Each reworded comment now states the surviving mechanism: posttool credits only a log written after its dispatch opened (`isStaleLog`), so distinct paths / pre-dispatch resets preserve evidence.

## Done-criterion proofs (all on head `7faaa08145` unless noted)

1. **Criterion 1** — admission over a DONE log: `akrogon run-check --name crit1-final -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/pretool-skill.test.ts` → `check crit1-final: 0` (48/48 pass, `implementation/check-crit1-final-1796207386172-2367223.log`). The red-before/pass-after evidence for the bug fix: red on base in `check crit1-admission-red: 1` (`[tamdoma][BLOCK][log-collision]` at exit 2).
2. **Criterion 2** — completion protection: `akrogon run-check --name crit2-final -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/dispatch-outcome.test.ts` → `check crit2-final: 0` (30/30 pass). T-C2a: completion over the predating DONE log blocks with `NO_LOG: log at … predates this run`, no step commit, phase stays `phase-a`. T-C2b: rewritten log passes, phase advances to `phase-b` once, recordless re-completion cannot move it again. Red evidence: natural red on base at admission (`check crit2-admission-red: 1`) and sensitivity red under the discarded `unprovenLog = false` violation edit (`check crit2-violation-red7: 1`, completion passed and phase advanced off the predating log).
3. **Criterion 3** — cross-worktree ledger: `akrogon run-check --name crit3-final -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/block-ledger.test.ts` → `check crit3-final: 0` (9/9 pass). The moved case exercises `resume-dispatch` in the linked worktree and the registered checkout; both lines land in the shared common-dir ledger with rule/code `resume-dispatch`.
4. **Criterion 4** — no emitter, no citing comment: `akrogon run-check --name crit4-final -- sh -c '! grep -rn "log-collision" .claude/ --include="*.ts" --include="*.js" --include="*.mjs" --include="*.md" | grep -v node_modules && bun run hooks:typecheck'` → `check crit4-final: 0` (grep empty, tsc clean). History under `issues/` and `learnings/` untouched.

Regression suites rerun green on the implementation (they exercise the changed hook/tests): `regression-unit-verdict: 0` (9/9), `regression-phase-replays: 0` (56/56), `regression-gate-runs: 0` (30/30), `regression-design-prep2: 0` (92/92, includes the leg2/leg3 real-admission legs after the comment edits).

`akrogon verify` on committed head `7faaa08145`: `verify setup: 0`, `verify cheap: 0` → `verify leaf 7faaa081450526900df1b52234aef815ac31cef1: green` (receipt logs under `implementation/check-setup-*.log`, `implementation/check-cheap-*.log`).

## Wall time for minute-sized commands

- `regression-design-prep`/`regression-design-prep2`: ~1 minute each. The first `regression-design-prep2` attempt was killed by the invoking shell's own 600 s timeout before run-check started (empty capture pair, no run-check `check` line; not a run failure) and was rerun clean.
- `akrogon verify`: under 1 minute total.

## Notes

- One test-harness iteration note: an early draft of T-C2a/b targeted `unit-verdict-blocks.test.ts`; its `units` phase is `parallelizable` and parallelizable phases never auto-advance inside `completeDispatch`, so the phase-advance observation was moved to `dispatch-outcome.test.ts` whose `test-bp` blueprint is sequential. Recorded in plan.md D4.
- A second-completion assertion in T-C2b was corrected during red demonstration: the phase-close sweep deletes the passing record, so `completion_outcome` is unobservable after advance; the completion line and `state.md` are the evidence, and the re-completion's protection is the stale-phase refusal, observed live as `[tamdoma][INFO][stale-phase-completion]` in the violation run.
- No operator blockers, no missing credentials, no known limitations, no unverified criteria. No doc files affected: no `.claude` doc or AREA file names the guard (verified at planning).
