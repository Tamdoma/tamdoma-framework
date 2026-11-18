# Review A: absolute-handoff-path — check.review

- Base: `f6d78babaae90643224328b13a5a95ee9bab769d`
- Reviewed head: `0178f6de0982fc1109d7e796cf8c1eb07a7fd4af`
- Commits: `fdc33bcb4` (tests, red-first), `0178f6de09` (fix + lesson retirement)

## Evidence

- Diff inspected whole (`git diff $AKROGON_BASE...HEAD`, 4 files, 156/-16).
- Criterion proofs cited in `implementation/report.md`: `handoff-abs-final` run-check green (10 pass 0 fail) on head; `akrogon verify` green receipt on head.
- Live call-site trace: `parseHandoffFile` is the only consumer path of `resolveRepoPath` (no other import; `verify-variant-plan.ts` has an unrelated same-named local). ~17 `parseHandoffFile` callers covered by `framework:verify:cheap` inside the green `akrogon verify`.
- `emitHandoffs` (`batch-lane.ts:163`) writes `join(opts.handoffDirAbs, file)` and prints the absolute path — confirms the producer writes in-root absolutes, matching the fix's scope.
- `Test-Change` trailer present on `fdc33bcb4` (adds cases to an existing test file).

## Judgment

The implementation matches the locked design verbatim:

- `.spec` regex branch stays ahead of the new `path.isAbsolute` branch → `/.spec/` and `/seo/` conventions unchanged (criteria hold: slash-rooted and relative spellings green).
- Boundary match on forward-slash-normalized roots with `===` or `root/` prefix, longest-first ordering — sibling-prefix `/tmp/repo2` cannot match; symlink escape returns null via realpath containment on the matched root. Both condition cases proven (test 3 green; violation-reds recorded in plan.md before the test commit).
- `rootSpecDir()` is a candidate root, so the spec-override path resolves (criterion 2, green).
- Out-of-root absolutes fall to the leading-slash join → missing file → `parseHandoffFile` null. Locked design line confirmed in diff.
- Lesson retirement: the writer-reachable mechanism (in-repo/spec-root absolute `handoff_path` silently dropping) is removed on every reachable production path — `emitHandoffs` only ever prints paths under `handoffDirAbs` (in-root). The remaining null for out-of-root absolute input is correct rejection, not the mechanism's harm. `Applied` line matches the eed335d93c same-diff form. Accepted under the locked design's explicit retirement order.
- Tests: smallest real boundary (resolver at the function contract through `parseHandoffFile`), fail-before/pass-after proven, no mocks of the unit under test, env restored in `afterAll`.
- Docs: no AREA.md in diff. The two live comments naming old behavior (`record-build-verify.ts:231,264`, `run-apply-change-proof.ts:213`) describe why callers pass repo-relative args; both remain true and conservative under the new code. No documented behavior changed beyond the code comment added in `handoff.ts`.

## Findings

None. No Fixes, no Nits.

## Verdict

ready
