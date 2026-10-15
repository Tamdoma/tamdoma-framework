# Comparison record: test_changed (plan.synthesis, head f1e32d0a1)

- command: `bun run test:changed` (check name `test_changed`; `akrogon run-check` invocations exceeded tool ceilings twice under parallel-leaf load, so the underlying command was run directly)
- args/cwd/scope: none; `/home/ivan/.akrogon/worktrees/framework/schema-capture`; whole changed-file surface
- leaf head: `f1e32d0a1` (fixture `6d3d2a974`); base: merge-base `main`
- material conditions: machine under parallel-leaf load — at least two other `run-test-changed`/browser jobs active, including blepsis consumers

## First run — exit 1

log: `implementation/check-test-changed-plan-synthesis.log` (leaf folder)

- `test:integrations` — 418 pass / 11 fail: all 11 are this leaf's committed planned reds (T1–T3, T7–T13); no unrelated failure.
- `test:audit-satellite-network` — `FAIL rendered-review prep captures real pages through headless chrome`: blepsis `set_viewport` `target_not_found` (the page target vanished mid-measure). No file this leaf touches participates in satellite capture; `git diff main...HEAD` is limited to `integrations/seo-spider` tests/fixtures and `integrations/tests`.

## Retry — exit 0

log: `implementation/check-test-changed-retry-audit-satellite.log` (leaf folder); same command args, same working directory, run once the parallel browser load cleared.

- `test:audit-satellite-network` — full suite green (run as `bun run test:audit-satellite-network`, same suite the failing check invoked) (all fixture cases PASS including `rendered-review prep captures real pages through headless chrome`; 21/21 bun tests pass).

## Verdict

- `test:audit-satellite-network` fail unit: **inconsistent** — green on retry; browser-target contention from parallel leaves, no cause in this leaf's diff.
- `test:integrations` 11 fails: this leaf's intended reds, expected until implementation lands; not a defect.
