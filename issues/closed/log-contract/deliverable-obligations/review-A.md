# Review A: deliverable-obligations

Base: 495ef81382c71efdce5e5c8152909bef77c7bf7b. Reviewed head: fa36ead84107c5fcc264d9826f26d5170637ae37 (matches report; worktree clean).

Scope: 14 files, plan D1-D12 against brief criteria C1-C5, design exclusions, report evidence, live contracts. No AREA.md in diff. No debate artifacts (debate: no, expected).

## Evidence

- Report claims full selftest green at this head; reran the leaf's three test files at the reviewed head: 28 pass / 0 fail.
- C5: `git grep` of the three retired names under `.claude/hooks/` exits 1, empty; repo-wide grep outside issues/ also empty.
- Docs: verification.md check list and interaction-checkpoints.md A qualifier read against the implementation; both accurate. The eight pass-mention docs carry only generic claims (verified by grep); no change needed.
- Exclusions clean: no pending-gate use, no parallel store, no log-template edits, no placeholder-rule change (loop mechanics identical, input retargeted to obligations), no tracker writes.
- Existing-expectation changes all cite brief outcomes (arm-on-failure, failed-check-is-saved, recheck-or-acceptance clear) in trailers, two with inline comments.

## Findings

Fixes: none.

- N1 (Nit): the failure notice joins every failed path plus unknown reason without a length cap, so a large batch failing at once stores a multi-KB `notice_line` in hook state and drains it into prompt context. Reproduction: handcrafted handoff with hundreds of missing unit outputs (not observed in any real run). Deferred because every adjacent channel (WARN detail, `failure_evidence`) is already unbounded and no consumer breaks today; the A-path refusal already caps at 1200 chars. Promote to Fix on a real run producing an oversized notice or a consumer that chokes on notice length.

## Verdict

nits

## 2026-10-09 re-check after check.repair + F6

Scope: repair diff since fa36ead84 (leaf stack is range-diff equal to the reviewed head; new commits are B's F1-F4 repairs and A's F6). Range ends at 132ea9b62.

- F1 confirmed: every failed check branch (log_exists, deliverable_dir, placeholder incl. error paths) now pushes to `failed[]`; effect/evidence wording corrected to "verification failed". Boundary test covers inventory-placeholder refusal + clean recheck clearing.
- F2 confirmed: unknown outcomes hashed by dispatch + reason into distinct locations/revisions; scoped clear verified by test.
- F3 confirmed: `problem.skill` set unconditionally post-build so unknown records carry skill; no-dispatch fallback finds them (spawned-hook tests).
- F4 confirmed: interaction-checkpoints.md option A reworded to recheck/scoped-acceptance; validation.md check list describes declared obligations. Verified the new claim "unknown checks cannot be accepted" against the mechanism: residue-triage has no acceptance path for kind=unknown (plan D4: acceptable false) — accurate.
- F6 confirmed (A's own commit, reviewed as authored): mkdir of declared report_dir before completeDispatch; close assertion unchanged.
- Trailers: every repair commit touching an existing test file carries a Test-Change trailer; all citations valid.
- Checks at head: parity/contracts/test_changed exit 0, selftest 3026 pass / 0 fail, satellite suite 254 pass / 0 fail. C5 grep still clean. No new defects introduced by repairs.
- N1 stands as a Nit, unchanged.

Verdict: nits
