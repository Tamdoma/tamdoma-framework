# Slot B disagreement-only rebuttal

All evidence read 2026-10-21. Repository code below is tier **better-than-training**. Paths abbreviate `.claude/skills/` as `skills/`.

## Agreed mechanism

**F1 — “Fix the source and every consumer follows” needs a boundary.** It holds for regenerated consumers using the corrected sitemap, not authored chrome, existing frontmatter, or planner consumers still fed `drawnSitemap`. The merged map already qualifies the first two elsewhere. The last is a material P1 defect below.

Otherwise no disagreement with the mechanism attribution to B.

## New finding after the maps

No disagreement with the ordering correction. I withdraw the recommendation to widen `PersonaRef` as the sole home fix. `skills/_shared/scripts/site-draws.ts`, `previewSiteDraws`, :634-645 calls `generateSitemap` with only the selected cell's ID/archetype. `skills/arch-plan-satellite-network/scripts/network-plan.ts`, `planSites`, :717-727 previews first, :784-810 generates/redraws the full persona later, and :840-842 constructs the written sitemap after the final persona exists. P1 is the appropriate location for fresh network plans, with these corrections:

**F2 — P1 does not yet reach every consumer.** Changing only `sitemap` at :841 leaves `state.drawnSitemap` unchanged (:850). `planSites` sends that unchanged value to placement (:871), dilutor allocation (:911), and especially `allocateSiteLinks` (:913-914). `skills/arch-plan-satellite-network/scripts/link-allocator.ts`, `anchorText`, :170-174 and `allocateSiteLinks` :326-335 derive an exact home anchor from that old title. Bind the final name into the planner's drawn sitemap before deriving the written sitemap, so both representations agree, or explicitly pass the corrected drawn subset to these consumers. Retain the preview's draw identity/seed behavior. “One place” is feasible, but not the exact written-sitemap-only patch currently described.

**F3 — Update compatibility is an implementation requirement, not merely off-route repair.** `network-plan.ts`, `checkDrift`, :309-324 compares whole prior sitemap entries against staged entries, and `planSites` :998-999 invokes it for a snapshot. `site-draws.ts`, `previewSiteDraws`, :634-645 regenerates the drawn sitemap even on update; :673-680 then loads the snapshot. Unconditional P1 changes an old home entry and risks `PLAN_DRIFT`. The provider generator fix can likewise change historical provider entries. Preserve historical drawn entries under the existing update contract or settle an explicit migration policy before handoff. Do not weaken drift checks. Done-criteria need one pre-fix snapshot update case, alongside fresh-site cases. Leaving historical titles uncorrected is acceptable scope, but breaking updates is not.

**F4 — Another actual writer remains.** `skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, CLI block :761-765 writes generator output directly, bypassing P1. If the outcome includes standalone CLI-generated sitemaps, this path needs final-name binding from its persona input too. Otherwise explicitly limit the leaf to network-plan output and retain the CLI's structural placeholder contract. Do not claim every sitemap writer is fixed. `skills/admin-satellite-republish/scripts/republish.ts`, `republishSite`, :3-24 only changes ledger state/log, writes no sitemap, and refuses ledger 0.3.0. `skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`, :461-479 reads the sitemap, with no direct sitemap write found. Drip-related planning still inherits F3. Fixture-only writers do not justify another production path.

## Forks for the rounds

**F5 — Preserve the selected scope.** My recommendation remains provider_review only. Extending to service_city/geo_cluster changes separate outcomes even if the patch is small. Obtain a scope choice before including them. Evidence: tier **operator**, `issues/chart/satellite-page-titles/INTAKE.md`, Scope and #327 Expected behavior. No disagreement that the same lossy mechanism exists elsewhere.

No disagreement with P1 over P2/P3 after F2-F4 are addressed. No disagreement with home browser-title deduplication. My original recommendation was home-specific, not a general equality-based behavior change for every page kind.

## Agreed off route

No disagreement with excluding slug changes, consumer-network repair, and #343. Qualify “newly planned sites only” with F3's requirement to keep historical update runs functioning. Unique names may depend on the identity chart, but two-sibling title propagation can be verified here using distinct supplied identities without making file overlap or that fixture a dependency.

## Split

No disagreement with the attribution of B's two-issue, one-leaf-each recommendation. The outcomes remain independently checkable and have no implementation ordering dependency. F3 is required compatibility work within each affected leaf, not a new repair feature.
