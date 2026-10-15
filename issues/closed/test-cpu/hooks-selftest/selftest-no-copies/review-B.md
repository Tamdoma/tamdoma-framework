# Review B

Date: 2026-10-14
Base: 3008d9008bf73b20cba2d208b96dd3b945db2534
Reviewed head: af89f0c2989956ce546de802cc5bf37ce4854c6c
Verdict: fix

## F1: Correct the deleted cleanup test's replacement evidence

Source: implementation/report.md, criterion 4, used to accept the deletion of the batch-size-fit disjoint-root cleanup case. It says the linked-repo builder's cleanup is asserted in selftest-no-copies.test.ts. That assertion does not exist: line 42 initializes scratchRoot to undefined, line 77 invokes cleanup without checking its result, and line 80 asserts that unchanged constant is undefined. Calling cleanup in afterAll likewise does not detect a leaked root. The report therefore supplies an incorrect replacement-test claim for brief criterion 4, which explicitly requires naming the surviving test or explaining dropped coverage.

The actual surviving test is `.claude/hooks/tests/batch-size-fit.test.ts routes scratch through os.tmpdir()` in scratch-writer-isolation.test.ts. Its writer entry at lines 106-108 runs the surviving batch-size-fit case; lines 642-643 assert each observed root is absent after child exit, including size-fit roots. Correct the report to name this test and remove the claim that the builder test asserts removal. No new test is needed for this finding.

## Verification

- `akrogon verify` on the reviewed head: exit 0, reused receipt cabe532d-1e64-4fea-afbc-5e48f3e82c13, tree 81e29eddb85a0308ad1c77b017d47550d7373d84. Existing final cheap log is implementation/check-cheap-1792007730258-4108204.log; the final commit changes only commit metadata.
- Dependency setup: configured frozen install under akrogon-install.lock, exit 0, no changes.
- `akrogon run-check --name review-b-cleanup-coverage -- bun test ./.claude/hooks/tests/selftest-no-copies.test.ts ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'createLinkedRepo|batch-size-fit.test.ts routes'`: run 66984e9d-90b9-40c3-b4f0-92b49483c25c, exit 0, 2 pass. This is a scoped concern probe, not a replacement for the required checks.
- Existing owned-file log: 7 pass across driver-failure-mode, recorder-proof-isolation and slot-render-fit. Existing report records the final full hooks suite green on a9181aee9 (3764 tests, 0 fail), after the last code change, and all five deliberate breaks reverted. No planned test or runner was skipped or disabled in the diff.
- Timings report: baseline 27.3 s, final-code full-suite owned sum 20.19 s at load 16.2, second complete run 50.96 s at load 20.6. Meets the operator-restated best-run comparison. The temporary junit path is no longer present; numbers remain recorded in the report.
- Checkout `git status --porcelain` was empty before and after the scoped probe. The builder case exercises an isolated real-file write and confirms the source content remains unchanged.
- Reviewed the whole diff, recorder/consumer write and disposal paths, remaining whole-tree copy/index call sites, and the affected documentation via docs/reference-index.md, hooks/AREA.md and guides/testing.md. No documented behavior changed. No AREA.md or lessons file changed.
- Recorder failure modes retain one real driver run each. The direct flock probe checks the same consumer.flock used by the consumer builder. Recorder isolation runs two real recorder scripts, not another test file. Real entry/module copies preserve scratch-root derivation through Bun's symlink resolution.

## Test-Change trailers

All changed old files match src/test-files.ts because they are beneath tests. Trailers in base..HEAD:

- af89f0c29: `.claude/hooks/tests/harness/linked-repo.ts` adds the U1 linked builder, citing brief criterion 1. Valid source for the fixture architecture.
- a9181aee9: `.claude/hooks/tests/driver-failure-mode.test.ts` replaces the second driver with an FFI flock probe, citing the same lock-release contract. Supported by the explicit one-real-run requirement and cost-cut design.
- b603a994c: `.claude/hooks/tests/scratch-writer-isolation.test.ts` points at the surviving batch-size-fit case after deletion. Valid wiring repair caused by D6; root-absence assertions stay intact.
- 11002152d: `.claude/hooks/tests/recorder-proof-isolation.test.ts` cites plan D5 for two recorder spawns. Supported by the no-child-test criterion and retained isolation outcomes.
- fbe013c13: `.claude/hooks/tests/driver-failure-mode.test.ts` cites D3 for linked fixture repos. Supported by brief criterion 1.
- 66acb08ef: `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` cites brief criterion 1/U2. Supported by the whole-tree copy removal.
- 5259b53fd: `.claude/hooks/tests/batch-size-fit.test.ts` cites D6 for deletion. Deletion is authorized; replacement coverage exists, but its report citation needs F1's correction.
- 7e77d2f62: `.claude/hooks/tests/selftest-no-copies.test.ts` corrects the planned ancestor/link expectation. Supported by D2's actual contract, rather than weakening a regression assertion.

No operator actions or Nits.


## check.repair — 2026-10-14

F1 repaired in implementation/report.md. Both latest reviews were inspected: A has no Fixes, and B has only F1. No operator actions or handoffs remain.

Before: “linked-repo `cleanup` is asserted in `selftest-no-copies.test.ts`'s builder case.”

After: criterion 4 names `.claude/hooks/tests/batch-size-fit.test.ts routes scratch through os.tmpdir()` in `scratch-writer-isolation.test.ts`, explains its observed-root absence assertions, and distinguishes the cleanup call from an assertion proving removal.

Evidence: checked the surviving writer entry (lines 106-108) and its root-absence assertion (lines 642-643). The planned scratch-writer test, written before this repair, passed in review probe 66984e9d-90b9-40c3-b4f0-92b49483c25c. The test, helper, fixtures, configuration and all exercised source files are unchanged, so that green proof and the other existing criterion proofs remain current. No checks rerun for this report-only correction.

Commits: none. This correction changes only the authoritative leaf's untracked pass artifact, outside the code worktree. Reviewed code head remains af89f0c2989956ce546de802cc5bf37ce4854c6c. No code or test expectation changed. No B Nits remain.


## merge — 2026-10-14, attempt 923a5dbc-9cd5-47bd-a1f4-e382caf36dc3

Solo rebase target: origin/main at 382d63eef0fa6504fd80b7e93f194010fba33b24.
Prior reviewed head: af89f0c2989956ce546de802cc5bf37ce4854c6c.
Resolved head: 7123d5f40e644c1b7f250ff42223c3fb33ccf7f9.

Conflict: b603a994c repointed a scratch-writer-isolation child-test entry deleted on main by dc394e0ba (selftest-reruns D1). Kept main's removal, so the obsolete repoint commit became empty and was omitted. No test expectation was corrected at merge. implementation/report.md criterion 4 now explicitly states dedicated size-fit-root cleanup coverage is dropped and why the removed mechanics test was worthless, as the brief permits. This replaces the now-obsolete surviving-test citation from check.repair.

`git range-diff 3008d9008bf73b20cba2d208b96dd3b945db2534..af89f0c2989956ce546de802cc5bf37ce4854c6c 382d63eef0fa6504fd80b7e93f194010fba33b24..7123d5f40e644c1b7f250ff42223c3fb33ccf7f9`: all eight remaining commits unchanged (=); only b603a994c removed (<). Re-removal helper: none, no retired-lesson commit required.

Merge verification: `akrogon verify --attempt 923a5dbc-9cd5-47bd-a1f4-e382caf36dc3`, run 2f35502f-d0cf-43bb-aa3c-d3b9b3c8dc01 with verify command run ccd99b12-8e77-429f-bd14-f4921d6b4951, exit 0. Output: `verify merge 7123d5f40e644c1b7f250ff42223c3fb33ccf7f9: green`. Full log: implementation/check-verify-1792010057348-2584822.log. Framework fast stage exit_code=0, wall_time=109.3s; full core checks green. No advisory failures. Worktree clean.

`akrogon phase selftest-no-copies merged --slot B --check --attempt 923a5dbc-9cd5-47bd-a1f4-e382caf36dc3`: exit 0, `ok`. Completion-owner context gathered: all eleven briefs under test-cpu plus EPIC.md and hooks-selftest/ISSUE.md.
