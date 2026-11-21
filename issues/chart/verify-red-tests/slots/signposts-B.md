# Slot B signposts

## G. Grouping

- G1. Move #772 to repair-loop-closure with #779 and #792. Its decision concerns the evidence that permits phase close. Coverage owns the individual false findings. Main's `.claude/workflow/scripts/advance-phase.ts` implements that boundary in `checkGateRule`; `.claude/skills/_shared/scripts/gate-repairs.ts` separates batch work from operator dispositions in `mapFindings`.
- G2. Split #748 at its two independently testable outcomes. Keep the binding fix in extraction-lane (`design-create-compositions/scripts/lib/candidate-binding.js`, `checkBinding`). Put missing fragment targets with dist-checker-truth (`dev-build-astro/scripts/verify-href-gate.js`, `verifyProject`). Both paths are under `.claude/skills/`. Neither fix needs the other's output.
- G3. Give #782 an independent capability leaf inside seo-audit-lane. The operator explicitly asks for a selectable blueprint with per-batch spend approval and a cited fix list. Existing commands already share `runPaidBatch` in `integrations/dataforseo/shared.ts`. The technical crawl fixes #784–785 and #788–791 can ship independently.

## S. Stocks and flows

- S1. Composition, extraction and approval produce page data. Assembly records route ownership in the page map and batch manifest. Render checks turn comparisons with dist into findings. `gate-repairs.ts/mapFindings` partitions those findings into repair units and operator work. Dispatch attempts, gate receipts and operator dispositions persist independently. A phase can have zero batch repairs while an operator decision is still outstanding.
- S2. A shared checker defect creates a finding per page. A worker patches one page, its siblings still fail, and each rerun creates more attempts and browser work. For the stuck website lane, #770–771 cut the most **demonstrated upstream inflow**: Buffalo recorded 944 misses before the fixes and zero across 13,981 paragraphs after two genuine site defects were also fixed. #793 shortens reruns but cannot remove a false finding. See `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/{data-extractor,coverage-core}.ts`. Separately, #790 reports 9,558 healthy crawl rows classified as errors in the audit plan. Fix that classification before ranking remediation.
- S3. The balancing loop is one shared repair, rebuild, then a clean bound gate rerun retiring prior failed attempts (#778, #792). Rechecking an unchanged outcome currently moves its completion time past the rerun and can strand the phase. Historical recordings are another stock: replay proves the behavior captured then. Making every wording change invalidate replay turns a text edit into demand for paid recording (#751, `.claude/hooks/tests/internal-gate-function.test.ts`).

## Q. Missing signpost

Q1. For #751, #769 and #793, does historical evidence establish a current verdict? O1 keeps the evidence tied to its original inputs and proves changed behavior separately. O2 treats a historical pass as proof for the current inputs. Pick O1. Replay the old gate roster, exercise the new form gate directly, and reuse a browser verdict only for the reviewed inputs and route.

## P. Picks

- P1. 1a. Start with merge verification. #747's `expectNoNewEntries` observes checkout-wide Git status while other processes write there. The seed reports concurrent forks, so a universal clean-tree failure is unproven.
- P2. 2a. Port each locked mechanism. Buffalo's #792 patch predates main's `viewOf` and `viewFor` handling in `recordSuperseded`.
- P3. 3a. Test each delegated pick against current callers and the signed decisions.
- P4. 4a. Repair the checker or producer. Preserve #745's explicit requirement to detect a missing specified storefront event when selecting the existing gate to extend.
- P5. 5a. Fund a changed behavior proof only where needed. Keep independently provable fixes available while that grant is pending.
- P6. 6a. Change the producer and current reader together. Historical recordings retain the contract they captured.
- P7. 7b for #782's selectable blueprint, using the existing commands. 7a for #745, limited to the events assigned to the Astro storefront.

## N. Operator needs

- N7. Framework-update-legacy (#780, #781, #783). If no trusted pre-release snapshot is available, request a read-only historical revision identifying the files the framework shipped. `admin-factory-update/scripts/run-factory-update.ts/readShippedTuples` stops at release genesis. An unmatched path alone cannot establish ownership for overwrite or deletion.
- N8. For a live #782 run, obtain the target site, confirmed GBP listing and geographic scope, then approval of the actual task files and each cap. A grant for charting or an earlier site's $0.25 run supplies none of those inputs.

## R. Breakage risks

- R1. #777, #779 and #793 edit the same `test-verify/subroutines/verify/finished-site-review.md`. An operator-only finding may pass the gate and leave zero batch repairs. #793 still requires fresh review for that route. Exercise that exact case across `mapFindings`, phase close and capture reuse.
- R2. #762, #752, #769 and #775 share the status-page contract. Compare `generate-status-pages.mjs/generateStatusPages` with `.claude/hooks/infrastructure/deliverable-verification.ts/collectRouteObligations`. A formless site can preserve its own 404 without generating StatusPanel. A form with a custom thank-you route can require form-error without the default thank-you. Test both before changing completion obligations.
- R3. #756's script-execution gate and #745–786's loader share consent and event timing. Exercise a storefront event queued before deferred GTM loads, followed by consent rejection or grant. Check that rejection suppresses transmission and grant delivers the permitted event once.
