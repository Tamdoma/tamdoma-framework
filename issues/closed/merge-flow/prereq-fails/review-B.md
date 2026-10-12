# Review B: prereq-fails

Date: 2026-10-11
Base: 83e0a1a21c774425d61b92464c2feeb393702383
Reviewed head: 99a602fc622ce07e8ae716f5d3ab00d3afc70988
Verdict: **fix**

## Fixes

### F1: Missing variant recording directory bypasses the prerequisite diagnostic

Source: the required hooks proof running on a checkout whose committed variant-count recordings are absent, the setup failure explicitly covered by brief criterion 1. In `.claude/hooks/tests/variant-count-proofs.test.ts:34,45,58`, every test calls `cpSync(RECORDING_DIR, copied)` before `runCheck`. With the recording directory removed, all three fail with raw ENOENT from cpSync, without naming the prerequisite or explaining how to provide it. The new diagnostic in check-variant-count-proofs.ts is unreachable. This violates criterion 1 and plan D5.

Evidence: moved the real recording directory into a temporary directory, ran `bun test ./.claude/hooks/tests/variant-count-proofs.test.ts`, and restored it in finally. Exit 1, 0 pass / 3 fail, no MISSING_PREREQ or provide hint. Log: implementation/review-B-variant-missing.log. This is the criterion's removed-prerequisite scenario.

The new break test invokes the replay script with an empty scratch directory instead of invoking the affected hooks test with its prerequisite absent, so it misses the defect. Repair the actual proof boundary and demonstrate failure with the committed directory absent, followed by success when restored.

### F2: Filtered-out fixture cases are reported as passing

Source: the planned proof command `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'headless chrome'`, used by the new prerequisite tests and the implementation report. At run-fixtures.ts:107-110, excluded cases receive status pass and a SKIP-prefixed name. printResults consequently reports 136 unexecuted cases as PASS SKIP. This contradicts plan D2's explicit requirement that filtered-out cases are reported SKIP, never PASS, and makes proof output claim passes for cases that did not execute. The report acknowledges this limitation but does not change the binding plan.

Evidence: the exact command exited 0, ran the real Chrome case successfully, and emitted 136 PASS SKIP lines. Log: implementation/review-B-chrome-filter.log. Give excluded cases honest output/status without widening the separate routing-skip rules, and verify that a filtered invocation produces no PASS for an unrun case.

## Verification and scope

- Read config, brief, plan including implementation notes, design, report, and ponytail guidance before review. Debate is off, so no positions-B or rebuttal-B exists.
- Inspected the full 13-file diff, changed proof boundaries, browser resolver, package selection, and verify-aliases exemption. git diff --check passed. No AREA.md changed and no lesson line was removed.
- Grounded browser behavior in docs/reference-index.md, both affected skill entry points, and test-audit-satellite-network/subroutines/phases/rendered-review-prep.md, whose BROWSER_UNAVAILABLE contract captures nothing. No documented runtime behavior changed. Header and smoke reason changes agree with the brief.
- Existing final-head evidence: check-selftest-1791713996209-3246950.log reports 3555 pass / 0 fail. The final cheap log reports completion. Report evidence supplies parity/contracts and worker test_changed runs. No planned test was filtered or disabled in the actual gate configuration. Green checks miss the two outcomes above.
- Dependency setup ran under the prescribed install lock before review probes. No provider calls or secrets were needed. The recording directory was restored. Merge-only checks were not run.
- The missing-evidence replay is already reachable through hooks:selftest, so the changed script does not leave a cheap check reachable only at merge.

## Test-Change trailers

All trailers in base..HEAD are listed below. Criterion 1 authorizes replacing silent passes/skips with failures. Criterion 3 authorizes removing the smoke file from merge coverage and its verify-aliases exemption. The prereq regex adjustment cites the actual wrapped comment and preserves its content assertion. These sources support the old-test changes.

Test-Change: .claude/hooks/tests/verify-aliases.test.ts brief prereq-fails criterion 3: the smoke file leaves merge coverage on purpose — its reason comment records it as an env-presence-only check and a real provider proof as separate work
Test-Change: .claude/hooks/tests/prereq-fails.test.ts real output: the reason comment wraps 'real provider / proof' across a line break, so match its atoms instead of one regex span
Test-Change: integrations/tests/lens-closure-proof.test.ts brief prereq-fails criterion 1: symlinked-evidence test silently skipped when its prerequisite is missing — the proof requires failure naming it and how to provide it
Test-Change: .claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts brief prereq-fails criterion 3: file leaves merge coverage and the reason (env-presence-only check, real provider proof is separate work) is recorded beside it; no existing expectation changed
Test-Change: .claude/hooks/tests/manifest-enforcement.test.ts brief prereq-fails criterion 1: symlink escape test silently skipped when its prerequisite is missing — the proof requires failure naming it and how to provide it
Test-Change: .claude/hooks/tests/csp-spine.test.ts brief prereq-fails criterion 1: stage-1 replay silently skipped when its committed recording is missing — the proof requires failure naming it and how to provide it
Test-Change: .claude/hooks/tests/variant-count-proofs.test.ts brief prereq-fails criterion 1: replay early-returned when its committed recordings are missing — the proof requires failure naming it and how to provide it
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts brief prereq-fails criterion 1: chrome case returns pass when its browser prerequisite is missing — the proof requires it to fail naming the prerequisite and how to provide it; also adds --only so the proof runs this case alone

## Review reruns

The committed prerequisite proof suite remains green: 11 pass / 0 fail (implementation/review-B-prereq-proof.log). With the actual recording restored, the affected variant hooks suite is green: 3 pass / 0 fail (implementation/review-B-variant-present.log). These results confirm F1 is the missing-prerequisite branch and that the current green proof misses it. Both recording directories exist after probes, and git status is clean. No code was edited or committed in this review. No operator actions or deferred Nits remain.

## check.repair: 2026-10-11

Prior reviewed head: 99a602fc622ce07e8ae716f5d3ab00d3afc70988.
Repair head: 2571bab1d (full hash recorded with final verification below).

Both reviews were read. Finding IDs are seat-qualified because both seats used F1.

| Finding | Red reproduction commit | Fix commit | Evidence |
|---|---|---|---|
| B F1: missing variant directory diagnostic | 1faab57d5 | b48863cda | implementation/repair-B-F1-red.log: actual hooks suite fails ENOENT without marker; implementation/repair-B-F1-green.log: reproduction and restored normal suite pass, 4 pass / 0 fail |
| B F2: filtered fixture cases labelled PASS | d140141f1 | f711dec48 | implementation/repair-B-F2-red.log: zero standalone SKIP rows; implementation/repair-B-F2-green.log: the same CLI proof passes with proper SKIP rows |
| A F1: no-match filter exits green | e569d9bac | 2571bab1d | implementation/repair-A-F1-red.log: typo filter exits 0; implementation/repair-A-F1-green.log: all three reproductions pass, typo exits 1 naming --only and its value |

Each reproduction was committed while red, before its separate fix commit. Every changed old test-matched path carries a Test-Change trailer citing its finding and real source. No existing assertion was corrected or deleted. The only new test file contains these three reproductions.

B F1 uses one copyRecordings boundary shared by the three real hooks tests. Missing committed recordings throw prerequisite instructions before filesystem copying. B F2 uses a skip status instead of placing SKIP inside a passing name. A F1 rejects an --only invocation whose results all have skip status, without a separate counter or mutable tracking.

### Handed to A

None. No plan/design edits, corrected expectations, missing evidence machinery, live reruns, or operator actions are needed. A N1 is resolved by B F2. A N2 is cosmetic existing commit metadata. A N3 concerns a hypothetical wider preload invocation that the code does not use. B holds no reusable deferred Nit requiring a lesson entry.

The first configured selftest after repairs was red: 3557 pass / 1 fail, solely the new missing-directory reproduction. run-check assigns TMPDIR to scratch storage on another filesystem, so its rename failed EXDEV before reaching the product boundary (implementation/repair-B-check-selftest.log). This has a direct cause in B's new test, so no retry/base comparison applies. Commit 241101544 replaces the cross-device rename with copy/removal/restore, preserving every assertion and the same absent-prerequisite scenario. The reproduction then passed through the actual run-check harness, 3 pass / 0 fail (implementation/repair-B-cross-device-green.log). All configured checks and planned proof commands are being rerun at this updated head.

### Final verification

Verified head: 2411015440bf202d29b2dbbcdbc09b169fea1781.

All six configured checks ran through their configured commands with ancestor/module guards and locked dependency setup: parity, contracts, test, test_changed, selftest, cheap. Each exited 0. Logs: implementation/repair-B-final-check-{parity,contracts,test,test_changed,selftest,cheap}.log. Final selftest: 3558 pass / 0 fail across 239 files, 314.52 seconds. The first red was caused by the new test's cross-device rename and fixed before the full rerun. No unrelated red comparison, incomplete run, or operator blocker remains.

All planned proof commands exited 0 at the verified head:

- `bun test ./.claude/hooks/tests/prereq-fails.test.ts`: 11 pass / 0 fail, covering all four criteria. Log: implementation/repair-B-plan-prereq-proof.log.
- `bun run test:csp-spine`: 18 pass / 0 fail. Log: implementation/repair-B-plan-csp-spine.log.
- `bun test ./integrations/tests/lens-closure-proof.test.ts`: 55 pass / 0 fail. Log: implementation/repair-B-plan-lens-closure.log.
- `bun test ./.claude/hooks/tests/variant-count-proofs.test.ts`. Log: implementation/repair-B-plan-variant-present.log.
- `bun test -t 'symlink' ./.claude/hooks/tests/manifest-enforcement.test.ts`. Log: implementation/repair-B-plan-manifest-symlink.log.
- `bun test -t 'symlinked evidence' ./integrations/tests/lens-closure-proof.test.ts`. Log: implementation/repair-B-plan-lens-symlink.log.
- `bun run test:cf-pages-deploy`: 98 pass / 0 fail across eight files, excluding smoke. Log: implementation/repair-B-plan-cf-pages.log.
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'headless chrome'`: successful real browser capture with honest SKIP output. Log: implementation/repair-B-plan-chrome.log.

The three new reproductions also pass inside the configured selftest. Every done-criterion is covered. git diff --check is green, git status is clean, and both recording directories exist. No temporary helper or uncommitted code remains. No merge_checks command ran. All Fixes are repaired, with no handoff or operator action remaining.

## merge: 2026-10-11, attempt ae0e7040-e5b2-4ab7-99cd-e6004e0fe0d9

Applied top: 1b6d510afbb0ac498ec7578b5aef30f379d66b42.
Refreshed AKROGON_BASE: 75e656fcf4357d7527c5fbb6e45f41816054a5be.
Saved holder head: 2411015440bf202d29b2dbbcdbc09b169fea1781.
The attempt has no carried members. HEAD equals the recorded top, and git status is clean. No fetch, rebase, or commit was performed in this applied-top pass. Read the current config, plan, report, both reviews, reference index, and merge-flow owner index. The owner still has other open leaves, so this attempt alone does not finish the whole merge-flow issue.

All checks are named in merge_covers. The only required command is the configured verify merge check, invoked exactly as follows:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Full run log: implementation/merge-ae0e7040-verify.log. Advisory is empty. No provider mutation or grant is needed for this check.

Result: configured verify exited 0 at the applied top. The fast and core stages completed. The initial merged --check call refused only because verification regenerated context-loading-coverage.md and created one Python bytecode cache. The worktree was clean before the run. The log names the generated coverage path under hooks:verify-libraries. Saved its diff to implementation/merge-generated-coverage.diff, restored only that tracked generated report to HEAD, and removed only the listed generated bytecode file and its empty cache directory. git status is now clean. No implementation or integration code changed, so the successful run remains valid.

`akrogon phase prereq-fails merged --slot B --check --attempt ae0e7040-e5b2-4ab7-99cd-e6004e0fe0d9` returned ok after cleanup, recording the tested top and validating carried test-change trailers. Reviewed merge-flow/ISSUE.md and all sibling phase states: several leaves remain open, so no whole-issue completion owner is expected from this single-member attempt. The prereq-fails brief was read for the leaf's completion context. Proceeding through the command-owned push.

### Post-push lifecycle refusal

The exact final command `akrogon phase prereq-fails merged --slot B --attempt ae0e7040-e5b2-4ab7-99cd-e6004e0fe0d9` exited 1 after the push, with requireFrozenCitations demanding `Test-Change: .claude/hooks/tests/prereq-fails.test.ts <source and reason>`. Remote read-back `git ls-remote origin refs/heads/main` returned 1b6d510afbb0ac498ec7578b5aef30f379d66b42, proving the tested top is already published. No issue-complete or epic-complete line was printed, so no broadcast applies.

The applied-top pass cannot commit a trailer repair. Routing this refusal through check.fix under the same attempt, as required by merge-issue. All product merge checks remain green; the refusal is lifecycle validation, not a red verification command. Source inspection shows batchPush pushes at phase.ts:652 and then calls transition at :661. transition calls requireFrozenCitations against the now-updated tracking target. The changed frozen proof has a real-output Test-Change trailer in its existing commit (the wrapped smoke-reason correction), but post-push target..HEAD is empty, so that citation cannot be found by the default range. This needs investigation in the command or an authorized repair pass, not an unreviewed commit on the applied top. Published head, tested base, log, exact command, and failure are recorded here for the next seat.

The prescribed routing command `akrogon phase prereq-fails check.fix --slot B --attempt ae0e7040-e5b2-4ab7-99cd-e6004e0fe0d9` also exited 1 at the same requireFrozenCitations gate. It did not move the leaf to check.fix. The merge pass ends with the code published and lifecycle movement unresolved. No further push, commit, state-file edit, or broadcast was performed.
