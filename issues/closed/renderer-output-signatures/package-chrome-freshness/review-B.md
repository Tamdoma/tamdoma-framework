# Review B: package-chrome-freshness

Date: 2026-10-29. Phase: check.review. Verdict: ready.

Base: `bdea35f0c69d44a120d3f9b98019ae055b9a6261`.
Reviewed head: `c8c4209000c699361ecee2f3117c18f96f34ee0f`.

## Findings

No Fixes or Nits. Reviewed the complete three-file diff against the brief, binding design decisions, plan and implementation report. No peer review was read. No code or tests were changed during review.

The chrome hash is now the file-byte SHA256 for package and non-package sites. The exemption checks both package presence and the stored EMPTY hash, and skips only chrome. Other input keys and site_url still report drift. Missing chrome still hashes EMPTY as the design explicitly permits. The package pins for variant_assignment and chrome_plan and the design hash branch remain unchanged.

Traced the real producer in render-sites.ts through currentBuildInputHashes and writeBuildRecord. Approval resolve-gate.ts, deploy preflight and snapshot republish all consume staleBuildInputs, so they receive the same migration rule. No separate production comparison of input_hashes.chrome bypasses it.

Opened docs/reference-index.md, the skills area, dev-render-satellite/SKILL.md and the fixture-network README. No documented behavior changed. No AREA.md or lesson-list changes occur in the diff.

## Verification

- E1. Read back the planned red proof with akrogon log: `check build-record-criteria: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-build-record-criteria-1793296268010-1862032.log`. The new package case fails because the base records EMPTY instead of the file hash. This is the brief's actual package-render input defect.
- E2. Read back the implemented proof: `check build-record-implemented: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-build-record-implemented-1793296400046-1907377.log`. The exact planned command, `bun test --isolate ./.claude/skills/_shared/libraries/build-record.test.ts`, reports 16 pass, 0 fail. It covers all three criteria, pre-key records, other-key drift and site_url drift. The test and its helpers were last changed in 31937cffc, before this run. The only later change is the independent audit-evidence manifest, so this proof remains current.
- E3. Read back the plan's deliberate-break logs for package-blind skip, absent skip, record-only skip, early-return skip and constant EMPTY hashing. Their failures match the conditions claimed in the plan. Existing non-package assertions were preserved. No planned test, filter, runner setting or dependency configuration was disabled or changed.
- E4. Read back the initial configured-check failure: `check-cheap-1793296425592-1916215.log` reports CHAIN_EVIDENCE_MISMATCH on build_input_hashes.chrome. Traced chainEvidenceInputs, evidenceKeyForSite, selective capture and the replay check. The hash change necessarily invalidates all three recorded keys. The manifest changes only capture metadata, chrome hashes and the derived keys, matching the documented capture command. Each new chrome hash equals the corresponding existing content.chrome_json hash. No acceptance rule or tool result was weakened.
- E5. Read back the final configured-check log, `/home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-cheap-1793297007736-2158386.log`, including the successful satellite fixture consumer. Confirmed its completed leaf verify receipt on the exact reviewed head: run `9a8774bb-f7f8-4c70-910c-892021ddebf4`, setup 0, cheap 0. Receipt evidence: `check review-b-current-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-review-b-current-receipt-1793297126372-2183611.log` (read back with akrogon log). No rerun was needed for unchanged code with current passing evidence.

Inspection evidence, read back with akrogon log: `check review-b-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-review-b-inventory-1793297043509-2175450.log` and `check review-b-final-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-review-b-final-contracts-1793297093284-2178821.log`. The worktree is clean, HEAD is unchanged, and git diff --check passes. Missing guessed inspection paths were corrected during review and were not product or test failures.

## Test-Change trailers

Both changed existing test paths match src/test-files.ts. Listed from base..HEAD:

1. T1, 31937cffc: `Test-Change: .claude/skills/_shared/libraries/build-record.test.ts — adds makePackageSite plus four package-chrome cases in the staleBuildInputs group; red on base for the new criterion (chrome slot is pinned EMPTY today), green only under the planned decision; no existing expectation changed.` Accepted. Adds brief-criterion cases without changing existing assertions, with red-before/green-after evidence above.
2. T2, c8c420900: `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json — re-recorded by chain-evidence:capture after the build-record chrome change moved the bound input; no expectation semantics changed.` Accepted. The realistic source is the actual fixture consumer's recorded CHAIN_EVIDENCE_MISMATCH. The capture/replay contract and successful current-head configured check support the recording update.

## Operator actions

None. No live operation, paid call or fixture creation was needed during review. No reusable Nits remain to record.

## Disposition

Requested destination: merge, verdict ready, slot B. The phase command's result determines whether the leaf moves or waits for slot A.

## Merge B, 2026-10-29

Attempt: `9d4ee422-5d69-4191-a205-c1011395ebe2`, solo.
Prior reviewed base: `bdea35f0c69d44a120d3f9b98019ae055b9a6261`.
Prior reviewed head: `c8c4209000c699361ecee2f3117c18f96f34ee0f`.
Fetched rebase target: `bee577fdb5bfda10a32803dfddd0fd693988f3e2` (`origin/main`).
Resolved head: `afbc07e627b92dacde789412c6facd4ee5778d12`.

The sole conflict was audit-evidence/manifest.json: main's renderer 1.13.3 recording and this leaf's real chrome hashes both changed the evidence keys. Resolved using main's manifest as the capture input, then the existing `bun run chain-evidence:capture` regenerated every state against the combined code. All three states ran live local lighthouse/blepsis audits. No paid model or remote mutation was required, and readiness.yaml grants is empty. The capture's existing finally cleanup completed successfully. Only the manifest changed, retaining main's renderer version and upgrade input plus this leaf's chrome hashes. No expected tool result or acceptance rule changed.

Read-back evidence:

- M1. `check merge-b-capture: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-merge-b-capture-1793297673045-2205178.log`: site-1, site-2 and site-2-repair captured.
- M2. `check merge-b-rebase-finish: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-merge-b-rebase-finish-1793297679026-2290618.log`: rebase completed, original Test-Change trailers retained.
- M3. `check merge-b-retired-lessons: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-merge-b-retired-lessons-1793297679169-2290816.log`: installed removeRetiredLessons helper returned none.
- M4. `check merge-b-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-merge-b-range-diff-1793297688310-2291550.log`, command `git range-diff bdea35f0c69d44a120d3f9b98019ae055b9a6261..c8c4209000c699361ecee2f3117c18f96f34ee0f bee577fdb5bfda10a32803dfddd0fd693988f3e2..afbc07e627b92dacde789412c6facd4ee5778d12`: test and product commits unchanged, recording commit changed only for the combined capture metadata and keys. Worktree clean.

Merge verification follows on the resolved head. Read the owner ISSUE.md and both leaf briefs before landing. A's N1 is a deferred documentation-precision concern, with no product Fix or operator action.

### Merge verification red: handed to A

Invocation: `akrogon verify --attempt 9d4ee422-5d69-4191-a205-c1011395ebe2`.
Recorded failing command: `bun run framework:verify`, exit 1.
Run: `2aceca48-ac87-4f3e-ae0e-26ddb4cb9758`.
Rejected base/rebase target: `bee577fdb5bfda10a32803dfddd0fd693988f3e2`.
Rejected head: `afbc07e627b92dacde789412c6facd4ee5778d12`.
Receipt: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-verify-1793297974714-2303700.log`.
Final result: `verify merge afbc07e627b92dacde789412c6facd4ee5778d12: red`.
Read the completed log with akrogon log. Receipt confirmed by `check merge-b-red-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-merge-b-red-contract-1793298003666-2528936.log`, also read back.

1. F1, blocking expectation correction. The real configured `test:audit-satellite-network` suite runs `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts && bun test --isolate ./.claude/skills/test-audit-satellite-network/test/`. Its all-kind-review.test.ts:288 includes chrome in the list required to match a source-text hasSitePackage gate. The current failure is `chrome hash must be gated on hasSitePackage`, expected true, received false, at line 290, test `build-record stops hashing pooled assignment files for package sites`. This expectation contradicts brief criterion 1 and plan D1: package chrome must hash the actual file. The intended product change removes that gate and makes this old guard fail the merge today. A must correct the outdated chrome expectation while preserving coverage for the two still-pinned pooled inputs. Reproduce with the narrow command `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` on the rejected head before correction, and record the passing run after. Source for the existing-test change is this leaf's brief criterion 1 and the actual configured-suite failure, not a new requirement. B changes no test expectation at merge, so this belongs to A under the merge skill's explicit exception.
2. F2, additional red result, cause unproven. `test:cf-workers-deploy` ran `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts`. Test `capture enforces its settle bound while a load handler blocks page tasks` failed at deploy-core.test.ts:10206: elapsedSinceHang expected less than 1800, received 2168. Suite result: 574 pass, 1 fail. No leaf change touches this test or capture implementation. No base-red or flaky disposition is claimed without retry/base evidence.
3. F3, additional red result, cause unproven. `test:satellite-network` ran `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`. Test `font gate at the browser boundary > a valid font the pages use passes the gate` failed in chain-capture-font-gate.test.ts:154 via capture-chain-evidence.ts:191: `CHAIN_FONT_REFUSED site-2`, browser navigation failed with `Timeout: Target.getTargets`, code cdp_timeout, timeoutMs 15000. Suite result: 184 pass, 1 fail. The combined fixture capture passed before this full run, but that does not clear this red result. No base-red or flaky disposition is claimed.

The verify run has a direct cause in the leaf diff (F1), so the unrelated-red whole-run retry rule does not apply to this run. No mechanical repair can correct F1 within B's merge authority. No merge gate or push was attempted after the red result. Requested phase: check.fix for A to correct F1 and resolve or classify F2/F3 with current evidence. The final phase command result determines the actual move.

## Re-check B, 2026-10-29, round 1

Verdict: ready. No new Fixes or Nits introduced by the repair.

Repair baseline/rejected head: `afbc07e627b92dacde789412c6facd4ee5778d12`.
Reviewed head: `2d6e813f3d00880c9bec5e9754b76ab1a2388fa3`.
Rejected and handed-off base: `bee577fdb5bfda10a32803dfddd0fd693988f3e2`.

Computed `git range-diff bee577fdb5bfda10a32803dfddd0fd693988f3e2..afbc07e627b92dacde789412c6facd4ee5778d12 bee577fdb5bfda10a32803dfddd0fd693988f3e2..2d6e813f3d00880c9bec5e9754b76ab1a2388fa3` independently. The three previously reviewed commits are identical. The sole added commit is 2d6e813f3, changing only all-kind-review.test.ts. No refreshed main commits or new conflict resolutions need review. Evidence, read back with akrogon log: `check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-recheck-b-repair-diff-1793298358212-2575721.log`.

### Earlier findings

1. F1 resolved. The outdated chrome entry is removed from the pooled-pin guard and its comment is corrected. The same assertion still checks variant_assignment and chrome_plan. Existing build-record criterion tests independently check package chrome's actual byte hash and chrome-only staleness, so no required behavior loses coverage. Read back `check repro-all-kind-review: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-repro-all-kind-review-1793298072881-2534904.log` and `check all-kind-review-fixed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-all-kind-review-fixed-1793298077681-2535092.log`. The same command, `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`, reproduces the rejected-head failure, then reports 15 pass, 0 fail after the final test edit. This is an expectation correction supported by brief criterion 1, not a product or proof-command change.
2. F2 inconsistent. Read back `check retry-deploy-core: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-retry-deploy-core-1793298145736-2536599.log`: 417 pass, 0 fail, including the previously failing settle-bound case. The earlier merge red is retained above. No repair changes the capture implementation, this test or its helpers.
3. F3 inconsistent. Read all three retry logs, retaining both unsuccessful attempts. The first has browser-closed and browser_already_running failures. On the second, the originally failing valid-font case passes while a different fallback-font case fails. The completed final run, `check retry-font-gate-3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-retry-font-gate-3-1793298290260-2553129.log`, reports all 9 tests passing. The unsuccessful logs are check-retry-font-gate-1793298172416-2545307.log and check-retry-font-gate-2-1793298207247-2549577.log in the same implementation directory. These runs demonstrate inconsistent browser outcomes, not a proven leaf product defect or a known-red base result. The repair changes no browser code or test settings.

### Verification and trailers

implementation/report.md's check.fix entry identifies the rejected base/head, failing expectation and prior merge-red record, exact narrow reproducing command, red/green evidence, repaired head, unchanged base, other failure dispositions and final leaf verify result. The preceding merge entry here preserves the full rejected command `bun run framework:verify` and failing output. No proof-command correction occurred.

Confirmed completed leaf receipt `caf4deaf-2fa2-483f-a8fd-73331f97c41d` on the exact reviewed head: setup 0, `bun run framework:verify:cheap` exit 0. Read back its kept log, `/home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-cheap-1793298311902-2560027.log`. Receipt evidence, also read back: `check recheck-b-contracts-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-recheck-b-contracts-receipt-1793298397330-2578327.log`. The changed test's green run follows its final edit, and no later commit changes its helpers. Original planned criterion proof inputs remain unchanged. No tests, runner settings, assertions beyond F1's contradicted expectation, fixtures or dependency configuration were skipped or disabled. No further rerun was needed during this review.

Listed all Test-Change trailers over bee577fdb5..HEAD. T1 and T2 retain their previously accepted text and sources on rebased commits b195ba345c and afbc07e627. New T3 on 2d6e813f3: `Test-Change: .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts — removes 'chrome' from the pooled-pin key list and rescopes the comment; cited source: brief criterion 1 of package-chrome-freshness and the merge verify failure at all-kind-review.test.ts:290; no other expectation changed.` Accepted against the real configured-suite failure and the approved chrome-hashing outcome. The file matches src/test-files.ts through both its test directory and .test.ts basename.

No documented behavior changed in this repair. Reopened the reference index, renderer output documentation and preflight's freshness description. No AREA.md or lesson file changed. No operator action, new reusable Nit, live proof or code edit was required in this pass. Worktree is clean and git diff --check passes.

Requested destination: merge, verdict ready, slot B. This is a passing repair review and leaf receipt, not a green full-merge receipt. The next merge turn must run its configured verification on the integration head before landing.

## Merge B, 2026-10-29, attempt 2

Attempt: `699b8504-19dc-4d96-a1c2-ec800d24efc5`.
Applied top/tested head: `2d6e813f3d00880c9bec5e9754b76ab1a2388fa3`.
Rebase target/built_on: `bee577fdb5bfda10a32803dfddd0fd693988f3e2`.
Command handoff: wake=red, run `87dc193c-1ffd-43a6-a69e-20f8bd9a685d`.
No fetch, rebase or code change made by B on this applied-top pass.

Read the completed command-owned verify log: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-verify-1793298730792-2584523.log`. Failing command: `bun run framework:verify`, exit 1, on the top above. The sole failing test is hooks:selftest's `capture-verify.ts --case record keeps failure evidence at caller and default holders`, capture-failure-mode.test.ts:230,333,411. Its checkout-status snapshot gained `!! seo/`, expected no new entry. Hooks suite result: 4798 pass, 1 fail. The prior corrected audit guard and browser failures are absent from this run's failing-test list.

Judged no cause in this leaf's four-file diff: this test runs the client-voice capture driver's failure cleanup and compares ignored checkout entries, with no dependency on build-record.ts or the audit fixture manifest. Source inspection and changed paths: `check merge2-b-red-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-merge2-b-red-cause-1793298768269-2859579.log`, read back with akrogon log. No claim yet that it is a known-red base failure.

Started the single unchanged-head retry required by Shared endings: `akrogon verify --attempt 699b8504-19dc-4d96-a1c2-ec800d24efc5`, run `48dead8f-9abe-42e4-8697-700f5e2f5a9b`. Read ISSUE.md and both completion-owner leaf briefs during the run. Retry disposition follows below.

Retry completed green on the unchanged head: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-verify-1793299054230-2859910.log`; `verify merge 2d6e813f3d00880c9bec5e9754b76ab1a2388fa3: green`. Read this completed log with akrogon log. The previously failing capture-verify cleanup test passes, and hooks:selftest reports 4799 pass, 0 fail. Both full-run logs are retained above. Disposition: inconsistent, not known-red. No base run or base-red filing applies after this green retry. No code, fixture, runner setting or test expectation changed in this pass.

`akrogon phase package-chrome-freshness merged --slot B --check --attempt 699b8504-19dc-4d96-a1c2-ec800d24efc5` returned `ok`. The tested top is 2d6e813f3d00880c9bec5e9754b76ab1a2388fa3. Completion-owner ISSUE.md and both leaf briefs were gathered before landing. The command-owned final merged call performs the push and records the actual disposition.
