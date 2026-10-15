# Saved implementation worker return 1

Source: `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-hook-replays-u1--/2026-10-14T19-07-13-290Z_01a13bcf-c009-7012-b87e-5f51a0a5b433.jsonl`

Done. Commit `37bf11891e74cf23f833ca420f8148dba6d1c9ed` on detached HEAD `78b0f16bc`.

## Section 8 report lines

- **Product diff**: 3 export keywords in `advance-phase.ts` (`export type AdvanceDecision`, `export interface CliArgs`, `export function decide`). No behavior change; kept spawned tests prove the boundary unchanged.
- **Split**: `phase-advance-decisions.test.ts` — 56 tests, all in-process, ~150ms. `phase-advance-replays.test.ts` — 7 tests, spawned boundary only, ~7.4s. Combined wall **7.62s** vs 30.06s baseline (75% down, spawns cut from ~120 to ~30).
- **Breaks proven**: `decide` unconditional refuse → 46 decisions + 4 replay tests red; `resolveCheckpointGate` approve no-op → approvals race + checkpoint pair red; `advanceFromChecked` noop → wiring test red; enter `--at` missing-value → usage test red; accept-CLI refused stub → accept test red; reconcile progression skip → effort test red.
- **Typecheck**: `tsc --noEmit -p tsconfig.hooks.json` clean; worktree clean after commit.

## Coverage map

| Old spawned case | New home |
|---|---|
| 17 `decide` refusals (non-current, phase index, checkpoint, needs-completion, flags, pending_halt/gates, effort_failures, deferred, coverage, manifest naming/mismatch, repairs gating, stale gate handoff, no/failed/expired records, triage leftovers/checker/hard-break, cohort non-member, extension selection, non-blueprint) | Same-named refused tests in decisions file |
| Advances (plain, manifest coverage, gate close, dual flags, log-only bound receipt, final→completed, already-left, cohort wait→advance + tracker cleared, non-par cohort, TTL-superseded, superseded-failed) | `advanced`/`already-left`/`cohort-waiting` tests |
| Enter (tuple + `_schema_version`, --at declared/undeclared/no-entry, bind trio, unfinished-record refusal + re-entry) | `enter` tests via `enterBlueprintChecked` |
| Offer-walk (receipt schema, walk progression, WALK_RECEIPT_WRITE_FAILED, mockup/extension clear, invalid binding) | `offer-walk` tests |
| accept manifest/plan/gate record closes | 3 `accept` tests via `applyAnswerToState` |
| Receipt rejects (missing/claimed/mismatch), admission-over-unfinished | Existing `dispatch-outcome.test.ts` (L329-369, L412) |
| Stale-completion refusal, gate arming, opened_at checks | Existing `posttool-progression.test.ts` (L118+), `phase-close-obligations.test.ts` |
| Deferred/mismatch effort reconcile cases | Existing `effort-evidence-reconcile.test.ts` |
| Hook-side cohort completions (tracker write/no-write, mixed slots) | 3 new tests via `processProgression` |

Kept spawned: usage exit-2, `[step-commit]` line (folded into race test), both races, checkpoint-approval pair, accept CLI run, effort pair, posttool/stop wiring pair.
