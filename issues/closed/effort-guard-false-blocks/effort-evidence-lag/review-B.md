# Review B: effort-evidence-lag (check.review)

Base: `fa6c347b1a36444e4028c8ff7c7aff413db8b30b`. Reviewed head: `15a464265` (lane clean, 10 commits). No AREA.md in the diff. No doc file in the diff; `git grep -E "findRunningVersion|transcript-host|host-version-unknown|INLINE_RECONCILE_(WAIT|POLL)_MS" -- docs .claude/skills .claude/workflow` returns nothing, so no documented behavior changed.

## Verification evidence

- Read plan (with implementation notes), design, implementation/report.md, and worker diffs D1-D9 against the lane diff; all nine decisions match exactly, including `?.handoff.phase` (correct for `parseHandoffFile`'s `{handoff, fullPath}` shape), mismatch-only `writeFailure`, pending-plus-deferred CLI targets, and checksums regenerated last.
- Report evidence accepted and spot-checked live: `bun test --isolate` on `effort-evidence-reconcile.test.ts` + `effort-failures.test.ts` → 29 pass, 0 fail; `bun run hooks:typecheck` clean. Criteria 1-9 each map to a named test (criterion-1 allow tests, kept `2.1.279` + missing-field mismatch tests, preflight shape test, pending/absent-then-present inline tests, sync-fork-then-unrelated-dispatch test, legacy-unverified test, six CLI tests with CLI-twice no-op on still-incomplete targets).
- Tests exercise real hook entry points and CLIs against fixture transcripts and hook state; no mocks of units under test; wording assertions cover only fixed references (reasons, tokens, output keys).
- Source diff limited to plan-listed files; exclusions untouched (no validator, anonymizer, pin/slot/satellite/lease/phase-advance source changes). Test-only extras beyond the checklist (`phase-advance-replays`, `dispatch-outcome`, subagent-stop completion transcripts) are required consequences of D1/D4 and are minimal.
- `EffortFailure` keeps the `'unverified'` variant; `host-version-below-floor` survives only as the post-run evidence reason; `waitForForkComplete` and `check-effort-guard-live.ts` untouched.

## Findings

No Fix. Two Nits:

- N1: A deferred reconcile target with no evidence record at all hits bare `continue` with no summary token, so the run summary silently undercounts it. Unreachable via real flows (deferred entries are always created alongside an evidence append), but a `skipped-no-record` token would keep the summary total exact.
- N2: A `mismatch` deferred target appends a superseding record on every reconcile run while keeping its entry. This is what D6 prescribes, but evidence grows one record per run per open mismatch target; a follow-up could consume the entry on mismatch rebuilds since blocking rides on `effort_failures`, not the deferred entry.

## Verdict

`nits` — ready to merge; the two nits are follow-up suggestions, neither blocks correctness.
