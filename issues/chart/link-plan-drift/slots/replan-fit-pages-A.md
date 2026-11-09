# replan-fit-pages: A's notes (2026-11-08)

## Pick

On a recorded network the fit selection binds, per site, the recorded sitemap pages (unchanged, so swaps, rebalance, topic-facts and the pages_sha256 binding keep their contract) plus every page the current draw holds that the recorded sitemap does not, judged like any other page. network-plan's fit gate then also requires eligibility for every drawn page of each affected site and halts `PLAN_FIT_STALE` naming the site, the missing slugs and the producer step (`finalize/dilutor-fit`) before any staging. When the draw equals the recorded sitemap (every normal rerun) the extra set is empty, so nothing new is judged and no paid judgment is added.
Cost: the fit producer runs the draw preview on recorded networks too; a site whose redraw fails cannot add new pages, which only matters to a network-plan rerun that would fail on that same draw anyway.

## Rejected

- Bind the draw preview instead of the recorded sitemap: breaks the solved recorded-fit-pages case (old networks whose redraw fails or differs; swaps and rebalance dead-end again).
- A new `--replan` mode on dilutor-fit: a second mode and a step the operator must remember; the run order would differ from today's research-then-plan order.
- network-plan writes the redrawn sitemap first and halts for a fit: breaks the phase A/B rule that a halt leaves final files untouched.
- Keep today and document a two-pass order: impossible, the re-derive halts before the new sitemap exists, so the second pass never binds new pages.

## Evidence

- better-than-training · site-draws.ts fitPageSelection returns recordedFitSites once a network-plan entry completed (appended: []); dilutor-fit.ts boundFitInput consumes it; read 2026-11-08.
- better-than-training · dilutor-contract.ts fitInput judges `sitemap.pages` plus `appended`, while pagesHash hashes only `sitemap.pages`; staleAxis compares config, citations, pages.
- better-than-training · network-plan.ts fit gate: `expectedSites = isPlanRecorded(ledger) ? recordedFitSites(...) : preview.sites`, then eligibilityForSites; allocateEligibleDilutors refuses INSUFFICIENT_AUTHORITIES on a page with no eligible set.
- better-than-training · dilutor-opener.ts loadSwapContext asserts the fit through fitPageSelection too, so a changed selection reaches the openers.
- better-than-training · issues/closed/recorded-plan-fit/recorded-fit-pages/brief.md: recorded selection exists because old networks' redraws fail (QA_TOPIC_POOL_TOO_SMALL) or differ.

## Pitfalls

1. Openers must not see the extra pages as their own: the extra pages ride beside the recorded set (judged, not part of pages_sha256), so openers keep binding recorded pages. Done-criterion: on a recorded network with an unchanged draw, the fit input and binding are byte-identical to today.
2. Silent redraw failure on old networks: a failed redraw for a site adds nothing for that site and is shown in the preview output; network-plan's own draw then halts as today. Not success-shaped: the fit is still exactly the recorded set it claims.
3. Fit gate passes but allocation refuses with a misleading "candidates 0": the new coverage check halts first with PLAN_FIT_STALE naming slugs and the step.
4. #574 order with no new command: provider change, network-research (dilutor-fit judges the new provider pages), network-plan (re-derives sites 5-7, keeps others byte-identical), content-prep, writing, content-verify. Done-criterion end to end on a fixture network.

## Question the fork does not ask

None material.
