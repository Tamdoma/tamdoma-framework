# audit-blueprint slot B review

- Base `485fb20875ad76bb35002d299238322c1b251d73`
- Reviewed head `111157ac632c172624db4c2b91923d1454dd83ed`
- Verdict `fix`

## Fixes

**F1. The preflight handoff is rejected.** Plan D3, `SKILL.md:133` and `whole-skill-setup.md:46` give setup the site's child directory as `outputs.deliverable_dir`. The subroutine declares the parent audit root as an `outputs_written` directory at line 28. A normal `seo/live-site-audit` preflight consequently fails admission before it can create the run or arm the checkpoint. The real validator with phases parsed from this blueprint and the Buffalo fixture inputs returns `output-parity-mismatch` for the site child and admits the parent as a control. Align the declaration with the intended write authority and prove the blueprint setup handoff is admitted. Hits brief criteria 1–2 and plan D3. `implementation/check-review-b-preflight-handoff-1795239003032-1762118.log`.

**F2. The approval summary omits the task files.** `whole-skill-setup.md:53` copies the plan script's summary verbatim as the checkpoint content. `plan-audit.ts:550` prints the run folder, task counts, spend, caps and fetch URLs. On the Buffalo plan it omits both `tasks/serp.json` and `tasks/business-info.json`, so the operator cannot see which exact files the approval covers from the approval content. Both files exist and are later used by the pull subroutine. Include the actual files in the approval content. Hits design Taken 1 and plan D5. `implementation/check-review-b-approval-summary-1795239062032-1785533.log`.

**F3. The fixture proof bypasses the route handoffs.** `live-site-audit-e2e.test.ts:97,192,221` takes `planAudit().runDir` straight from the function return and calls both commands and the analysis scripts with that path. Deleting the setup log's `run folder:` output or dropping the binding from the pull or analysis route leaves that proof green. Use the existing route and handoff validation helpers to exercise the setup-produced path through both receiving handoffs, with the existing stub transport for the paid commands. The same test generates a sitemap and page HTML in memory at lines 84–114. Design Taken 8 and plan D11 name committed page captures through that stub. Criterion 6's CLI case at line 401 exercises the producer's stderr, and the instruction test checks independent keywords at lines 50–55. The route halt itself needs evidence that it stops and carries through that exact line. Hits brief criteria 2 and 6 and the report's admitted handoff proof gap.

**F4. The rendered charges can disagree with the evidence the model used.** `finalize-fix-list.ts:117` reads `evidence.json` for row ids and line 100 recomputes charges from the live manifests. If a pull resumes while an existing analysis is being finalized, the same `charges/serp` row can say `$0` in the cited evidence while the rendered header says `$0.002`. A replay of the committed SERP recording between writing evidence and rendering produced that difference. Render from `evidence.json` and check each command's fields together in the opening header. The existing test at lines 283–302 checks substrings across the entire file, so it misses a misplaced header or a missing shared field on one command. Hits brief criterion 4 and plan D8. `implementation/check-review-b-charge-snapshot-1795239088709-1793626.log`.

**F5. The analysis instructions omit the search point per fix item.** Design Taken 10 requires the office's search point on each item. A multi-office audit such as Buffalo, Niagara Falls and Sanborn can produce an item following every instruction in `whole-skill-analysis.md:39–45` that omits its search point. `finalize-fix-list.ts:97–99,128–130` prints a list of points in the header and renders items as recorded, so the reader can lose which point an item refers to. Give the writer the per-item requirement and preserve the model's judgment about which evidence and items apply. Hits design Taken 10. The model's actual choices remain unverified until the first real audit.

**F6. The required shape-tracker entry is absent.** The brief and design Taken 8 explicitly deliver the skill's tracker row. Plan.md drops the row because `--tracker` is optional. `package.json` invokes the scanner without a tracker and the repo documents `--tracker` as operator-supplied. I found no canonical tracker path in the checkout. The clean scan establishes criterion 7 today, and the implementation delivers no row for a tracker-driven scan to use. Resolve the brief/plan mismatch before marking the row delivered.

## Verification

- Replayed the exact three planned Bun commands on the reviewed head via `akrogon run-check`: `review-b-checkpoint` 3 passed, `review-b-e2e` 8 passed, `review-b-instructions` 6 passed. Kept logs are under `implementation/check-review-b-*.log`. No runner, filter or verify wiring changed since the planned test commit. The first setup probe lacked active blueprint context, so its result was discarded in favor of the F1 probe with the parsed phases.
- Read the implementation logs for the 74-test skill suite, both shape scanners, selected deliberate breaks and the configured `cheap` check. Verify receipt `bf3ef80a-d3ad-4403-acfe-c310d10999ab` names this head. The shape scan reports `test-audit-live-site: COMPLIANT` and the section scan reports zero violations. The review tests exercised a stub transport only. Readiness has zero grants and the kept check logs and timings show no current paid or live launches.
- Read the blueprint and skill routes against `handoff-drafting.md`, `handoff-schema.md`, `interaction-checkpoints.md`, the skill shape contract and the backlink handoff precedent. The diff changes no `AREA.md` or index file. The documented phase behavior has the mismatches in F1–F2. Read all four criterion 5 instructions in the analysis subroutine. The token test supplies no evidence about the model's choice.

## Test-Change trailers

- `8f93f80344` adds three test files and has no trailer.
- `111157ac63` carries one `Test-Change:` for `.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts`, which matches `src/test-files.ts`. The cited sources agree with the corrections: `evidence/pages.ts` and `evidence/records.ts` emit `page/` and `record/`, the committed IA fixture is YAML, and the invalid-group case now isolates the bad group with an existing row id per criterion 3. Rounding the charge assertion accounts for fractional USD accumulation in `evidence/answers.ts`; it preserves the fixture's numeric amount. The current exact-command log covers all eight tests. F4 concerns which record supplies that amount.


## 2026-11-21 check.repair

Repair head `0daf08996`. Slot A reported no Fixes. This pass ran local fixture and validation checks. The leaf has no live or paid grants and used none.

- **F1 repaired** in `cf8d0ac72`. Setup now binds `outputs.deliverable_dir` to its declared audit root and passes that binding to `--out-root`. The plan still writes `<site-slug>/<timestamp>` and the log hands that specific run to pull and analysis. The real preflight validator rejects the previous site-child binding with `output-parity-mismatch` and admits the new binding. `implementation/check-repair-b-f1-admission-1795239381329-1850835.log`.
- **F2 repaired** in `8284023f2`, `f30dd239d` and `45f9495b7`. The summary names the exact written task file on the same line as each command's cap, and setup copies the full summary into the approval log. The added Buffalo fixture case fails on the original summary and passes with the paths present. `implementation/check-repair-b-f2-red-1795239254576-1836801.log` and `implementation/check-repair-b-f2-green-1795239277129-1837475.log`.
- **F4 product fix** in `1f2b9119f` and `c57304aff`. The finalizer uses the charge rows from the same evidence document it uses to resolve citations. When the recorded pull completed after evidence was written, the regression case expected `$0` and received `$0.078` before the fix. It passed after the fix. `implementation/check-repair-b-f4-snapshot-red-1795239304015-1839196.log` and `implementation/check-repair-b-f4-green-1795239333161-1842707.log`. The earlier diagnostic test error was corrected before committing the reproducer.
- **F5 repaired** in `c650b869c`. The analysis instructions were silent on per-item search points. They now name `plan.json` and `offices[].read_place` as the source for the applicable search points and tell the model to state when the evidence identifies no office. Checked the instructions directly. The first real audit remains the evidence for the model's choices.
- **F6 repaired** in `0daf08996`. The leaf now ships a `migrated` tracker row in `.claude/skills/test-audit-live-site/data/shape-tracker.md`. With no configured tracker location, I put the row with the audited skill and checked it using the scanner's existing `--tracker` option. `implementation/check-repair-b-tracker-1795239412250-1856262.log` reports the skill compliant and zero regressions or orphans.

On `0daf08996`, the planned checkpoint, end-to-end and instructions commands passed with 3, 9 and 6 tests respectively. Source logs `implementation/check-repair-b-checkpoint-1795239412242-1856263.log`, `implementation/check-repair-b-e2e-1795239412823-1856257.log` and `implementation/check-repair-b-instructions-1795239412100-1856260.log`.

The complete audit skill suite passed all 76 tests, the skill scripts passed typechecking, and both planned scanners passed. Source logs `implementation/check-repair-b-tests-1795239419664-1856259.log`, `implementation/check-repair-b-typecheck-1795239418659-1856261.log`, `implementation/check-repair-b-skill-shape-1795239412243-1856258.log` and `implementation/check-repair-b-sections-1795239412112-1856264.log`.

### Handed to A

- **F3** is missing acceptance evidence for brief criteria 2 and 6. Extend the existing `live-site-audit-e2e.test.ts` runner, `validateHandoffSchema` blueprint-context pattern and `setDataforseoRuntimeForTests` transport so committed page inputs reach the real plan and the path emitted by setup is bound through both receiving route handoffs. Add the setup halt observation for the missing GBP record using the existing CLI fixture case and route handoff tools.
- **F4 proof gap** is an existing test expectation correction under criterion 4. Tighten the existing `live-site-audit-e2e.test.ts` header assertions so each office's device and depth and each command's spend, skipped and unanswered counts and cost state are checked together before the fix items. Slot B's regression covers the charge snapshot source independently.


## 2026-11-21 check.review after slot A repair

- Prior repair head `0daf08996` on base `485fb20875ad76bb35002d299238322c1b251d73`.
- Reviewed head `17ea486cfdcaf8db974af4cb0621bce72ff0bf4f` on base `4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697`.
- Verdict `fix`.

`git range-diff 485fb20875..0daf08996 4a8ce7e31d..17ea486cfd` matched all ten earlier leaf patches. Only `2d6402f17c` adds a repair diff. It changes the e2e test and adds the two page fixtures. `17ea486cfd` adds trailer citations and has the same tree as `2d6402f17c`. There are no conflict-resolution changes to the matched patches. The upstream commits are outside this review.

### Prior findings

- F1, F2, F5 and F6 product repairs match the previous round. The setup handoff uses the audit root, the summary names the task files, the analysis instructions identify per-item search points, and the opt-in tracker row remains present.
- F3 adds fixture playback and exercises admission for the setup, pull and analysis routes with real phase parsing. The pull and analysis inputs carry the path from the plan's `run folder:` summary. The admitted negative setup case observes the exact CLI halt and no success output. The setup instructions pass that line through verbatim. This is evidence at the handoff and script boundaries. The orchestration agent was not invoked.
- F4 checks that the report header puts each office's device and depth and each command's charge fields together before the fix items. It uses the plan, task and evidence records. The charge snapshot regression still passes.

### Fix

**F7. The repaired proof uses the active checkout as disposable scratch.** The normal `test:audit-live-site` package command runs the changed file. `live-site-audit-e2e.test.ts:185–187` queues the blueprint's actual audit root for deletion, and line 70 recursively removes it after the handoff test even on failure. Real audits write timestamped runs into that root, including `fix-list.md` and their evidence and manifests. In a disposable detached checkout of the reviewed head I put a pre-existing audit file under a different site directory and ran the exact planned test command. All ten tests passed and the sibling audit file was gone. The same proof also fails on a fresh checkout after the configured frozen install. `repoTempDir` at line 61 expects an untracked `.temp` parent and both the handoff and GBP halt cases fail with `ENOENT`, before reaching the criterion. Run the route proof in an isolated test-owned project with the required parents and clean up only what it owns. Preserve the real admission boundary for criteria 2 and 6. `implementation/check-recheck-b-fixture-isolation-1795239908672-2187124.log` records both runs and the lost sentinel. The disposable proof checkout was removed.

### Verification and trailers

- A's e2e result is 10 passed (`implementation/check-e2e-f3f4-green-1795239734055-2119409.log`). The re-check reproduced that result in an initialized fixture checkout and exposed F7 on fresh and populated checkouts. No runner, filters or config changed. The earlier red in `check-e2e-f3f4` was a test fixture error. The configured `cheap` check was green on the identical tree under receipt `9d33d410-b38b-49ce-a0c7-a0befa454075` (`implementation/check-cheap-1795239790622-2130662.log`). No paid or live call ran.
- All three changed paths match `src/test-files.ts`. The `2d6402f17c` trailer cites F3/F4 against the existing e2e assertions. Its first field is the changed old test path. The `17ea486cfd` trailer block spells out that test file and each new HTML/XML fixture separately. F3 supports committed fixture playback and the halt proof, and F4 plus criterion 4 support associating the fields with their own report lines. The two new files are synthetic fixtures for `buffaloexterminators.test`.
- No product documentation, `AREA.md`, or index changed in the repair diff. Reviewed the existing setup and handoff instructions where they define the test's output path and the GBP halt.


## 2026-11-21 check.repair for F7

Base `4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697`. Rejected head `17ea486cfdcaf8db974af4cb0621bce72ff0bf4f`. Repaired head `0fecaa4d32cc5d3b551811ebb91157868e8719fb`.

**F7 repaired** in `ef88bb52d4` (regression) and `0fecaa4d32` (fix). The first repair exercised real handoff validation by writing into the checkout's audit directory. Its green run depended on an existing `.temp` and did not check that cleanup preserved sibling audits. I checked the audit skill tests and hook test references for the canonical audit path, its cleanup registration, and the unchecked `.temp` allocation. Both callers of the unsafe allocator and the only deletion of the shared audit root were in `live-site-audit-e2e.test.ts`.

The handoff and missing-GBP tests now reuse `createTempProjectRoot`. The temporary project owns its `.temp` inputs and `.spec` outputs, reads the checked-in `.claude` files, and is the root for admission and the halt CLI. Cleanup is registered from directory creation, with no shared audit path or parent pruning in the cleanup list. The route and header proofs from the last round still run.

- `check repair-b-f7-red: 1` reproduced both failures with the new isolation assertion applied to the rejected test code in a disposable checkout. The fresh run failed in `mkdtemp`; the populated run wrote under the checkout and removed the existing sibling audit. `implementation/check-repair-b-f7-red-1795240075507-2235182.log`.
- `check repair-b-f7-green: 0` ran the same planned e2e command twice on the committed repair in a disposable checkout. Both runs passed all 10 tests, and the existing sibling audit file retained its original contents. Both disposable checkouts were removed. `implementation/check-repair-b-f7-green-1795240186546-2262757.log`.
- `check repair-b-f7-skill-suite: 0` passed all 77 audit skill tests on the repaired head. `implementation/check-repair-b-f7-skill-suite-1795240187020-2262758.log`.
- `akrogon verify` passed the configured `cheap` check on the repaired head. Receipt `75676372-8386-45be-9bb4-76bcf1a6ecd7`. `implementation/check-cheap-1795240202470-2263025.log`.

The earlier proof commands and dependencies outside this fixture are unchanged. No paid or live audit operation ran. No findings remain open for this repair pass.


## 2026-11-21 merge wake from red verify

- Attempt `afc6c1d5-a2f2-4257-9d3d-d67158633018`.
- Rebase target `3949cb7d30999325e70839292d50432622eb02a7`. Tested and current head `7d7e8a919bf0aee80d7a41f727815c927c5f2709`. `git range-diff 4a8ce7e31d..0fecaa4d32 3949cb7d30..7d7e8a919b` matched all 14 leaf commits with no changed patches.
- Rejected run `35cdfc3d-f013-4132-8d0f-e658d6401b72`. The receipt's exact command `bun run framework:verify` exited 1. Kept log `implementation/check-verify-1795241913127-2725389.log`, read through `akrogon log`. The suite finished by its own verdict. Its `test:audit-live-site` job passed all 77 tests.

### Leaf-caused failures for slot A

- **F8. Checkpoint inventory and cadence.** `hooks:selftest` fails `production blueprint checkpoint cadence matches the reviewed exact sets` and `checkpoint audit accounts for every blueprint source including non-production fixtures`. Both inventories gained `seo/live-site-audit`, which is absent from `EXPECTED_CHECKPOINTS`. The new source requires checkpoints `live-audit-preflight` and `live-audit-review` under the brief. Correct the expected inventory with those authored phases. Narrow reproduction `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`.
- **F9. Canonical pull handoff.** `hooks:selftest` fails `blueprint-output-declarations > every non-manual shipped phase has a complete canonical handoff encoding or an explicit sibling block`. For `seo/live-site-audit:live-audit-pull`, the canonical test passes `outputs.deliverable_dir` ending `run_dir//answers` and the real validator refuses `output-parity-mismatch` against the declared `[run_dir]/answers/` resolving to `run_dir/answers`. The fixture inserts the raw substituted directory while the validator collapses the doubled separator when resolving the declaration. Preserve the actual route contract where `deliverable_dir` is the approved run directory, with answers below it. Exercise the canonical case without skipping the phase. Narrow reproduction `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate -t 'every non-manual shipped phase has a complete canonical handoff encoding' ./.claude/hooks/tests/validate-handoff-schema.test.ts`.
- **F10. Saved audit input counted as an undeclared handoff key.** `hooks:selftest` fails `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads` with `.claude/skills/test-audit-live-site/scripts/evidence/records.ts:business`. The new `SKILL.md` makes the registry discover its evidence scripts. The scanner matches `run.inputs.business` although that value comes from the audit's saved `inputs.json`, and the handoff's setup key is `business_dir`. Resolve the scanner/source mismatch without adding a request input or migrating the saved artifact. Narrow reproduction `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate -t 'live runner scripts carry no unlisted undeclared input reads' ./.claude/hooks/tests/validate-handoff-schema.test.ts`.
- **F11. Generated context-loading coverage.** `hooks:verify-libraries` invokes `bun .claude/hooks/tests/scan-context-loading.ts --check` and exits 1 with `FAIL [coverage-drift] .claude/hooks/tests/context-loading-coverage.md`. The scanner includes the new skill in its generated inventory. Regenerate from the repaired source. Narrow reproduction `bun run hooks:verify-libraries`.

### Other recorded failure

`hooks:selftest` also reports `a consumer repo with no framework objects > test:satellite-content exits 0`. The nested suite timed out at 5000 ms in `chrome-copy-complete gate > each nav contract refusal line names the resolved renderer and its source`. The same test passed in the direct `test:satellite-content` job in the same verify run at 853.52 ms. No audit patch changes that path. This is an observed timeout, with no known-red or base-run claim. The top-level verify command has deterministic leaf causes, so the no-cause retry rule does not apply to this result.

The applied rebase is unchanged. Route to `check.fix` for the acceptance and proof corrections on the rejected head. No paid or live proof ran in this pass.


## 2026-11-21 check.review after merge repairs

- Base `3949cb7d30999325e70839292d50432622eb02a7`. Rejected head `7d7e8a919bf0aee80d7a41f727815c927c5f2709`. Reviewed head `dcc1aede43619e64778ca96d2e05599870eeca96`.
- Verdict `fix`.

`git range-diff 3949cb7d30..7d7e8a919b 3949cb7d30..dcc1aede43` matched the fourteen earlier leaf commits. The repair diff is `433ae0fa34`, followed by `dcc1aede43`, an empty citation commit. The repair did not rebase or change runner configuration.

- F8: The expected checkpoint list matches the preflight and manual review phases in the blueprint. Both inventory tests pass in `implementation/check-f8f11-green-1795242205937-3240673.log`.
- F9: The canonical handoff case passes on the repaired tree, but the declaration change introduces F12 below.
- F10: Destructuring the saved run record preserves the persisted `business` field and the handoff's `business_dir` contract. The runner-key scan passes and the 77 audit tests pass in the referenced green log.
- F11: The generated coverage adds exactly the new skill's `no_libraries` row. `bun run hooks:verify-libraries` passes. The `Test-Change:` trailers for the cadence expectation (`433ae0fa34`) and generated coverage (`dcc1aede43`) cite the authored blueprint and generator that make those changes necessary. Both paths match `src/test-files.ts`.

The `cheap` receipt `311bec92-b648-4d3c-b887-7609c2727ea8` names this exact head. The kept `implementation/check-cheap-1795242250973-3277110.log` confirms both scanners and typecheck. No `AREA.md` or index changed. I read the changed route against the blueprint and `.claude/workflow/orchestrator/verification.md`, which uses `outputs_written` as runtime deliverable obligations.

### Fixes

**F12. The pull repair drops the check for its answers directory.** `whole-skill-pull.md:15` now declares only `[run_dir]/`. Setup already creates that run directory. If the answers folder is moved or lost after the paid commands finish and before phase verification, `runDeliverableVerification` accepts the pull log and the pre-existing run directory and lets analysis continue without the answer files or manifests. In a local project I used the real plan writer and both real integration commands on committed recordings, then moved the answers directory after writing the pull log. Both original and repaired declarations passed when the two manifests were present. Only the repaired declaration passed after the move. Keep the answer-directory obligation while retaining canonical admission with `outputs.deliverable_dir` equal to the run root. Hits criterion 2 and the F9 route contract. Evidence `implementation/check-recheck-b-pull-output-1795242374913-3395911.log` and `implementation/check-recheck-b-pull-output-before-1795242393155-3402855.log`. The before run substitutes the rejected declaration alone into the otherwise identical temporary project. No live request ran.

**F13. The merge-repair report lacks the recorded command and evidence mapping.** `implementation/report.md:74–81` names the four fixes, gives the rejected short head and says the grouped `f8f11-green` run passed. It omits the rejected base and log/output citations, the rerun commands and arguments, and each rerun's base and head. It also omits a narrow red result on the rejected head for the F9 product declaration change. The rejected full merge receipt `35cdfc3d-f013-4132-8d0f-e658d6401b72` and the passing leaf `cheap` receipt are different commands and scopes. The grouped result corroborates passing test names and scanner output, and does not replace the required narrow red evidence or report mapping. Record the failing command and output, rejected base/head, each actual rerun command and arguments with base/head/result, and the rejected-head reproducer for the product repair. The earlier nested satellite timeout remains a separate observation for full merge verification.


## 2026-11-21 check.repair for F12–F13

Base `3949cb7d30999325e70839292d50432622eb02a7`. Rejected head `dcc1aede43619e64778ca96d2e05599870eeca96`. Repaired head `7d09cbd7ebc02958c0b82406b863efcbafcf5786`.

**F12 repaired** in `ff967ea6a` (reproduction) and `7d09cbd7e` (fix). The F9 repair replaced the answers declaration with the run-root declaration to make canonical dispatch pass. That removed the answers obligation consumed by completion verification. The run root remains first for canonical dispatch and `[run_dir]/answers/` is restored as its own obligation. I checked the setup, pull and analysis declarations for the same replacement. The setup uses its declared audit root and logs its actual timestamped run in inventory. Analysis still declares its three files. Pull was the only route that lost a delivered child path.

- `bun test --isolate ./.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts` failed on the rejected implementation with the reproduction applied. The verifier returned `true` after the fixture moved `answers/`. `check repair-b-f12-red: 1`, `implementation/check-repair-b-f12-red-1795242527312-3441218.log`.
- The same command on `7d09cbd7e` passed all 10 tests. The pull verified with manifests in place and specifically named the missing answers directory after the move. `check repair-b-f12-green: 0`, `implementation/check-repair-b-f12-green-1795242555287-3452565.log`.
- `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate -t 'every non-manual shipped phase has a complete canonical handoff encoding' ./.claude/hooks/tests/validate-handoff-schema.test.ts` passed on `7d09cbd7e`. `check repair-b-f12-canonical: 0`, `implementation/check-repair-b-f12-canonical-1795242555200-3452568.log`.
- `bun run test:audit-live-site` passed all 77 tests, and `bun .claude/hooks/scripts/scan-skill-shape.ts` and `bun run sections:scan` both passed. `implementation/check-repair-b-f12-audit-suite-1795242561323-3452572.log`, `implementation/check-repair-b-f12-shape-1795242554428-3452574.log` and `implementation/check-repair-b-f12-sections-1795242554314-3452570.log`.

No live audit or paid request ran. This pass used recorded integration responses. The configured verification receipt belongs to the next merge request after A's evidence repair.

### Handed to A

- **F13** is a missing proof record and rejected-head case from the prior merge ending. Use the four narrow commands in the merge-wake entry, including a red canonical handoff reproduction on `7d7e8a919bf0aee80d7a41f727815c927c5f2709` for F9, with base `3949cb7d30999325e70839292d50432622eb02a7`. Put the rejected verify command and failing excerpts, the full red and green command arguments, exact base/head pairs, exits and log paths into `implementation/report.md`. The F12 logs above already prove that canonical admission and the answers obligation coexist on the current tree.


## 2026-11-21 check.review after merge-evidence repair

- Base `3949cb7d30999325e70839292d50432622eb02a7`. Reviewed head `7d09cbd7ebc02958c0b82406b863efcbafcf5786`.
- Verdict `ready`.

**F12 closed.** The two repair commits since `dcc1aede43` retain the run directory as the canonical handoff and restore `answers/` as a separate completion obligation. The exact e2e command failed on the rejected declaration when the verifier accepted the moved directory, then passed all 10 tests on this head when the verifier refused the missing directory. The canonical handoff test also passed. I read `check-repair-b-f12-red-1795242527312-3441218.log`, `check-repair-b-f12-green-1795242555287-3452565.log` and `check-f9-green-head-1795242633967-3477779.log`. The `ff967ea6a1` Test-Change trailer names the changed test path and cites the reproduced F12 behavior. No test expectation was removed, and no `AREA.md` or index changed.

**F13 closed.** `implementation/report.md` identifies the rejected full merge command, receipt, log and base/head. Its F8–F11 entries give the reported failures, exact narrow commands, red and green revision pairs, exits and kept logs. I read all eight logs and matched their exits to the timing records. F8 fails on both inventories and passes with 12 tests. F9 reproduces the same canonical pull parity mismatch on `7d7e8a919b` and passes on `7d09cbd7e`. F10 reproduces the `records.ts:business` scan failure and passes on the repaired head. F11 reproduces `coverage-drift` and passes for 106 classified skills. Slot A changed the report and evidence without changing or refreshing the branch.

The current leaf receipt `06871e61-ce9f-4fcb-bdff-c8266ceac952` records `cheap` exit 0 on the reviewed head. I read its log and the current 77-test audit suite result. Full merge verification remains for the next attempt, including the nested satellite test that timed out on the rejected attempt. No paid or live stage ran. No new Fixes or Nits.

