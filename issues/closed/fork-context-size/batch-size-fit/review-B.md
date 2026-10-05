# Review B: batch-size-fit

Date: 2026-10-05
Phase: check.review (initial, blind)
Base: f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1
Reviewed head: d26631a69a198c4b03afd087a3e7ca34723c54bc
Verdict: fix

Read brief, design, plan including implementation notes, implementation report, reference index, affected behavior docs, and the complete changed surfaces. Debate is off, so no positions/rebuttal artifacts are expected. No peer review was read. No code was changed.

## Fixes

### F1: Canonical assignments are written before fit succeeds

Locations: `write-satellite-content/scripts/prepare-briefs.ts:703,577`, `test-audit-satellite-network/scripts/prepare-rendered-review.ts:185,110`, and the new doc-driven fit steps, for example `design-create-mockup/subroutines/prep/variant-planner.md` Steps 13 and 13.5.

Source and trace: the actual content-prep and rendered-review entry points write their public `_batch-assignments.yaml`, then call `fitRegroup`; every regroup also overwrites that public file before the next check. A terminal refusal exits/throws without removing or restoring it. The mockup prep instructions likewise write `_batch-assignments.yaml` before checking a variant brief that may exceed the limit. This is specifically the singleton-overflow outcome named by brief criterion 5 and the write-only-fitting-batches outcome of criterion 2, not a hypothetical caller.

Consequence: a failed prep leaves or replaces the canonical assignments with unchecked/refused batches. Calling them “final only when fit passes” does not change the file consumers read. Design Q13 and plan D5 require checking before writing assignments and writing nothing on a unit/shared refusal.

Fix: stage candidates away from the public assignments path, run fit/regroup there, and publish the accepted assignments once. Teach the same order in the affected writer docs. Preserve any previously published assignments on refusal. Verify rejection leaves the canonical file absent or byte-identical and success publishes only accepted batches.

### F2: fit emits stdout on a failed run

Location: `_shared/scripts/batch-lane.ts:328-333`.

Source: mockup prep checks a file with several singleton variant batches. A first brief fits and a later brief exceeds the limit, an outcome the design explicitly covers. Each passing batch writes stdout immediately, before later batches are checked.

Observed real CLI output using the real design-variant-batch worker and builder, two valid units with existing spec/tokens/IA/content paths, first brief 100 characters and second brief 310,000 characters in short lines:

```text
exit: 1
stdout: batch=1 pages=2 size=29478
stderr: batch-lane: reason=unit-over-limit skill=design-variant-batch batch=2 unit=big size=339367 pages_needed=13 max_pages=10
```

Consequence: a failed check has partial success output. Binding design Q12 requires exit 1, one refusal stderr line, and no stdout. Current tests only refuse the first batch and miss this ordering.

Fix: collect successful result lines and print them only after all batches pass. Add the first-fits/later-refuses boundary case with empty-stdout assertion.

### F3: Criterion 2 has no test of either automatic script regrouping path

Locations: `hooks/tests/batch-size-fit.test.ts:232-267`, both new `fitRegroup` functions, implementation report criterion 2 and U2b limitation.

Criterion 2 names the outcome: prep regroups overflowing same-type units and writes only fitting batches. The per-worker sweep checks three small units through `batch-lane fit`. The oversize case manually rewrites design-variant assignments as singletons, then calls fit again. Neither executes automatic prep regrouping. The existing satellite script tests contain no overflow/regroup case (`rg` for `fitRegroup|context-over-limit|FIT_REGROUP_CAP` across both script test directories returns none). The report explicitly says per-script oversized tests were omitted.

Consequence: removing either new regroup loop, splitting the wrong batch, or publishing before acceptance would leave the claimed criterion-2 proof green. This is a missing proof of the named acceptance outcome, rather than a request for additional coverage.

Fix: add the smallest executable script-boundary proof for both assignment writers showing an overflowing same-type pool is regrouped, accepted batches preserve partition/order/count constraints, and terminal refusal publishes no assignments or handoffs. Record a deliberate break that makes the regroup proof fail. Correct the report's “None unverified” claim until this proof exists.

### F4: The authoring example invokes fit before its inputs exist

Location: `_template/subroutines/_example-prep.md`, new paragraph in Step 4 and existing Step 5.

Source: an author follows the prep example to create a partitioned skill. Step 4 now says “Before writing” run `batch-lane.ts fit <manifest> <batch-assignments> <skill>`, then writes the assignments; Step 5 first creates the manifest. `loadDeclaredBatches` immediately reads both named files through `loadYaml`/`readFileSync`.

Consequence: a fresh prep following this order fails with ENOENT instead of sizing its candidate. It cannot reach the new “Write only when fit accepts every batch” instruction. This breaks the changed authoring contract and plan D5's requirement to keep templates usable.

Fix: explicitly prepare temporary manifest/assignment inputs before fit, then publish only after acceptance, consistent with F1. Do not ask fit to read files the example has not created.

## Nits

### N1: An oversized aggregate handoff can be mislabeled as shared overhead

`fitSlot` returns the first checkFit reason unchanged for multi-item batches. An eight-item write-batch probe with 50 short requirement strings per item produced:

```text
shared: ok size=51838 pages=2
aggregate: fail reason=handoff-over-limit size=391955 pages=17
singleton: ok size=114208 pages=5
```

Both script regroup loops split only `context-over-limit`; docs route `handoff-over-limit` to the operator. This input is splittable. Deferred because the extra requirement arrays were handcrafted and this review did not establish a real writer producing that payload. Promote to Fix with a traced current manifest producer or representative current payload. Plan D1's intended shared-overhead mapping suggests distinguishing oversized aggregate work from the empty-items probe.

## Verification

- Re-ran `bun test ./.claude/hooks/tests/batch-size-fit.test.ts` for the specific refusal/coverage concerns: 22 pass, 0 fail, 126 assertions. Green existing tests do not catch F1-F4.
- Independently ran the F2 CLI scenario and N1 real-builder probe. Initial probe attempts lacked required read fields and failed preflight; corrected probes supplied existing read paths and reached the measured outcomes above. Temporary probes were removed.
- Reused implementation's recorded checks for this unchanged head: hooks:selftest 2104 pass, parity 17 pass, contracts:verify successful with existing backlink warnings, hooks:typecheck clean. No red check or base comparison was needed. Merge checks remain merge-owned.
- Checked changed AREA.md pointers in one shell command from the worktree root. Every concrete `.claude/` path listed exists. The commands/fit docs describe changed behavior and were reviewed; F1/F4 identify their current consequences. No dead-pointer finding.
- Shared constructor/item computation, stage-before-handoff-publish backstop, mixed-type partition/scoping, stable size/count repair prefix, singleton/shared refusals, and spine inclusion are implemented. The report's all-criteria-verified conclusion is unsupported for criterion 2.
- `akrogon status batch-size-fit` reported no Missing lines. No live model run is required here. No external mutation, operator action, or reusable lesson was needed.

## Test-Change trailers

Path rule read from registered akrogon `src/test-files.ts`.

- `64ea3a13b`: `Test-Change: .claude/hooks/tests/batch-scripts.test.ts fixture worker now maps emitted unit types/kinds -- leaf backstop refuses unrenderable batches (batch-size-fit criterion 8)`.
- `b53e70ada`: `Test-Change: .claude/hooks/tests/step-commit.test.ts u4-skill fixture worker declares batch frontmatter -- leaf backstop refuses handoffs the worker cannot render (batch-size-fit criterion 8)`.
- `d26631a69`: `Test-Change: .claude/hooks/tests/batch-size-fit.test.ts added --batch-type scoping case; no existing expectation changed`.

The first two fixture changes are justified by the real new builder backstop (brief criterion 3 / plan D3), preserving their existing behavioral assertions. Their “criterion 8” reference is mistaken, but the actual source/reason is identified and valid. The third adds a new case without altering old expectations. New test-file creation in `60890cfe1` needs no trailer.


## check.repair: 2026-10-05

Reviewed both initial reviews at d26631a69a198c4b03afd087a3e7ca34723c54bc. A recorded nits only. Repaired head: 0651c454583aab9cc4d99a937cfc55afdc988cf1.

### Repaired

- F2: `74bfbc750` adds the CLI regression. Before fix, `bun test ./.claude/hooks/tests/batch-size-fit.test.ts -t 'fit prints no success output'` exited 1: expected empty stdout, received `batch=1 pages=2 size=30246`. `b405477d1` buffers result lines until every batch passes. The same command then passed (1 pass, 22 filtered out, 4 assertions). `0651c4545` updates only this test's checksum. The test commit carries a Test-Change trailer citing design Q12 and preserves every old expectation.
- F4: `387ac7600` makes the prep template stage both inputs before fit, declares the blueprint and real output_dir in the candidate manifest, and publishes only after acceptance. Before: the new Step 4 invoked fit before assignments and the Step 5 manifest existed. After: Step 4 explicitly prepares both files in a temporary directory, checks and regroups candidates, then publishes and removes temporary inputs. A real CLI probe before creating inputs exited 1 with ENOENT on manifest.yaml; staging both inputs with an explicit repo-rooted output_dir then exited 0 with `batch=1 pages=3 size=65879`. Probe files were removed.

### Handed to A

- F1: coordinated staging/publication changes across two script writers and the remaining prep docs, with script-boundary refusal proofs, are too large for this repair pass. The template portion is fixed by F4, but canonical assignments are still written before acceptance elsewhere. A must preserve prior canonical assignments on refusal and publish only accepted candidates.
- F3: the required per-script overflow/regroup proof units were omitted during implementation. Missing planned units belong to A under check.repair. Add these proofs with the F1 writer changes and correct the implementation report's all-criteria-verified claim. This pass does not claim criterion 2 complete.

### Verification

All configured checks were run on the repaired head and exited 0. Evidence is under `implementation/check-repair-B-evidence/`, including terminal results and per-command logs.

- `bun test ./.claude/hooks/tests/batch-size-fit.test.ts`: 23 pass, 0 fail, 130 assertions. Re-proves criteria 1 (pager equality), 3 (publication backstop), 4 (stable size/count repair prefix), and 5 (singleton/shared refusal). Criterion 2's small-pool/helper checks pass, but its writer publication/regroup proof remains F1/F3.
- `bun run hooks:selftest`: 2105 pass, 0 fail, 142 files, 97.50 seconds. Criterion 6 proven.
- `bun run hooks:parity`: 17 pass. `bun run contracts:verify`: successful, existing backlink warnings only.
- Configured `test` and `test_changed` commands: both successful with AKROGON_BASE=f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1.
- `bun run hooks:typecheck`: successful. `git diff --check`: clean. No merge_checks were run.

No operator action is open. No nits were expanded into repairs. Code worktree is clean after the four commits. Next destination requested: check.fix for A's remaining F1/F3 work.


## Re-check after check.fix: 2026-10-05

Repair base: 0651c454583aab9cc4d99a937cfc55afdc988cf1
Reviewed head: e7b03d62fedea92a73a489b8a03073d1a3f4491f
Verdict: fix

Reviewed only A's four repair commits, the updated report and worker evidence, and the live contracts affected by those changes. No code changed during review.

### Earlier findings

- F1: script publication/refusal behavior repaired. Both scripts fit and regroup the sibling candidate, rename only on acceptance, and remove it on terminal fit refusal. Prior canonical assignments survive rejection. Doc-driven writers now describe this order, but their newly introduced candidate paths cannot be written through the hook (F5 below), so the whole writer outcome remains blocked.
- F3: proof gap closed. prepare-briefs has real subprocess overflow/regroup and singleton-refusal/preservation cases. Rendered-review has a function-boundary regroup proof calling the real fit CLI and an end-to-end refusal/preservation proof. Its bounded real site inputs cannot produce size overflow, so the injected notes field is an appropriate test drive of its actual loop, not evidence of a current production defect. Both workers recorded deliberate breaks making the new cases fail. F2/F4 were retained unchanged by A's repair.

### F5: Newly documented candidate assignments are rejected by the Write hook

Source: a dev-build-astro prep agent follows changed Step 4 of `subroutines/prep/compute-batch-assignments.md` and writes `.spec/workspaces/website/context/development/acme-site/unit-specs/_batch-assignments.candidate.yaml`. This is the specific lane the doc instructs, with valid workspace/category/project names. The same candidate naming is introduced for architecture, testing and writing unit-spec lanes.

Trace: Write/Edit enter `hooks/index.ts:preWriteValidation`, then `validatePathStateAndBatch`, which runs `validateSpecPath` and immediately returns disallowed on a failed path decision. `validateSpecPath` delegates to `decideSpecPath`; `buildWorkspaceContextPatterns` admits `[a-z0-9-]+.yaml` unit files and `_batch-assignments.yaml`, but no `_batch-assignments.candidate.yaml`. `protectedCoreViolation` classifies the candidate as a malformed structured context path, rather than an advisory freeform path.

Live result from the unchanged real validator with workspace `website`:

```text
.spec/workspaces/website/context/development/acme-site/unit-specs/_batch-assignments.yaml
allowed=true, Valid workspace batch assignments file path

.spec/workspaces/website/context/development/acme-site/unit-specs/_batch-assignments.candidate.yaml
allowed=false, BLOCKED: Malformed structured context path
```

Consequence today: doc-driven prep cannot stage its assignments, so it cannot reach fit or publish the accepted partition. This defect was introduced by `57ada1071`, which replaced a permitted canonical Write path with the rejected candidate path. It breaks brief criterion 2 and F1's writer repair. Script subprocess tests bypass tool Write enforcement and therefore do not catch it.

Fix: stage through a lane/name the actual Write and Bash mutation contracts permit, or narrowly register the candidate lane. Keep canonical assignments unpublished until acceptance. Add a real hook-boundary check proving the chosen candidate Write is allowed and publication/refusal still follows the intended contract. No operator action is required.

### Test-Change trailers in the repair range

- `a9ce2552c`: `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts added F1/F3 regroup and refusal cases; no existing expectation changed`.
- `e7b03d62f`: `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts added F1/F3 regroup and refusal cases; no existing expectation changed`.

Both match the path rule and add cases without altering existing assertions. Source is the recorded criterion-2/F1/F3 outcome. No AREA.md changed in this repair range. Changed behavior docs were read against the existing live path contract, producing F5.

### Verification

- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'F1/F3'`: 2 pass, 26 filtered out, 0 fail, 20 assertions.
- Live `decideSpecPath` probe: canonical path allowed, newly documented candidate path blocked as shown above.
- Reused repaired-head evidence: hooks spine 2105 pass, hooks:typecheck clean, full prepare-briefs file 28 pass, deliberate-break outputs in worker-7-report.txt. No unchanged full spine rerun was needed.
- `git diff --check`: clean. Existing original Nits remain deferred. No new Fix unrelated to the repair was added.
- Re-ran `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: exit 0, all PASS, including both new rendered-review regroup/refusal cases. Full output saved at `implementation/recheck-B-evidence/rendered-review.log`. Lighthouse warning output did not cause a failed fixture. No base comparison was needed.


## check.repair: 2026-10-05, F5

Repair base: e7b03d62fedea92a73a489b8a03073d1a3f4491f
Repaired head: 7a70fc7ce4727a0c27d59fb858b50c4c3d0f3235

### Repaired

F5 repaired in two commits:

- `afedc899d`: new `hooks/tests/batch-assignment-staging.test.ts` reproduces the current doc-driven staging failure through `validateSpecPath`, the actual path validator called by the Write hook. Before fix: 1 pass, 5 fail, 7 assertions. All four named category candidates and the legacy root candidate were rejected. Malformed names/inactive-workspace cases already remained blocked. New file creation needs no Test-Change trailer.
- `7a70fc7ce`: permits exactly `_batch-assignments.candidate.yaml` alongside the canonical name in the existing workspace/root unit-spec assignments lanes. Pattern scope, category validation, project spelling and active-workspace checks remain enforced. The same decision is reused by the Bash mutation classifier. Includes surgical checksums for the changed validator and new test only.

After fix: the same regression command passes 6 tests / 19 assertions. It proves candidate Write-path acceptance in development, writing, testing and architecture, canonical-path acceptance, Bash rename to publish and rm to clean up, legacy root parity, and rejection of arbitrary suffixes and inactive-workspace writes. The original doc-driven prep source can now stage its candidate without writing the canonical file first. F1's remaining path-contract blockage is resolved; F2, F3 and F4 remain repaired. No operator action or handoff to A remains.

### Verification

All configured checks exited 0 on the repaired head. Terminal statuses and full command logs are saved under `implementation/check-repair2-B-evidence/`.

- Criteria 1, 3, 4 and 5: real-builder/pager, backstop, repair-prefix and refusal proofs in `batch-size-fit.test.ts`, rerun together with the new staging test: 29 pass, 0 fail, 149 assertions.
- Criterion 2: candidate Write/publish/cleanup path proofs pass across the four affected categories. Re-ran the real prepare-briefs F1/F3 script proofs: 2 pass, 26 filtered, 20 assertions, including accepted regroup and refusal preserving published assignments. Rendered-review's unchanged script proofs remain supported by the successful re-check run saved at `implementation/recheck-B-evidence/rendered-review.log`. Writer docs retain candidate-only regroup and publish-after-fit order.
- Criterion 6 and configured selftest: `bun run hooks:selftest`, 2111 pass, 0 fail, 143 files, 100.39 seconds.
- Configured parity, contracts, test and test_changed commands: successful. Parity is 17 pass. Contracts has only the existing backlink warnings. AKROGON_BASE was f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1.
- Additional `bun run hooks:typecheck`: successful. `git diff --check`: clean. No merge_checks run.

No old test expectations were changed. No nits were expanded into repairs. Temporary test projects were removed by the fixture cleanup. Worktree is clean after the two commits. Next destination requested: merge.


## merge: 2026-10-05

Prior reviewed head: 7a70fc7ce4727a0c27d59fb858b50c4c3d0f3235
Old base: f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1
Fetched rebase target and refreshed AKROGON_BASE: cc9e7c6f905feb5a8acd3f859a677b93c52aa86b
Rebased head: 57c51eb0cb3fb52a3d2884e97fce58e7cddf1461

Rebase completed without conflicts. Range-diff shows all 18 leaf patches unchanged:

```text
 1:  f6bef454c =  1:  b58a44676 feat(batch-size-fit): fit engine, fit subcommand, emit backstop, size chunking
 2:  0514c5619 =  2:  e586356c7 docs(batch-size-fit): document batch-lane fit contract in orchestrator and authoring templates
 3:  618497dba =  3:  c25222a78 docs(batch-size-fit): add fit+regroup step to prep batch-assignment writers
 4:  c4ecf2cd4 =  4:  3011b44cd feat(batch-size-fit): fit+regroup loop in satellite prep scripts
 5:  64ea3a13b =  5:  e54bca943 test(batch-scripts): temp worker fixture maps emitted unit types and repair kinds
 6:  b53e70ada =  6:  a6fea3402 test(step-commit): u4-skill fixture gains batch frontmatter for the render backstop
 7:  60890cfe1 =  7:  ebe55f4d1 test(batch-size-fit): spine stage covering fit/page equality, per-worker pools, emit backstop, repair chunking, refusal words, runtime-data reread
 8:  d26631a69 =  8:  63e46da8c feat(batch-size-fit): --batch-type scoping for mixed-type assignments files
 9:  74bfbc750 =  9:  039ea325b test(batch-size-fit): reproduce partial stdout on fit refusal
10:  b405477d1 = 10:  b49e6eacb fix(batch-size-fit): print fit results only after every batch passes
11:  387ac7600 = 11:  6e8e450fb docs(batch-size-fit): stage template inputs before checking fit
12:  0651c4545 = 12:  275a98a5c fix(batch-size-fit): update F2 regression test checksum
13:  57ada1071 = 13:  67b9cca6e docs(batch-size-fit): stage candidate assignments before fit in prep subroutines
14:  8fac15ff1 = 14:  b8f4f66bc fix(batch-size-fit): stage candidate assignments before fit in prep scripts
15:  a9ce2552c = 15:  72289f983 test(batch-size-fit): prepare-briefs regroup and refusal proofs
16:  e7b03d62f = 16:  53641e1df test(batch-size-fit): rendered-review regroup and refusal proofs
17:  afedc899d = 17:  f4b7791ba test(batch-size-fit): reproduce blocked candidate assignment staging
18:  7a70fc7ce = 18:  57c51eb0c fix(batch-size-fit): permit candidate assignments in existing context lanes
```

All epic leaf briefs were gathered before any completion move. No Missing lines in status. No scoped outstanding changes or operator action. Held Nits have no new concrete source/evidence and no new reusable lesson requiring a learning entry. Merge verification is running.


### Merge result: required verification red

Rebase target: cc9e7c6f905feb5a8acd3f859a677b93c52aa86b
Rebased head: 57c51eb0cb3fb52a3d2884e97fce58e7cddf1461

Configured parity, contracts, test, test_changed and selftest passed on the rebased head. Selftest: 2135 pass, 0 fail, 143 files. Required merge check `bun run framework:verify` completed with exit 1. Its core suite finished successfully, including the ten-site navigation fixture, satellite script proofs, variant-parity negative fixtures, and the final rendered-review self-test (13 cases). Its fast suite's lint command exited 1. Full command logs and terminal statuses are under `implementation/merge-B-evidence/`.

### F6: Required lint check rejects the untyped fixture process variable

Location: `.claude/hooks/tests/step-commit.test.ts:261`, added by the leaf's fixture backstop adaptation (rebased commit a6fea3402).

Actual build/check source: `bun run framework:verify` runs `framework:verify:fast`, which runs lint. Biome reports:

```text
.claude/hooks/tests/step-commit.test.ts:261:7 lint/suspicious/noImplicitAnyLet
This variable implicitly has the any type.
let proc;
Found 1 error.
Exited with code 1
```

Consequence: the configured merge gate is red, preventing push. This is a leaf-introduced check failure, not a default-branch defect or a new discretionary acceptance rule. Give the process result its actual type or construct it as a typed expression while preserving the fixture skill cleanup and the existing behavioral assertions. No expectation change is needed.

A diagnostic `bun run lint --diagnostic-level=error` also returned exit 1 with exactly this error; output is saved in `lint-error.log`. The earlier reduced-motion [FAIL] messages were intentionally failing inputs accepted by the variant-parity self-test, not gate failures. The new Python __pycache__ directory produced by the full check was removed; no scoped code changes were made during merge. No push or completion/broadcast was attempted.

Next requested destination: check.fix for F6. Re-check only the repair diff against the rebased head above.

## check.review re-check: 2026-10-05, F6

Repair base: 57c51eb0cb3fb52a3d2884e97fce58e7cddf1461
Reviewed head: 410de9998de8e8c26b431afdd12ebcb5e0b4603d
Verdict: ready.

Inspected only the repair diff. Commit 410de9998 gives the fixture's process result `ReturnType<typeof Bun.spawnSync>` and updates that test's checksum. F6 is resolved. Existing assertions, cleanup and runtime behavior remain unchanged. No documented behavior changed and no repair-introduced defect was found. Earlier repaired findings remain resolved on the unchanged patches.

Test-Change trailer reviewed:

```text
Test-Change: .claude/hooks/tests/step-commit.test.ts gave the spawnSync result an explicit type for the noImplicitAnyLet merge gate; no existing expectation changed
```

The cited source is the required lint gate recorded under F6. The diff confirms that no expectation changed.

Verification on the reviewed head:
- `bun run lint --diagnostic-level=error`: exit 0, checked 1147 files.
- `bun test ./.claude/hooks/tests/step-commit.test.ts`: exit 0, 14 pass, 0 fail, 60 assertions.
- `git diff --check 57c51eb0cb3fb52a3d2884e97fce58e7cddf1461..HEAD`: exit 0.
- SHA-256 of the changed test matches the updated checksum: b7e2ce080ad155df2493d7899f4565356c2d95a1c0c97367ee6b7bc50de530a3.

The prior full merge verification evidence remains recorded above. Its single lint failure now passes. Merge owns rerunning its configured checks. Next requested destination: merge.

## merge resumed: 2026-10-05

Prior reviewed head: 410de9998de8e8c26b431afdd12ebcb5e0b4603d
Old base: cc9e7c6f905feb5a8acd3f859a677b93c52aa86b
Fetched rebase target and refreshed AKROGON_BASE: 273afb497de7a7880c2d72a70d18fdd7151d3a8e
Resolved head: 4f2e54ee25ce54da6ffa08406da7be1091ca10a5

Resolved the checksums.json same-line conflict retaining upstream entries and the leaf additions. Upstream removed subagent-stop-completion.test.ts and added other hooks, whose entries were retained. Range-diff is saved in implementation/merge2-B-evidence/range-diff.log. All 19 patches retain their code changes, with checksum-only integration differences. No outstanding scoped changes or operator blocker. Required checks follow.

### Resumed merge verification result

All configured checks completed with exit 0: parity, contracts, test, test_changed, selftest, and framework:verify. Selftest: 2169 pass, 0 fail, 144 files. Full framework core completed in 1797.60 seconds, including 7/7 invariant-adherence cases. The formerly red lint gate passed. Evidence is under implementation/merge2-B-evidence/; verify-live-run.log preserves this run's complete log after another run replaced the original pathname. results.json records each terminal exit code.

The first merged --check attempt refused the suite-generated untracked Python __pycache__ directory. Removed only that generated directory. No code changed after successful verification. Earlier held nits provide no new reusable evidence. All epic leaf briefs and ISSUE.md were gathered before completion. No Missing lines or scoped outstanding changes.

### Competing push rebase

Fast-forward push was rejected because analytics-early-install landed on main. Fetched and rebased without conflicts onto 4dec4274ef7a523ca61b07b1f97154d0b1592c6f. New head: 1f9c836d60674cf5fc16668bfbb30427bd1d27f6. Refreshed AKROGON_BASE to that target. Range-diff and fresh check evidence will be saved in implementation/merge-final-B-evidence/. All configured checks are rerunning for the changed integration.

### Final integrated check result

Head: 1f9c836d60674cf5fc16668bfbb30427bd1d27f6
Base: 4dec4274ef7a523ca61b07b1f97154d0b1592c6f

All six configured check commands completed with exit 0 on this head, including full framework:verify. Selftest: 2172 pass, 0 fail, 144 files. Logs, range-diff and terminal results are saved under implementation/merge-final-B-evidence/. Removed only the generated Python cache after the run. No code changed after green checks. All epic briefs are gathered.

### Metadata-only competing push

Second push rejected because b8b99e955f06708e04254ab968f0833eb0b90719 added only issues/ records and evidence. Rebased without conflicts onto that target; final head 63829b3293997a97649cc8df207fde97d30265df. AKROGON_BASE refreshed. All 19 patches are equal in range-diff (metadata-rebase-range-diff.log). `git diff 1f9c836d60674cf5fc16668bfbb30427bd1d27f6 HEAD -- . :!issues` is empty: neither code nor integration changed, so the completed successful check run is reused under the merge skill's unchanged-run rule.

Pre-push Test-Change check: ok. Confirmed fast-forward push: origin/main b8b99e955 → 63829b3293997a97649cc8df207fde97d30265df, exit 0. Required checks green on identical code/integration. Completion phase follows.
