# Review B: unit-dispatch-signal

Date: 2026-11-18. Phase: check.review, initial blind review.
Base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Reviewed head: `68cdda8c30ff1f68060ae302d5eae55bf8ee92e8`.
Verdict: **fix**.

Read brief, design, plan, implementation report, affected code, reference index and its hooks/workflow/skills area entries, phase-lifecycle documentation and the changed parallel runbook. No peer review was read. No code edits or commits were made.

## Fixes

### F1: Delete the prose-warning assertion

Location: `.claude/hooks/tests/unit-dispatch-signal-close.test.ts:223-225`.

The new test reads `parallel.md` and decides success by the exact prose substring `Add no ` followed by the backticked `manifest_path` name. The real source is this leaf's own agent-written runbook, exercised by the newly committed test. A differently worded warning passes this assertion, while quoting the removed warning to explain the corrected behavior fails it. It does not verify dispatch behavior.

This violates the design's standing-design instruction to replace a removed-literal test with a property test or delete it, and check-issue's explicit rejection of prose/output wording tests. Brief criterion 5 already delegates proof to criterion 4's behavior. Delete the literal assertion and retain the functional review-record proof. The plan's C5 row and implementation report should reflect that proof instead of requiring the substring assertion. No replacement prose check is needed.

### F2: The no-store-read proof cannot detect unitArtifactPaths reading the store

Location: `.claude/hooks/tests/unit-dispatch-signal-close.test.ts:197-220`, especially the loop at 216-218. Affected implementation boundary: `.claude/hooks/infrastructure/verification-gates.ts:98-114`.

The criterion-4 review fixture has only `inputs.unit_ids`; `handoffUnitIdsLocal` deliberately does not consume that field. Its local unit list is empty. The seeded store also has `units: {}`. Removing only the new `isUnitDispatch` guard in `unitArtifactPaths` therefore reads `unit-outcomes.json` but produces the same empty map. The assertion loop executes zero times. This read neither changes store bytes nor creates a lock, so the other assertions cannot detect it. The evaluator-binding assertion exercises the separate guard in `problemRecordContext` only.

The source is the non-batch review with a domain manifest beside an existing store expressly named by brief criterion 4. Criteria 1 and 4 require no store reads, and the plan explicitly claims C4(d) covers this call site. That required outcome lacks a detecting proof. The production guard is present and appears correct; this is a verification gap, not a demonstrated product failure.

Evidence: in a temporary copy outside the worktree, copied the existing close test and verification-gates module, resolved their relative imports to the reviewed sources, and changed only `if (manifestPath !== null && isUnitDispatch(handoff))` to `if (manifestPath !== null)` in the copied module. All five close tests still passed. The real advance-phase CLI and all other implementation files remained unchanged.

`check uds-review-artifact-read-break: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-signal/unit-dispatch-signal/implementation/check-uds-review-artifact-read-break-1794959641812-2454216.log`

Add the missing observation with the existing Bun runner and fixture harness, for example by observing actual outcome-store reads around the real `problemRecordContext` call, then show that restoring the old read makes the proof fail. Keep the manifest fingerprint assertion and exercise the real implementation. This needs a detecting case/observation, not new proof machinery.

## Verification evidence

Read the kept logs with `akrogon log`:

- `check uds-impl-c1: 0 .../implementation/check-uds-impl-c1-1794959296724-2183163.log`: 6 pass. Includes non-batch store/lock absence and byte preservation, no-manifest control, single/rewrite/repair dispatch records. The non-batch cases reach the killed-log path because their declared crawl log differs from the helper-written log; they still exercise the evaluator gate before that return.
- `check uds-impl-c4b: 0 .../implementation/check-uds-impl-c4b-1794959442682-2349967.log`: 5 pass after the latest factsLog fixture correction. Confirms domain-manifest comparison exclusion, genuine different-manifest refusal, failed-review refusal, retained fingerprint and absent evaluator binding. F1 and F2 limit what these passes establish.
- `check uds-impl-spine: 0 .../implementation/check-uds-impl-spine-1794959462360-2359612.log`: 44 pass.
- `check cheap: 0 .../implementation/check-cheap-1794959490162-2360168.log`: configured check completed green. Implementation records `akrogon verify` green for `46512a11283c1a74f0c3982bdab271c394c418ab`; that commit and reviewed HEAD have identical trees. No planned test or runner was skipped, filtered or disabled.
- Planning red logs `check-uds-c1r2-1794959233900-2083332.log` and `check-uds-c4-1794959237104-2089245.log` show the original stray-store and manifest-comparison/evaluator-binding failures. The implementation's intermediate red `check-uds-impl-c4-1794959298841-2185598.log` shows unresolved coverage from the malformed factsLog fixture, fixed before the current green close run.
- `git diff --check <base>...HEAD` passed. Working tree was clean throughout review. No AREA.md changed and no lesson line was removed.

The first isolated break experiment failed before tests because its temporary module could not resolve `js-yaml`: `check uds-review-artifact-read-break: 1 .../implementation/check-uds-review-artifact-read-break-1794959632826-2452626.log`. After linking the temporary directory to the existing project node_modules, the exact command was retried and completed green as cited under F2. This was a scratch-harness setup error, not a base red or a product defect. Both logs were read back. No run lacked a final check line. The temporary copies and symlink were deleted and their absence checked.

The experiment command ran setup under the configured install lock before Bun. No full-check rerun was needed because no reviewed code changed. No live or paid operation ran, and the leaf's check logs/timings show fixture-only local commands. No grant count applies.

## Test-Change trailers

Inspected every commit in `<base>..HEAD` using the installed `src/test-files.ts` path rule. Both added test files match it. The trailers are:

1. `29d0b6fdf34d7283d620865bb450819b4e468e15`: `Test-Change: .claude/hooks/tests/unit-dispatch-signal-close.test.ts corrects the` followed by `factsLog builder's joining (adds the missing newline); no expectation changed` on the next body line. This split did not form the intended complete trailer.
2. `68cdda8c30ff1f68060ae302d5eae55bf8ee92e8`: `Test-Change: .claude/hooks/tests/unit-dispatch-signal-close.test.ts corrected the factsLog builder's unit joining to emit a newline before the frontmatter close; no expectation changed, citing 29d0b6fdf which lacked a parseable trailer`.

Judgment: the later complete citation accurately describes the only modification to an existing test. The actual diff adds the YAML newline before the closing delimiter and changes no expectation. The cited intermediate red log establishes the real log-facts parsing consequence. The green C4 run uses the corrected fixture, and no source/helper/fixture changed afterward. Adding `./` to the planned Bun file arguments preserves the same runner, test files and cases. There was no other proof-command replacement.

## Documentation and remaining disposition

The parallel runbook's obsolete warning was removed exactly as required, and its batch evaluator and close instructions agree with the reviewed behavior. Unchanged phase-lifecycle documentation makes no conflicting claim. No documentation defect or dead pointer was found in the affected surface.

No Nits. No Operator actions. Request check.repair for F1 and F2. F1 includes a test-expectation/plan-proof correction and F2 lacks an observation in existing proof machinery, so check.repair should apply its Handed to A exceptions rather than invent a product repair.

## 2026-11-18 check.repair

Re-read both initial reviews and the current brief, design, plan and implementation report. Review A has no Fixes. F1 and F2 from Review B are the only Fixes on unchanged head `68cdda8c30ff1f68060ae302d5eae55bf8ee92e8`; both meet explicit check.repair handoff exceptions. No product defect requiring B repair was found. No code, tests, plan or design changed, no commits were made, and no checks or covered operations were launched. Existing verification evidence remains as recorded above, with F1 and F2 still open. No Operator actions are open.

### Handed to A

- F1: Delete the prose-warning assertion in `unit-dispatch-signal-close.test.ts` and align the C5 proof mapping/report with brief criterion 5's functional C4 proof. Exception: correction of a test expectation and its planned proof.
- F2: Complete criteria 1/4's no-store-read proof using the existing `bun test` runner, `problemRecordContext`, and close-test fixture helpers. Missing case/observation: detect an actual `unitArtifactPaths` outcome-store read for the review handoff with `inputs.unit_ids` beside a seeded store, and show the old read makes the proof red. Exception: a missing proof case runnable by existing machinery.

Requested destination: `check.fix`, slot A. No B repairs remain before that handoff.

## 2026-11-18 check.review after check.fix

Prior base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Prior reviewed head: `68cdda8c30ff1f68060ae302d5eae55bf8ee92e8`.
Handed-off base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Reviewed repair head: `9889f4ced1bb4a85861c02983bb455c9df43a99b`.
Verdict: **ready**. F1 and F2 are resolved. No new Fixes, Nits or Operator actions.

Re-read the skill/references, brief, design, current plan and report. Reviewed only the repair diff. A records its origin/main rebase as a no-op. Independently computed `git range-diff <prior base>..<prior head> <handed-off base>..<handed-off head>` through run-check: all four prior commits are unchanged, and only `9889f4ced1` is added. No conflict resolution or main commit needs repair review.

`check uds-rereview-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-signal/unit-dispatch-signal/implementation/check-uds-rereview-range-1794960030772-2670128.log`

### Finding disposition

- F1 resolved: the entire warning-substring test was deleted. The plan's C5 row and dated implementation note now use the functional C4 proof, as brief criterion 5 requires. The report's check.fix entry records this correction. The remaining functional tests and cases are retained; only the prohibited prose assertion was removed. The product runbook still has the required sentence deletion. No documented behavior changed in the repair.
- F2 resolved: the existing C4(d) test observes calls to the real filesystem read function around the real `problemRecordContext` invocation and requires zero outcome-store reads. The spy observes the filesystem dependency without replacing the unit under test, and is restored before assertions. Its zero count is a function check of the explicit no-read criterion, not a proxy for a model choice. The fingerprint, absent evaluator binding and unchanged-store assertions remain. The recorded deliberate break removed the unitArtifactPaths guard and failed this new assertion with one read. Restoring the guard passes all four close cases. The product source is unchanged from the prior reviewed head, confirming the deliberate break was restored.

### Verification and proof correction

Read back each cited log using `akrogon log`:

- `check uds-fix-readbreak: 1 .../implementation/check-uds-fix-readbreak-1794959932928-2548880.log`: deliberate break, 3 pass / 1 fail; the new assertion expected zero store reads and received one.
- `check uds-fix-close: 0 .../implementation/check-uds-fix-close-1794959942107-2552317.log`: 4 pass, 13 assertions after the latest test change and after restoring the product guard.
- `check uds-fix-c1: 0 .../implementation/check-uds-fix-c1-1794959949700-2565585.log`: 6 pass.
- `check uds-fix-spine: 0 .../implementation/check-uds-fix-spine-1794959950749-2566688.log`: 44 pass.
- `check cheap: 0 .../implementation/check-cheap-1794959992186-2570431.log`: configured check completed green, also recorded in issues/timings.jsonl. The report records `akrogon verify` green on `9889f4ced1bb4a85861c02983bb455c9df43a99b`.

The C5 proof correction preserves the brief's required functional result and the remaining C4 cases. The additional C4 no-read observation has both deliberate-red and current-green evidence. No proof runner or command scope changed, no functional test was skipped/filtered/disabled, and no helper, fixture or implementation changed after the green runs. The header and deleted prose test are the only other file changes. The earlier report sections are historical; its check.fix section and current plan state the corrected proof. These satisfy the proof-command equivalence rule without retaining a prohibited wording test.

`git diff --check <prior head>..HEAD` passed. The repair changes only `.claude/hooks/tests/unit-dispatch-signal-close.test.ts`; no AREA.md, lesson, configuration, lockfile or product file changed. Working tree is clean. Existing logs provide current evidence, so no test suite was repeated in this review. No live or paid operation ran, no grant count applies, and no abandoned run was found among the repair proof runs.

### Repair Test-Change trailer

`9889f4ced1bb4a85861c02983bb455c9df43a99b` ends with:

`Test-Change: .claude/hooks/tests/unit-dispatch-signal-close.test.ts deleted the criterion-5 prose assertion and added a store-read count to the criterion-4(d) test, citing brief criterion 5's delegation to criterion 4's functional proof and review F2's missing observation`

Accepted: this accurately names the existing test file and its two changes, cites the brief outcome permitting deletion and the specific missing observation, and is supported by the red/green logs. Earlier trailers remain as judged in the initial review.

Requested destination: `merge`, slot B.

## 2026-11-18 merge attempt 99768739-4d0c-4ac0-ba1f-76deae193aa8

Applied rebase target: `4b73c2f02e387ac2b7421a5ecf24d8cf45ffcfcb`.
Prior reviewed head: `9889f4ced1bb4a85861c02983bb455c9df43a99b`.
Rejected rebased/tested top: `a2ba99e0d401b46e37d74a7b0db9fe5c006272d3`.
Initial merge verify run: `5868d793-3f52-484f-bd10-4e808f131f86`.
Failing configured command, exactly: `bun run framework:verify` (no arguments).
Log: `implementation/check-verify-1794962413112-3525923.log`, read via `akrogon log`.

The sole failed test was `fixture lane has no direct control-root spec construction`, in `hooks-selftest-hermeticity.test.ts:83`. Its output identifies `.claude/hooks/tests/unit-dispatch-signal.test.ts:60`, source `path.join('.spec'`, as the offending filesystem construction. Hooks selftest ended with its own summary: 5442 pass, 7 skip, 1 fail. The outer configured command exited 1. This has a direct cause in the leaf's added fixture helper, so no unrelated-red retry or known-red judgment applies.

B made the permitted mechanical fixture-path repair in `1f1c68e17819fc7a19e3ca906f7bb5d8d83c723c`: the existing writer resolves logical fixture paths through `resolveRepoPathField`; specFile supplies a logical `/.spec/` path. The imported resolver follows the owned test sandbox set by createTempProjectRoot. No expectation, assertion, production code, check or proof command changed. The commit carries a Test-Change trailer citing this merge failure.

Before: `check uds-merge-hermeticity-red: 1 .../implementation/check-uds-merge-hermeticity-red-1794962501885-3842536.log`, the same hermeticity failure on rejected top. Command: `akrogon run-check --name uds-merge-hermeticity-red -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts'`.

After: `check uds-merge-proof: 0 .../implementation/check-uds-merge-proof-1794962514706-3842803.log`: 60 pass across hermeticity, completion, close and spine tests. Command after the same locked setup: `bun test --isolate ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts ./.claude/hooks/tests/unit-dispatch-signal.test.ts ./.claude/hooks/tests/unit-dispatch-signal-close.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts`. Both logs read back. Existing test cases and expectations were preserved.

Full merge verification pending on committed repair head `1f1c68e17819fc7a19e3ca906f7bb5d8d83c723c` using `akrogon verify --attempt 99768739-4d0c-4ac0-ba1f-76deae193aa8`. No covered live or paid operation was needed or launched.

Merge verification completed green on `1f1c68e17819fc7a19e3ca906f7bb5d8d83c723c`: `akrogon verify --attempt 99768739-4d0c-4ac0-ba1f-76deae193aa8`, run `29c458ce-022a-4ed1-bed3-bd1700415d74`, exit 0. Configured command `bun run framework:verify` exited 0, log `implementation/check-verify-1794963161590-3843857.log` read back with `akrogon log`. The full hook suite's former hermeticity failure now passes. The working tree is clean and HEAD descends from the recorded top. No new advisory Nit or operator action. The owned verifier terminal was removed after its successful exit. Completion owner's ISSUE.md and its sole leaf brief were gathered before landing.
