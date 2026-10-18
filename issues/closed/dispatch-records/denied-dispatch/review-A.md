# Review — denied-dispatch, slot A, check.review

- Base: `916a0e59b5f0fe6819f6a55d217bc443bb12a777`
- Reviewed head: `2e8835d1c5dce6579e198af1380862c77976a20d`
- Verdict: **ready**

## What was judged

The whole `AKROGON_BASE..HEAD` diff against plan D1–D12, the checklist and
the design exclusions: 8 product files, 3 test files, 11 fixture files.

## Findings

### Fixes

None.

### Nits

- **N1 — ad-hoc multi-file `bun test` env race.** Deterministic
  `unreadable-blueprint` failure in an unrelated decide test when
  `phase-advance-decisions.test.ts` loads after `slot-dispatch.test.ts`/
  `close-attempt-records.test.ts` in one non-isolated `bun test` invocation;
  a different ordering also produced transient `dispatch-outcome` failures.
  Deferred: the failure reproduces identically on the tests-only head
  `d9e659acd` (zero product diff), the refusal fires before any new code
  runs, every file passes solo, and all files pass under `--isolate` and
  inside `framework:verify:cheap`. Promote to Fix if the official runner
  (`bun test --isolate`) or `framework:verify` ever shows it. Recorded as
  lesson `learnings/history/2026-10-17-bun-multifile-env-race.md`.
- **N2 — `deniedToolUseKind` stops at the first matching `tool_result`.** A
  matching `tool_result` entry with a missing or empty `toolDenialKind`
  ends the scan without checking later entries for the same `tool_use_id`.
  Real `tool_use_id`s are unique per call and the host stamps the first
  result entry, so no realistic source; the miss restores today's keep
  behavior (fails safe). Promote if a real transcript ever shows a repeated
  `tool_result` for one `tool_use_id` where the later entry is the stamp.
- **N3 — conflict check runs after the transcript scan.** Completed
  records still pay a transcript lookup before `denialConflict` keeps them;
  order could flip to check conflict first. Pure cost, no wrong outcome;
  conflicts post-stamp are rare. No promotion evidence needed — dead nit.

## Verification evidence

- `check implement-proof-isolate: 0 implementation/check-implement-proof-isolate-1792267956750-2235683.log`
  — 103 pass / 0 fail across the three changed test files (`bun test --isolate`).
- `check merge-checks: 0 implementation/check-merge-checks-1792267990242-2246264.log`
  — `framework:verify:cheap` green.
- `verify leaf 2e8835d1c5dce6579e198af1380862c77976a20d: green` (akrogon verify).
- `akrogon guard own-modules`: exit 0.
- Fixture fidelity: `p5-main.jsonl` entries verified verbatim (byte-equal
  after JSON normalization) against the probe `.jsonl.gz` for the stamped
  `tool_use_id` pair.
- Env-race attribution: `bun test` trio reproduced the unrelated failure on
  the tests-only head `d9e659acd` in `$TMPDIR/dd-review/wt` (throwaway
  worktree, removed); base green for the pre-change file set.

## Checks against the rules

- Report ↔ plan: all planned tests ran and are green under the isolate
  runner; the earlier non-isolate failure log cites a test untouched by the
  diff and was retried green (inconsistent, both logs kept).
- No skipped/filtered planned tests; no runner config changed.
- No AREA.md in the diff; no doc page describes this lifecycle (D12), so no
  documented behavior changed.
- Design exclusions respected: TTL, `isNeverForked`, `stop-excluded-worker.ts`,
  PermissionDenied handling untouched.
- Recorded implementation-note deviations judged acceptable: claim release
  by session + `tool_use_id` (strictly stronger than the key formula),
  `deniedToolUseKind`'s third `sessionId` parameter (cross-session test
  proves it).

## Operator actions

None.
