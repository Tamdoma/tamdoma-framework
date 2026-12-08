# Review B: n1-released-trim-area

Date: 2026-12-06. Phase: check.review. Verdict: **fix**.

Base: `f956524bd72d45a98939780177030eda6d566a4e`.
Reviewed head: `a4484783714948b634f25a0ae929a00a26b629f8`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/n1-released-trim-area`.
The worktree was clean. No code, tests, plan, brief or design changed during review.

## Fixes

### F1. Restore the protected preflight refusal and approval cases

The deleted `.claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts` contains `SKIP on the unrun approval_required preflight refuses unchanged` and `SKIP on an armed preflight gate refuses; APPROVE advances to live-audit-pull`. These are P6 operator-approval cases, not ordinary metadata checks. Brief criterion 2 explicitly says the P1–P11 protections keep every refusing and allowing case. Criterion 4 also preserves the protected surfaces unchanged except a recorded cause fix. No cause fix is recorded here.

Real source: an operator runs the shipped `seo/live-site-audit` blueprint and submits SKIP or APPROVE at `live-audit-preflight`, before the paid pull. The blueprint's `Constraints` item 1 explicitly says that checkpoint cannot be skipped. The deletion removes this blueprint's checked refuse/allow transitions from `test:audit-live-site`. The cited surviving `checkpoint-skip.test.ts` runs the backlink-review blueprint. `blueprint-checkpoint-cadence.test.ts:151` compares `checkpoint` phase sets, not this phase's `approval_required` property. Neither changes the brief's explicit preservation requirement.

Repair: restore the protected refusing/allowing cases unchanged and correct their verdict and trailer. Judge the remaining selectable/parse case separately under the keep rule. Hits brief criteria 2 and 4, design P6. This is a contradiction of a required input to the recorded delete choice, not a preference for a different test layout.

### F2. Restore the charge-snapshot regression catcher

The diff removes `fix-list charges stay tied to the evidence when a pull completes during analysis` from `live-site-audit-e2e.test.ts`. The report calls it a detail implied by the spine. It is an actual regression catcher:

- Commit `c75678987bc432284cff6ed11b254dcbef4b5e16` adds that exact reproducer, titled `test(audit-blueprint): reproduce charge snapshot drift`.
- Commit `4b7add61abebad098d710b5ea8fd6c47d548eccf` fixes the finalizer to render charges from the analysis evidence instead of rereading the mutable manifest totals.
- `issues/closed/live-site-audit/audit-blueprint/review-B.md`, F4 and its repair entry, pair the defect with the named red and green commands. I read both kept logs with `akrogon log`: `implementation/check-repair-b-f4-snapshot-red-1795239304015-1839196.log` shows this case red (expected `$0`, received `$0.078`, 8 pass / 1 fail), and `implementation/check-repair-b-f4-green-1795239333161-1842707.log` shows it green (9 pass / 0 fail).

Real source: a paid pull completes after evidence creation while the operator finalizes the existing analysis. Reading current manifests instead of the cited evidence then reports different charges in the delivered fix list. The surviving spine finalizes before its second pull, so it never creates that difference. The deletion drops the exact case that caught this real bug.

Repair: restore the case unchanged, mark it C, and correct the report and trailer. G3's title scan alone missed the second required source, leaf records pairing defects with failing probes. Recheck that source for the other cuts as required by the design. Hits brief criterion 4 and the design's 2026-12-05 keep rule. The historical red/green evidence contradicts the recorded no-keep verdict.

### F3. Complete the plant record for the other money and spend deletions

The report says only the two keyword-quota variants and the plan-audit transport case are risk-area deletes. That classification omits cases directly checking spend control and accounting:

| Deleted case | Real source and covered outcome |
|---|---|
| ahrefs: `runner refuses to pull when the operator recorded web-search` | The documented `r0/pull-ahrefs-data` route reads an operator source choice before making charged requests. An existing web-search choice reaches the separate `SOURCE_CHOICE_NOT_AHREFS` branch, not the missing-file branch kept by the leaf. |
| ahrefs: `runner accepts an unlimited quota state` | An Ahrefs limits response with null caps permits a paid keyword pull. This is the allowing side of quota handling. |
| ahrefs: `runner halts when a finite workspace limit has null usage` | The limits response controls whether a charged operation proceeds with an unknowable remaining quota. |
| ahrefs: `authority-snapshot writes provenance-stamped rows with measured zeros and appends the pull log` | The assertions include the real runner's projected and actual units in `pull-log.json`. |
| ahrefs: `keyword-surfaces normalizes kd from difficulty and appends to an existing pull log` | The assertions check both preserved accounting entries and keyword projected/actual unit totals. |
| ahrefs: `keyword-surfaces records cost warnings when the cost header is absent` | The provider omits `x-api-units-cost-total-actual`; the runner must record unknown spend rather than invent a measured value. |
| evidence-pack: `a planned command with no manifest reports zeros` | The delivered evidence includes a charges row for a command that has not run. |
| plan-audit: `plan.json holds the same command values and answers/ exists empty` | The persisted command caps and expected spends are read by the paid pull, as the blueprint's Constraints item 2 states. |

These are not merely fixtures that happen to carry a price. Their assertions exercise the spend boundary or spend ledger itself. Their deletion may still be allowed after a proper verdict, but criterion 2 requires a plant record for each risk-area delete. Neither recorded plant is mapped to these outcomes: plant 1 removes the below-projection throw, and plant 2 drops a SERP location code. Their red logs are valid for their stated scope and do not establish these omitted outcomes.

Consequence today: this leaf claims criterion 2 complete while these risk deletions lack its required evidence. Repair the classification and provide the required scratch-worktree defect/catcher records using existing proof tools, or retain the affected cases. Also account for the snapshot case under F2, which must be restored rather than cut. This finding asks for the explicit criterion's evidence, not an extra permanent test or a product change. Hits brief criterion 2 and plan G5/G6.

### F4. Correct the case counts and completed-group record

Criterion 7 asks for counts, but the report gives approximately 46 data-led cases and approximately 13 generated cases. The three deleted files have 55 cases: journalist-pitch has 7 direct cases plus 22 `expectDraftReject` calls, press-release has 9, and research-article has 17. The base live-site files have 77 cases, not 78. Across the 12 files, the totals are 159 at base, 37 kept and 122 deleted: 58 trimmed cases plus 64 cases in deleted files.

The completed-group entry also says group A kept 20 cases and deleted four whole files. The final group-A diff keeps 26 live-site cases and deletes five whole files. Its quoted group-A/B commit IDs predate the rebase, while the final commit list has the current IDs. The later final list establishes the real commits, but the report should make that relationship explicit.

Real source: the operator and `verify-collapse` consume this leaf's report to assess completed scope and yield. The current record understates the cut and does not reconcile its per-file states with its aggregate counts. Repair the counts and group record against the actual base/head diff, including the F1/F2 restorations. Hits brief criteria 6 and 7 and plan G11's count reconciliation. This is a factual record error, not a demand for a particular prose format.

## Verification evidence

- The committed-head leaf receipt is `b890a9c3-f057-4c79-a639-ad4768b97dba`, scope `leaf`, base and head as above, setup exit 0 and cheap exit 0. I read its row in the registered checkout's `issues/verify-runs.jsonl` and read the kept cheap log through `akrogon log`: `implementation/check-cheap-1796569091962-3564290.log`. Its final jobs complete normally. This is a valid cheap result, not a full merge-suite result.
- `implementation/check-leaf-files-rerun-1796568473116-3016473.log`, read with `akrogon log`: 37 pass / 0 fail, 980 assertions across seven files on `fc0eb9afe3`. The final group-E commit changes only package wiring, not those files or their helpers/fixtures. This proof remains current for their contents.
- `implementation/check-ahrefs-line-rerun-1796568478587-3025147.log`: 17 pass / 0 fail in the shared client file. That was the intermediate script shape. Group E restores the surviving runner token; the separate seven-file run proves its two kept cases, and the final wiring check/receipt proves reachability.
- `implementation/check-wiring-checks-1796568930244-3475984.log`: 40 pass / 0 fail on the final head.
- Both plant logs were read with `akrogon log`: `check-plant-ahrefs-quota-halt-1796568278085-2927407.log` has the named quota catcher red with its sibling green; `check-plant-plan-audit-task-shape-1796568294539-2931963.log` has the named task-shape catcher red and the other seven cases green. The paths in both logs are the separate scratch worktree. No later edit changes their catchers' contents.
- Earlier cheap failures are followed by the reported green retry and the final completed green receipt on the same final head. No known-red cover is claimed or needed for this review. Merge checks were not run by B.
- `git diff --check <base>...HEAD` is clean. No test file was added, no runner was changed to skip/filter a planned case, and no new check judges model-written wording.
- No covered operation, live service call or paid model launch was made by B. The implementation uses stubbed transports/committed responses and reports zero paid sessions. No operator action is needed.
- Optional read-only count audit `review-b-record-audit`, run `dc061b5c-b7fa-4920-a234-829d41182ea9`, stayed `waiting` behind another leaf's land and was cancelled before launch with `akrogon stop-run dc061b5c-b7fa-4920-a234-829d41182ea9`. It supplies no test evidence. No capture pair or fixtures were created; see `implementation/cleared-dc061b5c-b7fa-4920-a234-829d41182ea9.md`. F4's numbers come from reading/counting the base/head source declarations, including the generated journalist cases.

## Plan, sweep and documentation assessment

G1's 12 base files all have one final file-state section. G2's zero-rescue classification and G4's order have no contrary evidence in the reviewed cuts. G3 fails to account for the historical catcher in F2. G5 is incomplete as F3 states. The two G6 isolated plants are valid within their recorded scope. G7's final script ownership is correct: the journey and ahrefs runners remain wired, while the deleted data-led script and its rest-d token are gone. G8 retains `evidence-run.ts` and the two live-site fixture files for surviving readers and leaves foreign shared fixtures alone. No fixture was trimmed or deleted, so no changed fixture needs a reader-parity rerun. G9's owned fixture files are below 512 KB. G10's report asserts script-generated trailers. G11's reported count reconciliation is wrong as F4 states.

No new test file needs a proof-order justification. The seven surviving files contain only retained cases and import/comment changes for the cuts. The explicitly identified C case in `evidence-records.test.ts` is unchanged. The other special spines, step-bench dependencies, walk-control replays and renderer sweep are untouched. F1/F2 are the exceptions to the report's protection claim.

Opened `docs/reference-index.md`, the live-site-audit blueprint, the journey skill's pull-route contract, `.claude/guides/testing.md` and the data-led README. No documented product behavior changed. The README edit removes the three rows for deleted test paths and leaves the product contract intact. No `AREA.md` changed or was deleted, so there is no changed-area path-list obligation. No lesson line was removed or added in the diff.

## Test-Change trailers

Reviewed all trailers in `<base>..HEAD` using the installed `src/test-files.ts` classification. Twelve paths require trailers and all twelve have one. No added test file or ledger exemption is involved.

| Commit | Path under repository root | Source judgment |
|---|---|---|
| `dc0b4481be` | `.claude/skills/test-audit-live-site/test/evidence-pack.test.ts` | `implementation/report.md` keep-rule trim verdict. Missing risk classification/plant for the no-manifest charges case: F3. |
| `dc0b4481be` | `.claude/skills/test-audit-live-site/test/evidence-pages.test.ts` | Report's per-case small-detail/no-keep verdicts agree with the diff. |
| `dc0b4481be` | `.claude/skills/test-audit-live-site/test/evidence-records.test.ts` | Report's trim verdict; named C case unchanged. |
| `dc0b4481be` | `.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts` | Report's trim verdict contradicts the snapshot regression evidence: F2. |
| `dc0b4481be` | `.claude/skills/test-audit-live-site/test/plan-audit.test.ts` | Report's trim verdict; task-transport plant exists, but persisted spend/cap deletion is omitted from risk record: F3. |
| `dc0b4481be` | `.claude/skills/test-audit-live-site/test/analysis-instructions.test.ts` | Report's all-text-check deletion matches the file. |
| `dc0b4481be` | `.claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts` | Report's duplicate claim conflicts with explicit P6 preservation: F1. |
| `dc0b4481be` | `.claude/workspaces/seo/data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs` | Report's no-keep verdict is grounded in the cut rule and downstream operator review. Counts require correction: F4. |
| `dc0b4481be` | `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs` | Same cited keep-rule verdict, judged as part of the three-file batch. |
| `dc0b4481be` | `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs` | Same cited keep-rule verdict, judged as part of the three-file batch. |
| `23fa325323` | `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts` | Report's trim verdict omits spend-control/accounting outcomes from its plant obligations: F3. |
| `23fa325323` | `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` | Report's small-detail/redundancy verdicts match the cuts; budget-ceiling halt remains. |

## Nits and operator actions

None. F1–F4 are blocking contract/evidence findings. Verdict: **fix**, request `check.repair` for slot B.

## 2026-12-06 check.repair routing

Head remains `a4484783714948b634f25a0ae929a00a26b629f8`, base remains `f956524bd72d45a98939780177030eda6d566a4e`. Routing was settled before edits. F4 is a factual lifecycle-record correction owned by B. F1–F3 require the writer to redo recorded keep/delete or risk-classification choices with the findings' evidence, under check-issue's recorded-model-choice exception. No locked decision or operator action needs changing.

### Handed to A

- **F1:** recorded duplicate/delete choice omitted the mandatory P6 preservation input. Redo it against brief criteria 2/4, restore the protected refusing/allowing cases and correct the report/trailer. Exception: recorded model choice.
- **F2:** recorded detail/delete choice contradicts the historical snapshot-drift red/green evidence. Redo it, restore the exact regression catcher, and check the other cuts against the required leaf-record source. Exception: recorded model choice.
- **F3:** recorded no-risk classifications omit the eight spend-boundary/accounting outcomes listed in the finding. Redo those classifications and resulting cut decisions, retaining the cases or supplying each required existing-catcher plant record. This is not only a missing capture on an already accepted risk verdict: the report explicitly excludes these cases from risk and the writer must first correct that choice. Exception: recorded model choice.

### B repair scope

F4: correct the report's counts and completed-group references for the unchanged reviewed head. A must refresh the counts again if its F1–F3 repairs change the cut. No branch code, test, fixture, runner, brief or design edit is needed for this correction.

### Repair results

**F4 corrected for the current head.** In `implementation/report.md`, the old base claim was `live-site files 78 + journey files 27 = 105, plus data-led files ~46`, with `~13 expectDraftReject-generated`. The new record is 159 base cases: live-site 77, journey 27, data-led 55. Journalist-pitch contains 7 direct cases plus 22 generated cases, press-release 9 and research-article 17. The source declarations reconcile to 37 retained cases, 58 removed by trimming and 64 removed with whole files, totaling 122 deletions. The existing seven-file green run reports the same 37 retained cases.

The group-A entry changed from `20 kept` and `4 whole files deleted` to 26 retained cases, 42 trimmed cases and five deleted files containing 64 cases, totaling 106 deletions. Group B remains 11 retained and 16 deleted. Both entries now name their current commits (`dc0b4481be`, `23fa325323`) with their pre-rebase IDs explicitly labelled. Before/after evidence is the quoted report text above and the unchanged base/head source declarations, including all 22 generated journalist cases. The saved report was read back and reconciled with those declarations.

**F2 planning omission recorded.** Added one dated line under `plan.md` `Implementation notes` naming the design-required leaf-record source that G3's title-only scan omitted. No other plan text changed. The actual recorded C and delete choices remain handed to A.

These are lifecycle-artifact edits under `leaf=`, outside the code worktree, so there is no branch repair commit or Test-Change trailer. No code, tests, fixtures, runners, config or model-facing inputs changed. No done-criterion proof input changed, no paid/live operation ran and no new check result is claimed. The previous green receipt remains evidence for the unchanged head. Per the check.repair rule, a `check.fix` handoff runs no `akrogon verify`; F1–F3 remain open and merge is not requested.

Next requested phase: `check.fix`, slot A. No operator actions or missing proof machinery were found.

## 2026-12-06 check.review after A's repair

Prior reviewed base/head: `f956524bd72d45a98939780177030eda6d566a4e` / `a4484783714948b634f25a0ae929a00a26b629f8`.
Handed-off base/head: `f924592564df5026e0decb0b150de260e14c94bd` / `caacb35ac91c7571127cbda0db5c0d38147dfc04`.
The code worktree is clean. This is a repair-only re-check; main's intervening commits are not reviewed as repair.

### Earlier findings

- **F1 resolved:** the entire `blueprint-checkpoint.test.ts` is byte-identical to the handed-off base. Both protected SKIP refusals and APPROVE advancement are restored. A separately records why the parse/selectability case is part of this approval surface. The current suite passes all three cases.
- **F2 resolved:** the snapshot regression case is restored with its original body, explicitly marked C, and passes in the current suite. The report now records the historical reproducer/fix and its second-source leaf-record check. The named harm is removed; no additional named regression defect was found in the repair.
- **F3 resolved:** all eight cases named by the finding are retained: six Ahrefs runner cases, the zero-manifest charges case and the persisted plan-values case. Each restored body matches the base, and the settings constant/helper required by the plan-values case are restored. A's corrected record weighs the separate spend/ledger outcomes rather than calling them harmless details. No extra plant is owed for these retained cases. The earlier accepted plant records still exercise the unchanged original catchers and production logic; the repair restores other cases and does not change the remaining deletion verdicts.
- **F4 resolved:** the updated source counts reconcile to 159 base cases, 49 kept and 110 deleted. The deleted total is 49 trimmed cases plus 61 cases in four deleted files. Eight files survive: seven trimmed and the unchanged checkpoint file. Fixture/script totals are unchanged. Historical group IDs are distinguished from the refreshed handoff SHAs.

### Current evidence and scope

Read with `akrogon log`:

- `implementation/check-fix-refresh-leaf-suite-1796572933831-1527063.log`: 49 pass, 0 fail, 1031 assertions across eight files, including every restored case, after the refresh to the handed-off head.
- `implementation/check-fix-ahrefs-line-1796572802974-1486319.log`: 25 pass, 0 fail across the shared client and restored runner before the clean refresh. The refreshed whole-leaf run covers the runner's eight cases on the new base.
- `implementation/check-fix-wiring-1796572804020-1486888.log`: 40 pass, 0 fail. The restored checkpoint file is reached by the existing directory-rooted audit script. No package wiring was changed by the repair.
- `implementation/check-cheap-1796572991570-1528946.log`: completed green cheap result. The registered checkout's verify row `d9f598e8-a322-43ce-bf6e-a73710e3440d` independently records the exact handed-off base/head, setup exit 0, cheap exit 0 and a completed leaf-scope run. This replaces the earlier head's receipt as current evidence. Full merge verification is reserved for land.

The restore diff adds only the original test bodies and the original settings reader/constant. No product, fixture, runner, lockfile, config or model-facing input changed. No proof-command correction, case skip/filter or new proof machinery is involved. No new test file is created relative to the leaf base: the checkpoint file is a restoration. Existing red/green regression evidence remains the source for that restoration, rather than a new product bug fix needing another reproduction.

Reviewed all five new `Test-Change` trailers against their cited findings and `implementation/report.md`:

| Repair commit | Restored path under repository root | Source |
|---|---|---|
| `fc6144df80447ed182ca2f573ecfb1800e537428` | `.claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts` | F1, brief criteria 2/4, P6. |
| `fc6144df80447ed182ca2f573ecfb1800e537428` | `.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts` | F2, the historical charge-snapshot regression. |
| `fc6144df80447ed182ca2f573ecfb1800e537428` | `.claude/skills/test-audit-live-site/test/evidence-pack.test.ts` | F3, charges accounting without a manifest. |
| `fc6144df80447ed182ca2f573ecfb1800e537428` | `.claude/skills/test-audit-live-site/test/plan-audit.test.ts` | F3, persisted spend/cap values and their settings source. |
| `caacb35ac91c7571127cbda0db5c0d38147dfc04` | `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts` | F3, six runner spend-control/accounting outcomes. |

The prior five commits retain their original trailers under the rebase. No added-file justification or ledger exception is needed. No `AREA.md` or lesson change is in the repair. Opened the live-site-audit blueprint and the journey pull-route contract again. No documented product behavior changed. `git diff --check` over the two restore commits is clean. No covered/live/paid operation or test rerun was launched by B.

The required kept comparison ran as `akrogon run-check --name review-b-repair-range -- git range-diff f956524bd72d45a98939780177030eda6d566a4e..a4484783714948b634f25a0ae929a00a26b629f8 f924592564df5026e0decb0b150de260e14c94bd..caacb35ac91c7571127cbda0db5c0d38147dfc04`. Result: `check review-b-repair-range: 0`, `implementation/check-review-b-repair-range-1796573976807-1698315.log`, read back with `akrogon log`. All five prior commits compare equal after rebase. Only `fc6144df80447ed182ca2f573ecfb1800e537428` and `caacb35ac91c7571127cbda0db5c0d38147dfc04` are added; both were reviewed above. No changed prior commit or conflict resolution needs further review.

Final re-check verdict: **ready**. F1–F4 are resolved. No new Fix, Nit, operator action or handoff remains. HEAD is still `caacb35ac91c7571127cbda0db5c0d38147dfc04` and the code worktree is clean. The current green leaf receipt is valid, so no duplicate test or verify run is needed. Request `merge` with slot B and verdict ready; the command owns full merge verification.

## 2026-12-06 check.repair after red merge

Merge exit: `red`. Run: `9b36c9c6-d841-4842-a99b-4b51bef82045`. Rejected top/current HEAD: `8688037926eeaa2a23cc973b6d98f60233e4f965`. The run row records base `9ac5ba013d9d7bedabb43185057e12d18ec49612`, attempt `938eedb0-592d-4563-8e21-43a1ea66a214`. The prompt/state supplies no refusal text or `base_verdict`; neither is assumed. The worktree is clean.

Read the registered run row and both kept logs with `akrogon log`: `implementation/check-verify-1796577076425-3573527.log` (initial full merge suite) and `implementation/check-verify-1796578437123-3573527.log` (its recorded EmDash rerun). The initial EmDash result has the 300-second `crawl-compare crawls local and --base-url on a filled project` timeout, `each served route carries its own static JSON-LD and no other` failing during fill, and an unnamed content-fixture cleanup timeout (`astro dev stop exited null`). The recorded rerun repeats the crawl timeout; the JSON-LD case passes, while content-update reports publish ECONNRESET and dependent served-page/hero failures. Both commands end with Bun's own failure summary. The merged row's short failure list omits some failures present in the logs, so this pass judges the logs themselves.

The leaf diff changes only audit tests, deleted data-led tests/README and the data-led script/lane token plus the moved journey script definition. It does not touch EmDash, its shared Astro runtime/helpers/fixtures, its conversion script or parallelism. There is no identified leaf cause. Before deciding the red disposition, B will rerun the two named crawl cases together and the content-update file (its served-page assertion depends on an earlier apply case, and its afterAll owns the unnamed cleanup). These are local temporary-site proofs with no external service or paid model launch. Setup precedes each dependency-using command under the install lock. No full merge suite will be run by B.

### Narrow reruns and disposition

Both runs completed green on the unchanged rejected head. Their commands are:

```sh
akrogon run-check --name merge-red-crawl -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate -t "^(crawl-compare crawls local and --base-url on a filled project|each served route carries its own static JSON-LD and no other)$" ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts'
akrogon run-check --name merge-red-content -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/dev-build-emdash/test/content-update.test.ts'
```

- `check merge-red-crawl: 0`, `implementation/check-merge-red-crawl-1796578622369-3084261.log`: both selected cases pass, 170 assertions, 10 unrelated cases filtered from this diagnostic command. The formerly timed-out crawl completes in 36.2 seconds, and JSON-LD in 22.8 seconds. No branch test or runner was filtered or edited.
- `check merge-red-content: 0`, `implementation/check-merge-red-content-1796578685171-3220922.log`: all 13 cases pass, 203 assertions, including publish/compare, its dependent served proof and the hero plan/apply proof. The file's afterAll also completes normally, so the unnamed fixture-stop timeout does not reproduce. Total 43.3 seconds.

Both kept logs were read back with `akrogon log`. The full merge log also shows this leaf's actual suites green on the rejected head: live-site 32/0, Ahrefs client+runner 25/0 and journey diffusion 9/0. Those include the 49 owned surviving cases plus the shared client's 17 cases.

Judgment: **inconsistent**, under check-issue's red-merge rule. Every failure observed in the two merge logs is covered by the passing focused reruns, there is no plausible cause in this leaf's diff, and no separate defect on main was traced. No base-red claim or known-red cover is made. The second-red/green-base rule does not apply: this is the first merge exit for this head and no base_verdict was supplied. No issue is filed for an inconsistent run.

No branch file changed and no commit was made. No finding is handed to A, and no operator action or reusable Nit remains. HEAD is still `8688037926eeaa2a23cc973b6d98f60233e4f965`; the worktree is clean. Return this head unchanged to `merge`. Per the red-merge exception, B runs neither another leaf verify nor the full merge suite; the command owns the next full merge verification and skips the leaf receipt for this unchanged rejected top.

## 2026-12-06 check.repair after second red merge

The saved state resolves the malformed pasted top to `1aa66cd3cede0e7e7f929999276e8698f5ff4260`. Merge exit: `red`, run `192245c4-0b5d-4dcd-a397-2046dd7b3d5b`, attempt `47945dc3-f3ea-42e6-9914-371f9ded239f`, base `1ef74bea0a44bb931d2e1ef21995c6ab34ab6946`. No refusal or base_verdict is present in state or the run record. HEAD matches the rejected top and the worktree is clean. It differs from the prior rejected head because land rebased onto a later main; the leaf patch_id remains `2511c666-bcf0-4e1b-97aa-f9ee5b6215a0`.

Read `implementation/check-verify-1796581838372-3537232.log` with `akrogon log`, including the failure contexts rather than just the shortened receipt list. The full command ends with Bun's summary: 575 pass, 11 fail and 8 errors. Eight named crawl-compare scenarios time out, with unhandled assertions showing the fill/profile subprocesses returned null. Three additional unnamed 600-second fixture setup timeouts belong to `content-fix-flow.test.ts`, `content-update.test.ts` and `content-update-lock.test.ts`. The receipt's failure list omits the distinct ownership of those three hook failures. No rerun log is attached to this run row.

The leaf diff still touches no EmDash test, helper, product code or fixture and no shared Astro/EmDash runtime. The package change leaves the EmDash script and concurrency untouched. No leaf cause is identified. B will rerun the crawl-compare file for its shared conversion baseline and the three failed fixture setup hooks through one independent case per owning file, using existing local fixture tools only. Dependency setup runs under the install lock. No full merge suite, paid model or external service call is authorized or needed for these local reproductions.

### Narrow rerun evidence

```sh
akrogon run-check --name merge-red2-crawl -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts'
```

`check merge-red2-crawl: 0`, `implementation/check-merge-red2-crawl-1796582234251-1919703.log`: all 12 cases pass, 0 fail, 782 assertions, 280.53 seconds. This includes all eight named cases that timed out in the merge run. Read the kept log with `akrogon log`; the registered timing ledger independently records run `13d81ab8-1dc3-467d-b795-5ced07794c6f` ending with exit 0. The output echo was lost at context compaction, but the completed kept log and check_end row remain, and the capture pair was removed by normal publication. This was a completed run, not an abandoned capture.

```sh
akrogon run-check --name merge-red2-fixtures -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate --parallel=1 -t "^(plan then apply CLIs fix one pages block text end to end|token comes only from env and never leaks|editor-held lock returns data and seo items with locked and leaves entry unchanged)" ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts ./.claude/skills/dev-build-emdash/test/content-update.test.ts ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts'
```

`check merge-red2-fixtures: 0`, `implementation/check-merge-red2-fixtures-1796583756617-2848359.log`, run `82968fd6-47e9-4823-a57d-5b0819b21123`: 3 pass, 0 fail, 60 assertions, 67.87 seconds. Read the kept log with `akrogon log`. Each owning file's original beforeAll and afterAll completes, reproducing the three unnamed setup-hook paths. The 23 filtered cases are outside this diagnostic's failed-hook scope; no branch test or runner was edited, disabled or filtered. Akrogon admitted this run only after the other leaf's land hold released.

The failed full merge run itself shows the owned tests green: live-site 32/0, Ahrefs client+runner 25/0 and journey diffusion 9/0, covering all 49 owned surviving cases plus the shared client's 17 cases.

### Disposition

Judgment: **inconsistent**. All eight named crawl failures and all three unnamed fixture setup failures are covered by passing focused reruns on the rejected head. The untouched EmDash paths and unchanged script/concurrency provide no leaf cause, and no separate defect in main's code was traced. No base-red claim or known-red cover is made. The second-red/green-base rule does not apply: this head differs from the prior rejected head, no base_verdict was supplied, and timed-out or unnamed failures cannot establish the same named unit under that rule. A repeated red alone does not change this disposition. No issue is filed for an inconsistent run.

No branch file changed and no commit was made. F1–F4 remain resolved. No Fix is handed to A, and no operator action or reusable Nit remains. HEAD is still `1aa66cd3cede0e7e7f929999276e8698f5ff4260`; `git status --short` and `git diff --check` are clean. Return this head unchanged to `merge`. Under the red-merge exception, B runs neither another leaf verify nor the full merge suite; the command owns the next full merge verification and skips the leaf receipt for this unchanged rejected top.


## 2026-12-06 check.repair after abandoned-capture gate

Merge exit: `gate`. Rejected top/current HEAD: `6fa15747b17c98376881fa0b65e6ef5f309381d8`. State supplies no merge-exit run, base or base_verdict. Refusal: “Refusing over an abandoned capture pair” for `capture-verify-23bc8160-9043-490f-a846-98d6cde63bdc-out.log` / `-err.log`, requiring discovery, cleanup, absence read and a non-blank `cleared-23bc8160-9043-490f-a846-98d6cde63bdc.md` beside them. The worktree is clean.

Read both capture members and the owning verify-pass record/out/err. This is interrupted run `23bc8160-9043-490f-a846-98d6cde63bdc`, owning verify pass `1b47ae37-8be1-415d-b592-edc89d19e58c`, attempt `88ede4b2-2010-463c-9bb2-fd007f9c268b`, base `1444534ee4786222824ddde031abc664695ac935`. The capture records framework:verify:core SIGTERM after 429.0 seconds; the timing ledger has check_start and no check_end. This run proves no completed verification result.

The mechanical gate repair is the saved and read-back clearance record `implementation/cleared-23bc8160-9043-490f-a846-98d6cde63bdc.md`. readiness.yaml has no grants or retained resources, so no external fixture API applies. Local discovery used the installed run/pass liveness readers, exact systemd units, /proc, all claim/.owner records under both scratch roots and Git's worktree registry. There are no matching live runs, processes or claims. The exact run scope, guard and verify service are inactive/not-found, the pass is not live, and both `/tmp/akr-run/run-jf5HWc` and its verify worktree already do not exist. Cleanup is a no-op because discovery and independent filesystem read-back establish that no owned run resource remains. The capture pair and inactive pass metadata remain as evidence. No other run or worktree was touched.

F1–F4 remain resolved. This repair changes lifecycle artifacts only, with no branch commit, Test-Change trailer, changed proof input, paid operation, operator action or Handed to A item. The interrupted merge result is not accepted as green. As required for a gate-exit return to merge, B launches `akrogon verify` on the committed head for configured leaf checks only. The command owns full merge checks.


### Gate repair verification and disposition

`akrogon verify` completed exit 0 as leaf pass `252d252e-a769-498e-aa1c-0ea7c0ca5f2e`, after waiting for verify-area-lanes' land hold. Its record binds scope leaf and only `cheap` to head `6fa15747b17c98376881fa0b65e6ef5f309381d8` and base `1444534ee4786222824ddde031abc664695ac935`.

- `verify setup: 0`, `implementation/check-setup-1796589540813-3153651.log`.
- `verify cheap: 0`, `implementation/check-cheap-1796589582170-3153651.log`.
- Final result: `verify leaf 6fa15747b17c98376881fa0b65e6ef5f309381d8: green`.

Both kept logs were read back with `akrogon log`; both new capture pairs were published normally. The temporary hc verification terminal was removed after its exit. `git status --short` and `git diff --check` remain clean, and HEAD still equals the gate's rejected top. No full merge check was run by this seat. No new Fix, Nit, operator action or handoff remains. Request `merge` with slot B. The clearance record repairs the gate refusal; the new green leaf receipt separately satisfies the phase receipt requirement.
