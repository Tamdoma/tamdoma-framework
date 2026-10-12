# Slot B review — 2026-10-11

Base: `1a9e863f6d84de5ee199fee475bbeac2a75be6f8`
Reviewed head: `af9dc7dafe41ea0dc5d8f99d0effac3829699e78`
Verdict: **fix**

## F1 — Baseline revision and comparison are not verifiable

Source: the implemented keep/drop decision in `implementation/report.md`, using the sequential sibling `framework:verify` run to accept the changed `hooks:selftest` command.

Evidence: `implementation/compare-selftest.md` names sibling revision `f4d19d0be`. `git rev-parse --verify f4d19d0be^{commit}` cannot resolve it, and `/tmp/ps-seq-sibling` no longer exists. The sequential log runs 3,670 tests across 249 files, while the after log runs 3,672 across 250. The new parallel-wiring proof is absent from the sequential log. There is no saved baseline tree/diff establishing what else differed, or an explanation of this measurement-specific test omission. The report's claim that the measurements use the same logical revision cannot be checked.

Both logs do show complete green stages: sequential fast 339.0s/core 257.1s, parallel fast 124.4s/core 290.7s. B preserved the existing logs as `implementation/review-B-sequential-verify.log` and `implementation/review-B-parallel-verify.log`. Those timings alone do not establish equivalent source or material conditions.

Consequence today: the leaf keeps the parallel change without auditable evidence that the full-verification speedup compares the same source apart from wiring. This is a material verification gap against brief/plan done-criterion 2 and plan D5/N1, not a claim that the measured speedup is false.

Required correction: record recoverable exact baseline/after revisions, their actual diff including any test omission, commands, terminal outcomes and material conditions. Recover existing evidence if available. Otherwise A must redo the controlled before/after measurement with an explicit measurement treatment for the parallel-only proof, preserving that proof in the delivered branch. Apply the plan's keep/drop decision to the verified comparison.

## Verification

- Criterion 1: now met. The failure at `check-selftest-1791740843180-99826.log` interrupts the report's claimed original sequence. The two later passes are `check-selftest-1791741138031-448312.log` (133.35s) and `check-selftest-1791741234521-731301.log` (93.37s). B ran the configured selftest on reviewed head and obtained exit 0, 3,672 pass / 0 fail in 88.42s, log `implementation/check-selftest-1791741478718-850179.log`. The only intervening commit since reported head `68ea710cc` changes commit metadata, not the tree. These three runs establish the required consecutive green sequence.
- B command: `akrogon run-check --name selftest -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && bun run hooks:selftest'`. Setup and checkout guard passed. No retry or base run was needed.
- Criterion 2: unverified for the reason in F1.
- Criterion 3: the two committed `parallel-selftest-exit.test.ts` cases pass in the configured suite. They replay the parallel/isolate/timeout flags against a deliberately failing file and a passing marker-writing file. The plan records both cases red before wiring.
- Existing parity, contracts, test, test_changed and cheap evidence uses the configured commands. The reviewed diff changes no selector, runner configuration, or existing assertion except the checkout-guard script expectation, whose changed source is `package.json`.
- Reviewed all test isolation changes: copied skill/module trees, private recording absence simulation, scratch-root path binding, short Chromium socket parent, and private cast-status data copies. Assertions remain intact. The stage-1 preload replaces the external filesystem prerequisite, not the prerequisite-check implementation. Fixture installer source confirms process-exit disposal already exists for the removed double-dispose.
- `git diff --check 1a9e863f6d84de5ee199fee475bbeac2a75be6f8...HEAD` passes. Worktree is clean. No lesson removals or dependency changes.
- The changed cast-status fixture runner is already exercised by `scratch-writer-isolation.test.ts` through the configured selftest, so its check is reachable before merge.

## Docs and AREA paths

Read `.claude/hooks/AREA.md`, `.claude/docs/validation.md`, and the unchanged selftest description in `.claude/docs/framework-overview.md`. The unchanged page describes sandbox redirection without claiming sequential execution. Updated pages accurately describe parallel execution. No dead pointer was found. One repository-root command extracted and checked the AREA paths:

- `tsconfig.hooks.json`: exists
- `.claude/hooks/index.ts`: exists
- `.claude/hooks/infrastructure/enforcement/engine.ts`: exists
- `.claude/hooks/infrastructure/enforcement/rules/`: exists
- `.claude/hooks/infrastructure/hook-state-core.ts`: exists
- `.claude/hooks/infrastructure/context-delivery.ts`: exists
- `.claude/hooks/infrastructure/paths.ts`: exists
- `.claude/hooks/infrastructure/path-security.ts`: exists
- `.claude/hooks/validation/`: exists
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: exists
- `.claude/skills/_shared/libraries/fixture-install/index.mjs`: exists
- `.claude/hooks/README.md`: exists
- `.claude/docs/validation.md`: exists
- `.claude/workflow/AREA.md`: exists

## Test-Change trailers

Reviewed path matching against akrogon's `src/test-files.ts`. All changed existing test files have trailers. The new preload is also cited by the final metadata commit. Each cited source matches a live-tree mutation, path-resolution failure, timeout/socket failure, or the changed script contract described in the plan/report and diff. No unsupported expectation deletion was found.

- `94adebb8b` Test-Change: .claude/hooks/tests/step-commit.test.ts source: parallel run of hooks:selftest at 445a5a7b5 raced sibling .claude readers via transient u4-skill in the checkout
- `ce59a3f16` Test-Change: .claude/hooks/tests/prereq-fails.test.ts source: parallel run of hooks:selftest at 445a5a7b5 raced csp-spine readers via in-place stage-1 rename
- `622af70a9` Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts source: parallel run of hooks:selftest swapped live write-content/SKILL.md and created live fixture skills, racing sibling readers
- `6ece95cba` Test-Change: .claude/hooks/tests/batch-scripts.test.ts source: parallel run of hooks:selftest wrote fixture skills into live .claude/skills, racing sibling copiers
- `a2a57f2ef` Test-Change: .claude/hooks/tests/handoff-fit.test.ts source: parallel run of hooks:selftest wrote fixture skills into live .claude/skills, racing sibling copiers
- `997f724a4` Test-Change: .claude/hooks/tests/csp-spine.test.ts source: parallel run of hooks:selftest at 445a5a7b5 stage 5 runPrep DeployHalt SITEMAP_FINALIZER_STALE under a doubled scratch path
- `986a7171a` Test-Change: .claude/hooks/tests/unit-outcome-consumers.test.ts source: parallel run of hooks:selftest at 445a5a7b5 create/sync CLI ENOENT on a doubled .. path
- `f9643b629` Test-Change: .claude/hooks/tests/scratch-writer-isolation.test.ts source: parallel run of hooks:selftest at 445a5a7b5 verify-offer-tracking --self-test exit 1 after chromium SIGABRT on an overlong SingletonSocket path
- `e3ba14c8b` Test-Change: .claude/hooks/tests/csp-spine.test.ts source: parallel run of hooks:selftest at 445a5a7b5 afterAll hook timeout on fx.dispose in concurrently spawned stage-1 runs
- `45e94c544` Test-Change: .claude/hooks/tests/batch-size-fit.test.ts source: parallel run of hooks:selftest wrote test-bsf-fat-batch into live .claude/skills, racing sibling copiers
- `577acd5ee` Test-Change: .claude/hooks/tests/run-with-checkout-guard.test.ts source: package.json hooks:selftest now runs bun test --isolate --parallel=8 --timings
- `ab1b7da90` Test-Change: .claude/skills/cast-satellite-status-report/test/run-fixtures.ts source: parallel run of hooks:selftest showed capture-failure-mode checkout guards observing mid-swap risk-register/network-state json writes
- `68ea710cc` Test-Change: .claude/hooks/tests/inject-context.test.ts source: parallel run of hooks:selftest observed the live violations.md rename as a checkout gain in capture-failure-mode
- `af9dc7daf` Test-Change: .claude/hooks/tests/harness/deny-csp-stage1-preload.ts source: parallel run of hooks:selftest at 445a5a7b5 raced csp-spine readers via in-place stage-1 rename; preload denies recording inside the child

## Operator actions

None.

## check.repair — 2026-10-11

Reviewed both initial reviews for head `af9dc7dafe41ea0dc5d8f99d0effac3829699e78`: A has no Fixes, B has F1. There are no doable code or command Fixes for B and no operator actions. No code edits or commits were made. Existing green check evidence and B's 88.42s configured selftest remain applicable because the tree is unchanged. Criterion 2 remains unverified, so this pass does not request merge or repeat checks that cannot resolve F1.

### Handed to A

- F1 — Recover the exact baseline revision/tree and comparison evidence, or redo the controlled before/after full verification. Required full verification runs and any plan correction belong to A under check.repair. The missing step is an explicit measurement treatment for the parallel-only proof: it cannot pass on sequential wiring, and the recorded baseline omitted it without preserving a verifiable baseline diff. Record commands, revisions/diff, material conditions and complete results under the leaf, then apply the keep/drop decision. Existing measurement logs are preserved as `implementation/review-B-sequential-verify.log` and `implementation/review-B-parallel-verify.log`.

## check.review after check.fix — 2026-10-11

Prior reviewed base: `1a9e863f6d84de5ee199fee475bbeac2a75be6f8`.
Prior reviewed head and handed-off head: `af9dc7dafe41ea0dc5d8f99d0effac3829699e78`.
Verdict: **ready**.

F1 resolved. A updated `implementation/report.md` and `implementation/verification.md` with a recoverable measurement revision and preserved full baseline output. B resolved baseline commit `6c1869090322cd0cd0793f5a08c99e903ae7c3cc` and inspected its complete changed-file list and script/expectation diff against the reviewed head. Only six files differ: the selftest command, its guard-test expectation, committed timings, the new parallel-only proof, and the two wiring documentation pages. All isolation fixes are identical. Removing the parallel-only proof from the measurement baseline is now explicitly explained and reconstructable. The delivered head retains both proof cases.

Baseline `implementation/baseline-verify-6c1869090.log` runs the full `framework:verify` stages with pinned Bun `620b50f6a`: fast 381.7s, exit 0; core 255.6s, exit 0. Total 637.3s. Preserved after log `implementation/review-B-parallel-verify.log` runs the same stages with the same pinned Bun: fast 124.4s, exit 0; core 290.7s, exit 0. Total 415.1s. The report records the same machine and private baseline TMPDIR. The baseline's 3,670 tests/249 files versus after's 3,672/250 is exactly the documented two-case proof-file difference. The verified comparison supports KEEP and closes criterion 2.

`git rev-parse 68ea710cc^{tree} af9dc7daf^{tree}` yields the same tree `df04fc4f2911432e871991eff6ae6d9c5c46ca00`, confirming the preserved after run applies to the handed-off code. No branch refresh or repair commits occurred, so no range-diff is needed. `git diff --check af9dc7daf HEAD` is clean, and the worktree is clean. Earlier configured checks, criterion-3 proof, and B's completed three-consecutive-selftest evidence remain applicable. No checks were rerun because this repair changed only pass artifacts and supplied the missing measurement evidence.

No new blocking findings, reusable B Nits, or operator actions remain. The prior Handed to A item is closed.

## merge — 2026-10-11: F2, remaining shared-state race

Attempt: `7246e583-8707-46a0-8eaf-17c9bf20ccd4`.
Tested base: `f325a605ce63b8e601bab248aa8471db6e42fbc0`.
Tested top: `fc096febfa5c2590d4750ca059475cc32421b923` (matches prompted HEAD).
Saved holder head: `af9dc7dafe41ea0dc5d8f99d0effac3829699e78`.
Members: none. Worktree clean. All 16 leaf commits replay unchanged according to `git range-diff 1a9e863..af9dc7daf f325a605..fc096feb --no-color`. B fetched, rebased and committed nothing.

Only `merge_checks.verify` is required because `merge_covers` names every ordinary check. Exact command and arguments:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Exit status: 1. Complete command output: `implementation/merge-verify-console.log`. Fast stage completed in 95.0s, exit 1; core was not run because fast failed. Selftest: 3,671 pass / 1 fail, 250 files, 87.28s.

### F2 — Parallel selftest races the page-line mutation proof

Real source: the configured full merge check executes both `.claude/hooks/tests/page-line-missing.test.ts` and `.claude/hooks/tests/context-page-cli.test.ts` on parallel workers due to this leaf's `package.json` change.

Trace: `page-line-missing.test.ts` resolves the live checkout's `.claude/skills/write-batch/SKILL.md`, writes it with all inject-context commands removed, spawns the contract test, then restores the live file. `context-page-cli.test.ts` simultaneously spawns the real injector against that same live skill for each of ten pages. Its write-batch case failed at line 36 with `inject-context: worker write-batch has 0 inject lines, want exactly 10`, Expected 0 / Received 1. The log also shows the page-line mutation proof passing beside this failure. Neither test is isolated from the shared skill file.

Consequence today: ordinary merge verification fails nondeterministically on the integrated parallel command. This violates the shared-state-free keep condition in done-criterion 2 and the reliable selftest outcome in criterion 1. Attribution is to the holder's parallel scheduling, which makes these formerly sequential suite members overlap. This is not an unrelated default-branch red, so no retry or base-run comparison is appropriate.

Repair: isolate the page-line mutation proof in a private copied tree, keeping its existing assertions and the delivered CLI page proof intact, then record red-before/green-after evidence and replay this exact full verification command on the integrated revisions. The required evidence includes the rejected base/top and the rerun base/head. Do not correct expectations to accept a skill with missing page commands.

Read merge-flow's ISSUE and all eight leaf briefs. All siblings are merged, but this failed check prevents the holder and owner completion. No push or completion broadcast occurred. Routing through `check.fix --culprit parallel-selftest` restores the saved holder head; its observed result is recorded below.

Phase result: `ejected parallel-selftest`, `moved check.fix`. Restored HEAD verified as `af9dc7dafe41ea0dc5d8f99d0effac3829699e78`. Worktree clean.

## check.review after F2 repair — 2026-10-11

Prior reviewed head: `af9dc7dafe41ea0dc5d8f99d0effac3829699e78`.
Reviewed repair head: `22a415b3a4f63cdea4f7a01134bcdf1e0eff6262`.
Base of the branch: `1a9e863f6d84de5ee199fee475bbeac2a75be6f8`.
Verdict: **fix**. F1 remains closed. F2 remains open because the repaired suite fails its consecutive-pass criterion on another instance of the same live-checkout mutation mechanism.

### Repair review and replay evidence

Reviewed the three repair commits only. `page-line-missing.test.ts` now copies the skill/contract closure and mutates the private skill file. `slot-render.test.ts` creates temporary skills and runs the copied injector in a private tree. Existing assertions are unchanged. Both existing test changes carry Test-Change trailers citing the integrated failing runs. `verify-variant-parity.ts` moves retained self-test reports to a unique os.tmpdir root and still prints their location.

The report carries rejected base `f325a605`, top `fc096feb`, and rerun base `f325a605`, head `50bccfcb5`, with the full `bun run framework:verify` invocation and complete logs. The rerun's stages exit 0 at 89.9s and 242.3s. B resolved the rerun commit and computed `git range-diff 1a9e863..22a415b3 f325a605..50bccfcb5 --no-color`: the behavior commits replay unchanged, including all three repairs. The omitted trailer-only commit has no tree effect. Comparing handed-off and replay trees shows only upstream motion-lane wiring and its test expectation differ. No branch refresh or conflict resolution occurred in the handed-off branch. The actual failed CLI-page and scan-root units pass in the replay log. These repairs resolve the named earlier collision surfaces, but do not establish three consecutive green selftests after repair.

### F2 remains open — live recording deletion still races checkout checks

B ran the configured selftest three times sequentially on the reviewed repair head to verify criterion 1 after the suite changes. Exact command for each run:

```sh
akrogon run-check --name selftest -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run hooks:selftest'\'''
```

- `implementation/review-B-F2-selftest-1.log`: exit 0, 3,672 pass / 0 fail, 88.20s.
- `implementation/review-B-F2-selftest-2.log`: exit 0, 3,672 pass / 0 fail, 87.94s.
- `implementation/review-B-F2-selftest-3.log`: exit 1, 3,671 pass / 1 fail, 84.72s.

Failing unit: `capture-failure-mode.test.ts > capture-website.ts --case stop keeps named failure evidence at the caller holder`. Its checkout assertion reported newly modified entries under `.claude/workflow/scripts/recordings/variant-count-proofs/cases/conflict/` and `cases/mini-blueprint/`, including `evidence.json`, handoffs, plans and transcripts.

Real source and trace: ordinary configured parallel hooks:selftest runs `.claude/hooks/tests/prereq-fails-repair.test.ts`. Its first test derives RECORDINGS from the live repository root, copies the directory to scratch, calls `rmSync(RECORDINGS, { recursive: true })` on the live checkout, spawns the prerequisite proof, then copies recordings back. Concurrent capture-failure-mode cases run `git status --porcelain --ignored` before and after their recorder invocation and reject gained entries. The deletion/restoration overlaps that observation. The precise recording paths in the failure match the live directory this prerequisite test mutates. The final worktree is clean because restoration completed, which does not remove the transient race.

Consequence today: the configured selftest fails on the repaired head during ordinary parallel scheduling. Done-criterion 1 has no three-consecutive-pass proof after these isolation changes, and criterion 2's no-shared-state-failures condition remains unmet. This is the same incomplete suite-isolation finding F2, not a new requirement or an unrelated base-red claim. No retry/base comparison was performed because the cause is traced to parallel execution of a live-tree mutator and the leaf's own required outcome is red.

Required correction: give the recording-absence proof a private repository/recording tree while preserving its assertions. Repeated live-tree mutation under F2 also warrants A's missing isolation step in the plan. Then run three consecutive configured selftests after all isolation changes and replay the rejected full verification command on the integrated repair tree, recording base/head, arguments and terminal outcomes.

`git diff --check af9dc7daf...HEAD` passes and worktree is clean. No code changes or commits by B. No operator actions.

## check.repair after repeated F2 — 2026-10-11

Reviewed the latest B re-check for head `22a415b3a4f63cdea4f7a01134bcdf1e0eff6262`. Its only open Fix is repeated F2. The initial A review adds no Fixes. F1 remains closed. No operator actions or other doable Fixes remain for B.

### Handed to A

- F2 — Plan correction required because the same live-checkout mutation problem survived the earlier repair round. The missing isolation step is to cover the recording-absence proof in `prereq-fails-repair.test.ts`, which deletes/restores the live variant-count recording directory while parallel checkout observers run. Give that proof private state without changing its assertions. After all isolation changes, prove three consecutive configured selftest passes and replay the rejected full merge verification command on the integrated repair tree, recording commands/arguments, base/head and complete terminal outcomes. Required full verification replay also belongs to A.

No code edits or commits by B. No tests rerun because the tree is unchanged and the recorded third selftest is already a traced criterion failure. Earlier passing checks are not presented as proof that F2 is fixed. Worktree is clean. Moving to check.fix with F2 handed off, not to merge.

## check.review after round-3 F2 repair — 2026-10-11

Prior reviewed head: `22a415b3a4f63cdea4f7a01134bcdf1e0eff6262`.
Reviewed head: `d789cff75af7e925e505250f27c43f80e9e2d48f`.
Branch base: `1a9e863f6d84de5ee199fee475bbeac2a75be6f8`.
Verdict: **ready**. F1 remains closed and F2 is now closed.

Reviewed only the four repair commits and their evidence. `prereq-fails-repair.test.ts` now initializes a private git root, copies the test/module closure, deletes only the private recordings, and runs the same missing-prerequisite assertions against that root. The live recordings are never removed. The deliverable tests allocate their fixture parents under os.tmpdir instead of creating checkout `.tmp/`. Cast-status drift cases copy the skill module graph and mutate only copied data; their dry-run calls execute the copied code so import.meta.dir reads the altered private schema/rules. Matching the halt code across the copied class boundary is supported by that actual module split and retains the expected drift codes. The new session-trace wait addresses the observed exit-code delivery race before reading output. Existing capture-failure-mode assertions exercise nonzero child exits on the configured parallel path. The report cites repeated pre-repair failures and the post-repair outcomes.

### Test-Change trailers in the repair range

- `b87236b1f`: `.claude/hooks/tests/prereq-fails-repair.test.ts`, citing the live recording deletion/restoration that broke B's previous configured selftest.
- `6b996f8a7`: `.claude/hooks/tests/deliverable-notice.test.ts` and `.claude/hooks/tests/deliverable-verification.test.ts`, citing integrated dirty-worktree refusals caused by checkout `.tmp/`.
- `d789cff75`: `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`, citing integrated schema-swap interference with sibling dry-runs.

All changed existing files matched by src/test-files.ts are cited. Assertion expectations for recording absence and deliverable behavior remain unchanged. The copied-class halt check has a concrete source, described above.

### Verification and replay

The report identifies the rejected merge base/top (`f325a605` / `fc096feb`), the integrated rerun base/head (`f325a605` / `f9082debe`), the whole `bun run framework:verify` invocation and preserved outcomes. B resolved the integrated rerun head and computed `git range-diff 1a9e863..d789cff75 f325a605..f9082debe --no-color`: all behavior commits replay unchanged, including the four new repairs. The omitted earlier metadata-only trailer commit has no tree effect. The handed-off branch itself was not refreshed, so there are no changed replay commits or conflict resolutions to review.

Criterion 1: three consecutive configured selftests on reviewed head pass. `implementation/selftest-post-f2-1.log`, `selftest-post-f2-2.log`, and `selftest-post-f2-3.log` each show pinned Bun, checkout guard, 3,672 pass / 0 fail, at 100.12s, 131.47s and 92.02s. The logs use the configured selftest command, not a filtered subset. They also cover criterion 3's forced-failure/other-file-run proof.

The integrated replay initially failed on playback-probe's CDP Runtime.evaluate timeout, log `implementation/merge-verify-run9-playback-flake.log`; fast passed at 104.0s, core exited 1. That unit is outside the repaired sources and no changed shared-state writer explains its transport timeout. The report records one whole-command retry on the same integrated tree. `implementation/merge-verify-rerun-green-2.log` completes fast at 90.5s and core at 244.8s, both exit 0. The transient playback failure is inconsistent, not claimed known-red. No further rerun is justified for this re-check.

The full integrated replay exercises the configured cheap/parity/contracts checks and all core members. The cast-status fixture script is also reached by configured hooks:selftest's scratch-writer-isolation case. F1's audited keep/drop comparison remains applicable to the unchanged parallel wiring. No documented user-facing behavior changed in this repair; no AREA file changed. `git diff --check 22a415b3...HEAD` passes and worktree is clean. B changed no code and made no commits.

No open Fixes, reusable B Nits, or operator actions remain. All Handed to A entries are closed.

## merge attempt 71681215 — 2026-10-11

Attempt: `71681215-fcb2-4745-8add-c859ff042f60`.
Built-on base: `f325a605ce63b8e601bab248aa8471db6e42fbc0`.
Applied and tested top: `052d614f807955fc47770921ac0b59ab7d2b7215`.
Saved reviewed head: `d789cff75af7e925e505250f27c43f80e9e2d48f`.
Members: none. Prompted HEAD confirmed; worktree clean. B did not fetch, rebase or commit. `git range-diff 1a9e863..d789cff75 f325a605..052d614f --no-color` shows all 23 commits replay unchanged.

All ordinary checks are named by merge_covers, so B runs only the configured full verification merge check. Exact invocation:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Complete console capture: `implementation/merge-71681215-console.log`. Outcome to be appended when the process completes. No required env values or external fixture grants.

Completion owner: merge-flow. All seven sibling leaves are already merged. B has read ISSUE and every leaf brief for the completion update covering safe sandbox restoration, checkout mutation detection, state-based playback/motion waits, parallel selftests, browser-proof relocation, explicit missing-prerequisite failures, faster deployment-refusal proofs and independent motion-proof scheduling.

Merge-check outcome: exit 0, complete fast 96.6s and core 243.0s (both exit 0), total 339.6s. No retries, base comparisons, advisory failures or code changes. Evidence: `implementation/merge-71681215-console.log` and the run-check verify log. HEAD remains the prompted top; ready for merged --check.

First merged --check refused uncommitted work: the full verification generated one Python bytecode file under the backlink-portfolio scripts __pycache__. B removed only `verify-canonical-pull-fixture.cpython-314.pyc` and its empty parent directory, preserving all source. Clean status confirmed before retrying the stamp. The green run remains applicable to unchanged code.

merged --check returned `ok`. Push attempt then restacked against advanced main and printed `rerun tested=052d614f807955fc47770921ac0b59ab7d2b7215 pushed=23cd3d8c949af473e4149891b251131ce530754b`. This requires fresh full verification under the same attempt. No completion was printed.

Restack rerun: base `58df9333cbae48447be64352ee133dfd77675b56`, tested top `23cd3d8c949af473e4149891b251131ce530754b`, same attempt and exact configured verify command above. Full command exits 0: fast 94.3s and core 241.5s, both exit 0, total 335.8s. Complete evidence: `implementation/merge-71681215-restack-console.log`. The base changed only the playback-probe test. B removed the same generated Python bytecode file and empty cache directory after this run; no source changed. No retries or comparisons were needed. Completion-owner briefs remain merge-flow and its eight leaves.
