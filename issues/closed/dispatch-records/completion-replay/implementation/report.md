# Implementation report: completion-replay

Serial-solo run (implement=subagents, every plan wave one unit → A implements).
Base `bfa6c4fbb` refreshed to `fabb2d1be` during this pass (denied-dispatch merged);
rebase conflicts on `phase-advance-decisions.test.ts` and `advance-phase.ts` resolved
keeping both sides. Head `45c0c842e`.

## Changed files and reasons

- `.claude/hooks/scripts/recheck-completion.ts` — full replay redesign: `--step`
  + all-or-none selector (`--session/--window/--opened_at`), `--step`-alone
  candidate listing, replay kinds deferred→suspended→killed→completion,
  `completed`/`verified; still waits`/`unresolved`/`refused`/`usage` exits on the
  shared completer.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore`
  (child events bounded by the retained stop's `at`); `evaluateAgentStop` delegates
  with `Infinity`; `replayCommand(record)` formatter.
- `.claude/hooks/infrastructure/hook-state.ts` — export both.
- `.claude/hooks/infrastructure/effort-evidence.ts` — `'cli-replay'` evidence
  source; `inspectWorkerTranscript` (legacy pre-ledger terminal evidence).
- `.claude/hooks/posttool/skill-completion.ts` — rechecks rebuild effort evidence
  when an observation is supplied; `EffortCompletionEvidence` gains
  `reason`/`record_id`; killed-run triage evidence appends `recheck with <cmd>`.
- `.claude/hooks/pretool/pretool-skill.ts` — DONE log-collision names the owner's
  replay command; retired-notice fallback for advanced phases.
- `.claude/workflow/scripts/advance-phase.ts` — `replayHint`, `recordReplayHint`,
  `runningWorker`; every unfinished/failed/effort/deferred/gate refusal appends
  `; recheck with <cmd>`; suspensions name the running worker. Merged with
  denied-dispatch's `recordKeyMention`/`deniedConflicts` (both sides kept).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — 16 `replay:` cases
  (committed red at plan stage; fixture corrections during implement, per
  Test-Change trailer).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — 4 `replay:` decide()
  cases (red at plan stage; appended after the denied-dispatch section on rebase).
- `.claude/workflow/orchestrator/invoke-contract.md` — names the selector form.

## Implementation decisions (deviations from the plan's letter)

- Suspended replay claims the record first (`claimDispatch` + local snapshot
  mirror): `completeDispatch` refuses `recheck` on an unclaimed record.
- `replayKind` guards `suspended_stop` with `completed_at === undefined`: a
  completed record retains the field as its last suspension; only a never-completed
  record replays the suspension itself.
- `completed '<step>'` reports as `step '<step>' completed`, matching the
  promotion-recheck contract proven by `promotion-recheck.test.ts`.

## Proofs

| Command | Commit | Result |
|---|---|---|
| `bun run hooks:typecheck` | 45c0c842e | 0 (`check hooks-typecheck: 0`, log `check-hooks-typecheck-1792272086483-1862919.log`; rerun green after rebase inside selftest) |
| `bun test phase-advance-replays.test.ts phase-advance-decisions.test.ts` | 45c0c842e | 106 pass, 0 fail (`check replay-plan-tests: 0`, `check-replay-plan-tests-1792272254125-1909163.log`) |
| `bun test --isolate promotion-recheck.test.ts` | 45c0c842e | 17 pass, 0 fail (`check promotion-recheck: 0`, `check-promotion-recheck-1792272257597-1912995.log`) |
| `bun test --isolate phase-advance-decisions.test.ts` (denied-dispatch merge check) | 45c0c842e | 81 pass, 0 fail (`check denied-dispatch: 0`, `check-denied-dispatch-1792272257884-1913839.log`) |
| `bun run hooks:selftest` | 45c0c842e | 3881 pass, 0 fail (`check hooks-selftest: 0`, `check-hooks-selftest-1792272305124-1914623.log`, ~45 s) |
| `akrogon verify` | 45c0c842e | `verify cheap: 0` (`check-cheap-1792272335500-1965286.log`), `verify leaf 45c0c842e...: green` |

Wall time: hooks:selftest ~45 s; akrogon verify ~3 min.

## Criterion coverage

- C1: `replay: deferred record verified…` + `…model mismatch…` + `…transcript records a launch…` (replays file).
- C2: `replay: report separates verified-but-waiting from failed verification`.
- C3: `replay: suspended record completes/stays unresolved…` ×4 + auto-mode case.
- C4: `replay: selector arguments…` + `…replaced attempt…` + `…lists candidates`.
- C5: `replay: killed-run record completes again/HALT/without terminal evidence`.
- C6: 4 `replay: decide…` cases + killed-run triage evidence + DONE-collision hint.
- C7: `replay: rerun on a declared DONE log is still refused`.
- C8: no operator-only gate; the CLI runs as the parent agent's own process.

## Refresh record

- Prior base `bfa6c4fbb`, new base `fabb2d1be` (origin/main after denied-dispatch
  merge); prior head `97ef123d8`, new head `45c0c842e` (post-amend).

## Known limitations

- None outstanding after the latest check.repair pass. No operator blockers.


## 2026-10-17 check.repair handoff

B repaired the terminal ledger checks, deferred handback veto and typed completion reporting in four separate reproduction/fix commit pairs. Final head `0652a499ed785f937241a91c3665b0d61ea88ca0`; base unchanged `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`. No branch refresh occurred.

`review-B.md` records every commit and red/green log. Final planned files: **109 pass, 1 fail** (`check repair-planned-replays: 1`, `check-repair-planned-replays-1792272856565-2115935.log`). The existing criterion-2 success fixture emits invalid `units: null` and needs A's correction. Promotion/reconcile/terminal-stop suites: **39 pass, 0 fail** (`check repair-promotion-and-effort: 0`, `check-repair-promotion-and-effort-1792272865998-2118272.log`). Hooks typecheck passes. `akrogon verify` is green on this head (`check-cheap-1792272893326-2118845.log`); its cheap check does not cover the red planned proof.

Handed to A: H1 restores deferred fork context after resolving its legacy recorded-success expectation; H2 corrects the criterion-2 success fixture using existing helpers. Both are described under `Handed to A` in `review-B.md`. No merge check was run. No tests, checks or recordings were removed or disabled.

## 2026-10-17 check.fix

H1 — deferred replay now completes through the record itself: `completeDispatchResult(dispatch, {effortEvidence, recheck, evidenceSource: 'cli-replay'})` restores the fork context so `checkContextDelivery` runs on the worker transcript per design item 8.3, and the completer's own `recordEffortEvidence` appends the verified `cli-replay` record. The mismatch path keeps the manual `appendReplayEvidence`+`writeFailure` so the report names the mismatch. Expectation corrected under the check-B exception: verified/report deferred proofs moved from the recorded `transcript-p6-child` to `synthPinnedTranscript` because recorded transcripts predate paged context (zero fingerprints classify incomplete) — the criterion stands, its recorded-transcript reading could not survive the delivery check that 8.3 requires.

H2 — the criterion-2 proof now writes a plain `writeLogFor` log (`writeFactsLog` with no work items emits `units:` null → `LOG_FACTS_UNRESOLVED`, masking the verified path) and uses a second unfinished dispatch as the still-waiting signal, since a same-phase `effort_failures` entry is legitimately superseded by the verified rerun's `clearMatchingEffortFailures`.

Head `2c1d226c3` on `fabb2d1be`. Proofs: replay-plan-tests 29/0, replay-green-tests 120/0, hooks:selftest 3885/0, `akrogon verify` green. Plan notes updated under Implementation notes; no criteria weakened.


## 2026-10-17 check.repair — retry lifecycle complete

B closed the remaining F2/H1 with reproduction `6d8f01199` and fix `bacf7e74e5c939a5ef66f7f59f662aff51b8174c`. Base remains `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`; no branch refresh occurred. Fork retries after deferred, killed or suspended refusals now share the checked fork-completion path instead of losing worker evidence when their replay kind changes. Missing transcript inputs refuse rather than bypass effort/context checks.

The new reproduction was red before the fix and green after, testing context and HALT refusals across three repeated calls for each of the three starting kinds. Current planned files: **111 pass, 0 fail** (`check repair2-planned-replays: 0`, `check-repair2-planned-replays-1792273795741-2559605.log`). Promotion/reconcile/terminal-stop contracts: **39 pass, 0 fail** (`check repair2-related: 0`, `check-repair2-related-1792273788889-2559606.log`). Required `akrogon verify` is green on committed head `bacf7e74e5c939a5ef66f7f59f662aff51b8174c` (`check-cheap-1792273835667-2562627.log`). Detailed red/green evidence and the search for every other replay bypass are in the latest `review-B.md` entry.

All findings and handoffs are resolved. No test expectations, recorded fixtures, checks or locked design decisions changed in this pass. No operator actions or merge-check runs. Ready for merge.
