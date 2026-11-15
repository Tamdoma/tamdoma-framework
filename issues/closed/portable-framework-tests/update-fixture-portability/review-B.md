# Review B: update-fixture-portability

Date: 2026-11-13
Phase: check.review, initial blind review
Base: `379f1cc9a51071418ecabe8951d0d4c1acff4387`
Reviewed head: `88fe84fda545118752d3bdf8a1a3313103e48ae9`
Verdict: **fix**

## Finding

### F1 — Keep the missing criterion 5 proof output

**Fix, verification gap.** `implementation/report.md:24-25` claims S2 (installed marker plus stale workflow) and S3 (no marker plus missing workflow), explicitly describing direct runs without `akrogon run-check`. There are no corresponding kept logs in the leaf or check records in `issues/timings.jsonl`. The report's C5 row relies on those unrecorded observations.

Criterion 5 explicitly requires the stale-copy SKIP and the no-marker missing-workflow failure, with the builder running in both shapes. The retained consumer-suite log proves S1, marker plus absent workflow. The retained worktree and release-strip-local logs prove a normal framework workflow. Neither exercises S2 or S3. Thus two named acceptance scenarios lack reviewable command output. This blocks under the criterion/proof and kept-output rules, without asserting a product defect.

Repair: replay the plan's existing S2 and S3 direct fixture commands on the reviewed code in disposable shapes, through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/update-fixture-portability --name <label> -- <command>`. Record the shape construction and source head, command, actual exit, kept log, and cleanup in the implementation report. Read back the logs with `akrogon log`. S2 must show SKIP workflow-shape, no PASS workflow-shape, and PASS builder-check. S3 must show FAIL workflow-shape, a failing fixture exit, and PASS builder-check. S3's expected failure is the acceptance observation, not an unrelated red requiring known-red treatment. Existing fixture machinery suffices. No new test, product change, permission, or proof-command correction is requested.

## Verification and scope

- Read the brief, locked design, plan, implementation report, lifecycle rules, ponytail rules, lesson rule, and plan.synthesis proof-command equivalence rule. Inspected the complete ten-file diff and affected callers. No code changed and no peer review was read.
- Read `docs/reference-index.md`, the skills area, `admin-factory-update/SKILL.md`, the testing guide, and the live publisher/builder/runner/harness contracts. No external documented behavior changed. The changed fixture headers accurately describe the skip and temp contracts. No `AREA.md` changed, so no changed-area path listing is required.
- The reserved-path refactor preserves the marker's exact-path handling and the `.spec`/`issues` top-segment refusal. The helper supplies the same exported object to release stripping. All four live-tree fixtures use shared framework and consumer clones, and pin checks precede old-base checkout. Workflow marker detection precedes workflow reading, while builder-check is independently executed. Temp ownership is established before fixture imports and released in finally, with logs outside it.
- `git diff --check <base>...HEAD` passed. Worktree was clean before and after the review proof.
- Reviewed head and report head `a5210877f04373cf720606b4d0b26e992a46e847` have the same tree, `7e914816522aaf3f36ce89accc478cced13f0f98`. The final commit only supplies trailers. No test/runner was skipped, filtered, or disabled. No proof-command correction was reported.
- Read back retained logs below through `akrogon log`. Successful check exits were cross-checked against this leaf's `issues/timings.jsonl` records. No grant-covered launch, paid activity, or abandoned review run occurred. `readiness.yaml` has empty grants and retained lists, and status has no required environment names.

All log paths below are relative to `implementation/`.

| Evidence | Result and judgment |
|---|---|
| `check-proof-tests-red-at-base-1794607775107-2445141.log` | Intended baseline red: skip/count/root assertions fail and the new harness export is absent. |
| `check-cheap-proofs-final-1794608555772-2912958.log` | 9 proof tests pass; refusal/protected/reserved fixtures pass. This run precedes the final runner summary deletion, so I did not use it alone for current runner proof. |
| `check-review-b-proofs-1794609769117-3745652.log` | **Current-head rerun:** `check review-b-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/update-fixture-portability/implementation/check-review-b-proofs-1794609769117-3745652.log`. Configured setup ran under the install lock, then the plan's exact two-file bun test command. 9 pass, 0 fail. Confirms reserved identity/drop, shared alternates/ref, pin skip, ordinary failure, skip counts, dead/live sweep, passing/failing root removal and outside log. |
| `check-suite-worktree-1794608945473-2937552.log` | Exit 0, 59 passed, 0 skipped, 0 failed; all four named fixtures pass. This precedes only the summary-line deletion, now covered by the current runner proof. |
| `check-suite-consumer-shape-1794609533143-3322823.log` | Exit 0, 59 passed, 0 skipped, 0 failed; four fixtures pass, workflow-shape skips and builder-check passes. Current runner summary is present. |
| `check-suite-depth1-1794609597053-3631385.log` | Exit 0, 55 passed, 4 skipped, 0 failed; each named fixture's SKIP names its absent pinned commit. |
| `check-release-strip-local-1794608083462-2703767.log` | Normal framework workflow-shape and independent builder-check both pass. Does not cover F1's alternate shapes. |
| `check-suite-consumer-shape-1794609028777-3245413.log`, `check-suite-consumer-shape-1794609133302-3278419.log` | Earlier consumer runs execute the old fixtures: reserved-path refusals and old workflow-step ENOENT. Their representative failures match the fixed mechanisms; the later green consumer log supersedes them. |
| `check-cheap-1794609634820-3677588.log` | Configured cheap check exit 0. Verify record `ec7fc01d-aa8a-4b25-b4d2-94f6350bd0de` is completed, status 0, on the identical reviewed tree and recorded base. No missing configured check or known-red exemption. |

Review proof command:

```sh
akrogon run-check --name review-b-proofs -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts'
```

## Test-Change trailers

Inspected `git log --format='%H%n%B' 379f1cc9a51071418ecabe8951d0d4c1acff4387..HEAD` and the installed akrogon's `src/test-files.ts`. Its test-segment rule includes the harness and runner as well as fixtures. Paths below share prefix `.claude/skills/admin-factory-update/test/`.

| Commit | Trailer path and stated source/reason | Judgment |
|---|---|---|
| `02dba6522d` | `run-fixtures-proof.test.ts`: adds SKIP counting, run-root ownership, dead-pid sweep and failing-run removal cases for criteria 4 and 6 | Matches C4/C6. Existing case preserved. |
| `02dba6522d` | `fixture-harness-proof.test.ts`: adds shared-clone, reserved-drop and pinned-skip proofs for criteria 2, 3 and 4 | Matches C2/C3/C4. New test file. |
| `e4c97db4b2` | `release-strip.fixtures.ts`: split workflow-step into marker-gated shape + always-run builder halves, SectionSkip added; no existing expectation weakened | Authorized by C5 and design Q2. Same workflow-command and builder-result assertions preserved, with the planned marker exception. |
| `54ed36c9bd` | `bun-pin-drop.fixtures.ts`: shared-clone source, pinned-commit skip, reserved-drop release; no criterion assertions changed | Matches C1-C4 and D4; updater/install assertions preserved. |
| `63b8faba30` | `project-wrangler.fixtures.ts`: shared-clone source, pinned-commit skip, reserved-drop release; no criterion assertions changed | Matches C1-C4 and D4; wrangler/update assertions preserved. |
| `15481ca8b8` | `transition-single.fixtures.ts`: shared-clone source, pinned-commit skip, reserved-drop release; no criterion assertions changed | Matches C1-C4 and D4; transition assertions preserved. |
| `664d0459c8` | `transition-five.fixtures.ts`: shared-clone source, pinned-commit skip, reserved-drop release; no criterion assertions changed | Matches C1-C4 and D4; transition assertions preserved. |
| `88fe84fda5` | `fixture-harness.ts`: new helper exports for shared clones, fixture release and pinned-skip; no existing test expectation changed | Matches D2 and C2-C4. Later leaf-level citation supplies the path omitted from the implementation commit. |
| `88fe84fda5` | `run-fixtures.ts`: runner gains run-root ownership, skip counting and summary; no existing expectation changed | Matches D3 and C4/C6. Later leaf-level citation covers the runner changes; the removed all-passed line is superseded by explicit counts, with no assertion removed. |

No test expectation was weakened outside the brief's explicit SKIP outcomes. No reusable Nit, lesson change, operator action, or additional code defect was found.


## check.repair — 2026-11-13

Base: `379f1cc9a51071418ecabe8951d0d4c1acff4387`
Head: `88fe84fda545118752d3bdf8a1a3313103e48ae9` (unchanged)
Disposition: **F1 resolved; ready for merge**.

Read both initial reviews. A has no Fixes. Its two style/unsupported-input Nits introduce no current defect and require no repair; B retains no reusable Nit.

F1 was already supplied by A's independent review runs, which were unavailable in B's earlier evidence snapshot. Now that blind review has ended, B read the complete kept logs and A's shape-construction commands, checked the recorded exits and timestamps, and confirmed cleanup. Updated `implementation/report.md` to replace the unkept S2/S3 claims with the existing receipts and record source revision, exact commands, input shapes, expected exit, and cleanup. There is no remaining missing case or capture to hand to A.

- `check shape-s2-stale: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/update-fixture-portability/implementation/check-shape-s2-stale-1794609795203-3749509.log`: stale workflow plus marker gives SKIP workflow-shape, never PASS workflow-shape, and PASS builder-check.
- `check shape-s3-nowf: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/update-fixture-portability/implementation/check-shape-s3-nowf-1794609805851-3752316.log`: absent workflow without marker gives FAIL workflow-shape, PASS builder-check, and an ordinary final fixture failure. The expected negative acceptance result is satisfied, with no unrelated failed test or known-red request.

Before: report lines 24-25 claimed direct, unkept observations. After: those entries cite the kept runs above, and the report's C5 reconciliation records their provenance. Source head and proof inputs are unchanged, so previous green criterion evidence, including B's current-head nine-test proof run, remains current. No new fixture, paid/live launch, test change, code diff, or commit was needed. Both historical scratch clones are absent. `git diff --exit-code 88fe84fda545118752d3bdf8a1a3313103e48ae9 HEAD` passed and the worktree is clean.

No Handed to A items or operator actions remain. The merge phase move runs the configured verification on the committed head. No merge_checks command was launched by this repair pass.


## Merge pass — 2026-11-14

Attempt: `769862e6-59a7-4634-b9fa-34e23ef436b5`.
Rebase target: `25067ae595254ea1b3bd5c7bddaf7d204270800c`.
Reviewed/rebased head: `24bdff02b3075a2fb49bde0c5a5f26a7453b473e`.
The command already applied the rebase. HEAD equals its recorded top, descends from origin/main, and the worktree is clean. No fetch, rebase, code edit or commit was performed by B.

### F2 — New harness proof is absent from merge verification

The command's red run `8cab447c-f90f-4de3-a024-eb10fa3a00d9` completed `bun run framework:verify` with exit 1. Its kept command receipt is `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/update-fixture-portability/implementation/check-verify-1794614711117-1604126.log` (check run `92c19d77-73f2-4468-a102-d04919084d3f`). Read back through `akrogon log`.

Failing output excerpt:

```text
(fail) verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names
"unwired": [".claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts"]
```

The file is new in this leaf. `test:factory-update` invokes only the `*.fixtures.ts` runner, and no reachable package script invokes the new `*.test.ts` file. This is a concrete leaf-caused configured-check failure, not a known-red candidate. Correct the verification wiring without weakening the closure assertion or excluding the test. The narrow reproduction is `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`, through run-check with the rejected base preserved as AKROGON_BASE. Include the harness proof in the real configured runner and show it executes. If this requires correcting a planned proof command, A records the old/new commands and equivalence evidence under the plan.synthesis rule.

The same completed suite also reported:

```text
(fail) discard edge cases > discarding the last open site empties affectedSites
^ this test timed out after 5000ms.
(fail) discard edge cases > discarding a site whose row is live restores the tree but leaves the row live
Expected: 0
Received: 1
```

Those paths are outside this leaf's ten-file diff. They remain recorded failures, not passing checks or established base reds. Their narrow command is `bun test --isolate ./.claude/skills/admin-satellite-discard/test/`. The factory-update product suite itself completed `59 passed, 0 skipped, 0 failed`, including all four changed live-tree fixtures.

B launched the required unchanged-head rerun `akrogon verify --attempt 769862e6-59a7-4634-b9fa-34e23ef436b5` in hc terminal `t1t3`; receipt pending. No grants or credentials were needed. No known-red run was launched because the configured command has a demonstrated cause in this leaf's diff.


### Merge rerun result and handoff

`akrogon verify --attempt 769862e6-59a7-4634-b9fa-34e23ef436b5` exited 1 on the unchanged rejected head `24bdff02b3075a2fb49bde0c5a5f26a7453b473e`, base `25067ae595254ea1b3bd5c7bddaf7d204270800c`. Verify run: `fe5220b9-ecc3-427e-85f7-f02b2c2a7a9f`. Completed command receipt: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/update-fixture-portability/implementation/check-verify-1794615511673-1940434.log`. Read the finalized log with `akrogon log`; the completed runner replaced its temporary capture pair with that kept log.

Failing configured command, exactly as invoked: `bun run framework:verify`.
The closure test again reports only `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` under `unwired`. This is the second red of the same command and same unit, so the merge skill requires `check.fix`; B makes no repair or merge call. No receipt is green and nothing was pushed.

The rerun's other named failure:

```text
(fail) check-ingest-input-completeness > each promised security filter needs its own file and Address column
error: security_missing_hsts_header.csv: missing Address
Expected: 1
Received: null
^ this test timed out after 5000ms.
```

Its narrow reproducer is `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts`. That test and its implementation are outside the leaf diff. The original two discard failures did not recur. No base comparison was performed, and no unrelated red is claimed as an established base failure. Slot A should use the lifecycle retry/known-red rule for unrelated reds that persist after F2 is fixed.

The factory-update suite again passed: `59 passed, 0 skipped, 0 failed`, including bun-pin-drop, project-wrangler, transition-five and transition-single. This does not replace the failed configured merge check.

## Handed to A — merge

F2: wire the new harness proof into the configured verification closure, preserve all assertions and cases, and show the narrow closure reproduction red on the rejected head and green after the repair. Record any proof-command correction and its equivalence evidence if needed. Reproduce merge failures through the narrow commands above via run-check, not the whole merge suite. Both rejected base/head and failing logs are recorded here for the repair report and re-check. No operator action or access blocker exists. B removed its completed verification terminal `t1t3`; the source worktree remains clean and unchanged.


The complete finalized-log scan also found a separate script failure without a bun test title: `test:sb-hero-first-paint`, command `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`, exited 1. Its failing output is `[FAIL] gate case hidden-scroll-io: missing finding /hidden-scroll-io 412x823 reveal :: FIRST_PAINT_HIDDEN:/hidden-scroll-io:1440x900:BODY > P.reveal:opacity:0 rule on BODY > P.reveal`. The other logged gate cases passed. This path is outside the leaf diff, was not compared against base, and is an additional narrow reproduction for A under the same unrelated-red judgment. All merge failures remain in the two kept logs above.


## check.review after merge repair — 2026-11-14

Verdict: **ready**. F1 remains resolved. **F2 resolved** by `66b3ad3ac0b082f3a3ecbfcb78d0e58f63d97e94`.
Rejected/rebased reviewed head: `24bdff02b3075a2fb49bde0c5a5f26a7453b473e`.
Handed-off base: `25067ae595254ea1b3bd5c7bddaf7d204270800c`.
Reviewed repair head: `66b3ad3ac0b082f3a3ecbfcb78d0e58f63d97e94`.

### Scope and repair judgment

Read the current brief, locked design, plan and implementation notes, implementation report, skill references and existing B findings. Reviewed only the repair. Independently computed the report's range comparison with `git range-diff 379f1cc9a51071418ecabe8951d0d4c1acff4387..24bdff02b3075a2fb49bde0c5a5f26a7453b473e 25067ae595254ea1b3bd5c7bddaf7d204270800c..66b3ad3ac0b082f3a3ecbfcb78d0e58f63d97e94` through run-check. It maps all ten leaf commits unchanged and adds only `66b3ad3ac0`; the old-side-only commits are already in the handed-off main base and are not repair changes. No conflict resolution or replayed leaf change needs review.

The one-file repair adds `test:factory-update-proofs` and reaches it once from `framework:verify:rest-b`, immediately after the product suite. It runs both unchanged D7 proof files in sequential isolated bun invocations, with a 30-second test timeout. Existing verify members remain intact. The script propagates failure, excludes no test, changes no assertion and preserves the product command `test:factory-update`. This fixes the real missing-wiring failure without altering the closure guard.

The report carries the original configured command, failing output, rejected base/head, exact narrow reproduction, its red result on the rejected head, and the identical narrow command's green result on the committed repair head. It also records the interim five-second timeout and the final command. The added configured proof step does not replace or disable any planned criterion observation. Its sequencing/isolation and timeout change runner execution only; the complete green log names the same nine cases. No test expectation or locked design changed.

No documented behavior claim changed in this repair. Read the reference index and testing guide. No AREA.md or lesson change is present. `package.json` does not match the installed `src/test-files.ts` rule, so this repair requires no Test-Change trailer. Earlier leaf trailers and judgments remain as recorded above. No reusable Nit, operator action, grant-covered launch, paid activity or abandoned check arose in this review. No source code was edited or test suite rerun by B.

### Kept evidence read back with akrogon log

All following logs are under this leaf's `implementation/` directory. Completed exits were cross-checked against `issues/timings.jsonl`.

| Evidence | Result |
|---|---|
| `check review-b-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/update-fixture-portability/implementation/check-review-b-repair-range-1794615988561-2609432.log` | B's range-diff above and repair `git diff --check` pass. |
| `check-repro-closure-unwired-1794615598551-2326773.log` | Exit 1 on rejected head. The unchanged closure assertion names the new harness proof as unwired. |
| `check-repro-rerun-head-1794615798318-2509682.log` | Exit 0 on committed repair, 30 pass. Same command: `env AKROGON_BASE=25067ae595254ea1b3bd5c7bddaf7d204270800c bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`. |
| `check-proofs-step-runs-1794615705703-2414922.log` | Interim script exits 1, with two harness cases timing out at 5 seconds. Superseded by the final sequential 30-second invocation. |
| `check-proofs-step-runs-2-1794615768963-2468311.log` | Exit 0, all five runner cases and four harness cases pass using the exact final package script. Test files and their exercised implementation are unchanged since this run. |
| `check-cheap-1794615843286-2511444.log` | Configured cheap check exit 0. Verify receipt `1b111c38-65fc-40b0-8a13-6fd42b5c38de` has status 0, the reviewed head/tree, rejected base and completed setup/cheap commands. It is a leaf receipt, not a full merge receipt. |
| `check-retry-discard-1794615869030-2543575.log` | Exit 0, 52 pass, including both previously failing edge cases. Original red plus green retry: inconsistent. |
| `check-retry-seo-ingest-1794615855710-2543576.log` | Exit 0, 16 pass, including the missing-Address case. Original red plus green retry: inconsistent. |
| `check-retry-hero-paint-1794615927478-2543577.log` | Exit 0, all gate cases pass, including hidden-scroll-io. Original red plus green retry: inconsistent. |

The unrelated-red retry dispositions agree with lifecycle rules. No known-red exemption or base-red filing is claimed. Earlier criterion proofs remain valid because no criterion test or exercised implementation changed, and both proof files reran in the new configured step. Full integration verification remains for the next merge turn. Worktree clean at review start and end. No blocking repair finding remains.
