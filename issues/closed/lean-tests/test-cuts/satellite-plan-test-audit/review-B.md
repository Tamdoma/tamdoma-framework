# Review B: satellite-plan-test-audit

Slot B, check.review, 2026-12-05.

Base: `e6e6ec18ec0797941731736245c6675730b4d8dc`.
Reviewed head: `f7e0f3835af921a9bc8ce32b6c7ca65d38c3a9f8`.
Verdict: **fix**.

Initial review performed blind. No peer review was read and no peer was contacted. No branch files were edited or committed.

## Fixes

### F1 — A broken shim harness is not evidence that the shim behavior can be deleted

Location: `implementation/verdicts/t2-u5.md:175-178`, implemented by deleting the C3 block from `.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` in `f7e0f3835a`.

The three rows for argument/exit forwarding, successful non-deploy survival, and successful-deploy parent killing are deleted as NOFAIL because they are permanently red. Their own evidence contradicts the required NOFAIL outcome (cannot fail). More substantially, their expectations still match the active shim contract. `wrangler-kill-shim:8-22` forwards to adjacent `wrangler.real` and kills the parent only after successful `versions deploy`. The original test's `makeLayout` instead places the fake executable at `real-bin/wrangler`. The failure is an obsolete fixture layout, not obsolete expected behavior. `run-satellite-update-replay.ts:2652-2662,2855` still installs and uses this shim with the correct adjacent-real layout.

Actual source and present consequence: the live update replay's crash-window exercise uses this shim, and this diff removes its only direct forwarding and parent-kill behavior checks. The retained install/restore byte-parity case checks installation, not those behaviors. The report itself acknowledges that no shim behavior coverage remains. The objection answer also rejects repair under a “no-new-tests” rule, although repairing this existing fixture would add no test.

Evidence read with `akrogon log`: `implementation/check-t2u5-base-fixtures-verify-1796428414749-3658110.log`. It completes with **3 pass / 3 fail**: missing argv.log, `survived-127` instead of `survived-0`, and absent SIGKILL. This is affirmative evidence against treating those three cases as structurally unfailable. The fourth C3 case's substring false positive is a distinct, documented concern and is not included in this finding.

Contract hit: brief A1's deletion reasons, design's false/outdated-expectation and real-outcome rules. This challenges a recorded model choice using its contradictory evidence, not merely its label. A must redo the three dispositions using the live contract and actual fixture failure. Restore any case without a supported deletion reason, or provide the evidence required by its revised disposition. Do not add a new test file.

### F2 — The smaller contact draws are not prefixes of the retained 15-site draw

Location: `implementation/verdicts/t1-u3.md:63-64`; `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts:581`.

Both DUP answers rely on the claim that the first 5/10 positions of the 15-site run are input-identical. They are not. `previewClones(count)` changes the config's site array (`:430-442,535-540`), `configHash()` hashes that complete config (`:70-71`), and `preview()` passes that hash (`:95-100`). Production computes each seed from `args.config_hash` and site_id (`.claude/skills/_shared/scripts/site-draws.ts:1048`) and passes it into `drawContactPair` (`:1069`). Changing the count changes the seeds, including site-1's.

The recorded plant outputs independently contradict the prefix assertion. Under the same preference defect, `check-plant-t1-u3-site-draws-1-candidate-1796423154065-3036896.log` starts the 10-site draw with `review/stacked`; `check-plant-t1-u3-site-draws-1-catcher15-1796423460046-3059012.log` starts the 15-site draw with `split_message/stacked`. The inverted-preference 5/15 logs likewise start with different profiles. All were read through `akrogon log`.

Actual source and present consequence: real ledger-less previews use the full config hash as their seed input. The diff removes two distinct seeded allocation inputs using a subsumption argument that assumes away that dependency. The existing both-red plants demonstrate shared sensitivity to those defects, but do not make the claimed identical-input argument true.

Contract hit: A1's evidence-grounded duplicate dispositions and D7's evidence-based objection answers. A must redo these two choices with the config-hash dependency included. This finding does not demand keeping every network size, or claim an unproven product defect. It rejects the false factual premise in the recorded deletion decision.

### F3 — One explicitly risk-tagged deletion does not meet A2's required red pair

Location: `implementation/verdicts/t2-u1.md:86`; deletion of `a sibling under a different repo id does not supply exclusions (c5)` from `init.test.ts` in `376e54f30c`.

The row explicitly marks `risk: credential/account handling`. Its cited candidate plant run, `implementation/check-plant-t2-u1-init-4-candidate-1796426107437-3461742.log`, completes **1 pass / 0 fail**. Its catcher run, `implementation/check-plant-t2-u1-init-4-catcher-1796426107694-3461839.log`, completes **0 pass / 1 fail**. Both logs were read in full through `akrogon log`. The row's answer confirms this green/red result and calls it decisive NOFAIL evidence.

Brief A2 requires the deleted candidate **and** named catcher to be red under the planted defect for every risk-area deletion. It does not exempt NOFAIL. Plan D6's risk requirement and the audit-common risk paragraph also include these rows. A non-blank plant field and a green candidate do not establish that result.

Present consequence: the leaf reports all required plants complete while this account-allocation deletion lacks the required proof. This blocks by the named done-criterion, regardless of whether the vacuity judgment is otherwise reasonable. Supply a qualifying pair grounded in the outcome being removed, or retain the case. A different interpretation of NOFAIL cannot waive A2.

### F4 — The hashIndex source-shape case is kept under an exception the cut rule does not provide

Location: `implementation/verdicts/t2-u2.md:113-114`; `.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts:490-516`.

The case reads TypeScript files as strings, counts regex matches for a literal function declaration, checks its source-file path, and regex-checks an import. It never executes hashIndex or tests the resulting draws. Every assertion is a source-shape/text check. The objection answer acknowledges the regex-only implementation but keeps it because the scanned text is “product source” rather than “framework files.” These are framework source files. The binding cut-rule explicitly includes source-shape pins and says a case whose asserts are all text checks goes. This is the same kind of generator-source regex pin the leaf deletes from acceptance.test.ts.

Actual source and present consequence: the retained `test:satellite-network-plan` directory run still executes this scan, so changing a function declaration's spelling or import shape can fail the suite independently of draw behavior. The cited KEEP rationale supplies no past regression that would invoke the design's regression protection and does not weigh the binding whole-case text rule. Its own answer says behavior is covered by retained vectors and end-to-end reruns.

Contract hit: design cut-rule 3a and A1's recorded disposition. A must redo this choice against that rule and execute the resulting disposition with current proof and a Test-Change trailer if the file changes. No new test is needed for the model's choice.

## Verification and scope

- Read brief, design, plan including implementation notes, implementation report, verdict records, affected test diff, cited plant evidence, retained catcher boundaries, and installed check-issue references. No new paid or live operation was launched. No grants were needed for the read-only record proof.
- The complete diff is 25 modified test files, 73 case removals, no product changes, no whole-file or fixture deletion, and no package/on-demand wiring edits. Runner and spec KEEP dispositions preserve their commands. Existing wiring gaps are reported for verify-root-collapse as the plan requires.
- `check review-b-records: 0 implementation/check-review-b-records-1796436142115-1261605.log` was run on the reviewed head and read back with `akrogon log`. It confirms 57 listed files, 59 sections including two runner sections, 802 rows, valid codes and nonblank reasons, matching inventories, required objection/answer and plant/catcher field presence, and exact 25-path trailer equality. Counts: KEEP 729, DUP 24, CAUGHT 18, TEXT 13, NOFAIL 16, GONE 2. This is a function check of the records, not a correctness score for their choices. Field presence does not clear F3.
- A4: the protected network-plan.test.ts diff is empty. A5: no R-flagged files, as recorded by design and planning. A6: `check f1-a6-size-final: 0 implementation/check-f1-a6-size-final-1796435302720-1036593.log` reports no oversized test-data file. Fixtures were not changed. A7: first-batch yield and final yield are recorded.
- Read the executor x1/x2/x3 post-edit logs through `akrogon log`: all 25 edited files have passing post-edit evidence. acceptance.test.ts executes its module assertions and reports zero registered cases, as planned. No later commit changes those tests' helpers, fixtures, configuration or lockfile. No added test or unrecorded proof-command correction was found.
- The required `akrogon verify` evidence on this head is green: `implementation/check-setup-1796435793966-1181386.log` and `implementation/check-cheap-1796435838520-1181386.log`, read with `akrogon log`. The additional F1 cheap probe is consistent. No required check is being skipped or disabled. These checks are not rerun without changed code or missing evidence, and no merge-check command was run.
- No documented product behavior changed. Opened docs/reference-index.md, .claude/workflow/AREA.md, the pilot snapshot README, fixture-network README and the testing guide. Their surviving runner commands remain accurate for this diff. No AREA.md is changed, so the changed-AREA path-listing rule has no instance here.

## Test-Change trailers

Extracted from the three commits in `<base>..HEAD` using Git's Test-Change trailer parser. All 25 changed paths classify as tests under the live `src/test-files.ts` rule. Each trailer cites this leaf's verdict source. The four findings above qualify the cited source's acceptance for the affected choices. The remaining deletions match their recorded dispositions and plant/catcher evidence. No new file or fixture needs a separate trailer.

Test-Change: .claude/skills/admin-satellite-discard/test/discard-update.test.ts CAUGHT — satellite-plan-test-audit case audit verdicts, 1 cases removed or file deleted
Test-Change: .claude/skills/admin-satellite-discard/test/edge-cases.test.ts DUP — satellite-plan-test-audit case audit verdicts, 1 cases removed or file deleted
Test-Change: .claude/skills/admin-satellite-network-decommission/test/link-resolution.test.ts CAUGHT — satellite-plan-test-audit case audit verdicts, 5 cases removed or file deleted
Test-Change: .claude/skills/arch-define-entity/test/about-title-catalog.test.ts DUP+TEXT — satellite-plan-test-audit case audit verdicts, 2 cases removed or file deleted
Test-Change: .claude/skills/arch-define-entity/test/business-name.test.ts CAUGHT — satellite-plan-test-audit case audit verdicts, 1 cases removed or file deleted
Test-Change: .claude/skills/arch-define-entity/test/generate-persona.test.ts NOFAIL+TEXT — satellite-plan-test-audit case audit verdicts, 5 cases removed or file deleted
Test-Change: .claude/skills/arch-define-entity/test/select-identity.test.ts TEXT — satellite-plan-test-audit case audit verdicts, 2 cases removed or file deleted
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts CAUGHT+TEXT — satellite-plan-test-audit case audit verdicts, 6 cases removed or file deleted
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/contact-fallback.test.ts DUP — satellite-plan-test-audit case audit verdicts, 1 cases removed or file deleted
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts DUP+NOFAIL — satellite-plan-test-audit case audit verdicts, 3 cases removed or file deleted
Test-Change: .claude/skills/arch-discover-providers/test/path-scope.test.ts DUP — satellite-plan-test-audit case audit verdicts, 2 cases removed or file deleted
Test-Change: .claude/skills/arch-discover-providers/test/provider-paths.test.ts DUP+TEXT — satellite-plan-test-audit case audit verdicts, 3 cases removed or file deleted
Test-Change: .claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts GONE+NOFAIL — satellite-plan-test-audit case audit verdicts, 5 cases removed or file deleted
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts DUP+NOFAIL — satellite-plan-test-audit case audit verdicts, 4 cases removed or file deleted
Test-Change: .claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts DUP+CAUGHT — satellite-plan-test-audit case audit verdicts, 8 cases removed or file deleted
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts DUP — satellite-plan-test-audit case audit verdicts, 1 cases removed or file deleted
Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts DUP+TEXT — satellite-plan-test-audit case audit verdicts, 3 cases removed or file deleted
Test-Change: .claude/skills/arch-discover-providers/test/build-providers.test.ts NOFAIL+DUP — satellite-plan-test-audit case audit verdicts, 8 cases removed or file deleted
Test-Change: .claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts NOFAIL — satellite-plan-test-audit case audit verdicts, 1 cases removed or file deleted
Test-Change: .claude/skills/arch-discover-providers/test/topic-facts.test.ts NOFAIL — satellite-plan-test-audit case audit verdicts, 1 cases removed or file deleted
Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts CAUGHT — satellite-plan-test-audit case audit verdicts, 3 cases removed or file deleted
Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts CAUGHT — satellite-plan-test-audit case audit verdicts, 2 cases removed or file deleted
Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-site-cap.test.ts NOFAIL — satellite-plan-test-audit case audit verdicts, 2 cases removed or file deleted
Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts DUP — satellite-plan-test-audit case audit verdicts, 2 cases removed or file deleted
Test-Change: .claude/workflow/scripts/run-satellite-update-replay.test.ts GONE — satellite-plan-test-audit case audit verdicts, 1 cases removed or file deleted

## Nits and operator actions

No additional Nits or operator actions. Differences of judgment about other recorded choices do not open repair. Cosmetic whitespace is not a finding.

## Requested phase

Request `check.repair` with verdict `fix`. F1, F2 and F4 require A to redo recorded model choices under the repair split. F3 needs the required evidence or retention of the case. This review makes no code repair.


## check.repair — 2026-12-05

Routing completed before edits under the check-issue repair split. Read both initial reviews: review-A is ready with no Fixes, and review-B contains F1–F4. The reviewed and current head is unchanged at `f7e0f3835af921a9bc8ce32b6c7ca65d38c3a9f8`; the worktree is clean. Re-read the brief, design, plan including implementation notes, implementation report and check-issue references.

### Handed to A

- **F1:** Recorded model choice. A must redo the three NOFAIL dispositions against the still-active shim contract and the harness-layout failure. Restoring those cases and correcting their fixture follows the revised disposition. B cannot first reverse the audit decision as a test-expectation correction.
- **F2:** Recorded model choice. A must redo the two DUP decisions with the full-config hash and the contradictory recorded draw outputs included. A semantic subsumption decision cannot be replaced by another test or by B editing its answer.
- **F3:** Recorded model choice underlying an A2 breach. This is not an omitted capture of an established red/red result: the existing candidate recording is green and the row explicitly uses that result to choose NOFAIL. On this head the candidate has already been deleted. Retaining it changes the disposition; choosing another guarded defect to justify deletion requires the writer to redo that disposition with the new evidence. A must do that before any execution or replacement plant record. The existing sibling-scan green/red pair cannot be relabelled as satisfying A2, and the risk requirement is not waived.
- **F4:** Recorded model choice and case deletion. A must redo KEEP against the whole-case text/source-shape rule, then execute the chosen disposition. B's repair rule expressly prohibits deleting a case.

### Repairs and verification

No independent mechanical, command, expectation or missing-capture Fix remains for B to repair before this handoff. No branch files, tests, verdict tables, brief, design or plan were edited. No commits were created. Review-A's N1–N3 remain non-blocking and require no work in this pass. No operator actions or missing proof machinery were found.

No proof inputs changed, so existing green mechanical evidence remains applicable. No paid/live operation or proof rerun was launched. `akrogon verify` is not run for the `check.fix` move, as the repair skill requires. F1–F4 remain open for A, followed by B's re-check of the repair diff.

Requested move: `akrogon phase satellite-plan-test-audit check.fix --slot B`.


## check.review re-check — 2026-12-05

Verdict: **nits**. F1–F4 are closed. No blocking repair defect or operator action remains.

Prior reviewed base: `e6e6ec18ec0797941731736245c6675730b4d8dc`.
Prior reviewed head: `f7e0f3835af921a9bc8ce32b6c7ca65d38c3a9f8`.
Current base: unchanged.
Reviewed repair head: `b6f47c10338aae703a2e2a9265ae00720ac63c18`.

Reviewed only the three repair commits and the revised choices/evidence: `1c1d89bc3b`, `db7661b2b9`, `b6f47c1033`. No branch refresh was reported or performed: the prior head remains the repair head's ancestor, so no rebased commits or conflict resolutions require a range-diff. The worktree is clean. This is not a red-merge return.

### Earlier findings

- **F1 closed:** The four C3 cases are restored. The fixture now parks `wrangler.real` beside the shim, matching both the unchanged shim and `installLiveKillShim`. The forwarding, successful non-deploy survival, failed-deploy survival and successful-deploy parent-kill cases all run green. Read through `akrogon log`: `implementation/check-fix-f1-restored-green-1796437104446-1759902.log` (5 pass, 0 fail) and `implementation/check-fix-f1-plant-kill-disabled-1796437121083-1825706.log` (4 pass, 1 fail). The deliberate break specifically reds the successful-deploy SIGKILL assertion while both negative cases remain green. The original broken-layout red evidence remains in the initial review. The current shim matches the prior reviewed bytes, so the temporary break was removed. The test and its fixture have no net change after the accepted green inputs. The revised KEEP record supersedes the earlier deletion rationale.
- **F2 closed:** A explicitly retracts the identical-input/prefix premise and weighs the full-config hash and divergent seeded outputs. Its redone choice keeps the deletions on shared allocator behavior and the surviving capacity-boundary coverage. I read the revised rows, `drawContactPair`/`openContactPairs`, and the retained exact-capacity case's `expectMessagePairs` call. The original named 15-site catcher and its red plant records remain valid; no catcher was removed. The new rationale no longer depends on equal seeds. I have no observed counterexample or omitted required input establishing a new defect in this redone choice. A different preference about how many seeded inputs to retain cannot reopen F2 under the recorded-choice review rule. No new test or paid call is required for the choice.
- **F3 closed:** The account-handling candidate and its helper are restored without changing the product or its expected outcome. Read `implementation/check-fix-f3-restored-green-1796437152149-1833415.log` through `akrogon log`: 42 pass, 0 fail, including the restored case. The disputed risk-area deletion no longer exists, so it no longer needs a red/red deletion plant. Restoration introduces no new product behavior requiring a deliberate-break proof. This acceptance does not endorse the report's universal unfailability claim, which is unnecessary to retention.
- **F4 closed:** The entire hashIndex source-shape case is removed under the binding whole-case text rule. Its behavioral neighbors and product source are unchanged. Read `implementation/check-fix-f4-schema-mapper-green-1796437173481-1835181.log` through `akrogon log`: 24 pass, 0 fail, down by precisely the removed case. The revised TEXT disposition, prior objection and redo record supply the reason for this deletion. No risk-area plant is required for this source scan.

### Current verification

- `check review-b-recheck-records: 0 implementation/check-review-b-recheck-records-1796437434750-1882915.log`, read back with `akrogon log`, confirms matching inventories across 59 sections/802 original audit rows, trailer coverage for all 26 changed paths, and no protected-file diff. Actual final code counts: KEEP 733, DUP 24, CAUGHT 18, TEXT 14, NOFAIL 11, GONE 2. Net case removals: 69.
- Read the fresh configured verify logs with `akrogon log`: `implementation/check-setup-1796437245635-1839882.log` and `implementation/check-cheap-1796437284787-1839882.log`. The cheap run identifies this exact reviewed head and completes all configured commands. The phase's green receipt is for this head. No known-red exception is needed. Earlier green proofs whose inputs did not change remain applicable.
- All repaired test files have post-edit green runs using the planned `bun test --isolate` file invocations. No subsequent repair commit edits an earlier repaired file or its dependencies. No planned runner/configuration is skipped or disabled. No proof-command correction, new permanent test file, new dependency or paid/live launch was introduced.
- No documented product behavior changed. Reopened `.claude/workflow/AREA.md` and the surviving shim/installer contract. No AREA.md or documentation file is in the repair diff. No lesson line was removed. No branch file was edited by B in this re-check, and no redundant full-suite rerun was launched.

### Repair Test-Change trailers

The three repair trailers below cover exactly the three repaired paths under the live `src/test-files.ts` classification. Their cited sources are accepted: F1's live shim layout plus before/after and break evidence, F3's A2 retention requirement, and F4's binding text-cut outcome. Combined with the initial trailers already listed above, every one of the final 26 changed paths is covered.

Test-Change: .claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts TEXT — satellite-plan-test-audit check.fix F4: 1 case removed per cut-rule 3a whole-case text scan per review-B F4, verdict reversal recorded in implementation/verdicts/t2-u2.md
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts KEEP — satellite-plan-test-audit check.fix F3: 1 case restored per brief A2 risk-area retention rule per review-B F3, verdict reversal recorded in implementation/verdicts/t2-u1.md
Test-Change: .claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts KEEP — satellite-plan-test-audit check.fix F1: 4 cases restored with harness layout corrected to the live shim contract per review-B F1, verdict reversal recorded in implementation/verdicts/t2-u5.md

### Non-blocking finding

**N4:** The repair report's “Corrected final totals” says KEEP 734 and GONE 1. The actual rows give KEEP 733 and GONE 2, as the kept record-check output above shows. Its 69 net removals and 26 edited files are correct. Deferred because the discrepancy is an informational category-summary typo: it changes no disposition, proof, wiring or net yield. It would become blocking if a downstream decision used those incorrect category counts. This isolated transcription error establishes no reusable failure mechanism requiring a lesson entry. No other new Nit is held, including no different-reading Nit about the redone choices.

Requested move: `akrogon phase satellite-plan-test-audit merge --slot B --verdict nits`.
