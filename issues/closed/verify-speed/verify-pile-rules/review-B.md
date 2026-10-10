# Review B: verify-pile-rules

Date: 2026-10-08
Phase: check.review (initial, blind)
Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`
Reviewed head: `aedd901767d79ae50432fee9ca858f7dc03b4c43`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. No peer review was read. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected.

## Review evidence

Reviewed the whole base-to-head diff against plan D1–D10 and C1–C5, design exclusions, and implementation/report.md. Followed docs/reference-index.md, hooks/workflow AREA.md, the audit skill and its rendered-variant-review subroutine, reachableScriptNames, and the installed akrogon src/test-files.ts rule. No AREA.md changed. Existing documented runtime behavior is unchanged: the rendered review still populates disallowed_files from the extracted function, and the new testing guide states both required review rules with an existing index link target.

- C1: package.json removes the four requested names only from core and retains their standalone entries. The broad satellite-content and satellite-network directory commands still discover the same four files. Inspected implementation/logs/u1-standalone-*.log: each ends with zero failures. u1-green.log and final-selftest.log prove file closure and no double coverage.
- C2: u1-red2.log records the real pre-removal composition failing with all five duplicate paths and both covering script names. u1-green.log records 8 passing alias tests. The extra refine-freshness removal is necessary to satisfy the whole-core assertion, retains the same file through test:variant-plan, and is recorded in the plan's implementation notes. Mixed-command extraction is also exercised by the added fixture test.
- C3: baseTree reads the base revision's file list, while current coverage reads the worktree. Non-bun-test scripts retain name closure. u1-drop-red.log shows the closure assertion failing after removal of test:satellite-content, including prepare-briefs-live-plan.test.ts and its directory siblings. Restored coverage passes in u1-green.log and final-selftest.log.
- C4: .claude/guides/testing.md requires naming the cheaper retained test, showing a planted defect fail, and pasting sorted Done in lines when heavy-suite time increases. docs/reference-index.md links the existing new guide.
- C5: the production extension set and filesystem walk moved unchanged into lib/disallowed-assets.mjs, and review-variants.mjs imports and calls that implementation. The new test checks all three extensions at nested depths, variant-relative sorted paths, uppercase extensions, allowed assets, and absent assets. u3-break-red.log shows removing .otf produces two failing tests. u3-green.log has 3 passes. u3-audit.log proves discovery through the existing directory command (5 passes across 2 files). u3-variant-review.log shows the remaining browser cases and subsequent self-tests passing, with no otf-asset case. Both obsolete fixture files are deleted.

Inspected recorded check evidence rather than repeating completed checks: u3-parity.log ends with 23 passes, u3-contracts.log ends with contracts: ok, and final-selftest.log ends with 2499 passes, 2 todo, 0 failures across 175 files. The configured test and test_changed payloads compose these parity/contracts proofs. The report records AKROGON_BASE for these runs. No missing evidence or specific failure warrants a rerun. Whole framework:verify remains the merge check.

The checksum regeneration refreshes eleven other entries in addition to verify-aliases.test.ts. Compared changed values to SHA-256 of the live files: all twelve match, and no checksum entry was removed. These generated changes introduce no incorrect pin or lost coverage.

The documented parser ceiling (bun test paths of core scripts, excluding custom runners) matches the plan. No currently used core invocation demonstrates a missed duplicate or orphan. No reusable Nit is held, so no lessons artifact is needed.

## Test-Change trailers

Read all trailers in base..HEAD and judged their sources against the plan and live retained coverage:

1. `97b58a6c0e7e68336158269b92b81398dbbaec1b`: `Test-Change: .claude/hooks/tests/verify-aliases.test.ts brief C2-C4 adds once-per-file assertion and rewrites base closure from script names to expanded test files` — justified by C2/C3 and D4. C4 is the guide criterion, but that surplus reference does not change the valid cited test outcomes.
2. `a6b0cc552d2151ac0a70335451ade867de0d701b`: `Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/otf-asset/variant-01-otf.html brief C5 removes otf-asset browser case; filesystem test now proves it` — justified by C5; disallowed-assets.test.ts retains the removed defect proof.
3. `aedd901767d79ae50432fee9ca858f7dc03b4c43`: `Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/otf-asset/assets/font.otf brief C5 removes otf-asset browser case fixture with its case` — justified by C5 and the same retained proof. This is an empty final trailer-only commit. Both deleted files match the installed test path rule.

No existing regression assertion is deleted without its retained proof or binding outcome.

## Merge attempt 4e2acba1-1faf-407e-8e07-c1089f4700a9 (2026-10-08)

Solo rebase target: `9699a52ae1bdb47ee5064f6f4049b0ca2ae97024`. Prior reviewed head: `aedd901767d79ae50432fee9ca858f7dc03b4c43`. Resolved head: `c5cf3bf4700ce5a7d41ab91b3c61ae7d2b35918c`. Refreshed AKROGON_BASE: `9699a52ae1bdb47ee5064f6f4049b0ca2ae97024`.

Resolved package.json by retaining the landed parallel core and sequential rest lanes, removing the four D1 names from rest and retaining the refine-freshness segment removal. Retained both lane assertions and file-coverage assertions in verify-aliases.test.ts. Regenerated checksums with the landed deterministic generator. U2/U3 rebased unchanged. No existing test expectations were removed during conflict resolution.

Range comparison: `git range-diff 9a2eaadc195c06c31229ab4c9e572044fb8bf18e..aedd901767d79ae50432fee9ca858f7dc03b4c43 9699a52ae1bdb47ee5064f6f4049b0ca2ae97024..c5cf3bf4700ce5a7d41ab91b3c61ae7d2b35918c`, full output in merge-logs/range-diff.log. U1 adapts the list edit to rest and includes the combined alias-test checksum. U2/U3 and the trailer-only commit are unchanged.

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity'`: exit 0, 1.0s. Log: merge-logs/parity.log.

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run contracts:verify'`: exit 0, 0.8s. Log: merge-logs/contracts.log.

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'`: exit 0, 1.8s. Log: merge-logs/test.log.

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`: exit 0, 1.8s. Log: merge-logs/test_changed.log.

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'`: exit 0, 108.4s. Log: merge-logs/selftest.log.

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`: exit 0, 585.6s. Log: merge-logs/verify.log.

All five configured checks and the full framework:verify merge check passed on c5cf3bf4700ce5a7d41ab91b3c61ae7d2b35918c. Full verify took 585.6s. Core lanes: audit satellite network 126.95s, render satellite 415.48s, workers deploy 435.78s, rest 453.43s, variant review 469.57s. Removed the Python cache generated by the verification run. No advisory commands configured.
