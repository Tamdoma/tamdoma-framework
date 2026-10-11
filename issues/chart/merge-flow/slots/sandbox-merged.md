# Sandbox merged notes, 2026-10-11

## Q1 Keep tests out of the checkout
- O1 Delete `resetTestSpecRoot`, `setTestSpecRoot` returns a restore. The compiler finds every caller (11 files). spec-sandbox-paths.test.ts:93-103 is rewritten to assert restore. (A,C) Cost: about 12 call sites.
- O2 Keep reset as an explicit removal, repair only the unsafe callers (frontmatter-fence-closure, context-paging-walk, slot-render-fit), add a refusal in shared spec-root resolution (repo-paths/index.ts:108-114) when test mode is set and the override is missing. (B) Cost: audit plus a marker set in the preload.
- O3 Hook refusal in index.ts in test mode. (A) Rejected by C: TAMDOMA_TEST_MODE is read by no non-test code, so it would be the first production branch keyed on a test flag, and it misses in-process writes. Rejected by B in the index.ts form: index.ts is not the only reader.
- Evidence: C ran all 234 hooks:selftest files alone in a fresh copy. validation-profile.test.ts is the only writer, and d78282a71 makes it clean 3 of 3. (C) d78282a71 is the fourth hand copy of save-then-restore. (C) Some callers already restore correctly. (B,C)
- Differ: A,C delete the dropping API. B keeps it and adds a refusal at the resolver. C wants no test-mode branch in production code.

## Q2 Where the sensor lives
- All slots: check-scratch stays as is. Its ignored-entry sensor already catches a materialized `.spec/` in hooks:selftest. (C) The tracked-file half goes in its own small leaf after check-scratch merges, same wrapper. (A,B,C)
- Additions: also fail on new untracked non-ignored paths. (B) A git inspection error on the real checkout is an error, not an empty snapshot (check-scratch :56-59 returns empty). (B) Scope is hooks:selftest first, full verify only after its output writers have owners. (B,C)

## Pitfalls
- Every sensor is blind in an old worktree that already has `.spec/`. Only a run in a checkout without `.spec/` sees it. That run is akrogon's (base-run or check-env). (B,C) One line goes to the akrogon chart.
- A child env built from scratch skips the spec root. The Q2 sensor catches it at the check. (C)
- `scratch-repo.ts:20` symlinks the real `.claude`, so writes through it edit the source tree. (B) Open: is the rule only spec state, or every fixture write?

## Open questions raised
- Remove TAMDOMA_TEST_MODE entirely? (C)
- Record the sandbox rule in .claude/guides/testing.md, in the helper leaf. (C, gap A)
- Push d78282a71 now as a stopgap. (A) C's run shows it is enough for hooks:selftest today.
