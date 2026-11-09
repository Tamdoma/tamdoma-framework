# Brief: replan-fit-selection

## What

The dilutor fit evidence used to plan a network binds the pages network-plan will emit, while recorded-network maintenance keeps binding the recorded sitemaps. The page source is stated by the caller, never inferred from the ledger. Plan research (initial plan and a cycle-free replan, the satellite-network-v2 network-research phase) binds the prospective drawn pages through a named selection over `previewSiteDraws`, projected with network-plan's final titles (business-name home, snapshot titles). Recorded maintenance (the runbook's predeploy swap, rebalance and citation-refresh order, and their topic-facts) keeps `recordedFitSites`. The choice reaches the research preflight (`build-pools.ts` check), `dilutor-fit.ts` (preview, freeze, check) and `topic-facts.ts`. On a cycle-free recorded rerun, network-plan's fit gate compares the fit against the projected draw it already holds, with one home-title form.

## Why

Tamdoma/tamdoma-framework#574: after providers changed on a planned network, network-plan redrew review-site sitemaps, but the fit could only bind the old recorded sitemap. A correct rebuild of the link plan for the new pages therefore has no eligibility for them, halts before the new sitemap is written, and dilutor-fit then binds the same old pages again, so the halt can never clear. recorded-pair-rederive consumes this leaf's prospective fit binding to rebuild the pair.

## Done-criteria

1. On a recorded fixture network whose current draw differs from the recorded sitemap for one site (a changed provider_review page), plan-selection `dilutor-fit.ts` preview lists exactly the pages network-plan would emit for every configured site, with network-plan's final titles; freeze over supplied fixture judgments for those pages then check prints `OK`; network-plan's fit gate on that network accepts the frozen fit, and refuses with `PLAN_FIT_STALE` naming the pages axis when the fit was frozen on the recorded pages. The plan-selection research preflight reports recorded-only fit or facts as stale when prospective pages differ, and plan-selection topic-facts binds the same final page projection used by the fit producer and network-plan. (A,B)
2. On the same network, the default (maintenance) selection still binds the recorded sitemap pages: `loadSwapContext` accepts a fit frozen on recorded pages and refuses one frozen on the prospective pages as stale, and recorded `topic-facts.ts` binds the recorded pages.
3. On a recorded network whose prospective pages equal its recorded sitemaps, plan and maintenance selections produce the same fit input and binding. Current plan-selection preflight, fit and facts checks report OK without rewriting evidence. (A,B)
4. When the prospective draw fails for a site (an undersized pool), plan-selection preview and check halt naming the site and failure, and never report `OK` on recorded pages; maintenance selection on that network still previews the recorded pages.
5. A fit frozen under plan selection before network-plan stays current after network-plan commits: the post-plan maintenance check of the same artifact reports `OK` without a second fit.
6. If prospective evidence was frozen but replanning fails or is abandoned, the existing maintenance fit and topic-facts steps regenerate recorded evidence accepted by recorded consumers without editing the saved sitemap or accepting the prospective hash as recorded evidence. (A,B)
