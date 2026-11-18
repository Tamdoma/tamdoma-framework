# Tail fork notes: B

## Part 0

Defect: `read_place` is a search location, not evidence that two different offices are physically in the same city. L3 authorizes a shared landing page for offices in one city, while L4/L5 authorize a larger-area search; one does not imply the other. Source: `forks/locations.md`, Taken L3–L5; `.claude/skills/arch-create-ia/subroutines/mapping/plb-locations.md`, PLB-1. Confirm actual branch identities and the scope of the shared-page decision before merging; retain each GBP's facts and locks.

## Trust factors

**Pick:** IA carries the ordinary page list and roles already required, including any confirmed About/credentials page, but adds no trust section list, facts duplicate, or new trust lock. Wireframing reads verified business facts and puts them where supported by competitor evidence, across all blueprints; missing facts remain gaps (S13). Cost: downstream must receive the actual business folder and record references. Existing patterns: `.claude/skills/_shared/business-data-discovery.md`, Precedence Rule and Discovery Algorithm; `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`, Step 3; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, team extraction.

**Rejected:** IA-mandated trust sections duplicate wireframing ownership; IA mandatory trust slots or copied fact bundles also duplicate S13. Pattern they would reuse: current IA section extraction in `.claude/skills/arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, extraction, but that is slated for removal by page-plan Taken.

**Evidence:** First-party, inspected 2026-11-15: `.claude/skills/_shared/business-data-discovery.md`, Discovery Algorithm, identifies `business/info.md`, `team/overview.md`, `customers/testimonials.md`, and `legal/<unit_id>.md`. `write-research-voc/SKILL.md`, Process, reads `services/` and `solutions/`. `write-content/subroutines/prep/extract-unit-specs.md`, team extraction, identifies credentials and source notes. There is no demonstrated universal `pricing.md` or credentials filename; source facts from the actual records instead of asserting one.

**Pitfalls/removal:** Claiming unavailable prices or credentials: retain a named gap and source references; do not fabricate. Treat a verified fact as a mandatory section: S13 delegates placement to wireframing.

**Question:** If compliance requires a disclosure that competitors omit, where is that non-SERP obligation recorded? S1 says compliance wins; S13 alone does not answer placement.

## Support hub

**Pick:** At initial build, create no support-hub tree entry, page role, route or footer link until the first article exists (S14). When an article is ready, use `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md`, Domain Notes, to add the hub and navigation together, rerun the duplicate check, then update the affected downstream artifacts. Keep national `mapping/content-hub` for actual planned pillar/spoke content; S14 removes an empty support hook, not the national content strategy. Cost: a later targeted IA and downstream update.

**Rejected:** empty indexable hub and noindex placeholder; neither meets S14. A hub rendered before it has an article also creates an unneeded page/navigation item. The existing pattern those options use is `arch-create-ia/kit/contracts.md`, Site Tree Format Specification, but the operator excluded them.

**Evidence:** First-party, 2026-11-15: `.claude/skills/arch-create-ia/subroutines/mapping/content-hub.md`, Output, plans real pillars and spokes; `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md`, Domain Notes, supports a bounded change. `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`, navigation gate, consumes navigation and checks routes.

**Pitfalls/removal:** A dead footer link: add it only when both index and first article exist and verify navigation against the tree. Confusing real national content hubs with empty placeholders: keep the existing national mapping only where content is planned.

**Question:** Which existing post-launch workflow creates the first article and dispatches the targeted IA change? The IA route exists; automatic dispatch has not been established.

## IA speed

**Pick:** Keep four routes and one implementation home for each decision. `default`: `mapping/plb-locations`, `structure/url-design`, `output/site-tree-diagram`, with PLB mapping extended to consume confirmed per-office storefront/SAB facts and service-area data. Replace the duplicate local SAB mapping by that same step; never run both for a mixed client. `national-brand`: retain `detection/business-model`, `mapping/solution-hierarchy`, `mapping/industry-verticals`, `mapping/content-hub`, `structure/url-design`, `output/site-tree-diagram`. `ecommerce`: retain `detection/ecommerce-model`, `mapping/product-catalog`, `mapping/commerce-pages`, `mapping/buying-guides`, `structure/url-design`, `output/site-tree-diagram`. `targeted`: `targeted/apply-change`. Scope is already selected by the blueprint route; confirm existing `business_scope` and `has_ecommerce` inputs at startup instead of independently detecting it after dispatch. National B2C and non-hub cases must not emit B2B/hub output: fix their existing subroutine applicability, not fork dispatch order. Cost: move mixed-business behavior and repair stale subroutine registrations, kit duplication and consumers; a changed mapping step must prove parity.

**Rejected:** retaining both local maps duplicates mapping; separate PLB/SAB named routes cannot represent a mixed office client without another selector and the operator requires the existing default route. Replacing all routes with one generic planner discards existing scope-specific functionality. Existing route/ordered-execution pattern: `.claude/skills/arch-create-ia/SKILL.md`, routes and Dispatch and Local Planning.

**Evidence and output audit:** First-party, inspected 2026-11-15. The current outputs are from each `arch-create-ia/subroutines/<id>.md`, Output; readers below are evidence, not a claim every incidental field was audited across the whole repo.

| Step / output fields | Reader / disposition |
| --- | --- |
| `detection/business-scope`: `scope`, `has_ecommerce`, `confidence`, `clarification_needed` | IA `SKILL.md`, Step 2 routes and resolves scope; `write-content/scripts/map-unit-types.ts`, `classify`, needs scope and ecommerce. **Keep first two as supplied inputs; drop redundant re-detection/confidence and forked ask.** |
| `detection/business-type`: `business_type`, `confidence`, `clarification_needed` | `test-audit-technical-seo/subroutines/planning/schema-recommendation.md`, Input Resolution, infers business type from IA. **Keep actual per-office facts; drop redundant classification and in-fork ask.** |
| `detection/business-model`: `business_model`, `confidence` | `test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`, Input Resolution. **Keep model, drop repeated confidence once supplied.** |
| `detection/ecommerce-model`: `ecommerce_model`, `confidence` | `test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`, Input Resolution. **Keep model, drop repeated confidence once supplied.** |
| `mapping/plb-locations`: location structure, service hierarchy, service-location pages, templates, pageType, keywords | `write-content/scripts/map-unit-types.ts`, `parseIaRows`/`mapRows`, and `design-create-compositions/subroutines/prep/page-planner.md`, pageType strategy. **Keep.** |
| `mapping/sab-service-areas`: base, areas, service hierarchy, combo pages, templates, pageType, keywords | Same tree readers; `.claude/skills/arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, extraction. **Keep needed behavior via local map; drop duplicate step and county/parentheses rule.** |
| `mapping/solution-hierarchy`: solution hierarchy, persona map, cross-links, URLs, pageType, keywords | Tree fields: `map-unit-types.ts`, `parseIaRows`; links: `write-content/subroutines/prep/extract-unit-specs.md`, IA link inputs. **Keep pages/links; persona map has no confirmed named downstream reader, audit before drop.** |
| `mapping/industry-verticals`: industries, solution map, pain points, case studies, URLs, pageType, keywords, cross-links | `arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, extraction; `write-content/subroutines/prep/extract-unit-specs.md`. **Keep pages/links; audit standalone maps and pain points before removal.** |
| `mapping/content-hub`: pillars, spokes, relationship diagram, link rules, URLs, pageType, keywords, calendar priority | `test-audit-technical-seo/subroutines/validation/content-cluster-validation.md`, Input, reads planned `content_hub_map`. **Keep actual map and links; calendar priority and separate diagram have no confirmed reader, audit before drop.** |
| `mapping/product-catalog`: taxonomy, product/category assignments, URLs, pageType, breadcrumbs, collections | `write-content/scripts/map-unit-types.ts`, `TYPE_RULES`; `arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, extraction. **Keep taxonomy, pages, hierarchy and navigation; audit separate breadcrumb/collection maps before drop.** |
| `mapping/commerce-pages`: functional URLs, types, noindex, feature flags | `test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md`, Input Resolution, reads keyword `-` for noindex. **Keep pages and indexing; feature-flag mapping needs reader audit.** |
| `mapping/buying-guides`: content pages/URLs, pageType, product links, keywords, funnel, competitor gaps | Same SEO meta reader and content-prep link input. **Keep pages/links; standalone funnel and gap report need reader audit.** |
| `structure/url-design`: URL list, duplicate check | `design-create-compositions/scripts/check-candidate-bindings.js`, IA route checks; `arch-create-ia/kit/contracts.md`, URL Rule. **Keep URLs and validation; do not require a redundant standalone list if the tree is authoritative.** |
| `output/site-tree-diagram`: five-column tree | `write-content/scripts/map-unit-types.ts`, `parseIaRows`; `arch-create-ia/scripts/check-keyword-duplicates.ts`, `findKeywordDuplicates`. **Keep.** |
| `targeted/apply-change`: affected files | `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md`, Domain Notes, and execution handoff. **Keep.** |

Also keep IA `navigation.md`: `dev-build-astro/subroutines/prep/shared-data-prepass.md`, navigation resolution, and `design-create-compositions/subroutines/finalize/composition-validator.md`, navigation gate, consume it. Keep the new page plan because page-plan Taken requires it; readers must be updated under S6. Drop the local “every page has sections” requirement: page-plan Taken transfers sections to wireframing. S21 is the specific exception to S3: Google-blocked unread pages continue with defaults and are reported; other failed/thin reads stop their page.

**Pitfalls/removal:** Deleting an unconfirmed field merely because no literal grep matched can break a model reader. Mark these as audit candidates, and drop only after the reader inventory and fixtures confirm no use. `SKILL.md` Step 2 and `detection/business-scope.md`, When to Use, disagree about the scope order; use the blueprint-selected route and validate the supplied scope before local mapping. Never silently skip an ambiguous type: use existing `HALT: MISSING_INPUT` in `arch-create-ia/SKILL.md`, Step 1, so the existing information-gathering/checkpoint workflow resolves it. Conditional kit instructions must not restate the subroutine algorithms.

**Question:** Where are confirmed `business_scope`, `has_ecommerce`, national model, e-commerce model and per-office types guaranteed in all three incoming handoffs? Until verified, removing detection would leave routes without needed inputs.
