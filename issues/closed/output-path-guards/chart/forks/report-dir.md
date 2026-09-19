# Report directory

## Question
Q5 · Fix the derived report directory in place, or require `report_dir` in every content-quality handoff and delete the derivation?

### Carries
- Lock: `deliverable_dir` stays a content input (content-quality-core.ts:55-60); its precedence does not change.

## Findings
- (both) `content-quality-core.ts:99-106` splits the absolute content root on `/` and calls `join(...)`, which drops the leading empty segment; result is a repo-relative `home/...` path. Root cause confirmed.
- (B) The quarantine resolver at 129-135 repeats the same operation; one shared resolver serves both. Fixtures (`test/run-fixtures.ts:39,233,273`) pass explicit `report_dir` and never reach the branch.
- (B) The runner writes through fs directly (93-95); the test checks on-disk destinations and the paths recorded in the log. No moving or deleting stray `home/` trees.
- Research: better-than-training · inspected files above, 2026-09-18 · one defective expression, two call sites · settled that the fix is local.

## Taken
2026-09-18 operator: `5a - make sure to test it`. One shared resolver for report and quarantine directories; tests assert on-disk destinations and logged paths with an absolute content root and with the spec-rooted form, report_dir omitted, plus quarantine. Foreclosed: mandatory report_dir.
