# replan-fit-pages

## Question

On a recorded network, how does a network-plan rerun that redraws a site's pages get dilutor eligibility for those pages (#574)?

Today the fit binds the recorded `03-ia/sitemap.json` once a network-plan entry completed (site-draws.ts fitPageSelection, recordedFitSites; network-plan.ts fit gate). A rerun that redraws pages (here after a provider change) finds no eligibility for the new slugs, so the re-derive from forks/recorded-pair-key.md halts INSUFFICIENT_AUTHORITIES in phase A before the new sitemap is renamed, and dilutor-fit rebinds the same old sitemap: the halt can never clear. Swaps, rebalance and topic-facts rely on the recorded-page selection (issues/closed/recorded-plan-fit/recorded-fit-pages).

### Carries

- forks/recorded-pair-key.md Taken (A's 1a).
- Signposts: forks/signposts.md (A's picks), 4a, 5a, 6a.
- Merged notes: slots/recorded-pair-key-merged.md (pitfall "Fit bootstrap deadlock", B R1).

## Findings

Merged A/B notes: slots/replan-fit-pages-merged.md; B rebuttal: slots/replan-fit-pages-rebuttal-B.md (adds abandoned-replan recovery; accepts the subject gap Off route).

- better-than-training · site-draws.ts fitPageSelection returns recordedFitSites once any network-plan entry completed; previewSiteDraws returns failures as structured state (A,B), read 2026-11-08.
- better-than-training · dilutor-contract.ts fitInput judges sitemap pages plus appended; pagesHash covers slug, display_title, page_kind only (A,B).
- better-than-training · network-plan.ts fit gate binds recordedFitSites on recorded networks and accepts two home-title hash forms (A,B).
- better-than-training · dilutor-opener.ts loadSwapContext, topic-facts.ts boundFactsInput (via boundFitInput), build-pools.ts recorded check consume the selection (B).
- better-than-training · issues/closed/recorded-plan-fit/recorded-fit-pages: maintenance must work when today's pools cannot redraw (A,B).

### Base observation (2026-11-08)

- command: `NO_COLOR=1 bun test ./<file>` at framework 654ed8b6a2, bun 1.4.4, local shell, no credentials.
- result: .claude/skills/arch-discover-providers/test/dilutor-fit.test.ts (3 pass); .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts (73 pass); 0 fail.
- cleanup: none needed. limits: today's cases at the base only.

### Base observation, leaf review follow-up (2026-11-08)

- command: `NO_COLOR=1 bun test ./<file>` at framework 654ed8b6a2, bun 1.4.4, local shell, no credentials (B's leaf review F3/F9).
- result: .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts (9 pass); .claude/skills/arch-discover-providers/test/build-pools.test.ts (35 pass); .claude/skills/arch-discover-providers/test/topic-facts.test.ts (7 pass); 0 fail.
- cleanup: none needed. limits: today's cases at the base only.

## Taken

A's pick under full autopilot (not operator words), 2026-11-08: **1a**, against A's first draft (union), after B's evidence.

Decision: the fit page source is stated by the caller, not inferred from the ledger. Plan research (initial plan and cycle-free replan, the blueprint's network-research phase) binds the prospective pages network-plan will emit, through a separate named selection over previewSiteDraws with network-plan's final title projection (business-name home, snapshot titles). Recorded maintenance (runbook swap, rebalance, citation refresh and their topic-facts) keeps recordedFitSites. The choice reaches the research preflight (build-pools check), dilutor-fit (preview, freeze, check) and topic-facts; internally it dispatches to named functions, not a boolean in the shared selector. network-plan's fit gate on a cycle-free rerun compares against the projected draw it already holds, with one home-title form.

Binding avoidance mechanisms: one shared final-title projection (a pre-plan fit stays current after plan, no second fit); the whole prospective preview is certified before hashing and a failed draw halts naming its cause, never falling back to recorded pages; local currentness checks first, so an unchanged rerun judges nothing; recorded consumers reject prospective-only evidence as STALE until the plan commits; an abandoned or failed replan recovers through the existing default recorded fit and topic-facts steps, never by accepting either hash or editing the recorded sitemap.

Reason: removes the ledger-state guess that fails in #574 while keeping recorded-fit-pages' maintenance contract (signposts 4a, 5a, 6a).

Rejected: union of recorded and drawn pages (A's draft: same slug cannot carry two versions under exact coverage and one hash, pagesHash ignores extra pages, maintenance would tolerate redraw failures); always draw (reverses recorded-fit-pages); always recorded or write the sitemap first (deadlock or breaks phase A/B); infer intent from ledger, pools or draw success; change only dilutor-fit (preflight and topic-facts disagree).

Standing dissent: none.

Drawing:

```text
research (plan)  --> fit on drawn pages --> network-plan gate (same draw)
maintenance      --> fit on saved pages --> swap / rebalance / topic-facts
```
