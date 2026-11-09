# replan-fit-pages: merged notes (A, B) 2026-11-08

Sources: slots/replan-fit-pages-A.md, slots/replan-fit-pages-B.md.

## Options

- Caller-stated page source (B; A adopts after reading B's O5). Plan research (initial plan and cycle-free replan, the blueprint's network-research phase) binds the prospective pages network-plan will emit, through a separate named selection function over previewSiteDraws with network-plan's final title projection (business-name home, snapshot titles). Recorded maintenance (runbook swap, rebalance, citation refresh, their topic-facts) keeps recordedFitSites. One explicit page-source choice reaches research preflight (build-pools check), dilutor-fit (preview, freeze, check) and topic-facts. network-plan's fit gate on a cycle-free rerun compares against the same projected draw it already holds. A failed prospective draw halts naming the cause, never falls back to recorded pages. Cost: one explicit choice threaded through three existing commands; recorded maintenance reads STALE while evidence is prepared for a replan, until the plan commits (B).
- Union of recorded pages plus pages only the draw holds (A, withdrawn): cannot represent the same site/slug with a different title, kind or subject under exact coverage and one pages hash (B O5); needs a separate coverage check because pagesHash ignores extra pages; runs a redraw for every maintenance consumer and must tolerate its failure, which is success-shaped (B O4).
- Always draw (rejected A,B): reverses recorded-fit-pages for old networks.
- Always recorded, or write the sitemap first (rejected A,B): keeps the deadlock or breaks the phase A/B rule.
- Infer intent from ledger history, pool changes or draw success (rejected B; A agrees): the same recorded state serves maintenance and replan; today's `isPlanRecorded` inference is the failing guess.
- Change only dilutor-fit (rejected B): preflight can return OK on recorded pages and topic-facts keeps the old binding.

## Evidence

- site-draws.ts fitPageSelection/recordedFitSites; previewSiteDraws returns failures as structured state (A,B).
- dilutor-contract.ts fitInput judges sitemap pages plus appended; pagesHash hashes slug, display_title, page_kind of sitemap pages only, not subject (A,B).
- network-plan.ts fit gate uses recordedFitSites on recorded networks and accepts two home-title hash forms (A,B).
- dilutor-opener.ts loadSwapContext, topic-facts.ts boundFactsInput -> boundFitInput, build-pools.ts recorded check all consume the selection (A,B).
- recorded-fit-pages brief/design/plan keep maintenance working when today's pools cannot redraw (A,B).

## Pitfalls and removers

- Home-title projection mismatch makes a pre-plan fit stale after plan (B R1): one shared final-title projection; recovery proof checks post-plan recorded acceptance with no second fit.
- Preflight OK on wrong pages, or check OK on a failed draw (B R2): the requested selector used throughout; whole prospective preview certified before hashing.
- topic-facts silently changes (B R3): recorded API kept, plan-aware binding dispatched by name.
- Unchanged rerun pays for judgments (A,B): local currentness check first; prospective equals recorded when nothing changed, so checks return OK and nothing is judged.
- #574 run order (A,B): provider change, network-research with plan selection (fit and facts judged only where stale), network-plan (re-derives sites 5-7), content-prep, writing, content-verify.

## Open questions

- pagesHash excludes `subject` (B Q1): a same slug/title/kind subject change does not stale the fit. Pre-existing, not reported; adding subject to the hash restales every existing fit. A proposes Off route with that reason.
- Temporary STALE for maintenance during replan preparation (B Q2): A accepts as the cost.

## Where slots differ

None after A withdrew the union.
