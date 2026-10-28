# Review B

Date: 2026-10-27. Phase: initial check.review. Verdict: **fix**.

Base: `8d960a4616dfd261e9e10b00b35160f2b9133134`.
Reviewed head: `d33babf79387c790935af8f3f2db52d6da015c4f`.
The worktree was clean. No code changes or commits were made in this pass. The other seat's review was not read.

## Fixes

### F1 — The evaluator still selects a unit's base by absoluteness

Location: `.claude/skills/_shared/scripts/unit-outcomes.ts:252-255`.

`unitPathOf` now branches on `isAbsolute(outputDir)`, returning `join(outputDir, declared)` without calling `resolveOutputDir`. Only the other branch uses the shared resolver. This replaces the removed unit-path heuristic with another base-selection branch inside the same function.

This fails brief criterion 5's outcome that no code path decides a unit path's base from absoluteness, and design Q1's explicit contract that output paths resolve once through `resolveOutputDir`. It also departs from plan D1. The criterion itself supplies the blocking scenario. The real design-prep manifest carries `/seo/satellite-network/<id>` and therefore takes the bypass on every dispatch. The implementation report explicitly retains it for OS-absolute fixture output directories.

Consequence today: the evaluator and batch-lane no longer share one output-directory rule. For an OS-absolute fixture output directory, `resolveOutputDir` repo-roots the directory while this branch uses the filesystem-rooted directory. Existing absolute fixture expectations are being maintained by a second interpretation rather than the locked resolver contract. Successful ordinary `/seo/...` reads rely on the later `resolveDeclaredPath` interpretation instead of establishing the physical base once.

The new source check at `.claude/hooks/tests/unit-path-authority.test.ts:452` only excludes the old spelling `resolvePath(`. It passes while the `isAbsolute` branch remains, so its green result does not prove criterion 5. Resolve the unit through the shared output-directory rule. Any required correction of existing fixture expectations belongs to A under the test-expectation exception, with the shared resolver contract cited as its source.

Evidence, read back through `akrogon log`:

```text
check review-B-contract-lines: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-review-B-contract-lines-1793134188843-1572616.log
```

The listing shows `resolveOutputDir` at lines 123-131 and the bypass at lines 252-255. The implementation report's U1 return independently describes the two different interpretations.

## Coverage and verification

The manifest/item identity overlay is removed. Both record-side and recheck-side input hashes now take the manifest unit. Both design-prep manifest emitters and their handoff spec fields use the shared repo-relative spec expressions. The real-producer test observes design-prep, recording, spec tamper/restore, and successful advance-phase closure. Batch-lane continuity and stale request identity are exercised by the other cases. Criteria 1-4 have current passing evidence. Criterion 5 remains blocked by F1.

Read the changed behavior's documentation through `docs/reference-index.md`, `.claude/skills/AREA.md`, the design-satellite-homepage skill, hook/workflow AREA entries, and the handoff contract. No documented behavior changed, and no AREA file is in the diff. Consumer tracing confirms advance-phase uses `unfinishedUnits`, batch-lane uses evaluator status, and record-homepage-chain calls the evaluator in the consumer root. Other producer spellings were inspected. The outdir-relative variety findings references in verify-rendered-review belong to operator repairs, which batch-lane excludes from worker units.

Current criterion test evidence was read back, not rerun without a concern:

```text
check upa-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-upa-tests-1793134018511-1503053.log
check upa-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-upa-typecheck-1793133973694-1453313.log
```

The criterion run contains all five tests, 42 assertions, zero failures, after the latest test correction and implementation. The pre-fix log `check-upa-tests-pre-1793132907756-1199223.log` shows the producer spelling and item-overlay cases failing. The recorded condition-breaking runs are retained in the plan. Configured cheap verification was green on the reviewed tree. `akrogon verify --known-red` reused receipt `5a5b379c-4933-47c6-a701-a8d3aa635989`, tree `1c5ac24d481e053f7d7e8ddcd6b18d8611950d9f`. That receipt covers configured checks, not the separate regression command below.

### Regression disposition: existing base failure, not inconsistent

The report's `upa-retry-phase-advance` log runs one case with **87 filtered out**. It is not a retry of the planned eight-file regression command and does not establish inconsistency. B reran the full planned command, retried it without filtering, and ran those same eight test files on the compared base in a temporary detached worktree after frozen installation. All three completed with 190 passing tests and the same one failure:

```text
decide refuses a close when no current phase is recorded
Expected to contain: "a1"
Received: "no active blueprint phase sequence (unreadable-blueprint)"
phase-advance-decisions.test.ts:609
```

```text
check review-B-regressions: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-review-B-regressions-1793134156481-1557727.log
check review-B-regressions-retry: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-review-B-regressions-retry-1793134187950-1568147.log
check review-B-regressions-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-review-B-regressions-base-1793134214639-1574706.log
```

The failing head and base output was read back. Both run a real named test and fail the same assertion, with no leaf change to that test or blueprint resolution. This establishes a base failure for the separate regression command. It is not attributed to this leaf and does not independently open repair. It does not invalidate the separate criterion run. No corrected proof command is accepted from the filtered retry. The temporary base worktree was removed on exit.

### Lifecycle filing

Applied seed-issue's lifecycle-filing rule to the base failure. Routing was read from root `akrogon.yaml`: `Tamdoma/tamdoma-framework`. Both prescribed read-only issue searches failed with HTTP 401 Requires authentication and each was retried once. The subsequent issue creation also failed with HTTP 401. No issue URL was created or established. The identity was the inherited `gh` CLI authentication context; no authenticated account could be established.

```text
check review-B-issue-recent-retry: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-review-B-issue-recent-retry-1793134252950-1582696.log
check review-B-issue-keywords-retry: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-review-B-issue-keywords-retry-1793134252952-1582697.log
check review-B-file-base-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-review-B-file-base-red-1793134291198-1587725.log
```

Last operation: issue creation failed, exit 1, HTTP 401 Requires authentication at https://api.github.com/graphql.
Next: none intake not submitted; both searches also failed. An authenticated operator can run `gh auth login -h github.com` and repeat seed-issue for this recorded base failure. Filing does not gate a leaf done-criterion.

## Test-Change trailers

One trailer occurs in `8d960a4616dfd261e9e10b00b35160f2b9133134..HEAD`, on `0cf570914a24d228e6cc7a13c02e925a9e96cc37`:

```text
Test-Change: .claude/hooks/tests/unit-path-authority.test.ts — worker U1 evidence: 'decoy' matches the fixture network id, making the assert unsatisfiable; assert the poison prefix 'no/such/' instead
```

Accepted. The path matches the installed `src/test-files.ts` rule. The inspected fixture network is `upa-decoy-2026-01`, so a legitimate artifact key contains `decoy`. The poisoned item values instead live under `no/such/`. The correction retains the negative check for item-supplied output identities. No other existing test file was changed, and no planned tests or runner configuration were removed or disabled in the diff.

No Nits retained. No grants or live model operations were needed. Verdict: **fix**, requesting check.repair for F1.

## check.repair — 2026-10-27

Entry head remains `d33babf79387c790935af8f3f2db52d6da015c4f`, base `8d960a4616dfd261e9e10b00b35160f2b9133134`. Read both initial reviews. A has no Fixes. B's F1 is the only blocking finding. A's N1-N3 remain Nits and are not expanded into repairs.

### Handed to A

- **F1 — test-expectation correction exception.** The existing `unit-outcomes.test.ts` fixture writer emits an OS-absolute `output_dir` (`dir + '/out'`, line 49) while its artifacts are written directly under that OS directory. `unit-outcome-consumers.test.ts:314` does the same for the dispatch fixture. Removing the evaluator's bypass in favor of the locked `resolveOutputDir` contract repo-roots those declared keys. Completing F1 therefore requires correcting those existing fixture assumptions, which check.repair explicitly reserves for A. Keep the resolver contract and the scenarios' assertions about disposition, freshness and retries. The implementation report already identifies this fixture conflict as the reason the bypass was kept.
- **F1 / criterion 5 — missing-case exception.** The existing Bun runner can run the missing case in `unit-path-authority.test.ts`. Its current final case excludes only the old `resolvePath(` spelling and passes with the new `isAbsolute(outputDir)` bypass. A must add the criterion-5 case that catches the remaining base-selection branch, show it red on the handed-off head, and green after the repair. No new proof machinery is required.

No independent Fix remains that B can complete without those exceptions. No product or test file was changed, no repair commit was made, and no partial repair is claimed. Existing proof remains evidence for the unchanged head, with F1 still open. The earlier full-command head/retry/base regression evidence and failed lifecycle filing remain recorded above. The GitHub filing failure does not gate a done-criterion and is not a new operator-only product finding.

Scope evidence:

```text
check repair-B-inputs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-repair-B-inputs-1793134418064-1603775.log
check repair-B-handoff-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-repair-B-handoff-scope-1793134432073-1604734.log
```

Both logs were read back through `akrogon log`. `akrogon verify` exited 0, reusing receipt `5a5b379c-4933-47c6-a701-a8d3aa635989` for unchanged tree `1c5ac24d481e053f7d7e8ddcd6b18d8611950d9f`. The worktree remains clean. Destination: **check.fix**, slot A, to complete F1 and its criterion-5 proof.

## Re-check after check.fix — 2026-10-27

Prior reviewed head: `d33babf79387c790935af8f3f2db52d6da015c4f`.
Reviewed repair head: `ba847c1d85f147168193c4ecd4a8d747db119fb3`.
Base remains `8d960a4616dfd261e9e10b00b35160f2b9133134`. The branch was not refreshed. Reviewed only the two added commits, `8a56550e2cb3f9c7e484d2008ddeef77bc02bec8` and `ba847c1d85f147168193c4ecd4a8d747db119fb3`. No code changed in this review.

### Earlier finding

**F1 resolved.** `unitPathOf` now calls `resolveOutputDir` unconditionally, and the unused `isAbsolute` import is removed. The added criterion-5 assertion is red on the prior implementation and green after the repair. The behavioral OS-absolute case passes before and after, as A explicitly reports. This is a structural contract repair, not evidence of a previously failing runtime outcome.

B's earlier prediction that existing fixture expectations needed correction was wrong and is withdrawn. The unchanged regression tests pass after removing the redundant branch. The missing criterion-5 assertion was the necessary handoff to A.

### F2 — The new test leaks a directory outside the managed temporary root

Location: `.claude/hooks/tests/unit-path-authority.test.ts:458`.

Real source: running the planned criterion command, `bun test ./.claude/hooks/tests/unit-path-authority.test.ts`, executes the newly added OS-absolute case. It calls `fs.mkdtempSync(path.join('/var/tmp', 'upa-osabs-'))`. The only teardown resets the repo cache and removes `scratch.root`; it never removes this separately allocated directory. The fixed `/var/tmp` allocation also bypasses the command's `$TMPDIR`.

Consequence today: each normal test run leaves an actual host directory behind, outside both scratch cleanup and run-check's managed temporary root. Before the diagnostic run, `/var/tmp/upa-osabs-zuzzKt`, `/var/tmp/upa-osabs-YTMwr0`, and `/var/tmp/upa-osabs-C5ZOmV` were present. A real complete six-test run then created `/var/tmp/upa-osabs-p7t4Vd` and exited 0 without removing it. This violates the check-issue temporary-root and fixture-cleanup contract. The diagnostic wrapper returned 1 for the leak, removed only its newly created empty directory, and confirmed that directory absent. The three pre-existing directories remain identified for the repairing seat to remove safely.

Repair the new allocation so no directory is left outside owned cleanup on success or failure, preferably avoiding the unnecessary external allocation. B can repair fixture allocation/teardown without changing expected outcomes. This is introduced by the repair and does not reopen an earlier Nit. No new machinery or operator action is needed.

Evidence, read back through `akrogon log`:

```text
check recheck-B-live: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-recheck-B-live-1793134916271-1723902.log
check recheck-B-fixture-cleanup: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-recheck-B-fixture-cleanup-1793134944334-1727900.log
```

Diagnostic result:

```json
{"test_exit":0,"leftovers":["/var/tmp/upa-osabs-p7t4Vd"]}
{"diagnostic_cleanup_absent":true}
```

### Repair proof and trailers

Read back the current criterion, regression, typecheck and fail-before logs. The criterion run includes all six cases and 46 assertions. The planned eight-file regression run completes 191/191 with no filtering; the previously failing phase-advance case is green in that run. All current proof follows the latest test and implementation changes. No proof-command replacement is involved.

```text
check checkfix-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-checkfix-red-1793134737028-1665689.log
check checkfix-upa: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-checkfix-upa-1793134814436-1696333.log
check checkfix-regressions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-checkfix-regressions-1793134823902-1696788.log
check checkfix-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-checkfix-typecheck-1793134832306-1699642.log
```

`akrogon verify` exited 0, reusing receipt `2bfcf1bb-aca4-41d1-9990-af35c9ecafb4` for tree `e292aa0d9ef1d620a87ef0f8bce35da39340b287`. The separate cleanup diagnostic remains red for F2; the configured receipt does not prove cleanup.

New trailer on `8a56550e2`:

```text
Test-Change: .claude/hooks/tests/unit-path-authority.test.ts — check.fix criterion-5 missing case handed by B: the existing source case excluded only resolvePath(, letting the new isAbsolute(outputDir) arm pass
```

Accepted against the criterion-5 handoff. It adds assertions/cases and removes none of the existing coverage. The earlier accepted trailer is unchanged. No AREA or other documentation file changed, and no documented behavior changed.

Verdict: **fix** for F2 only, requesting **check.repair**. F1 and its proof are accepted. No Nits retained. No grant use, operator-only finding or additional lifecycle filing is needed in this re-check.

## check.repair F2 — 2026-10-27

Entry head: `ba847c1d85f147168193c4ecd4a8d747db119fb3`. Repaired head: `9e1d22261429c9d2cb13548df5be645292fec7a0`. Base unchanged: `8d960a4616dfd261e9e10b00b35160f2b9133134`.

**F2 repaired.** Removed the external allocation entirely. The fixture derives a unique absolute sibling key from its existing scratch directory without creating that sibling. Every artifact, manifest, log and mirrored output remains inside scratch and uses its existing teardown. This also prevents the external leak on an assertion failure, without another cleanup path. The output and freshness expectations are unchanged. No production code or other test file changed.

Commits:

- `f1dfdec5418b6847fc152eb30994c30ad51f1c34` adds the single reproduction assertion to the affected test: the declared external base must remain absent. It fails on the unrepaired fixture with `/var/tmp/upa-osabs-jGBSxJ`, expected false, received true.
- `9e1d22261429c9d2cb13548df5be645292fec7a0` replaces `mkdtempSync('/var/tmp/...')` with the declared sibling key and corrects the affected comment. The same six-test command passes with 47 assertions.

Both commits carry `Test-Change: .claude/hooks/tests/unit-path-authority.test.ts` trailers citing F2's real criterion-run leak. No existing assertion was deleted or weakened. A search of the affected file found no other external allocation; its remaining fixture directory is owned by `createScratchRepo` and its registered `afterAll` cleanup. F1 remains resolved.

Evidence, read back through `akrogon log`:

```text
check repair-B2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-repair-B2-red-1793135081578-1760684.log
check repair-B2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-repair-B2-green-1793135099943-1769258.log
check repair-B2-cleanup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-repair-B2-cleanup-1793135109819-1772405.log
check repair-B2-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-repair-B2-typecheck-1793135112241-1772406.log
check repair-B2-clean-old: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-repair-B2-clean-old-1793135100094-1769766.log
```

The unchanged cleanup diagnostic that was red in review is now green on the committed repair: real test exit 0, `leftovers: []`. The planned criterion command written by A passes on the repaired fixture and proves all five leaf criteria. Its six cases were rerun after the latest fixture and assertion changes. The prior 191/191 regression evidence is retained for the unchanged production modules, regression files and their inputs. Typecheck was rerun for the changed test file.

Removed only the four identified empty leaked directories with `rmdir`: `/var/tmp/upa-osabs-zuzzKt`, `/var/tmp/upa-osabs-YTMwr0`, `/var/tmp/upa-osabs-C5ZOmV`, and the red reproduction's `/var/tmp/upa-osabs-jGBSxJ`. Explicit existence checks confirmed all four absent. A subsequent listing found no `upa-osabs-*` directories in `/var/tmp`.

No `Handed to A` items, operator-only findings, grants, retained resources or Nits remain. No documentation change is needed.

Final verification: `akrogon verify` exited 0 on committed head `9e1d22261429c9d2cb13548df5be645292fec7a0`, reporting `verify leaf 9e1d22261429c9d2cb13548df5be645292fec7a0: green`. No merge checks were run in this pass. F1 and F2 are resolved. Destination: **merge**, slot B.

## Merge attempt red — 2026-10-28

Attempt: `e48cb23c-e834-417a-81ec-f883d63b97bd`. Wake: `red`. Rejected verify run: `d6c0e075-5d70-41ed-a30a-ea97240d1924`.

Prior reviewed base/head: `8d960a4616dfd261e9e10b00b35160f2b9133134` / `9e1d22261429c9d2cb13548df5be645292fec7a0`.
Rebase target and rejected run base: `713182777f99969486c04b98fb63b62845edf1c7`.
Applied top and rejected run head: `80975a38d75b75974bcaf194624648f2a97be7e0`.

The command already applied the rebase. HEAD matches the supplied top and the worktree is clean. B fetched nothing, rebased nothing and changed no code. B computed `git range-diff 8d960a4616dfd261e9e10b00b35160f2b9133134..9e1d22261429c9d2cb13548df5be645292fec7a0 713182777f99969486c04b98fb63b62845edf1c7..80975a38d75b75974bcaf194624648f2a97be7e0`: all nine commits replayed with equivalent patches, apart from the surrounding upstream renderer-pin comment context on the producer commit. No manual conflict resolution was performed.

### Rejected check

Orchestration: `akrogon verify --attempt e48cb23c-e834-417a-81ec-f883d63b97bd`.
Receipt command, exactly as invoked: `bun run framework:verify`, exit **1**. The run record confirms scope `merge`, base and head above, and a completed run (`pending: false`). The cheap stage passed. The core stage has three actual failing tests, distinct from expected-failure fixture messages. Read the kept log through `akrogon log`:

```text
check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-verify-1793146041643-4020240.log
```

### F3 — Criterion-1 fixture violates the current build-record schema

Source: the configured `hooks:selftest` run executes `unit-path-authority.test.ts`, whose `seedNetwork` writes only `{built_at: ...}` into `07-build/build-record.json` (line 122). On the rebased tree design-prep reads the typed build record and refuses it. The real CLI exits 1 before the test reaches recording or phase closure, so brief criterion 1 is unproven on this tree.

```text
BuildRecordHalt: BUILD_RECORD_INVALID: _schema_version: expected 1.0.0, got undefined
unit-path-authority.test.ts:177:75
(fail) design-prep + evaluator + advance-phase: manifest unit is the only identity
```

A must update the built-site fixture to the live build-record contract while preserving the complete/current and advance-phase expectations. The failure is in this leaf's added criterion test, so it is not classified as an unrelated base failure.

### F4 — Dispatch regression fixture supplies the wrong manifest coordinates

Source: the same configured `hooks:selftest` run executes `dispatch-outcome.test.ts`, case `qualified blueprint handoff passes progression and records units resolved`. Its fixture writes the artifact at `<manifestDir>/u1.md`, declares `output_dir: out`, and puts the repo-relative `.temp/identity-batch/u1.md` in the manifest unit's `path`. It separately puts the absolute artifact path in the handoff item. The removed item overlay previously masked that mismatch. The manifest-authoritative evaluator now resolves the manifest's declared path under `out`, where the fixture did not write the file.

```text
dispatch-outcome.test.ts:365:26
Expected to contain: "complete"
Received: [ "unresolved" ]
(fail) completeDispatch outcome evaluator > qualified blueprint handoff passes progression and records units resolved
```

This blocks the configured merge check and is causally connected to the leaf's evaluator change. A must make the fixture manifest/output agree with design Q1's output_dir-relative unit path rule, preserving the qualified-blueprint progression and resolved-outcome assertions.

### F5 — Package-log fixture declares an absolute manifest unit path

Source: the configured `test:homepage-design` run executes `.claude/skills/design-satellite-homepage/test/package-log.test.ts`. Its manifest has `output_dir: scenario` and `units[0].path: packageManifest`, where `packageManifest` already includes the absolute scenario directory. The old absoluteness shortcut accepted that spelling. Resolving the manifest unit relative to output_dir now repeats the directory and the real evaluator returns unresolved.

```text
package-log.test.ts:58:35
Expected: "complete"
Received: "unresolved"
(fail) the instructed design and repair logs complete with every package file fingerprinted
```

A must correct the fixture's declared coordinates under Q1 while retaining the complete disposition and every-package-file fingerprint assertions. This is another direct consequence of removing the old path shortcut, not evidence of an unrelated base failure.

### Handoff

These failures require corrections of existing fixture assumptions/expectations. The merge skill reserves those corrections for A. No mechanical merge repair is made. The failures have demonstrated causes in the leaf's changed tests/evaluator, so the unrelated-red retry/known-red path does not apply. The failed merge check has not been cleared or bypassed, and no push or merged call was made.

A should reproduce the rejected head through run-check using the narrow file scopes, retaining the isolated runner semantics:

```sh
akrogon run-check --name merge-red-hook-fixtures -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/unit-path-authority.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts
akrogon run-check --name merge-red-package-log -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/package-log.test.ts
```

These are the handoff reproduction commands, not additional runs claimed by B. Record their red result on the rejected head and green result after repair, together with the exact command/arguments and both base/head pairs, in `implementation/report.md`. Keep the configured runner's pinned Bun semantics. No whole merge-suite run through run-check is requested.

Inspection evidence:

```text
check merge-B-red-paths: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-B-red-paths-1793146077170-93896.log
check merge-B-run-record: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-B-run-record-1793146087233-94189.log
check merge-B-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-B-cause-1793146100594-94464.log
```

F1 and F2 remain resolved. F3-F5 are routed to **check.fix**, slot A, under this merge attempt. No operator-only blocker, grant use or broadcast applies.

## Re-check F3-F5 after merge check.fix — 2026-10-28

Rejected merge head and repair baseline: `80975a38d75b75974bcaf194624648f2a97be7e0`.
Reviewed repaired head: `439a70c4034169e0e4a3e6c415ea042a23737b35`.
Base remains `713182777f99969486c04b98fb63b62845edf1c7`. No further refresh or rebase occurred. Reviewed only the three fixture repair commits above that baseline. Worktree clean; B made no code changes or commits.

### Finding disposition

- **F3 resolved**, `8643cba6b2389ff3e6e878d31a27c95f6db1b8c7`: the built-site fixture now satisfies the current build-record reader and supplies the existing sitemap fixture required by design-prep. The real producer/evaluator/advance-phase case passes, preserving spec tamper/restore and all completion/currency assertions.
- **F4 resolved**, `af105568f33bffd6025dc3db15bbe8a9dce63b65`: the dispatch fixture writes `<manifestDir>/out/u1.md` and declares `path: u1.md` under `output_dir: out`. Qualified-blueprint progression, complete outcome and no-unresolved assertions remain unchanged.
- **F5 resolved**, `439a70c4034169e0e4a3e6c415ea042a23737b35`: the package-log fixture declares `output_dir: '.'` and `path: site-design/manifest.json`. The original complete-disposition assertion and exact fingerprint assertion over every package file remain unchanged for both instruction templates.

All changes are fixture setup corrections supported by the current schema, Q1's coordinate contract and the recorded real failures. No production behavior, runner configuration, assertion or case was removed or weakened. The repaired setup still uses existing fixture cleanup. No documented behavior changed, and no AREA file changed. F1/F2 remain resolved. No new Fix or Nit is retained.

### Rejected-run reproduction and current proof

The rejected configured command remains `bun run framework:verify`, run `d6c0e075-5d70-41ed-a30a-ea97240d1924`, base `713182777f99969486c04b98fb63b62845edf1c7`, head `80975a38d75b75974bcaf194624648f2a97be7e0`. Its exact failing output is recorded in the merge entry above. A's report identifies that rejected base/head, the reproduced `BUILD_RECORD_INVALID`/unresolved results, the same narrow rerun scopes and their green results on `439a70c40` with unchanged base. B read all four reproduction logs:

```text
check merge-red-hook-fixtures: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-red-hook-fixtures-1793146210958-148686.log
check merge-red-package-log: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-red-package-log-1793146215914-156848.log
check merge-red-hook-fixtures-fixed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-red-hook-fixtures-fixed-1793146377672-236673.log
check merge-red-package-log-fixed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-red-package-log-fixed-1793146377861-237326.log
```

Red runs reproduce the same three named failures. Green runs follow the latest edits to all three files, with 27/27 hook tests and 1/1 package-log tests. No proof-command replacement, filtering or changed expectation is used to clear a failure.

A's narrow runs used Bun 1.4.4. To confirm the merge runtime as well, B installed through the configured lock-protected setup, confirmed local pinned Bun `1.4.3-canary.1+620b50f6a`, and ran these exact commands on the repaired head:

```sh
./node_modules/.bin/bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- ./node_modules/.bin/bun test --timeout=30000 --isolate ./.claude/hooks/tests/unit-path-authority.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts
./node_modules/.bin/bun test --isolate ./.claude/skills/design-satellite-homepage/test/package-log.test.ts
```

Both pass: 27 tests / 109 assertions, and 1 test / 4 assertions, respectively. Logs read back through `akrogon log`:

```text
check recheck-B345-pinned-hooks: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-recheck-B345-pinned-hooks-1793146473134-260642.log
check recheck-B345-pinned-package: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-recheck-B345-pinned-package-1793146472380-260644.log
```

`akrogon verify` exited 0 and reused receipt `90b81d94-0965-478a-8e59-bf3876a2793e`, tree `fe5cfc3d670fc08f7c0ace950417e93427f61a9a`. The current cheap-check log is `implementation/check-cheap-1793146412972-241813.log`, read back. This establishes the configured leaf checks; full merge verification belongs to the next merge attempt and is not claimed cleared here.

### New Test-Change trailers

Each corrected existing test file has its own trailer and repair commit:

```text
Test-Change: .claude/hooks/tests/unit-path-authority.test.ts — merge red: BuildRecordHalt BUILD_RECORD_INVALID _schema_version expected 1.0.0 in the real design-prep run (review-B F3)
Test-Change: .claude/hooks/tests/dispatch-outcome.test.ts — merge red: qualified blueprint handoff recorded unresolved because the manifest path resolved under out/ (review-B F4)
Test-Change: .claude/skills/design-satellite-homepage/test/package-log.test.ts — merge red: evaluator returned unresolved for the doubled absolute path (review-B F5)
```

Accepted. All paths match the installed test-file rule, all cited sources are the inspected merge failures, and the diffs correct fixture inputs without weakening their original outcomes. Earlier trailers remain accepted.

Verdict: **ready**. F1-F5 are resolved. No operator action, grant use, retained fixture or reusable Nit remains. Request **merge**, slot B.

## Merge attempt 4bb2eda3 red — 2026-10-28

Attempt: `4bb2eda3-5c39-46a6-957c-46bc3b41fbb9`. Wake: `red`. Rejected verify run: `a6234f4f-c1cd-426c-8795-f8f7baeeaea8`.
Prior reviewed base/head: `713182777f99969486c04b98fb63b62845edf1c7` / `439a70c4034169e0e4a3e6c415ea042a23737b35`.
Rebase target/rejected base: `26978b8a86c39a314ae41a7296df0331b3e91db9`.
Applied top/rejected head: `724fd692bb2ba5ed5e3aa2bb3d7ed953524b85bf`.

The command applied the rebase. HEAD matches the supplied top and the worktree is clean. B did not fetch, rebase, edit code or commit. B computed `git range-diff 713182777f99969486c04b98fb63b62845edf1c7..439a70c4034169e0e4a3e6c415ea042a23737b35 26978b8a86c39a314ae41a7296df0331b3e91db9..724fd692bb2ba5ed5e3aa2bb3d7ed953524b85bf`: twelve commits replayed equivalently, with surrounding context changes on the producer commit from the upstream directions validation/emitPlanOnly refactor. No manual conflict resolution occurred.

### Rejected check

Orchestration: `akrogon verify --attempt 4bb2eda3-5c39-46a6-957c-46bc3b41fbb9`.
Configured command, exactly as invoked: `bun run framework:verify`, exit **1**. The completed run record binds that command to the rejected base/head above. Read the recorded output using:

```sh
akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-verify-1793164037500-3850671.log
```

The only actual test failure is the criterion-1 integration case in `hooks:selftest`: 4602 pass, 1 fail across 305 files. The failed command ends with `framework:verify:core` and `framework:verify` exit 1. No passing receipt or completed merge is claimed.

### F6 — Criterion fixture seeds directions that fail the current gate

Source: the configured hook suite runs this leaf's `.claude/hooks/tests/unit-path-authority.test.ts`. `seedNetwork` writes `homepage-directions.json` with `{site_id: SITE, direction: 'direct', kinds: {}}` while it also seeds a sitemap with page kinds. The rebased design-prep now runs `validateHomepageDirections` before emitting site units. That validator requires a non-empty idea for each sitemap page kind. The empty map is refused and `emitPlanOnly(validation.violations)` emits a network-plan-only manifest.

The real design-prep CLI exits successfully, but the test cannot find its required site unit:

```text
unit-path-authority.test.ts:212:60
error: manifest units: [{"unit_id":"network-plan","unit_type":"network-plan","path":"00-network/homepage-directions.json","spec_path":"seo/satellite-network/upa-net-2026-01/00-network/homepage-design-specs/network-plan.yaml","status":"pending"}]
Received: undefined
(fail) design-prep + evaluator + advance-phase: manifest unit is the only identity
```

Consequence: brief criterion 1 does not reach site recording, currency or phase closure on the integrated tree, and the configured merge check blocks. This is a concrete failure of this leaf's own criterion fixture, not an unrelated base failure. The unrelated-red rerun/known-red procedure does not apply.

A must seed valid homepage directions under the current gate for every page kind in the existing sitemap fixture, preserving the site-unit, complete/current, tamper/restore and advance-phase assertions. Do not weaken the validator or accept a network-plan unit as proof of the site outcome. The repair is a fixture-assumption correction, reserved to A by the merge skill. F1-F5 remain resolved.

Suggested narrow reproduction on the rejected head, through run-check and the pinned merge runtime:

```sh
akrogon run-check --name merge-red-directions-fixture -- ./node_modules/.bin/bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- ./node_modules/.bin/bun test --timeout=30000 --isolate ./.claude/hooks/tests/unit-path-authority.test.ts
```

This is a handoff command, not a run claimed by B. A records red on rejected head `724fd692bb2ba5ed5e3aa2bb3d7ed953524b85bf` and green after repair, with exact command/arguments and both base/head pairs, in `implementation/report.md`. Full merge verification remains owned by `akrogon verify --attempt`, not run-check.

Inspection evidence:

```text
check merge-B2-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-B2-context-1793164064025-4145461.log
check merge-B2-surface: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-B2-surface-1793164070974-4145640.log
check merge-B2-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-B2-cause-1793164080744-4145830.log
```

Destination: **check.fix**, slot A, for F6. No mechanical merge repair, push, operator-only blocker, grant use or broadcast applies.

## Re-check F6 — 2026-10-28

Repair baseline/rejected head: `724fd692bb2ba5ed5e3aa2bb3d7ed953524b85bf`.
Reviewed head: `228519c31488a89aee1027380fc942643849350b`.
Base remains `26978b8a86c39a314ae41a7296df0331b3e91db9`. No further refresh or rebase occurred. Reviewed only the single fixture repair commit. Worktree clean; no code changed in this review.

**F6 resolved.** The directions fixture now supplies non-empty ideas for home, about, article and contact, exactly the page kinds in its existing sitemap. The real validator and design-prep remain unchanged. All site-unit, complete/current, spec-tamper/restore and advance-phase assertions remain unchanged. The correction follows the current directions contract and preserves the original criterion outcome. F1-F5 remain resolved. No new Fix or Nit found.

The implementation report records the rejected `bun run framework:verify` command, rejected base/head, network-plan-only failure, narrow reproduction command and repaired-head green result. Read both narrow logs through `akrogon log`: the pinned merge runtime `1.4.3-canary.1 (620b50f6a)` reproduces the absent-site failure before repair and passes all six cases / 47 assertions after the latest fixture edit.

```text
check merge-red-directions-fixture: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-red-directions-fixture-1793164145415-4172914.log
check merge-red-directions-fixed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-lane/unit-path-authority/implementation/check-merge-red-directions-fixed-1793164156250-4189017.log
```

The narrow invocation is the previously handed-off command:

```sh
./node_modules/.bin/bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- ./node_modules/.bin/bun test --timeout=30000 --isolate ./.claude/hooks/tests/unit-path-authority.test.ts
```

The rejected configured run's full base/head and exact failure remain recorded in the preceding merge entry. There is no proof-command correction, skipped case, removed assertion or validator weakening. The earlier failures reproduce on the rejected head rather than an unrelated base.

`akrogon verify` exited 0, reusing receipt `10764784-49b9-4415-8e15-6c4f0900af55` for tree `1ff31805e664b42befe4d3b5f963c71fced8f524`. Read the current cheap log `implementation/check-cheap-1793164181131-4603.log`. Full merge verification remains pending the next merge attempt.

New trailer on `228519c31488a89aee1027380fc942643849350b`:

```text
Test-Change: .claude/hooks/tests/unit-path-authority.test.ts — merge red: manifest carried only network-plan because empty kinds failed validateHomepageDirections (review-B F6)
```

Accepted. The existing test path matches the installed rule, the cited source is the recorded merge failure, and only fixture data changed. No documented behavior or AREA file changed. No operator action, grant use, retained resource or reusable Nit remains.

Verdict: **ready**. F1-F6 resolved. Request **merge**, slot B.
