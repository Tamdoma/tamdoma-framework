# replan-fit-pages: blind notes B

## Pick, reason, cost

D1. Keep recorded-page selection for recorded-content work. Add an explicit prospective-plan selection for research preparing a cycle-free replan. Both use the existing fit producer and eligibility schema. `fitPageSelection`/`recordedFitSites` retain their maintenance contract. A separate plan-selection function uses `previewSiteDraws` and projects the exact drawn pages network-plan will emit. Do not make all recorded consumers redraw.

The distinction is purpose, not artifact age. The same recorded network can need citation refresh against its existing pages or replanning against changed providers. Any completed-plan marker, cycle-free status, changed pool bytes or successful redraw cannot establish which operation was requested. The old recorded-fit-pages case explicitly needs maintenance to work when today's draw fails.

D2. Use the existing handoff's research-versus-citation-refresh intent to choose the selector. The current script arguments contain no such intent. A small explicit CLI choice is therefore warranted: for example, `--for-plan` on the existing research evidence commands, consistently applied to preview, freeze and check. Initial-plan research and cycle-free replan research select prospective pages. Default recorded-network maintenance stays recorded. Internally dispatch to separate named selection/binding functions rather than adding a boolean to the shared selector.

This choice must reach the research preflight, dilutor-fit and topic-facts. A plan-aware fit producer alone is insufficient. `build-pools.ts --check` currently checks recorded pages and can return OK before the producer runs. `topic-facts.ts` imports `boundFitInput`, so changing that function globally would silently change its maintenance contract. Plan-aware research must prepare both evidence artifacts against the prospective pages. Maintenance, swaps, rebalance and ordinary recorded topic-facts calls retain recorded selection. This is one page-source choice across existing commands, not a new repair command or persisted operating mode. Update-cycle paths remain unchanged.

D3. Give producer and consumer one canonical projection of plan pages. Use the business-name home title network-plan actually writes, not the raw preview's `Home` title. Preserve existing snapshot-title behavior and digest counts from the appropriate seed. Research's prospective binding and network-plan's fit gate compare the same config axis, frozen-citation bytes and canonical prospective `pagesHash`, in config/page order. Network-plan already has the draw, so reuse it rather than drawing again. Stop using recorded sitemaps as the expected pages on a cycle-free rerun, and remove the need for accepting two home-title hashes for newly produced evidence.

On missing, stale or invalid prospective fit, halt with the current named artifact/axis and the existing finalize/dilutor-fit remedy before final plan writes. A failed prospective draw must never become a successful check of recorded pages. Recorded consumers still compare against recorded pages and reject prospective-only evidence until the plan commits.

D4. Run the local plan-aware checks before judgment. When inputs and the canonical projection are unchanged, checks return OK and neither fit nor facts is judged, captured, rewritten or restamped. The extra work is local drawing and hashing. Changed bound pages or citations use the existing judgment steps. The separate subject-binding question is Q1 below. Canonicalizing the home title also avoids a mandatory paid refit merely because planning changed `Home` to the business name.

Cost: a small explicit page-source choice through the existing research evidence path and a shared final-title projection. Genuine evidence changes still incur existing judgment costs. The single eligibility artifact cannot simultaneously bind two different page sets. During preparation, recorded maintenance may correctly report STALE until the plan commits or recorded evidence is regenerated. No extra evidence store is proposed.

## Operator run order for #574

A1. Correct the provider observations/ranking through the existing research work, producing the changed `providers.json`. Keep the existing ledger and recorded sitemaps intact while preparing the replan.

A2. Run the existing research preflight with prospective-plan selection. An old recorded fit cannot make it return OK for changed prospective pages. Repair any named provider/pool failure through its existing owner. A recorded citation-only build still does not manufacture missing slug or QA pools.

A3. When the prospective fit is stale, run the existing finalize/dilutor-fit preview, judgment, freeze and check against that selection. Do the equivalent existing topic-facts work only when its plan-aware check is stale. If everything is current, skip judgment entirely.

A4. Run network-plan. Its fit gate uses the same projected draw, then the locked recorded-pair derivation decides reuse or replacement. Commit final files only after all sites pass staging/checks. After commit, the ordinary recorded checks should accept the same evidence without another fit pass.

A5. Continue content-prep, writing and content-verify to reconcile existing content. Network-plan preserves written content bytes and claims only the plan contract. No delete-the-plan-marker workaround, interim sitemap rename, new repair command or second routine research/plan cycle.

If the prospective draw fails on an old network, this replan stops naming the cause. Fix the failing provider/pool input before retrying. Default recorded maintenance still loads the recorded sitemaps and can refit them without a redraw. Do not catch a replan failure and continue with recorded pages.

## Rejected options

O1. Always draw for every fit producer and consumer. Breaks recorded maintenance on undersized or retired pools, reversing recorded-fit-pages.

O2. Always bind recorded pages, or redraw only after network-plan writes the new sitemap. Preserves the bootstrap deadlock or requires committing a plan without valid eligibility.

O3. Infer intent from phase history, changed providers/pools, or whether a draw succeeds. The current marker means any completed plan, including one followed by a failed replan. Maintenance and replan can share that state. Draw success does not authorize replacing recorded maintenance's page set.

O4. Automatically fall back to recorded pages when the prospective draw fails. Hides the specific failure network-plan still cannot pass and may produce a misleading OK for the wrong operation.

O5. Add a union of recorded and prospective pages to the current artifact. It cannot represent two distinct subjects/titles for the same site/slug under today's exact-coverage and single-hash contract. A second artifact/schema introduces more state than an explicit caller intent.

O6. Change only dilutor-fit's selection. Research can skip it on a recorded OK, topic-facts can retain the old binding, and post-plan consumers can require another paid pass. The preflight and evidence producers must agree on the requested page source.

## Evidence

Read on 2026-11-08. Code and tests were inspected, not executed.

F1. Tier `operator`: intake #574 records provider replacements, redrawn sitemaps, preserved pairs and repeated unsuccessful recovery. The locked recorded-pair-key Taken requires independent derivation on cycle-free reruns and preserves update/snapshot rules. Signposts 4a/5a/6a require existing recovery tools, source fixes and named halts.

F2. Tier `better-than-training`: `_shared/scripts/site-draws.ts`, `fitPageSelection`, `recordedFitSites`, `isPlanRecorded`. Current recorded selection reads saved sitemaps and counts from their seed, without consulting today's pools. `previewSiteDraws` is the independent draw and returns failures as structured preview state.

F3. Tier `better-than-training`: `dilutor-fit.ts`, `boundFitInput`, `runCheck`, `main`; `dilutor-contract.ts`, `fitInput`, `pagesHash`, `staleAxis`. Producer inputs currently identify paths, not intended page source. Preview/freeze assert usable preview state, while check currently compares binding axes. A new prospective check must reject unusable preview state as well.

F4. Tier `better-than-training`: `network-plan.ts`, fit gate and final drawn-title projection. Its existing recorded expectedSites and dual-home-title acceptance explain why fitting only the prospective raw preview would not establish a single post-plan binding.

F5. Tier `better-than-training`: `dilutor-opener.ts`, `loadSwapContext`, binds swaps/rebalance to recorded selection. `topic-facts.ts`, `boundFactsInput`, calls `boundFitInput` directly. `build-pools.ts`, `parityGate`/`runRecordedCheck`, uses recorded selection for eligibility and calls facts binding too. These are concrete consumers of the changed selection contract.

F6. Tier `better-than-training`: arch-discover-providers SKILL.md, Process, and finalize/dilutor-fit Procedure. Research exits on preflight OK, distinguishes explicit recorded citation refresh, and already has preview/judge/freeze/check steps with named provider/pool repair. The blueprint Workflow places research before plan and content work.

F7. Tier `better-than-training`: recorded-fit-pages brief Done-criteria, design Leaf architecture and plan Limitations kept. They explicitly preserve fit/openers/topic-facts on recorded networks whose current QA pools cannot redraw. This rules out making prospective drawing the universal default.

## Pitfalls and removers

R1. A fit passes before plan but goes stale immediately afterward because the home title differs. Remove the two competing projections with the shared final-title projection in D3. Check post-plan recorded acceptance in the same recovery proof.

R2. Preflight OK skips needed work, or --check says OK on a failed/partial draw. Use the requested selector throughout research and certify the whole prospective preview before hashing it. Check missing/invalid evidence through the existing verdict path.

R3. Imported `boundFitInput` changes topic-facts unintentionally. Preserve the recorded API and explicitly dispatch the plan-aware facts binding. Default swap/refresh consumers never need prospective pools.

R4. Prospective evidence overwrites the sole artifact while recorded files remain old. Recorded consumers must reject it as stale. Successful plan makes their binding agree. If replanning is abandoned, the existing recorded fit/facts producer regenerates recorded evidence. Never accept either hash indiscriminately to hide the transition.

R5. An unchanged rerun pays for new judgments or always restamps evidence. Run local currentness checks before preview/judgment, retain current artifacts, and use one projection before and after plan. Paid calls are needed only when the judged input changes.

## Questions missing from the fork

Q1. `pagesHash` excludes `subject`, but fitInput includes it and the fit rule judges it. How will a same-slug/title/kind subject change invalidate judgment? Selection alone does not solve that separate binding gap. Decide whether it belongs here or needs its own fork before claiming complete semantic fit freshness.

Q2. Is temporary STALE for recorded maintenance acceptable while the single artifact is prepared for replan? Keeping both operations usable simultaneously would require separate staged evidence, which is a larger requirement than #574 and is not assumed here.
