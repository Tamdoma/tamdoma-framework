# Brief 2: check-satellite-live-replay review-failed check

Worktree: /home/ivan/.akrogon/worktrees/framework/hash-only-freshness-u2

## 1. Goal

Plan decision D3. `checkReview` in `check-satellite-live-replay.ts` rejects a `review_results` envelope entry whose `result` is not `pass` under the new failure name `review-failed`, checked after the existing hash checks.

## 2. Acceptance criteria

- After the per-entry hash comparisons (`review.*` fields vs envelope entry, then `reviewFreshnessSync(...) !== 'fresh'` → `review-hash-mismatch`), a `result.result !== 'pass'` returns `fail('review-failed')`.
- `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts` passes: the passing fixture exits 0, `review-failed.json` yields `review-failed`, all other named fixtures unchanged.

## 3. Read-first list

- `.claude/workflow/scripts/check-satellite-live-replay.ts` — `checkReview` (~line 370-390): iterate `results`, `parseSiteReview`, entry-hash compares, `reviewFreshnessSync`.
- `.claude/hooks/tests/check-satellite-live-replay.test.ts` — `review-result-fail` mutate kind and `review-failed.json` fixture (committed; do not edit).
- `.claude/workflow/scripts/fixtures/satellite-live-replay/` — existing fixture shape.
- ponytail.md in the implement-issue skill folder.

## 4. Change list and needed interfaces

- One added line inside the `for (const result of results)` loop, after the `reviewFreshnessSync` check: `if (result.result !== 'pass') return fail('review-failed');`
- Owns: `check-satellite-live-replay.ts` only. Nothing must land first. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit the test file or fixture JSON: planned; a red or wrong test returns a mismatch.
- Do not touch `reviewFreshnessSync` or the hash compares: the verdict check runs after them so a `fail` entry with matching hashes diagnoses correctly.
- Do not reorder other checks or rename the failure string: `review-failed` is locked.
- Any conflict returns a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Add the verdict check per section 4. About 1 file, under 8 turns.
3. Run the section-7 command; all tests pass.
4. Commit only `check-satellite-live-replay.ts`; return the commit id.

## 7. Commands

`bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`

## 8. Done-when, evidence and report

All criteria green and committed. Keep command output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; cite only a short excerpt in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
