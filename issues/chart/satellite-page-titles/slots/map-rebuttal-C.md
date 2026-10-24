# Map rebuttal C: satellite-page-titles

Disagreement only. Evidence tier better-than-training, read 2026-10-21, unless named.

## Agreed mechanism

No disagreement. R7 resolution verified: commit `24a61d99d`, `RENDERER_VERSION = "1.8.7"` at `dev-render-satellite/scripts/render-sites.ts:72`.

## New finding after the maps

Verified as ordered: `site-draws.ts` `previewSiteDraws` calls `assignPersonaCell` then `generateSitemap` with the inline cell (`:624-648`); `network-plan.ts` runs the preview (`:719`), draws the persona in the loop (`drawPersona` `:784-806`), then builds and parses the written sitemap (`:841-842`). Three disagreements with what the merged map draws from it:

- X1 "The business name does not exist yet" overstates. It is not returned, but it is derivable at preview time: `renderBusinessName` (`arch-define-entity/scripts/generate-persona.ts:548`) is a deterministic function of the same `deterministicSeed` `assignPersonaCell` already computes (`:379-396`), and the identity redraw cannot change it because that seed excludes `identity_blacklist` (`generatePersona` `:401-420`). P1 is still the right pick, for a reason the merged map does not give: the preview never receives `business_name_override` (`site-draws.ts:624` vs `network-plan.ts:794`), so a preview-computed name would be wrong for override sites. Wording correction, no pick change.
- X2 P1 as phrased does not guarantee "every sitemap consumer gets the name." Pass 2 splits the two sitemap values in `AffectedPlanState`: `renderSiteSchema` and the staged file read `state.sitemap` (`network-plan.ts:896`, staged list), while placement inputs, `allocateEligibleDilutors`, and `allocateSiteLinks` read `state.drawnSitemap` (`:871,911,914`). The leaf must set the name on the drawn home page before the spread at `:841` builds the written copy, or P1 recreates the two-truths defect it rejects in P3, inside one plan run. Related, minor: dilutor-fit binds the preview's "Home" (`pagesHash` includes `display_title`, `dilutor-contract.ts:83`; consumed at `network-plan.ts:758`), so eligibility for the home page is judged against "Home" either way. It passes because both sides hash the preview, but the leaf should name it.
- X3 Other-writers question, answered: production has exactly two `generateSitemap` callers, `site-draws.ts:634` and the CLI main in `generate-sitemap.ts:762`. The CLI handoff takes `persona_path` to an existing persona file (`arch-differentiate-satellite-anatomy/SKILL.md:79`), so P1 alone leaves that writer emitting "Home," while widening `PersonaRef`/`loadPersona` works there. Pick should be the hybrid: optional `business_name` on `PersonaRef`, used when present, plus P1 for preview-drawn sites; or the chart declares the standalone CLI surface out of scope in words. Republish needs nothing (`admin-satellite-republish/scripts/republish.ts` `republishSite` writes ledger state only), drip only reads (`run-drip-cadence.ts` `sitemapPathFor`), and update flows through this same preview and plan (`site-draws.ts` updateMode), so P1 covers it subject to X4.

## Forks for the rounds

No disagreement. My leans are recorded correctly.

## Agreed off route

- X4 One disagreement by omission, affecting both leaves, not only P1. "The fix reaches newly planned sites only" understates the update path: `checkDrift` (`network-plan.ts:298-322`) canonically compares every snapshot page entry with the staged sitemap, so replanning a snapshot-covered site after either title fix halts `PLAN_DRIFT` on the changed page entry. Old sites do not quietly keep old titles; their replans block. The leaves must pick in words: exempt a `display_title`-only diff in `checkDrift` (old sites then gain correct titles on replan, which changes the off-route claim), or keep the halt as the intended gate and name the operator step that clears it.

## Split

No disagreement. X3's hybrid puts the home leaf back into `generate-sitemap.ts` as well as `network-plan.ts`, at lines distant from the provider change, so two parallel leaves still hold.
