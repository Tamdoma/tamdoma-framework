# Slot B review, 2026-12-04

Base: `a68771f027cb807fdd90e9891556d4f9f59483f2`

Reviewed head: `b7d06a6a8c0569868745e9ac3b8d19a7250c0186`

Verdict: **fix**. T2 and T4 pass inspection. Required T1, T3 and T5 evidence is incomplete. No product failure was observed in the supplied green runs.

Reviewed independently without reading or contacting the other initial review seat. Read the brief, design, complete plan including implementation notes, implementation report, check-issue references, reference index, fixture README, seed provenance, affected code, existing validators and both spines. No code edits or commits in this pass. No paid launch or covered operation.

## Fixes

### F1: Complete the planned deletion run over every reader

Criterion: brief T3 and plan D7 require a before/after deletion run over every tracked reader test, with unchanged outcomes and assertion counts. This criterion itself supplies the blocking scenario.

The live inventory still contains 102 matching test files. The submitted T3 logs exercise only seven distinct reader test files in total, plus the standalone runner. There are no `t3-before-*` logs or complete reader appendix. T2 supplies before/after records for the two spines and runner, but not the other reader tests. For example, `dev-render-satellite/test/site-address-binding.test.ts` consumes `seedChain` and the chain packages, and is explicitly the retained catcher for R1, yet has no before/after run in this pass. `homepage-chain-review.test.ts`, `arch-plan-satellite-network/test/dilutor-site-cap.test.ts` and the remaining reader inventory likewise lack the required paired evidence. The report's list of seven runner/test names is not the plan's deletion-run scope.

Consequence today: the deletion of thirteen fixture files is submitted without showing the required unchanged behavior for their full reader population. The green cheap receipt does not fill this gap. Its script set does not run all 102 reader tests.

Evidence: `implementation/check-review-b-static-audit-1796399655556-2263660.log` lists the current 102-reader inventory and all submitted implementation files. Read back the T3 capture-side, chain-tests, eligibility-spines and dispatch-internals-tests logs with `akrogon log`; their combined test-file population is seven. The last of these records 42 pass / 185 expects across six files, not a complete deletion run. No wait-bucket reconciliation is recorded either.

Repair: use the existing D7 commands to record the complete before/after comparison on the same trimmed-spine behavior with the pre-deletion and final fixtures. Keep each run's result and counts, identify every reader and any waiting-reader exception, and update the report with exact kept-log references. Do not edit other leaves' tests or replace this proof with cheap verification.

### F2: Supply the kept-outcome planted-defect evidence on the named spines

Criteria: brief T1, the newest-renderer outcome, T5 tamper refusal, and plan D9. These criteria supply the blocking scenarios.

The report states that plants P1-P7 and P9 ran red, but gives only labels such as `runner` or `spine test` rather than exact commands and kept logs. None of the submitted implementation logs is a planted-defect red run. The report's P1/P2 also exercise the two-site chain review fixtures instead of the planned `satellite-review-spine` synthesized-coverage and request/staleness paths. P9 corrupts the package manifest before those paths, so it does not demonstrate those downstream outcomes. P4g is explicitly partial and points to a limitation that is absent from the report. The later plan note says a body-missing/unverifiable guard was proven red, but provides no kept run.

The new `validate-inputs` step has a green row, but P4b/P4c name only the separate homepage-chain test. Those existing test cases do not prove that the new runner step rejects tampered inputs at its start. The claimed renderer red and R2 missing-recording red are also unverifiable without their kept output.

Consequence today: the retained catchers cannot be accepted as demonstrated defect detectors, and the newly added validation wiring lacks its required tamper proof. Green restoration logs alone do not prove a deliberate break was caught.

Evidence: report lines 9-25 versus plan D9 P1-P7 and the implementation-file inventory in B's static-audit log. Read the current S2/S3 implementations: they synthesize the fifteen-site lattice internally and do not read `homepage-chain/review/{accept,negative}/variety-findings.json`. Read H6: it rebuilds/rebases bodies before checking them, so the report's acknowledged hash self-healing cannot count as a red result.

Repair: recover and cite actual kept red runs if available, or record the missing local plants through `akrogon run-check` using the existing plan tools. Cover the named S2/S3 outcomes, the H6 guard, renderer defect with restored green control, R2 absence, and the validation step's tampered-input failure. Record exact mutation, command, status, relevant failing outcome and restoration evidence. Keep the existing P8 in-spine negative evidence where it already covers the outcome. These are proof records, not a request for new permanent tests or paid calls.

### F3: Complete the required stamp-gap report

Criterion: brief T5 and plan D13 explicitly require listing missing recording facts rather than patching stamps.

The report lists the missing model on `s1-display-copy/meta.json`, but omits the missing capture command for the retained `00-network/provider-observations.json` and `00-network/pool-observations.json` research answers. Their rows carry source/date fields, but the files have no capture-command field and no existing stamp in the owned tree supplies their capture command. The README identifies these as recorded research inputs and the runner consumes them through the real provider/pool build stages. D13 specifically names this capture-command audit as an expected report result. The current report discusses their validator gap instead, which is a separate fact.

Consequence today: the required provenance audit leaves retained recordings without a stated regeneration gap, so T5 is incomplete even though the fixture bytes remain usable.

Evidence: B's static-audit log enumerates the existing stamp keys and research-file top-level keys. Read the research source/date rows and the README's recorded-input table. The report's T5 gap list contains no capture-command gap for either file.

Repair: finish the planned audit by input family, identify the existing stamp or its absence, and list each missing required fact in the report. Include these two research inputs. Do not invent capture commands, patch stamps or re-record.

## Verification and accepted decisions

- E1: Existing leaf verify receipt is green for this exact head: run `02a14d84-489d-4dd0-af67-342073b47fc9`, setup `check-setup-1796399423104-2197823.log`, cheap `check-cheap-1796399462657-2197823.log`. Read the kept cheap output. No check configuration, filter or package script changed. No configured check was red in this review, so no known-red judgment or retry applies. B did not repeat the green suite.
- E2: Read all six T2 before/after logs through `akrogon log`. Homepage spine changes from 9 pass / 63 expects to 8 pass / 59 expects, exactly the ledgered H4 deletion. Review spine stays 3 pass / 30 expects. Runner changes from 25 to 26 successful rows by adding `validate-inputs`. Ignoring durations, every pre-existing row is identical. Both records have run2 `ok` and 353 compared files with no mismatches. No skipped case was introduced.
- E3: B ran `akrogon run-check --name review-b-static-audit -- python -c <stdlib inspection>` and read the kept output back. Receipt: `check review-b-static-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/satellite-spine-trim/implementation/check-review-b-static-audit-1796399655556-2263660.log`. It records the reviewed head, reader inventory, submitted evidence inventory, stamp keys, normalized T2 comparison, file cap and changed-path scope. No installed dependency was used by this inspection.
- E4: All 16 changed paths are owned. There are 750 retained fixture files, maximum 517390 bytes (`pool-observations.json`), none above 512 KiB. No AREA.md changed. The README correctly describes the new validation step and loud missing-fixture failures. Opened its unchanged surrounding contract and seed provenance. No additional documented-behavior defect with a concrete consequence was found.
- E5: Read the model choices in D1-D3 and D6. Keeping the review stages, deleting the H4 absence pin, and assigning URL binding to `site-address-binding.test.ts` agree with the brief and live contracts. The isolated validator scratch tree preserves the planned result and avoids staging a second control ledger before initialization. No different model choice is requested. F1-F3 concern required mechanical evidence and records.
- E6: Kept runs are current after the last changes to the tested code/fixtures. The later citation supplement changes no input. This does not resolve the missing runs in F1/F2. No proof-command correction is documented. The submitted evidence contains no paid session launch requiring budget reconciliation. No lesson line was removed in the diff.

## Operator actions

None. The findings require local proof or report work within the existing plan.

## Nits

None.

## Test-Change trailer audit

Applied installed `src/test-files.ts`: all 16 changed paths qualify through their `test/` segment. There is one citation per path across the three commits. The cited brief permits the spine trim, R1 ownership, loud missing-recording behavior and fixture deletions. The README citation matches its behavior update. H4's plan reference says D3 although its decision is D2, but the named outcome and source are unambiguous. The fixture-deletion reasons are valid candidates under T3. Their claims that the deletion run is green remain unproven for the required scope under F1. No trailer is missing, and no existing assertion was broadened.

The complete trailers in `a68771f027cb807fdd90e9891556d4f9f59483f2..HEAD` follow, grouped by commit.

### 0c78062d9a942f331afe9907c57a7654412c76d4

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D3): H4 regrowth pin dropped, not a spine outcome
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D3): SITE_URL_MISMATCH dropped (site-address binding stays with site-address-binding.test.ts), silent skips become loud failures, validate-inputs spine-start wiring added
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/README.md satellite-spine-trim brief approval, lean-tests satellite-spine-trim: step table and skip semantics updated to match the trimmed runner
```

### 9b6f34cf00824bba8a29b429ea2b226f8725eb6d

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-1/transcript.jsonl satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread by any tracked test, capture-script or runner; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-2/transcript.jsonl satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread by any tracked test, capture-script or runner; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/00-network/dilutor-eligibility.json satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): never consumed in the chain run, over the 512 KiB cap; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/operator-ds/design-system.md satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): no reader anywhere; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/operator-ds/tokens.yaml satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): no reader anywhere; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-1/session.json satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread hook/session internals, regenerable by the capture script; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-2/session.json satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread hook/session internals, regenerable by the capture script; deletion run green
```

### b7d06a6a8c0569868745e9ac3b8d19a7250c0186

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-1/pretool-toolu_01CM9v9eGPMn3E2HTKjHgM2E.json satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread hook payload, regenerable by the capture script; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-1/posttool-toolu_01CM9v9eGPMn3E2HTKjHgM2E.json satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread hook payload, regenerable by the capture script; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-1/subagentstop-ac4fd4ab27d4a904b.json satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread hook payload, regenerable by the capture script; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-2/pretool-toolu_01VFxA9SSx5XZ6MvouoNeuS6.json satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread hook payload, regenerable by the capture script; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-2/posttool-toolu_01VFxA9SSx5XZ6MvouoNeuS6.json satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread hook payload, regenerable by the capture script; deletion run green
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-2/subagentstop-a8e2e8f22a8ff8d3b.json satellite-spine-trim brief approval, lean-tests satellite-spine-trim (D6/D7): unread hook payload, regenerable by the capture script; deletion run green
```

## check.repair, 2026-12-04: routing before edits

Input head remains `b7d06a6a8c0569868745e9ac3b8d19a7250c0186`. Both initial reviews have been read. A-F1 and B-F1 are the same T3 proof gap. A-F3 and B-F3 are the same T5 audit gap. B-F2 is the missing T1/T5 proof recording. These stay with B: the existing runner, tests and fixture factories can produce the missing records, and B will not change product code. A-F2 is an owned provenance correction, also B's, with before/after text recorded and its own commit. No locked decision, model choice, widened live action or operator permission is needed. No item is handed to A at routing.

For T3, baseline fixtures are taken from U1 `0c78062d9a942f331afe9907c57a7654412c76d4`: this keeps the trimmed spines identical while restoring every pre-deletion file. The after side is the submitted head. Each reader retains the same `bun test --isolate ./<file>` command, without skips or case filters. An isolated detached worktree prevents scratch fixture mutations from touching the leaf or another review seat. All local proof output goes through run-check.

### A-F2 repaired: seed provenance

Commit `21432f7527` corrects only the owned PROVENANCE document. Before: the text said binding hashes inside `dilutor-eligibility.json` still described the source run, and its pages were filtered to two sites. After: only retained topic-facts/persona data carries those descriptions, and the document explicitly states `dilutor-eligibility.json` is absent and names the retained citation/dilutor inputs. The source/date/command header is unchanged. Before evidence is the original quoted text in A-F2 and the commit diff. After evidence is `check repair-b-stamp-audit: 0 .../implementation/check-repair-b-stamp-audit-1796402191074-2535271.log`, which reads the live absent path and corrected statement. This documentation correction adds no test.

### A-F3 / B-F3 repaired: recording audit

The implementation report now inventories all four main weave stamps, both seed weave stamps, the display-copy stamp, seed derivation, audit evidence and the remaining service/output families. It explicitly lists missing capture commands on provider/pool answers and topic-facts captures, missing display-copy model and the other unstamped recordings. The old report covered only display-copy and audit evidence. The new record is grounded in the live stamp-audit log above. No stamps or fixture bytes changed. This is a missing audit record under T5, not a new assertion or product change, so no additional permanent test is appropriate.

### B-F2 repaired: missing mechanical proof records

The existing two spines and runner now have kept red/control records in `implementation/repair-b-plants.json` and the report's replacement T1 table. S2 actually loses one synthesized lattice row and fails VARIETY_COVERAGE_MISSING. S3 loses its judged design pair and fails the required design-entry result. A separate scratch consumer break forces freshness to fresh and makes S3 reject the wrong staleness route. H6 loses a hash and fails unverifiable. H2/H3/H5/H7/H8/H9 fail on their own input families. Both new runner-start validators fail in validate-inputs under inputs they reject. Missing recordings, evidence-key tampering and a runtime exception in the newest frozen renderer each turn the full runner red, with restored green controls.

Each record retains the same complete case command and all existing assertions. The invalid-arrangement-value probes stayed green and are reported as non-proving limits, not accepted as red evidence. The corrected spec tests use its real rejected unit shape and H3's independent sitemap-key equality. A dated implementation note records these means choices. No branch code or permanent test was changed for this proof-only repair.

Reusable Nit A-N1 is retained narrowly: H6 checks post-staging agreement after intentional rebasing, not the original hash. Recorded a judgment lesson in the registered checkout, `learnings/history/2026-12-04-normalized-fixture-binding-proof.md`, with one active list line, left uncommitted for the operator. Existing input-preparation lessons concern different consumers and did not match this cause/scope. No real uncovered corruption path or fixed pattern justifying an issue was established. A-N2 is a different proof-scope/model-choice reading, not a blocking finding or a new lesson. A-N3 disappears incidentally because the actual planned S2/S3 paths now have direct records and a dated means note.

### A-F1 / B-F1 repaired: complete deletion-run evidence

All 102 reader files now have paired run-check logs in `implementation/repair-b-readers-before.json` and `implementation/repair-b-readers-after.json`. The before side is U1 `0c78062d9a`, preserving the trimmed spines while restoring pre-deletion fixtures. The after side is `21432f7527`. Both sides have 1729 passing cases, 21256 assertions, zero failures and zero skips. Every individual file has equal counts and case results. No test/helper/case/runner configuration was edited or filtered. The report now contains the complete 102-row appendix and the capture-script boundary. All 204 reader logs were read back with akrogon log.

Evidence: `check repair-b-deletion-comparison: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/satellite-spine-trim/implementation/check-repair-b-deletion-comparison-1796402534538-2714084.log`. Its output lists no red exits, count differences or case differences. T3 now has the complete criterion proof, rather than the earlier partial after-only executions. No source file or test changed for this proof-only repair.

### Final repair result

All initial Fixes from A and B are repaired. No Handed to A items and no operator actions remain. Product/test code is unchanged by B. The one documentation commit is `21432f7527e7b81f3f932fbf8fb1c96820b922ec`; its Test-Change trailer cites A-F2 and brief T3/T5 and matches its only changed path. Proof/report-only repairs require no branch commit. Plan changes are limited to one dated implementation note, with no brief/design edits.

Current-head verification: `akrogon verify` run `4f4eb450-5b61-4bd4-9121-f9077d4d3ddd`, green on `21432f7527e7b81f3f932fbf8fb1c96820b922ec`. Setup log `check-setup-1796402504691-2688096.log`; cheap log `check-cheap-1796402540669-2688096.log`, both exit 0. Read back the kept cheap output. All other criterion evidence is current on unchanged runtime inputs. No merge-check command, paid launch, known-red or uncovered failed check occurred.

Final scope/cap evidence: `check repair-b-final-audit: 0 .../implementation/check-repair-b-final-audit-1796402633151-2731783.log`, read back. Head `21432f7527`, clean worktree, 17 total owned paths, no outside edits, 750 fixture files, maximum 517390 bytes, none over 512 KiB, no step-bench capture files. Final inventory is `implementation/repair-b-inventory-final.txt`.

Cleanup evidence: `check repair-b-cleanup: 0 .../implementation/check-repair-b-cleanup-1796402649202-2732556.log`, read back. Both detached scratch worktrees and the temporary helper directory are confirmed absent. All needed evidence is in the authoritative leaf folder. No fixture, script or helper from this repair remains in the code worktree. The reusable Nit lesson remains uncommitted in the registered checkout as required.
