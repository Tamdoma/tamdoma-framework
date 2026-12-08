# Review B

2026-12-06, initial check.review, implement: inline. Verdict: **fix**.

Base: `b295fd21d1944cce2eeb8497f4a7904c4e890a52`.
Reviewed head: `fcc967dda0436a945eed1a0d29cceaca05f0d667`.
Worktree clean. No code edited or committed during review.

## Findings

### F1 — Restore the deleted missing-offer-slug regression case

The deleted `forms-declaration.test.ts` case `the CLI refuses --offer-slug without a value before writing either manifest` is a proven data-loss regression, not process hygiene. Its introducing commit `58420cae3c7cfe607efce29cb69b1e9ec767120f` explicitly records: “Passing the switch without a value silently replaced site entries”. The paired fix is `9f71194598388b07c7249ff515125cbf44bc3198`, which adds the `missingOfferSlug` refusal to `scripts/declare-forms.ts`.

Real source: the offer-switch invocation documented in `dev-build-astro/subroutines/finalize/forms-declaration.md`, with its value omitted. Without that refusal, `argValue` returns null, `declareForms` selects scope owner `site`, and `mergeEntries` removes existing site-owned form entries. The surviving byte-identical case calls the imported API with unready receipts or unreserved offers. It never executes argument parsing, so it cannot catch this regression. The reserved-variant CLI case supplies a valid slug and cannot catch it either.

Consequence today: this diff removes the existing catcher for silent manifest loss. It violates brief criterion 4 and the design's protection of the exact case that caught a regression. The `risk: no` and “fails loudly” decision in report line 110 contradicts the actual history and data mutation. Criterion 2's zero-plants claim is also unsupported for this deletion. Restore the regression case unchanged and correct its verdict and trailer. A plant does not waive criterion 4's keep requirement.

### F2 — The completeness evidence omits live cases and a required file

`implementation/inventory/motion-probe-visibility_test_ts.txt` is zero bytes, while the live file contains three named cases. Its report section at lines 472–473 has no case decisions. The claimed green structure run therefore accepts an empty inventory rather than proving the promised live case coverage. This is a missing input to the recorded keep decision, not a disagreement with that decision.

The required-file reconciliation also fails: the 60 design paths plus 14 inherited paths form a 74-path union, but the report's 74 sections omit `dev-build-astro/test/link-style-rule.test.ts` and include the historical extra `variant-plan-runner.test.ts`. The prose elsewhere records the link-style deletion, so the defect here is the completeness proof's failure to reconcile the required set, not a demand for a particular heading format.

Real source: this leaf's actual motion-probe source and owned-file lists. Consequence today: the green record does not establish that all required cases and files were judged. Brief criterion 1 and G14's proof are incomplete. Supply the live motion-probe inventory and its case decisions, reconcile the required file set, and record a corrected completeness run that checks those inputs.

Evidence: `check review-b-scope-audit: 0 implementation/check-review-b-scope-audit-1796531815979-2312900.log`; `check review-b-record-audit-corrected: 0 implementation/check-review-b-record-audit-corrected-1796531801710-2307332.log`. The earlier `review-b-record-audit` diagnostic had overescaped regular expressions. Its counts and runner enumeration are discarded and replaced by the corrected run.

### F3 — Complete the area-clause runner, fixture and script sweep

The sweep narrows itself to commands invoking the leaf's listed test files. The design also assigns the area's custom runner commands, their fixtures and script lines. Concrete live omissions include:

- `test:image-prop-wiring`: `dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` and its fixture tree.
- `test:satellite-tokens`: `design-create-design-system/scripts/generate-satellite-tokens.ts --self-test`.
- `test:sitemap-shape`: `dev-build-astro/scripts/verify-sitemap.js --self-test` and the script-owned sitemap fixtures.
- `test:remote-image`: the proxy-control, probe-ignore and run.js commands. Its image gets a size row, but these runners and the script line have no disposition.

These are real package.json commands on the reviewed head, not hypothetical new scope. The audit leaf's check.fix explicitly reconciled the first two as part of this area's runner scope. This leaf's G13 says to judge that evidence under the new keep rule, not inherit the older rule's choices as authority. The report's general reference to audit runner verdicts does not account for these omitted items or their current decisions. A diagnostic over only six owned skill roots finds 59 distinct command files, of which ten are explicitly named in the sweep. That count is discovery evidence, not the verdict or the final ownership set.

Consequence today: required runner and fixture scope remains unjudged, violating brief criterion 5 and the Area clauses. Reconcile the current command/fixture surface with ownership and exclusions, and record each disposition. Existing audit evidence may support those choices. Also supply or identify the planned sitemap reader proof: proof-form 5 specifically requires the runtime-generated oversize-image guard and sitemap runner green. None of the kept implementation runs invokes `test:sitemap-shape`, including the cheap receipt. A valid earlier recorded run with unchanged inputs can discharge this proof. No new proof machinery is needed.

Evidence: `check review-b-record-audit-corrected: 0 implementation/check-review-b-record-audit-corrected-1796531801710-2307332.log`; package.json lines 30–31, 90, 97 and 226; audit `implementation/report.md` check.fix live-surface reconciliation and `implementation/verdicts/U2.md` / `U9.md` runner entries.

### F4 — Report the required totals

The report ends its criterion evidence at criterion 6 and contains no totals for files, cases, fixtures and script lines by deleted, kept and trimmed state. The structure logs print section/row counts only. Those are not the counts brief criterion 7 requests. In particular, the 423 recorded case rows omit the three motion-probe cases and the deleted link-style case, so that number cannot serve as the case total.

Real source: the final diff and verdict/sweep records. Consequence today: the requested trim result cannot be read or reconciled from the report. Add totals after completing F2/F3, including explicit zero counts where applicable, and reconcile them with the actual diff. No permanent test is requested.

### F5 — Preserve the unmatched regression titles

Report line 715 says that 39 distinct failing titles matched no file, then says `Unmatched-title list: none`. The titles are not listed or linked anywhere in this leaf's implementation evidence. Brief criterion 4 explicitly requires them for review.

I repeated the recorded G10 extraction against current retained logs: 456 red command rows, seven retained logs, 39 filtered distinct titles, all unmatched by that procedure. The one additional red row since implementation produced no additional retained failing title. The complete title list is preserved in `check review-b-regression-titles: 0 implementation/check-review-b-regression-titles-1796531909712-2324514.log`, read back with `akrogon log`. One title is `operator dispositions survive mixed fail without batch staging`, so the report's claim that all titles belong outside this area is also not established by the prefix-matching procedure. The corresponding case survives unchanged, so this is not an additional deletion finding.

Real source: the repository's retained verify failures. Consequence today: the required review input is missing and the record incorrectly calls a nonempty result empty. Correct the record and include or link the full unmatched list. This does not require rerunning the failing suites.

## Verification and scope

Read brief, design, plan G1–G14, report, inherited scope, audit evidence relevant to the deletions and omitted runners, reference index, skills AREA entry point, testing guide, and the unchanged forms-declaration contract. No documented product behavior changed. No AREA.md appears in the diff.

All seven changed/deleted test paths have a Test-Change trailer under the installed `testFile` classification. No added test file exists. No lesson line changes appear in the diff. No paid or live launch occurred in this review.

Accepted configured check: verify receipt `d5e8ffd9-7512-4140-82e6-f57e4fa1239f`, head `fcc967dda0436a945eed1a0d29cceaca05f0d667`, base `b295fd21d1944cce2eeb8497f4a7904c4e890a52`, setup 0 and cheap 0, log `implementation/check-cheap-1796530682382-1589822.log`. Read the kept output through `akrogon log`. No need to rerun an unchanged green configured check.

Read current-head targeted evidence: `check-extract-template-family-final-1796530720216-1619529.log` (42 tests across Buffalo/page-data, 25 forms-declaration, ten section-reader, plus the script chain) and `check-hero-small-h1-final-1796531582301-2035212.log` (two Playwright cases). The spec-contract runner is real and covers the deleted duplicate's outcome. Git diff check is clean. These greens do not discharge the missing criterion evidence above.

The other deletion choices are supported by their recorded sources and surviving coverage. F1 contradicts its cited source. The review does not demand new permanent tests, a different subjective reading of the other keep choices, or a full merge-suite run.

## Test-Change trailers in base..HEAD

Each line below is the trailer value as extracted by Git. The forms-declaration line requires correction for F1. The other six cite the corresponding recorded deletion decisions and fit their changed paths.

```text
.claude/skills/dev-build-astro/test/hero-small-h1/e2e/hero.spec.ts trim verdict — 1 case deleted (the contrast and zoom quality walk: a token-quality pin agents judge in review, not a pipeline-correctness contract), 2 kept per site-build-trim-area verdict rows
.claude/skills/test-verify/test/spec-contracts.test.ts trim verdict — 1 case deleted (runAll real-specs-all-pass verbatim duplicate of what the lane runner itself executes), 22 kept per site-build-trim-area verdict rows
.claude/skills/dev-build-astro/test/link-style-rule.test.ts delete verdict — the file's sole surviving case after the audit's four TEXT deletions is itself a text pin of a shipped CSS file (fails on benign rewrites, guards an outcome agents judge by eye in review); the behavior end of the link rule is measured by test-verify/test/link-style-findings.test.ts, kept in this leaf — no case survived with a keep reason per site-build-trim-area verdict rows
.claude/skills/dev-build-astro/test/section-reader.test.ts trim verdict — 2 cases deleted (fixture-shape self-check redundant with downstream behavior cases; typeof export-existence loop redundant with usage), 10 kept per site-build-trim-area verdict rows
.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts trim verdict — 3 cases deleted (duplicate-route dedupe redundant with the gate's FORM_DUPLICATE_ENTRY detection; two CLI cases guarding surfaces that fail loudly at invocation), 25 kept per site-build-trim-area verdict rows
.claude/skills/dev-build-astro/test/buffalo-pages.test.ts trim verdict — 5 cases deleted (4 positive check-mode walks redundant with the write-mode derivation contract of the same pages; secondary terms exact-content redundant with the privacy case over identical machinery), 20 kept per site-build-trim-area verdict rows
.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts trim verdict — 6 cases deleted (zero-misfit family check-mode walks redundant with their write-mode derivation plus exit-polarity coverage), 14 kept per site-build-trim-area verdict rows
```

No Nits or Operator actions.

## check.repair 2026-12-06 — routing before edits

Start head remains `fcc967dda0436a945eed1a0d29cceaca05f0d667`, base `b295fd21d1944cce2eeb8497f4a7904c4e890a52`, clean worktree. No merge-exit fields were supplied.

- F1 goes to A: the recorded deletion/risk choice must be redone against commits `58420cae3c` and `9f71194598`, then its regression case and trailer corrected. B does not replace the cutting writer's choice.
- F2 is split: B captures the missing motion-probe inventory using the existing test command. A owns the missing case decisions and corrected final completeness record, which depends on those choices.
- F3 is split: A owns the omitted runner/fixture/script keep decisions. B supplies the existing sitemap reader proof without changing its code or cases.
- F4 stays with B for mechanical counts of the current head and the recorded sweep. A must refresh those counts after its F1–F3 choices change the scope or diff. An incomplete sweep will be labelled explicitly, never counted as a completed judgment.
- F5 stays with B: replace the false empty-list claim with the already preserved extraction and its limits.

No product or test changes are planned by B. Artifact-only corrections stay in the authoritative leaf folder, outside the code worktree. There are no operator actions, paid calls or outside writes.

## check.repair 2026-12-06 — completed B work

Head and base are unchanged. No branch commits were made: B changed only this review, `implementation/report.md` and the saved motion-probe inventory under the authoritative leaf folder. No test, helper, product code, configuration or lockfile changed. No reusable Nit or operator action remains.

- **F2 capture repaired, decisions still open.** Before: `motion-probe-visibility_test_ts.txt` was empty. After: it contains the three titles extracted from the real runner's kept output. Existing command: `bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts`. Result: 3 pass, 0 fail, 12 assertions, browser runtime explicitly removed. Evidence: `check repair-b-motion-inventory: 0 implementation/check-repair-b-motion-inventory-1796532155562-2357664.log`, read back with `akrogon log`. No case, expectation or proof command was changed. A must supply the missing decisions and run the complete record proof after them.
- **F3 missing sitemap run repaired, choices still open.** Before: no cited current sitemap reader run. After: the exact package command `bun run test:sitemap-shape` passes its existing runner and all four existing Bun cases, 23 assertions. It exercises the deliberate oversized input already present in the suite: a generated 12,099,403-byte image is refused with `SOCIAL_IMAGE_LARGE` under the 8 MB rule. Existing cleanup is the runner's `finally` at verify-sitemap.js:440. Evidence: `check repair-b-sitemap-reader: 0 implementation/check-repair-b-sitemap-reader-1796532127062-2357663.log`, read back with `akrogon log`. No fresh scenario, code or test machinery was added. This fulfills only the reader-proof part of F3.
- **F4 count reporting added.** Before: no counts table. After: the report records one whole file deleted, 66 unchanged, six trimmed and one upstream-gone path in the required 74-path union; 19 deleted cases, 405 cases with keep decisions and three live cases awaiting decisions; 16 recorded fixture groups plus one separately recorded hero image; and one deleted script definition, 31 recorded surviving definitions and one changed alias. No fixture file changed. These are counts at the actual reviewed head, not invented verdicts for the missing sweep. Updating the final aggregate after A's choices is part of completing F2/F3.
- **F5 repaired.** Before: `Unmatched-title list: none` and the claim that all titles belong outside this area. After: report criterion 4 links the preserved 39-title extraction, records its 456-red-row/seven-log input and states the prefix match's limitation. The corresponding operator-dispositions case is explicitly noted as surviving unchanged. Source: brief criterion 4 and `check review-b-regression-titles: 0 implementation/check-review-b-regression-titles-1796531909712-2324514.log`, read back again. No failing suite was rerun for this correction.

Setup before dependency-using proofs: `check repair-b-setup: 0 implementation/check-repair-b-setup-1796532120555-2356765.log`, using the configured frozen install under the worktree install lock. No dependency changes.

Mechanical evidence: `check repair-b-current-counts: 0 implementation/check-repair-b-current-counts-1796532174351-2369083.log` supplies the base/head and package-definition counts. Its separate hero-image regex was too restrictive; that one zero is superseded, not accepted. The corrected final record check is `check repair-b-final-artifacts: 0 implementation/check-repair-b-final-artifacts-1796532290661-2384553.log`, read with `akrogon log`. It confirms all three motion titles match the actual captured run, 408 total surviving inventory cases, 16 fixture groups and one separate image, the 39-title evidence reference, the required-file counts and the deleted file's one case. It does not choose keep/delete or declare the incomplete sweep complete.

The broad checks were not rerun: the destination is check.fix, for which the skill requires no verify run. The existing cheap receipt remains evidence for the unchanged code head. No scratch helpers or temporary scripts were created. All run-check calls completed with a check line.

## Handed to A

- **F1:** recorded model choice exception. Redo the deletion/risk choice with the historical data-loss evidence, restore the protected missing-slug regression case unchanged, and correct the verdict and Test-Change trailer. Its existing suite must run after restoration.
- **F2:** recorded model choice exception. Read the repaired live inventory, decide the three missing motion-probe cases, reconcile the required path set including the deleted link-style file, and record the complete current report proof. The old 423-row green remains insufficient.
- **F3:** recorded model choice exception. Judge the full owned runner/fixture/script surface under the current keep rule, using the audit evidence as input. The sitemap reader proof is supplied. Finish the criterion-7 aggregate from those decisions and refresh the count table after F1–F3 edits. None of the omitted scope is waived by B's partial counts.

No locked decision change, widened grant or missing proof machinery is needed. A's remaining work is the recorded cutting choices and their consequences. B will review the repair diff and the completed records.

## check.review re-check 2026-12-06

Verdict: **fix**, for the existing F4 only. F1, F2, F3 and F5 are resolved. No new behavior defect or operator action found.

Prior reviewed base/head: `b295fd21d1944cce2eeb8497f4a7904c4e890a52` / `fcc967dda0436a945eed1a0d29cceaca05f0d667`.
Handed-off base/head: `7918654cbf3427867fea304022a9cb297dd1bbf4` / `4e947050e64d82114f9d2ce53b7b499e4c2aecc1`.
Rebased original implementation head: `06d69dfe5e894a3baf53c5af682c276a0a7f243c`.

I computed the required range-diff myself: the four initial commits are unchanged by the rebase, and the sole added commit is `4e947050e6`, restoring the missing-offer-slug case. Evidence: `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1796533552773-3005783.log`, read with `akrogon log`. Main's release-only history commits were not reviewed as repair. Worktree clean, repair diff check clean, no code edits or commits in this review.

- **F1 resolved:** the restored case is byte-identical to the original base's case, at its original location, with unchanged product code. Its rewritten verdict now weighs the actual data-loss commits and recognizes that the surviving API and valid-slug cases cannot catch the CLI refusal. The current-head kept run passes all 26 forms-declaration cases, including the restored case, with 82 assertions: `check-forms-declaration-final-1796533502485-2999385.log`, read with `akrogon log`. This restores an existing regression test, with no new expectation or permanent test file.
- **F2 resolved:** all 74 required paths match the report exactly, with no missing or extra section. The three motion-probe decisions are present and weigh their measured-evidence consequences. The live inventories contain 409 surviving titles and the report has 409 keep rows plus 18 deletion rows. The strengthened completeness proof is green on the final head: `check-structure-final-1796533502645-2999632.log` (74 sections, 426 counted rows excluding the whole-deleted file's one row, 104 sweep rows, zero errors). Read the kept empty-fragment and missing-case red probes, which fail for the intended missing inputs. No objection to the writer's recorded keep choices.
- **F3 resolved:** the added sweep records cover the previously omitted image-prop, satellite-token, sitemap and remote-image runners and their data. The current package enumeration finds 97 distinct command-file paths in the six roots, with no path lacking either its full-path decision or an explicitly classified basename in the record. The added runner decisions weigh the audit evidence under the current keep rule, including the fresh script-execution choice and the protected on-demand runners. No fixture or runner deletion was introduced. B's existing sitemap run remains valid because this repair changes only the forms-declaration test, and the rebase range shows no changed sitemap inputs.
- **F5 remains resolved:** the 39-title extraction is preserved and linked, with the prefix-matching limit stated. No failing suite rerun is needed.

### F4 still open — numeric kept-script total is missing

The final count table's script row still reads `every other line carrying a surviving runner or leaf file kept`. It gives no numeric kept total. The surrounding text still says the table is not a completed sweep and that the 31 definitions are not exhaustive “while F3 is open”, although the new check.fix entry claims F3 and the final totals are complete.

This is the same criterion-7 omission as F4, not a new finding or a wording preference. The actual package.json script definitions and the completed sweep are the source. Consequence: the requested script-line count still cannot be reconciled with the final trim result. The repair refreshed file/case/fixture counts but did not aggregate the newly completed script scope. The structural green output reports section counts, not this missing total.

Mechanical trace: `check review-b-repair-artifacts: 0 implementation/check-review-b-repair-artifacts-1796533591801-3036004.log`, read with `akrogon log`. It finds 80 surviving definitions directly referencing those 97 area command files, one removed definition (`test:sb-link-style`) and one changed alias (`test:sb-arch-selftests`). The 80 is a discovery count with that stated boundary, not a substitute for reconciling all owned script definitions and aliases. The same run confirms the file-set equality, 409/18 case rows, 409 inventory titles and byte-identical restored test.

B can finish F4 in check.repair as a mechanical report correction: derive numeric deleted/kept/trimmed script-definition totals from the completed owned sweep, state the counting unit and alias treatment, and replace the stale partial-sweep claims with the final scope. No model-choice redo, product change, new test or full-suite rerun is needed for that correction. Keep before/after record evidence under the same F4 reference.

### Re-check verification and trailers

Configured check receipt `96fe44df-02d9-41e4-a4d8-4ae6640a16c8` is whole green at handed-off head `4e947050e6` and base `7918654cbf`: setup 0, cheap 0, `implementation/check-cheap-1796533494418-2970938.log`, read with `akrogon log`. No missing current test run, new skip or runner filtering was found. No covered launch or paid call occurred in this review. No AREA.md or lesson change was introduced. No documented product behavior changed.

The seven original Test-Change values remain the ones listed in the initial review, on the four equivalent rebased commits. The one additional value in the handed-off base..HEAD range is:

```text
.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts review F1 correction — restores 1 case (the missing-offer-slug data-loss regression reproduction, regression-catch + data-loss keep), 2 implement trims stand (duplicate-route dedupe redundant with the gate detection; reserved-variant CLI case), no other expectation changed
```

It correctly cites the actual historical source and explains the correction to the earlier trailer. No added test file exists. No Nits or reusable Nit lesson to record. Only F4 remains for repair.

## check.repair 2026-12-06 — F4 routing

F4 is B's mechanical report correction. Start head `4e947050e64d82114f9d2ce53b7b499e4c2aecc1`, base `7918654cbf3427867fea304022a9cb297dd1bbf4`, clean worktree. F1, F2, F3 and F5 remain resolved. No item is handed to A and no operator action is open.

The earlier repair filled case/file totals but left the script aggregate as prose. I searched the report for the same incomplete aggregate: the script row and its surrounding partial-sweep claims are the remaining instances. This pass replaces those fields from package.json, without revisiting any keep/delete choice.

Counting unit: one package.json script definition. Include definitions directly referring to an existing file or directory under the six reconciled area skill roots, then pure `bun run` aliases whose targets all belong to that set. Count each definition once. Mixed framework composition lines remain shared wiring and are not added to this area's totals. On-demand definitions stay in the set. Compare those names against the base to classify unchanged, trimmed and deleted definitions.

Discovery evidence: `check repair-b-f4-script-counts: 0 implementation/check-repair-b-f4-script-counts-1796533748805-3198038.log` lists the complete 90 surviving definitions: 85 direct definitions and five exclusive aliases. It gives 89 unchanged, one trimmed and one deleted. The earlier `repair-b-f4-script-scope` run counted existing files only; it is discovery evidence rather than the final total because directory test roots also need counting. No branch code change is needed.

## check.repair 2026-12-06 — F4 completed

**F4 resolved. All F1–F5 are closed.** No item remains under Handed to A and no operator action or Nit remains. The earlier handoff and open-finding sections are historical records, superseded by this completion entry.

Before: the kept-script cell said `every other line carrying a surviving runner or leaf file kept`, and the count section still described an unfinished F3 sweep. After: the table has numeric totals of one deleted, 89 unchanged and one trimmed definition, with the five exclusive aliases and directory roots included explicitly. The final script scope is 90 surviving definitions from a 91-definition base. The completed sweep's final scope replaces the stale partial-sweep claims.

Cause of the repeated F4: the earlier repair updated file/case/fixture totals but left script ownership in a generic catch-all row. The subsequent repair's 80-file-reference discovery still omitted directory-only commands and exclusive aliases. The final enumeration starts from the actual package definitions, includes both files and directories, closes over pure aliases, and compares each retained name with the base. Mixed framework aggregators remain shared wiring. The script table and its two surrounding partial-sweep claims were all corrected together.

Evidence, read back with `akrogon log`:

- `check repair-b-f4-before: 1 implementation/check-repair-b-f4-before-1796533847720-3283172.log`: the existing report has exactly one error, the missing numeric kept-script value. All 74 required file records and 72 inventories already reconcile.
- `check repair-b-f4-after: 0 implementation/check-repair-b-f4-after-1796533885530-3323059.log`: the same check passes after the report correction. Script totals are derived from package.json, not a copied expected count. It also validates every kept-file inventory and decision in both directions: 409 keeps and 17 trimmed-file deletions, with the already recorded whole-file deletion supplying case 18.
- `check repair-b-f4-script-counts: 0 implementation/check-repair-b-f4-script-counts-1796533748805-3198038.log`: the complete surviving script-name set and alias membership, with base/head classification.

Only `implementation/report.md` and this review changed, in the authoritative lifecycle folder. No branch file changed and no branch commit was required. Head remains `4e947050e64d82114f9d2ce53b7b499e4c2aecc1`, tree `c69200b8468fc852c378423a132e618e0236511b`. No test, helper, product code, configuration, lockfile, fixture or recorded model choice changed, so their prior current-head greens remain valid. No scratch helper file was created.

Required pre-merge verification: `akrogon verify` returned exit 0 and `reuse receipt 96fe44df-02d9-41e4-a4d8-4ae6640a16c8 tree=c69200b8468fc852c378423a132e618e0236511b`. This is the previously reviewed whole-green setup/cheap receipt at this exact committed head. The merge suite was not run by this seat. No paid launch or outside operation occurred. The leaf is ready for merge.

Final saved-report proof: `check repair-b-f4-final: 0 implementation/check-repair-b-f4-final-1796533945785-3359521.log`, read back with `akrogon log`, confirms the same counts and all file/case inventories after the final report evidence paragraph was saved. Worktree still clean.

## check.repair 2026-12-06 — red merge audit

Merge exit: `red`, run `7f30fe0a-2679-415d-a77d-99d49c00dffa`, top/head `240260609f97891a18c4186cded4bbf854351bbc`, tree `840fd769d49bc87e6de8d4db5d31d48f6858eaad`. The kept run records base `2f647d651ca62a73da15d6f192a02f695bd9f42a` and merge attempt `5be98a6e-c01d-4a59-9f9a-173abccce2a4`. The prompt and state supply no refusal or base_verdict. No such receipt is assumed. The land command rebased the previously accepted branch to this top; B has made no code edit. Worktree clean.

The recorded merge command `bun run framework:verify` exited 1 after its own runner summaries. Kept output: `implementation/check-verify-1796535038694-3377435.log`, read via `akrogon log`. Failing units:

- `dev-cf-workers-deploy/test/deploy-core.test.ts`: `prep review files leave the consumer build output unchanged`, 15-second timeout.
- `hooks/tests/fixture-weave-recorder-repair.test.ts`: four 30-second timeouts, for the baseline/outside-finding, named-repair, surviving-outside-finding and chrome-only cases named in the run's failure list. The child processes returned null exit codes after the timeouts.
- `dev-build-emdash/test/add-offer.test.ts`: `resume > an entry on the hub that the receipt does not record stops with ENTRY_ID_CONFLICT`, local `GET /_emdash/api/manifest` returned HTTP 404 before the intended conflict check.

None of these files, their product code, helpers or fixtures changed in the leaf diff. The only package edit removes the deleted link-style test and its parent-alias token, not these suites' wiring, concurrency or inputs. The prior findings remain resolved. I found no leaf cause and will rerun only these three files with the existing runner/timeout options, retaining hook checkout-guard wrapping. These are local fixture/server/stub runs, with no paid launch or external service mutation. Source inspection of the fixture-weave test confirms it installs refusal/stub seams for real model launches. No full merge suite is run by B.

### Red merge disposition: inconsistent, return unchanged

All six failed titles passed on the unchanged rejected head. The narrow reruns completed with the runner's own green summaries, not a timeout or interrupted command. Their exact commands and evidence, each read back with `akrogon log`:

- `akrogon run-check --name merge-red-b-fixture-recorder -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` — 13 pass, 0 fail, 579 assertions, including all four merge-failed hook cases. `check merge-red-b-fixture-recorder: 0 implementation/check-merge-red-b-fixture-recorder-1796535224025-4032409.log`.
- `akrogon run-check --name merge-red-b-deploy-build -- bun test --isolate --parallel=3 --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'prep review files leave the consumer build output unchanged'` — the named failed case actually executes and passes, 7 assertions, 1.81 seconds. `check merge-red-b-deploy-build: 0 implementation/check-merge-red-b-deploy-build-1796535240718-4061677.log`.
- `akrogon run-check --name merge-red-b-offer-conflict -- bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/add-offer.test.ts -t 'an entry on the hub that the receipt does not record stops with ENTRY_ID_CONFLICT'` — the exact resume/conflict case actually executes and passes, 2 assertions, 25.92 seconds. `check merge-red-b-offer-conflict: 0 implementation/check-merge-red-b-offer-conflict-1796535298570-4067746.log`.

The two name filters narrow only this red-merge diagnosis. Their output explicitly names the intended executed case, so neither green is a zero-match result. No planned criterion test, expectation, timeout or runner configuration was changed or disabled.

Setup was the configured frozen install under the worktree install lock, `check merge-red-b-setup: 0 implementation/check-merge-red-b-setup-1796535136558-4029664.log`, with no dependency changes. `check merge-red-b-range: 0 implementation/check-merge-red-b-range-1796535152961-4032809.log` confirms all five prior accepted commits are equivalent after land's rebase, with no added or changed leaf patch. The failure paths remain outside that diff. The merge's slow timings are observations, not proof of a root cause.

Judgment: **inconsistent**, under the red-merge rule. No cause in the leaf diff, all failing units green on narrow rerun, no traced main defect or uncovered main red. This is the first recorded red merge exit for this leaf, with no supplied base_verdict establishing a repeated same-title leaf failure. No known-red agreement or new issue is claimed. The original full merge run remains red; the focused greens are not a full-suite result.

No code edit or commit, no Handed to A item, no operator action, and no new Nit. F1–F5 remain closed. Head is still exactly `240260609f97891a18c4186cded4bbf854351bbc`, the recorded red top. Return it unchanged to merge. Per the red-merge exception, B runs neither the full merge suite nor a new leaf verify receipt; the command handles the next land run and skips the leaf receipt at this unchanged top.


## check.repair 2026-12-06 — second red merge routing

Merge exit `red`, run `9bcaef11-84e8-4be0-ad2e-0dff23984f32`, prompt top and current head `240260609f97891a18c4186cded4bbf854351bbc`, tree `840fd769d49bc87e6de8d4db5d31d48f6858eaad`. Kept run base `2f647d651ca62a73da15d6f192a02f695bd9f42a`, attempt `9c2f283b-e52b-4a15-8f55-fea84220c482`. State and run supply no refusal or base_verdict. The repeated titles therefore do not establish green-on-main evidence or a leaf cause.

Read `implementation/check-verify-1796536262663-4098858.log` through `akrogon log`: `bun run framework:verify` exited 1, with 22 failure entries across eight hook files, render-satellite favicon seed setup, page-measure capture-settle, site-capture carry, motion-probe, and audit-satellite-network's real-browser fixture. Most hook failures show child exit null or a 30-second timeout. Browser failures report a silent blepsis serve process. These are observations, not a traced cause.

Routing: B will rerun the named failures using the existing narrow test filters and fixture runner's `--only` option. Favicon's unnamed beforeAll failure requires one existing test to execute the seed setup. No failing file, helper, product code or fixture changed in the leaf, including the owned-but-unchanged site-capture file. The package diff only removes the deleted link-style definition and its alias token. No code change, Handed to A item, operator action, paid session or external mutation is planned. The full merge suite remains command-owned. Configured frozen setup under the install lock completed with no dependency change: `check-merge2-red-b-setup-1796536427943-469321.log`.

### Second red merge disposition: inconsistent, return unchanged

All 22 failure entries are covered by completed green narrow reruns on the rejected head. Each kept log below was read back with `akrogon log`; every selected failure actually executes. The filters narrow this diagnosis only. No planned criterion test, expectation, timeout, configuration or runner was edited. E1–E6 are evidence references for this entry.

#### E1

```sh
akrogon run-check --name merge2-red-b-hooks -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts ./.claude/hooks/tests/business-record-lane-resume.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/stop-excluded-worker.test.ts ./.claude/hooks/tests/fixture-weave-recorder.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/business-record-lane.test.ts ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts -t 'gate-after-repair: surviving novel outside findings refuse without fixture changes|F3: chrome-only recording reaches the real chrome repair handoff without page sessions|halted prep -> lane records -> unchanged state -> rerun admitted|session limit trips on a copy judgment over the limit|an inline Skill call still delivers completion notices other dispatches queued|session-ended close refuses while a launched shell output file is held|usage refusal for --grant fixture-weave re-record|Gate 0 and Gate 12 replay against the same census; planned pages match the census|a recordless Skill call on each inline positional skill leaves nothing and prints nothing|create-only lane: missing-file Writes pass, existing files and Edits refuse|t1b-subagentstop: a worker terminal stop executes no gate script|the create-only window closes with the dispatch|judgment ceiling stops a third copy judgment above the session limit|hook state holding legacy pending-log keys loads and the keys have no effect|session-ended close retains an unclaimed worker shell proof across pruning|an exact producer still overwrites its own declared file'
```

26 pass, 292 filtered, 0 fail, 163 assertions, 16.11 seconds. Includes every one of the 17 failed hook cases plus nine other refusal cases sharing the selected title prefix. Run-check exit 0. Kept log: `implementation/check-merge2-red-b-hooks-1796536588396-475758.log`.

#### E2

```sh
akrogon run-check --name merge2-red-b-favicon -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t 'render gives every site a recorded mark'
```

1 pass, 14 filtered, 0 fail, 457 assertions, 2.90 seconds. The formerly failing beforeAll seed setup executes, then the selected existing case passes. Run-check exit 0. Kept log: `implementation/check-merge2-red-b-favicon-1796536596319-481501.log`.

#### E3

```sh
akrogon run-check --name merge2-red-b-capture-settle -- bun test --isolate --parallel=4 ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'criterion 3: every capture op reads the animated page at its end state'
```

1 pass, 55 filtered, 0 fail, 9 assertions, 4.87 seconds. Exact failed capture-settle case executes. Run-check exit 0. Kept log: `implementation/check-merge2-red-b-capture-settle-1796536609899-487973.log`.

#### E4

```sh
akrogon run-check --name merge2-red-b-capture-carry -- bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts -t 'a shared CSS change on one looked-at page carries the other; a judging-input change carries nothing'
```

1 pass, 11 filtered, 0 fail, 11 assertions, 20.68 seconds. Exact failed carry case executes. Run-check exit 0. Kept log: `implementation/check-merge2-red-b-capture-carry-1796536635931-491755.log`.

#### E5

```sh
akrogon run-check --name merge2-red-b-motion -- bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js
```

11 Playwright tests pass, all five real blepsis page probes finish, and their records match the observations. The script ends with its own green verdict. The later visibility suite was not the failing subcommand and is not rerun here. Run-check exit 0. Kept log: `implementation/check-merge2-red-b-motion-1796536704717-496639.log`.

#### E6

```sh
akrogon run-check --name merge2-red-b-audit-chrome -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'rendered-review prep captures real pages through headless chrome'
```

The exact failed real-browser fixture prints PASS, the runner exits 0, and unrelated fixture cases are explicitly skipped. Its existing --only implementation rejects a zero-match selection. Run-check exit 0. Kept log: `implementation/check-merge2-red-b-audit-chrome-1796536718826-520653.log`.

Judgment: **inconsistent**, under the red-merge rule. No cause in the leaf diff and no traced main defect or uncovered main red. This is the second red merge run on this head, but no base_verdict exists in state or the recorded run. A repeated title without that green-on-main evidence does not establish a leaf cause. The original full merge result remains red. These focused greens are not a full-suite result, and the long merge timings do not establish a root cause.

F1–F5 remain closed. No code change or commit, no item handed to A, no operator action, no new Nit, no paid launch and no external mutation. Worktree clean, diff check clean, head still `240260609f97891a18c4186cded4bbf854351bbc`, tree `840fd769d49bc87e6de8d4db5d31d48f6858eaad`. Setup made no dependency change. Browser runtimes report removal on completion. No temporary helper was created by this seat.

Return the unchanged rejected top to merge. The skill exempts this return from a new leaf verify receipt; the command owns the next full land run. No merge suite or known-red command was run by B.
