# Review B: predeploy-replan-route

Date: 2026-11-11. Phase: `check.review`. Verdict: **fix**.

Base: `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`.
Reviewed head: `1d3e01ab8bdc3d6186dcce2db699e1fee07b8d45`.
Reviewed the whole initial diff against brief, design, plan and implementation report. No peer review was read. No code was edited or committed.

## Verification

- Read back the current c1–c11 logs with `akrogon log`: all pass, but the coverage gaps below prevent accepting all criterion outcomes.
- Read the recorded cheap-check log, including its base/head and successful typechecks and fixture-network execution. `package.json` runs the planned fixture command, including the 75-second bound, inside `framework:verify:cheap`. No runner configuration, skip or filter was changed by this diff. The report records a green `akrogon verify` on the reviewed head. No full check rerun was needed.
- Missing kept evidence for the reported complete planner suite was supplied during review: `akrogon run-check --name review-b-planner -- bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/` produced `check review-b-planner: 0 .../implementation/check-review-b-planner-1794418913941-3493762.log`: **254 pass, 0 fail**. Read back with `akrogon log`.
- Focused probes used a temporary copy of the current planner test module, preserving its real setup/runPlan/ledger writers and cleanup. Imports were resolved to the worktree. Setup first ran under the configured install lock. `check review-b-probes: 0 .../implementation/check-review-b-probes-1794418759421-3371424.log` records three successful observations: failed preview mutates the ledger, live update deletes a saved choice, and the actual baseline report. Probe assertions check the observed defects, so this green result does not mean the product is correct.
- `check review-b-drift-fixed: 0 .../implementation/check-review-b-drift-fixed-1794418823999-3473524.log` records the actual early-record report and the pool-change preview refusal. An earlier probe invocation (`check-review-b-drift-1794418812301-3457405.log`, exit 1) referenced a describe-local helper from outside its scope. The corrected probe reads the sitemap through `loadSitemap`; this was a probe error, not a product failure or a known-red claim. Both logs were read back.
- The report's additional content/workspace suite claims, including the font-gate retry/base comparison, have no kept logs in this leaf. They are not used here as passing evidence or as a known-red disposition.
- `grants: []`: no paid or live operation was launched or claimed by this review. No count-bound issue applies. Local probes own and clean their temp projects.

All abbreviated log paths above share this leaf's absolute folder: `/home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/predeploy-replan-route`.

## Fixes

### F1: Live update planning deletes saved choices while retaining their cycles

Location: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:717`.

Real source: a live network with an open `dilutor_refresh` cycle and an already produced `04-content/update-choices/<cycle>/<idea>.json`, followed by a plan rerun. Content prep declares these choice outputs in `prepare-briefs.ts:520`; `finalize-network.ts:282` calls `resolveDilutorEntry`, whose `update-units.ts:89` reads that exact path. A rerun during an unfinished content update is a supported recovery action.

The directory deletion executes for both routes. The cycle survives on the live route, but the decision file does not. Finalize then sees no choice and leaves the outcome pending, losing the previously saved decision. The focused probe records `choiceSurvives:false, cycleSurvives:true` after a completed live update plan.

Hits brief criterion 8 and the binding requirement that live networks with cycle history keep today's update path unchanged. Restrict the early-choice deletion to the fresh route and preserve live choices. Add a regression at this real boundary.

### F2: A failed preview writes a failed phase entry

Location: `network-plan.ts:740–745`.

Real source: an operator previews a planned network before its fit input exists, or after a missing/invalid plan input makes `planSites` fail. Preview runs inside the writing run's catch. That catch always calls `appendPlanEntries`, including when `cli.preview` is true.

Probe: prepare and plan the test network, remove `00-network/dilutor-eligibility.json`, save ledger bytes, then run preview. It raises `PLAN_FIT_MISSING` and records `ledgerChanged:true,lastStatus:"failed"`. This violates the read-only preview contract. The same catch also handles exceptions thrown by `planPreviewReport`.

Hits the brief's preview contract and criterion 2 byte preservation. Keep the failure-entry writer outside preview execution. Prove byte preservation for a preview refusal as well as a successful preview.

### F3: Content redo is calculated from the old sitemap and link inputs

Location: `network-plan.ts:860`, staging at `:1238` and `:1544`.

Real source: the operator changes the page pool or a planner fix changes a page/link plan, then previews before committing the replan. The calculation writes only persona files under `stageDir`. The newly calculated sitemap, schema, link plan, dilutors and slot plan remain Buffers in `result.stagedBySite`. They are never published into the directory passed to `forecastContent`.

`prepare-briefs.ts:722` implements `planFile` by using the override only when it exists, otherwise the recorded file. Consequently `siteInputs` and the ranked-page inventory load the old sitemap/link-plan/dilutors while the report's page section shows the new in-memory sitemap. Emit/deletion sets can omit the added page, retain the dropped page and miss changed link inputs. This is a direct read trace from the required pool-change scenario, not a hypothetical malformed input.

Hits criteria 2, 3 and 5 and the design's shared forecast requirement. Make the real proposed plan inputs available to the forecast. Exercise a successful forecast against changed plans and compare its emitted/deleted paths with content prep after applying that plan. Current c2 only checks that the label exists; its actual report says `content redo: refused (pool-smell)` for both sites. The report's claim that this happens because page bodies are missing is incorrect: `smellFailures` scans pool/provider files before `siteInputs`.

### F4: Preview cannot show changed pages awaiting a fresh fit

Location: `network-plan.ts:1207–1214`, `:1404–1422`, `:877–879`.

Real source: change a drawn pool record's slug, then preview before refreezing eligibility. This is the input transition the preview's waiting-links requirement covers. Preview suppresses `PLAN_FIT_STALE` but continues allocation through the old slug-keyed eligibility map. The new slug has no candidates, so it fails before printing the report.

The pool-drift probe follows c5's drawn-record rename, omitting its pre-preview refit. It observes `INSUFFICIENT_AUTHORITIES`, page `review-new-slug`, candidates `0`. Even when stale allocation happens to succeed, the report prints only an axis such as `pages`, not the affected site/page identities that need refitting.

Hits criterion 2 and plan D11. Preserve the known page/name delta and report which site/pages await fresh fit evidence, without treating stale fit rows as current allocation evidence. A preview of this transition must remain read-only, including F2's error path.

### F5: The preview omits required operator information

Location: `planPreviewReport`, `network-plan.ts:807–909`.

Source and consequence: the operator reads the preview to decide whether to start the replan. The actual early-record report captured by `review-b-drift-fixed` prints `name: <same>` and `address: <same>`, with neither actual value. It omits every later-step redo size except content, omits site identity from cycle/idea records, and never lists the sibling's empty open site entry. The operator cannot see the actual addresses, the full redo scope, or every early record being removed.

Hits criterion 2 and design's explicit content/copy review/homepage design/build/rendered review/variety review scope. Include actual old/new names and addresses, content counts and paths, the existing sizes of the later steps, and each cycle site's records including empty entries. This is missing information, not a demand for exact prose. Validate the report's substance per site using a successful forecast, rather than only searching the full string for generic labels.

### F6: Pending-deploy refusal does not name the recovery operation

Location: `network-plan.ts:591`; test at `network-plan.test.ts:3767`.

Source: the operator encounters an existing `09-deploy/deploy_pending.json`. The message says only to resolve the unfinished deploy. It never identifies the next network deploy run's reconciliation as the operation that clears the record, as criterion 7 and D2 require. The new assertion accepts any message containing `deploy`, which the path itself already contains, so the current green run proves none of that recovery guidance.

State the required reconciliation operation in the refusal and verify that the pending record remains intact for both preview and run. Judge the instruction by meaning, not exact wording.

### F7: Interrupted-run proof and recovery instructions do not meet criterion 10

Locations: `network-plan.test.ts:3800–3837`; `.claude/skills/arch-plan-satellite-network/SKILL.md:80`.

Criterion 10 explicitly requires killing at each write step and rerunning. c10 throws a JavaScript error at four coarse points before operations. The catch appends a failed entry and finally deletes scratch, so this is a graceful unwind rather than a killed writer. It never interrupts an individual temp-file write/rename or a ledger write. Its green result cannot establish the stated interruption outcome.

The planner skill says a killed run can rerun, but omits the required order to finish the interrupted replan before continuing and the operator's stale-ledger-lock procedure after confirming no writer is active. A real killed ledger writer is the source of that recovery requirement.

Supply actual interruption evidence at the write boundaries and masked comparison with the uninterrupted result, using the existing command/proof facilities. Add the required operator recovery instructions. This is a missing required proof and instruction, not a claim that recovery has been shown to fail.

### F8: Applied and empty choices are not produced by finalize in the criterion proof

Location: `network-plan.test.ts:3587–3606`.

Criterion 2 explicitly requires the applied-choice and empty-choice cases to be recorded by the existing finalize step. `seedEarlyRecords` directly calls `setIdeaOutcome` for both and writes only a handcrafted applied choice file. It never invokes finalize, never creates the empty choice file, and supplies a fake body hash. These are not the required producer states. The real swap opener covers the withdrawal and pending cases, but cannot prove these two cases for it.

Use the existing `finalize-network` AC6.3/AC6.4 recipes to produce those states, then preview and replan those networks. Retain the byte-preservation and dropped-record assertions. This is a criterion proof gap, not an assertion that a typed outcome alone is invalid product data.

### F9: The page-drop half of criterion 5 has no regression assertion

Location: `network-plan.test.ts:3705–3731`.

The changed c5 fixture renames a drawn record, but retains no old slug and asserts only that the new slug appears somewhere in the preview and final network. A preview omitting every removed page, or a run retaining the old page beside the new one, passes this test. Neither the current c2 nor another new criterion proof asserts the required dropped-page parity.

Criterion 5 expressly requires agreement on both added and dropped pages. Retain the old per-site page sets and compare the preview's add/drop result with the run's actual per-site delta. The deterministic drawn-record rename can remain if it proves both outcomes. No exact report wording is required.

## Test-Change trailer audit

Read the changed-file rule in akrogon's `src/test-files.ts`. All four changed existing test files match it. The commits contain these five trailers:

1. `cdd2673241`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts predeploy-replan-route plan.synthesis — new replan c1..c11 tests plus baseline:'none' fixture and markDeployed anchors for the deploy-evidence route`
2. `cdd2673241`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts predeploy-replan-route plan.synthesis — markDeployed anchors keep the three update-mode preview arms live`
3. `1d3e01ab8b`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts predeploy-replan-route implement — c5 renames a drawn record so the pool-change proof is deterministic`
4. `1d3e01ab8b`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts predeploy-replan-route implement — markDeployed anchor keeps the criterion-4 cap proof on the update route`
5. `1d3e01ab8b`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts predeploy-replan-route implement — 09-deploy entries anchor the cycle fixtures' update route`

Judgment: trailers 1, 2, 4 and 5 cite the route change developed in the leaf plan. Brief criterion 8 is the concrete reason the old update fixtures require deploy evidence; their original assertions remain. Trailer 3's deterministic rename is a valid way to force the required page-set transition, but its proof is incomplete under F9. No existing assertion was deleted. The current c1–c11 logs postdate the final test change. No proof-command correction was recorded or inferred, and the frozen expectations were not silently weakened.

## Documentation and scope

Opened the changed planner skill, the forecast/prepare input contract and affected path helpers. The behavioral documentation is affected and reviewed under F5–F7. No `AREA.md` is changed or deleted. No lesson line is removed. The added canonical config publication in init is narrow support for the existing forecast/config reader, rather than an unrelated refactor.

No reusable nonblocking Nit is held. No operator-only action or credential blocker is open. Request `check.repair` with verdict `fix`.

## check.repair — 2026-11-11

Started from the reviewed head `1d3e01ab8bdc3d6186dcce2db699e1fee07b8d45`. Read both initial reviews, the current brief/design/plan/report and skill references. All three review-A Fixes are duplicates of B findings: A-F1 = B-F2, A-F2 = B-F1, A-F3 = B-F3. No operator action, missing proof machinery or widened live operation is needed. No locked brief/design decision was changed. No existing test expectation or fixture was corrected by B.

Repair head: `c567e0ea0f`.

### Repaired findings

| Finding | Reproduction commit | Repair commit | Result |
| --- | --- | --- | --- |
| B-F1 / A-F2 | `c9ba5f8269` | `0c40c3fbec` | Choice deletion is confined to the fresh route. A live update preserves its pending choice bytes and cycle. |
| B-F2 / A-F1 | `b891eb2ea0` | `bb7375ae63` | Preview exceptions propagate before the catch can append a failed phase entry. Both ledger and network bytes remain unchanged. |
| B-F3 / A-F3 | `57820615c0` | `b0c4c4b598` | Proposed plan files are written into the owned scratch directory before forecast reads them. The new page emits and the removed page's body is listed for deletion. |
| B-F4 | `5d2f48f918` | `a0fa7ba42f` | Stale preview stages known persona/sitemap/schema/slot outputs and reports the site/page identities awaiting fit. It never allocates from stale eligibility. Exact content redo waits for those link inputs. The writing run still refuses `PLAN_FIT_STALE`. |
| B-F5 | `a648957bbd` | `c1afdf35e5` | Actual old/new names and addresses, content counts/paths, later-step scope and empty cycle-site entries print. |
| B-F6 | Command instruction correction | `cf1b5049cd` | Pending refusal names the next network deploy run's reconciliation and says replan does not clear the record. |
| B-F7 instruction portion | Documentation correction | `c567e0ea0f` | Planner skill says to finish recovery before continuing and to remove a killed writer's ledger lock only after confirming no writer is active. Proof portion remains below. |

Each behavior finding has its own reproduction commit followed by its own product commit. Each changed existing test file has a final `Test-Change` trailer citing the finding's real user flow. B added only one reproduction test per proven behavior defect and its necessary fixture support. The F3 fixture support gives numeric fixture pool phrases distinct alphabetic prefixes and seeds the existing editorial-direction fixture so the real forecast executes successfully instead of stopping at the smell gate. This leaves the existing criterion fixtures untouched.

### Red/green evidence

Commands: `akrogon run-check --name repair-f<N>-<red|green> -- bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'replan F<N>:'`. Setup ran first under the configured install lock. Every red was the reproduced leaf defect, not a base-red claim. All cited logs were read back with `akrogon log`.

| Finding | Kept red check (exit 1) | Kept green check (exit 0) |
| --- | --- | --- |
| F1 | `check repair-f1-red: 1 implementation/check-repair-f1-red-1794419063967-3828682.log` — saved choice is missing after update | `check repair-f1-green: 0 implementation/check-repair-f1-green-1794419075916-3855053.log` |
| F2 | `check repair-f2-red: 1 implementation/check-repair-f2-red-1794419090867-3890812.log` — ledger changed after preview refusal | `check repair-f2-green: 0 implementation/check-repair-f2-green-1794419101760-3912429.log` |
| F3 | `check repair-f3-red: 1 implementation/check-repair-f3-red-1794419164776-4040163.log` — report emits the old page and deletes nothing | `check repair-f3-green: 0 implementation/check-repair-f3-green-1794419182767-4064103.log` |
| F4 | `check repair-f4-red: 1 implementation/check-repair-f4-red-1794419217221-4108512.log` — new page hits `INSUFFICIENT_AUTHORITIES` | `check repair-f4-green: 0 implementation/check-repair-f4-green-1794419249174-4152597.log` |
| F5 | `check repair-f5-red: 1 implementation/check-repair-f5-red-1794419285392-6403.log` — actual identity absent | `check repair-f5-green: 0 implementation/check-repair-f5-green-1794419305660-36419.log` |

F6 before: `09-deploy/deploy_pending.json; resolve the unfinished deploy first`. After: `09-deploy/deploy_pending.json; the next network deploy run's reconciliation clears this record, never replan`. This is a correction to the operator's recovery instruction, verified against criterion 7, not an exact-prose regression test.

F7 before: only the generic statement that a killed run reruns, with no lock procedure. After, in the planner skill: `Finish an interrupted replan by running the plan command again before continuing the walk. If a killed writer left ledger.json.lock, the operator removes that lock only after confirming no writer is active, then reruns the plan.` The instruction was reviewed directly against criterion 10 and design Edges Q2.

### Planned proof reruns

The planner implementation and its test/helper inputs changed, so all eleven planned criterion commands were rerun on repair head `c567e0ea0f`, with exactly the planned timeout, test file and `-t 'replan c<N>:'` selections. All returned exit 0. These are the pre-existing planned proofs B did not write. Their known deficiencies remain open below rather than being relabeled as accepted outcomes.

All paths are under this leaf's `implementation/`:

| Check | Kept log |
| --- | --- |
| `check repair-c1: 0` | `check-repair-c1-1794419355334-99986.log` |
| `check repair-c2: 0` | `check-repair-c2-1794419356386-101162.log` |
| `check repair-c3: 0` | `check-repair-c3-1794419357284-102272.log` |
| `check repair-c4: 0` | `check-repair-c4-1794419358175-103387.log` |
| `check repair-c5: 0` | `check-repair-c5-1794419359248-104421.log` |
| `check repair-c6: 0` | `check-repair-c6-1794419359837-105669.log` |
| `check repair-c7: 0` | `check-repair-c7-1794419360420-106307.log` |
| `check repair-c8: 0` | `check-repair-c8-1794419361026-107009.log` |
| `check repair-c9: 0` | `check-repair-c9-1794419361674-107678.log` |
| `check repair-c10: 0` | `check-repair-c10-1794419364356-108426.log` |
| `check repair-c11: 0` | `check-repair-c11-1794419365129-111216.log` |

Additional changed-surface validation: `check repair-types: 0 implementation/check-repair-types-1794419357958-100069.log` for `bun run skills:typecheck`; `check repair-fixture-network: 0 implementation/check-repair-fixture-network-1794419402336-131758.log` for the exact planned `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`. The fixture run reports 351 deterministic file comparisons with no mismatches and green contract/boundary/negative/pool/rendered-pair checks. Both logs were read back. `git diff --check` is clean.

### Handed to A

- **B-F3, criterion 2 proof portion:** the implementation is repaired and its reproduction passes. The planned c2 still stops its forecast at pool-smell. Use the existing `setupForecastNetwork`, real `forecastContent`/`planRun` and prepared-content test recipes to record a successful forecast and compare its emitted/deleted paths with prep after applying the proposed plan. This is a missing case/capture in the existing proof, which the check.repair split assigns to A.
- **B-F7, criterion 10 proof portion:** use the existing Bun test runner, child-process facilities and kill-injection setup to replace the four caught exceptions with actual killed-writer cases at the required write boundaries, followed by masked comparison with an uninterrupted run. The recovery instructions are repaired. The missing case/recording and correction to the planned proof belong to A. No runner, session pool or fixture factory is missing.
- **B-F8, criterion 2 producer cases:** use the existing `finalize-network.test.ts` AC6.3/AC6.4 recipes and `runMain` to produce applied and empty-choice outcomes through finalize before preview/replan. This corrects the existing criterion fixture/expectation and fills producer cases, both assigned to A.
- **B-F9, criterion 5 dropped-page parity:** extend the existing c5 case with its old per-site page sets and verify both added and dropped pages against the preview and writing run. This corrects an existing criterion proof expectation and adds its missing drop case, assigned to A.

Final planner-suite run on the same committed head: `check repair-planner: 0 implementation/check-repair-planner-1794419489649-131713.log`, using the planned `bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/`: **259 pass, 0 fail**. This includes all five reproduction tests after the latest change to the shared test file. Read back with `akrogon log`. No uncommitted code or temporary probe files remain.

No operator actions remain. No reusable Nit is held by B. The move is to `check.fix`, not merge. `akrogon verify` and merge checks are not run for that handoff.

## Re-check after check.fix — 2026-11-11

Verdict: **fix**. Earlier **F7 remains partially unresolved**. No new product defect is alleged.

Prior reviewed base: `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`. Prior B repair head: `c567e0ea0f6ad4881b2dcdf6dfa865faca4ed860`. Handed-off base: `c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6`. Reviewed head: `0e1f85a2f251a5c37c139d6437df3201161c7ab5`. Working tree is clean.

### Repair scope and evidence

Computed both the report's range-diff (`46f03ccc3a..71096f7259` versus `c4c0a819c9..0e1f85a2f2`) and the range from B's actual pre-rebase repair head (`46f03ccc3a..c567e0ea0f` versus the same handed-off range). The former names the rebased B head as its old endpoint; the latter confirms all fourteen previously reviewed/implemented commits are patch-identical. Only `e7a562abd2`, `3c6f0fb748` and `0e1f85a2f2` are added. Main's four intervening commits were excluded from repair review. Kept results:

- `check recheck-range-recorded: 0 implementation/check-recheck-range-recorded-1794421183801-2965711.log`.
- `check recheck-range-prior: 0 implementation/check-recheck-range-prior-1794421184029-2966171.log`.

Both were read back with `akrogon log`. Reviewed all three added commits, the changed test helper, the finalizer/forecast contracts and the ledger's actual write/lock path. Opened the unchanged planner skill: its recovery-order and stale-lock instructions remain present. No documented product behavior changes in this repair, no `AREA.md` change and no lesson removal.

Read back the final current suite: `check fix-planner: 0 implementation/check-fix-planner-1794421129579-2749347.log`, **259 pass, 0 fail**. Its start follows the final test/helper commit. Read the successful typecheck log `check-fix-types-1794420929973-2525582.log`. Also checked verify receipt `8a2dd8b4-d69f-4f7e-805f-28dc5313f0bc`: exit 0, base `c4c0a819c9`, tree `40e50a2f8ef39c9bd55f2b037ddfa5effbcfb4da`. Independently compared `HEAD^{tree}` and receipt head `1bdc721174^{tree}`: identical. Its kept `check-cheap-1794420947300-2529051.log` was read with `akrogon log`; fixture-network and browser-owner checks are green. The pass's internal `out`/`err` files are not accepted paths by `akrogon log`; they were used only to locate that normal kept check log.

No fresh suite rerun was needed: the concern below is explicit missing scenario coverage, visible in the current test and hooks, rather than a disputed current test result. No paid/live operation was launched. No known-red disposition is needed.

### Earlier finding dispositions

- **F3 proof portion and F8 resolved:** c2 now gets valid applied and null-choice outcomes through the real finalize main, verifies their outcomes, uses the working forecast fixture, checks preview byte preservation, then compares each site's emitted/deleted paths with the post-apply forecast. The existing content planner remains the source of that calculation. Read `check-fix-c2-green-1794420845353-2419008.log` and the deliberate-break log `check-fix-c2-break-1794420842192-2414263.log`, which fails the emitted-path comparison when report output is removed. The final 259-test run covers the latest helper and case.
- **F9 resolved:** c5 keeps the old per-site sets, compares preview additions/removals to the writing run's actual delta, recomposes each final set and explicitly verifies removal of the renamed record's old slug. Read `check-fix-c5-green-1794420687644-2183812.log` and `check-fix-c5-break-1794420683770-2178386.log`, which fails the dropped-page comparison when minus entries are removed. The replacement assertions preserve and strengthen the earlier page-add outcome.
- **F1, F2, F4, F5 and F6 remain resolved:** their product and reproduction commits are unchanged by the refresh and covered by the final suite. F7's recovery instructions also remain resolved.

### F7 remains open: criterion 10 still lacks the required write-step cases

Locations: `test/network-plan.test.ts:4098`, `scripts/network-plan.ts:697–713` and `:440–444`, `satellite-ledger.ts:184–194` and `:249–262`.

The corrected test does prove six genuine child SIGKILLs. That closes the caught-exception part of F7. However, its six-element list selects only `rename-file:site-1:03-ia/sitemap.json` from the new per-file hooks. It never kills between the link-plan and dilutors commits, at the remaining file boundaries on either site, or after a temp file write before its rename. Those are reachable interrupted states of the real writing run. In particular, the adjacent link-plan/dilutors writes can leave a mixed pair, the concrete interrupted state already identified in the chart and original F7.

The new `ledger-write` hook fires **before** calling `updateNetworkLedger`. It therefore kills before lock acquisition and before the atomic ledger write. It is effectively the same artifact state as `phase-entries`, rather than a killed ledger writer. Neither the early cycle-drop mutation nor the phase-entry write is interrupted while holding the lock. The documented operator stale-lock recovery is consequently never exercised by the new case.

Criterion 10 names recovery when killed at **each write step**. A passing sample of six points cannot establish that outcome while the other named write states are absent. This is the existing finding's missing proof, not a claim that the product has been demonstrated to fail recovery and not a request for a new runtime guard, journal or automatic lock recovery.

Complete the case set with the existing child runner and test injection: exercise the per-file commit boundaries on the configured sites, the temp-write/rename interruption state, and the actual ledger mutation boundary. For a killed writer holding the ledger lock, use the documented operator recovery sequence after establishing that the child is dead, then compare the rerun with the uninterrupted reference using the existing timestamp mask. Keep production recovery behavior unchanged.

Read the claimed c10 evidence: `check-fix-c10-1794420652067-2093010.log` is green; `check-fix-c10-break-1794420661891-2123204.log` proves that removing `choices-delete` makes its arm miss SIGKILL. That is valid proof that the hook is reached, but it supplies none of the missing states above. F7 remains blocking under criterion 10.

### Repair Test-Change audit

The three new commits have the following final trailers. Both files match akrogon's `src/test-files.ts` rule.

1. `e7a562abd2`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts review-B F7 — replace thrown-error kills with real SIGKILL arms plus rename-file and ledger-write points per criterion 10`.
2. `e7a562abd2`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/replan-kill-child.ts review-B F7 — new child runner for criterion 10's real killed-writer arms`.
3. `3c6f0fb748`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts review-B F9 — c5 gains per-site add/drop parity assertions for criterion 5`.
4. `0e1f85a2f2`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts review-B F3/F8 — seedEarlyRecords gains the finalize arm and c2 gains the post-apply forecast comparison for criterion 2`.

All cite actual findings and criterion outcomes. The prior trailers remain accepted because their patches are identical. No configured runner was skipped, filtered or disabled. The Bun proof commands and criterion selections stay the same; the changed inputs/cases are documented in plan implementation notes and report. C2/c5 satisfy the intended stronger outcome and deliberate-break guard. C10 preserves its former samples and adds real signal death, but does not yet complete its required cases. No test expectation correction without a cited source was found.

No new Nit or operator action is held. Request `check.repair` for the unresolved F7 proof.

## check.repair — 2026-11-11, remaining F7

Head remains `0e1f85a2f251a5c37c139d6437df3201161c7ab5`; the working tree is clean. Re-read the skill and references, current brief/design/plan/report, and the latest re-check findings. F7 is the only remaining Fix. The recovery instructions and product repairs remain accepted.

The prior correction supplied real SIGKILL but retained a sampled case list. It missed the finding's required scope: only one per-file boundary is selected, no arm leaves a written `.plan-tmp` before rename, and `ledger-write` fires before entering the ledger mutation. Confirmed these locations again against the current loop, append helper and existing child runner. There is no newly proven product bug to repair in B and no missing runner, fixture factory, dependency, credential or live authorization.

### Handed to A

- **F7 / criterion 10:** complete the existing `replan c10` proof using `replan-kill-child.ts`, Bun child-process execution and the current planner test fixtures. Exercise all configured sites' per-file write/rename boundaries, including the mixed link-plan/dilutors state, the interval after temp write before rename, and an actual locked ledger mutation. Establish child death before performing the documented operator lock cleanup, rerun, and compare against the uninterrupted reference with the existing timestamp mask. Keep the already passing cases and recovery instructions. This is a missing case/recording and correction to the existing criterion proof, which check-issue's check.repair split assigns to A.

No code, tests, plan or design changed in this routing pass. No commits or new test/proof runs were made. Earlier passing evidence remains current for unchanged inputs, but does not close F7. No operator action or reusable Nit is open. Request `check.fix`; no verify or merge check runs for this handoff.

## Re-check of completed F7 repair — 2026-11-11

Verdict: **ready**.

Base remains `c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6`. Prior reviewed head: `0e1f85a2f251a5c37c139d6437df3201161c7ab5`. Reviewed head: `19b123cb0937d9f6e3b3f0c888ee6c6f7c409aed`. No refresh occurred in this pass, so the repair scope is that single added commit. Reviewed its complete diff, updated plan notes and implementation report. Working tree is clean. No code was changed or committed by this review.

**F7 resolved.** The case list now exercises all seven staged files on both configured sites, both before each file write and after its temp write before rename. This covers the mixed link-plan/dilutors state and checks that rerunning removes the leftover temp-file state through the final file-set comparison. Both cycle-drop and phase-entry callbacks now expose an in-mutation hook. Traced `updateNetworkLedger` to confirm those callbacks execute inside `withLedgerLock`; the hooks no longer merely kill before lock acquisition. Each locked-mutation arm first awaits and asserts child SIGKILL, checks the stale lock exists, removes the owned fixture lock following the documented operator procedure, reruns and compares masked artifacts and completed-entry history with the uninterrupted reference. The actual list contains 34 arms. Production installs no probe, and normal mutation return values and commit order are unchanged.

Read the unchanged planner skill's recovery paragraph and the ledger lock/write implementation. The documentation still requires finishing an interrupted replan before continuing and confirming no writer is active before removing a stale lock. No documented product behavior changed in this repair. No new runtime refusal, lock recovery mechanism, journal, dependency or external operation was introduced.

### Verification evidence

All cited paths below are under this leaf's `implementation/` and were read back with `akrogon log`.

- `check fix-c10-full: 0 check-fix-c10-full-1794421537651-3489848.log`: full killed-writer case set, 2,555 assertions.
- `check fix-c10-full-break: 1 check-fix-c10-full-break-1794421548054-3555673.log`: deliberately removing the temp-gap hook makes `rename-tmp:site-1:01-persona/persona.json` exit normally, and its required SIGKILL assertion fails. This is the expected deliberate-break result, not a red required check or a known-red claim.
- `check fix-c10-final: 0 check-fix-c10-final-1794421587115-3568748.log`: restored full case set, 2,555 assertions.
- `check fix-planner2: 0 check-fix-planner2-1794421842248-3881293.log`: exact planned `bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/`, **259 pass, 0 fail**, including all criterion and reproduction cases. This run follows the final repair commit and latest test/helper changes.
- Current verify receipt `14e4a3c7-992e-4768-b33b-d91e74b3322d` records head `19b123cb0937d9f6e3b3f0c888ee6c6f7c409aed`, base `c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6` and exit 0. Its kept cheap log is `check-cheap-1794421874511-4105154.log`. Required checks, including typechecks, fixture-network and browser-owner, pass.
- `git diff --check 0e1f85a2f2..HEAD` is clean. No tests were skipped or disabled, and the planned Bun command, timeout and criterion selection remain unchanged. No additional suite rerun is needed with this current complete evidence.

### Trailer and final disposition

The new commit's final trailer is `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts review-B F7 — complete per-file, tmp-gap and locked-mutation kill coverage per criterion 10`. The file matches `src/test-files.ts`; the cited F7 and brief criterion 10 justify extending the previous sampled proof. Earlier assertions and required outcomes are retained. The original site-level boundary sample is covered by the first per-file boundary of that site. No uncited expectation correction was introduced. Earlier accepted trailers and patches remain unchanged.

All F1–F9 are now resolved, including the earlier A duplicates. No new Fix, held Nit, reusable Nit lesson or operator action remains. No `AREA.md` or lesson change is in this repair. No paid/live activity was launched or claimed, and no count-bound issue applies. Request `merge` with verdict `ready`.

## Merge attempt — 2026-11-11, red integration check

Attempt: `97c8128e-a451-4a1c-a317-0e3e94c80fee`. Applied rebase target: `f754f69c54aa31453fb02f5f576787cc4e747573`. Prior reviewed head: `19b123cb0937d9f6e3b3f0c888ee6c6f7c409aed`. Rejected/tested top: `a95f2d1bac2ed9bce290981ffff8bd1fd13d1919`. Wake: `red`; rejected verify run: `8ba1e0b9-0889-4dcf-bd8e-d12d5d7a1e12`. The command already applied the rebase. HEAD matches the supplied top, the worktree is clean, and B did not fetch, rebase, edit, commit or push.

Read the current brief/design/plan/report and reviews, batch state and rejected receipt before judging the failure. Required merge verification invoked **`bun run framework:verify`**, without additional arguments, through `akrogon verify --attempt 97c8128e-a451-4a1c-a317-0e3e94c80fee`. It completed its own verdict with exit 1 after roughly 311 seconds. Kept output: `verify verify: 1 implementation/check-verify-1794423048965-1249566.log`; read with `akrogon log`. The receipt records the same target and tested top.

Four tests failed in three integration commands. Expected negative-fixture diagnostics elsewhere in the log were not counted as failures.

### M1: Page-record update integration lacks live evidence

Command/unit: `test:satellite-anatomy`, configured as `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/`.

Failed test: `page-records end-to-end (plan C9) > real chain: pools, init, plan, briefs, peer exclusion, rerun identity`.

Failure: `HALT: PLAN_FIT_STALE: page-records-e2e-2026-q1/dilutor-eligibility.json: pages differs`, at `page-records-e2e.test.ts:261` calling `runPlan`.

Causal trace: the test copies frozen peer fixtures, opens a cycle covering the other four sites, then expects the peer to remain unaffected. It establishes no completed deploy entry or snapshot for this update run. The leaf now correctly drops cycles and plans every site when the network is not live, so this test enters the fresh route with fit evidence for a different emitted page set. This is the same fixture-contract change covered by the leaf's other live anchors, now exposed by the full integration suite. The failure has a direct cause in the leaf's liveness/affected-site change, so it is not treated as a base red.

### M2: Editorial-identity update integration lacks live evidence

Command/unit: `test:entity-identity`, configured as `bun test --isolate ./.claude/skills/arch-define-entity/test/`.

Failed test: `editorial identity end-to-end > real generator, planner, prep and repeat check over a mixed peer network`.

Failure: `PERSONA_INVALID`, file `site-4/01-persona/persona.json`, missing `/editorial_identity` and schema version `1.0.0` instead of `1.1.0`; stack reaches `previewSiteDraws` and the `runPlan` call at `editorial-identity-e2e.test.ts:262`.

Causal trace: the test intentionally converts a peer persona to the legacy shape, then opens a cycle whose peer entries have state `deployed`. Those cycle states are not deployment evidence under the accepted route contract. Without completed deploy entries or snapshots, the network takes the fresh route and the intentionally read-only legacy peer is read as a fresh affected site. This test's intended live-update premise needs to be represented through real deployment evidence while retaining its legacy-peer and identity assertions. The failure is causally related to the leaf and cannot be covered as unrelated known-red.

### M3: Recorder integration receives schema warnings on stderr

Command/unit: `hooks:selftest`, configured as `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`.

Failed tests in `fixture-weave-recorder-repair.test.ts`:

- `gate-after-repair: a named repair clears co-attributed outside findings and records`, line 258.
- `F2: baseline residue still requires copy judgment and a verifying rerun before recording`, line 475.

Both expect empty recorder stderr but receive two lines of `unknown format "uri" ignored in schema at path "#/properties/source_url"`. The recorder is a real Bun child with the test's preload. The log establishes this failure, but this merge pass has not established its root import/runtime cause or whether the same two failures occur at the rebase target. It is not accepted as a known-red, and no existing stderr expectation has been weakened.

### Disposition and reproduction scope

The required aggregate command has definite leaf-caused failures M1/M2. Correcting the update fixtures/expectations falls under merge-issue's exception assigning test expectation corrections to A; B cannot fix these at merge. A full merge-suite retry or unrelated-base cover cannot clear these two failures. No retry, mechanical repair, merged gate or push was attempted. The existing green leaf checks remain valid for their scope, but do not satisfy this red merge receipt.

Route to `check.fix` with this attempt. A must reproduce the rejected-head failures through `akrogon run-check`, using the narrowest failing commands rather than the whole merge suite. Appropriate scopes are the individual `page-records-e2e.test.ts` and `editorial-identity-e2e.test.ts` files with the configured `--isolate` runner, and `fixture-weave-recorder-repair.test.ts` with the configured hooks runner/guard semantics. Preserve each command's exact invocation, rejected base/head and red output, then record the corrected-head command/base/head and passing result in `implementation/report.md`. Diagnose M3 before choosing a product repair or expectation correction; if it proves unrelated, apply the lifecycle retry/base judgment with kept evidence rather than labeling it pre-existing without proof. No new live authorization or operator action is required.

The merge pass makes no claim that this leaf landed. No completion line was printed, so no broadcast applies.


## B re-check — 2026-11-11, merge-red repairs M1–M3

Verdict: **ready**. Base `f754f69c54aa31453fb02f5f576787cc4e747573`; reviewed head `9844951c892c14fa96bb97c34b779f97b15747b6`. Scope is only `a95f2d1bac2ed9bce290981ffff8bd1fd13d1919..9844951c892c14fa96bb97c34b779f97b15747b6`, the three repair commits. A did not refresh or rebase this pass, so no new range-diff is needed. Earlier F1–F9 remain resolved.

- **M1 resolved:** `854edb69c23a9060d936c4970d6eee38075288be` adds completed deployment entries to the four update sites. This represents the integration test's existing live-update premise under criterion 8. Peer exclusion and rerun assertions are unchanged.
- **M2 resolved:** `9844951c892c14fa96bb97c34b779f97b15747b6` adds completed deployment entries for the mixed five-site network. The legacy peer remains read-only on the update route, with all original legacy/identity assertions retained.
- **M3 resolved:** `7f9dd1ca03bee1aea8d171abdd06b4b4b89456a0` moves brief-schema compilation to the first validation. Import-only recorder processes no longer compile the unused schema or emit its warnings. Schema bytes, Ajv options, validation and refusal behavior remain the same. The existing invalid-brief boundary test passes after the repair. No warning suppression or recorder expectation change was added.

The report's B evidence supplement records exact narrow runner arguments, rejected and repaired base/head, all three rejected-head red logs and all three repaired-head green logs. B independently reproduced all four original failures and read every cited log through `akrogon log`. Repaired results: M1 7/7, M2 2/2, M3 11/11. The exact planned planner command passes 259 tests with 7,578 assertions, including c1–c11. Current leaf receipt `48a4eea5-5855-4b6d-b9b1-b9bee4673f9e` is green on the reviewed head/base; its required cheap checks include typechecks, fixture-network and browser-owner. The full merge suite was not rerun in this review and remains the merge gate.

### Test-Change audit

Both changed test paths match akrogon's `src/test-files.ts` rule. Their final trailers are:

- `Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts merge M1 — live anchors for the update route per the deployed-network contract`
- `Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts merge M2 — live anchors for the update route per the deployed-network contract`

The actual merge failures and brief criterion 8 justify both fixture corrections. No planned test, assertion, runner setting or timeout was skipped, weakened or disabled. No new test was introduced in these repairs.

Read the unchanged content-prep documentation for the schema boundary. No documented product behavior changed. No AREA or lesson change is present. `git diff --check a95f2d1bac..HEAD` and the final worktree status are clean. No code was edited or committed during review. No Fix, held Nit, reusable Nit or operator action remains. No paid/live operation was launched. The temporary rejected checkout and review helper scripts were removed after evidence collection. Request `merge` with verdict `ready`.


## Merge attempt — 2026-11-11, 222b95ea unchanged-head retry

Attempt `222b95ea-72ed-4d6e-8159-f85ea623e1db`; applied target/base `f754f69c54aa31453fb02f5f576787cc4e747573`; tested top/head `9844951c892c14fa96bb97c34b779f97b15747b6`. HEAD matches, worktree clean. No fetch, rebase, code edit, commit or push by B.

Automatic `akrogon verify --attempt 222b95ea-72ed-4d6e-8159-f85ea623e1db` ran exact aggregate command `bun run framework:verify`, exit 1, run `c7cb537f-cc2d-4c0a-93d6-6a3c69d062c1`, kept `implementation/check-verify-1794424392653-2834757.log`, read through `akrogon log`. Cheap stage exit 0; core exit 1. The four prior merge failures are absent. The actual failing unit is `test:remote-image`, invoked as `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. The injected control's `CONNECT cdn.shopify.com:443` rejection is expected and its control passes. The subsequent ordinary build fails `[FAIL] no network attempts during build: GET /; GET /`, followed by `remote-image: 1 assertion(s) failed` and `Exited with code 1`. No named Bun test failed. Version-migration's baseline-build error and EmDash's startup-death diagnostic belong to passing negative cases, not this failure.

Causal review: the complete base-to-head changed-path list touches planner routing, forecast/prep, deploy evidence and their integration tests. It touches no remote-image fixture, template, runner, proxy helper, shared fixture installer, dependency or verification runner. Read the actual proxy control and ordinary runner: they use a fresh copied Astro fixture and a local recording proxy, with no planner import or operation. No plausible leaf cause is established for the unexpected local GETs. Per lifecycle rules, B launches one exact aggregate retry on this unchanged head via `akrogon verify --attempt 222b95ea-72ed-4d6e-8159-f85ea623e1db`. This local check has no paid/live stage or grant count. Result pending.


Retry result: **green**, run `2154594b-5665-4c4c-96ba-530c6a1ad44b`, same exact command `akrogon verify --attempt 222b95ea-72ed-4d6e-8159-f85ea623e1db`, same base/head/tree and scope. `verify verify: 0 implementation/check-verify-1794424825436-3505684.log`, read through `akrogon log`; required cheap and core stages both exit 0. The ordinary remote-image proof reports `[PASS] no network attempts during build` and `remote-image: all assertions passed`; its injected-fetch control still rejects as intended. Record the original remote-image red as **inconsistent**, with both logs above. This is a green retry, not a known-red exemption, so no base-red filing applies. No test, code or command was altered between runs. The full green merge receipt now covers the reviewed head. Worktree remains clean. Completion-owner briefs gathered: content-prep-forecast, predeploy-replan-route and replan-walk; replan-walk is still open, so no owner completion is inferred from this leaf's merge.

Merge gate: `akrogon phase predeploy-replan-route merged --slot B --check --attempt 222b95ea-72ed-4d6e-8159-f85ea623e1db` returned `ok` (exit 0), accepting the current green receipt and Test-Change trailers. B now invokes the command-owned push/move under this attempt.
