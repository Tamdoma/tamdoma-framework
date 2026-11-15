# Rebuttal: page-plan, slot C

1. **1a (render the tree from the plan) is not pattern-backed and contradicts a merged pitfall.** The merged notes cite no existing script that renders a block into a deliverable, and 1a's own risk admits hooks may refuse it. The stated fallback (script prints, model writes, equality check) is 1b plus a generator. As sole authored source the plan must also carry name, TYPE, pageType, keyword, order and tree hierarchy: `childFlags` in `write-content/scripts/map-unit-types.ts` derives `has_child_pages` from the tree prefix. That breaks the merged rule that the plan never restates the three existing vocabularies. The Page Summary tables in the five `arch-create-ia/kit/architecture-template-*.md` files stay model-authored under 1a and can still drift. 1b's blocking check already makes drift unshippable. Role-vs-TYPE validation is needed under both 1a and 1b, not only under the rejected derivation option.

2. **D3: `serp_location` cannot be the scrape marker.** Non-local scraped pages exist: `TYPE_RULES` in `map-unit-types.ts` maps PRODUCT and CATEGORY under Ecommerce scope. Those pages have no location. `target_query` presence works in every scope.

3. **D2: disagree with deleting `ia_gap` on this evidence, in any chart's leaf.** `sourceKeys` in `arch-create-wireframe/scripts/verify-section-traceability.ts` reads it from `_section-research.yaml`, and `test/section-traceability/fixture-pass` passes with it. Renaming is W6's call. Deletion needs evidence the merged notes do not contain.

4. **D4 bundles an unrelated migration.** Moving the existing keyword check into `verification-gates.json` is not needed to land the page plan. The new check should sit in the existing blocking step: `arch-create-ia/SKILL.md`, "Keyword Duplicate Check (BLOCKING, every route)".

5. **Missing pitfall: 2a says "record a SERP-evidenced omission" but no record mechanism exists for locks.** `hasConsensusWaiver` in `verify-section-traceability.ts` accepts only `source_tier: consensus`. Extending the Omission Waiver Contract (`arch-create-wireframe/kit/contracts.md`) must be named as required work, not assumed.

6. **Missing questions from my notes:** whether a lock is satisfied when the SERP places the topic inside a differently named section (decides if the child's anchor exists), and whether a landing page's H2 block must list exactly the child pages carrying that `parent_lock`.

7. **Misattributions and one wrong path:** the `arch-create-analytics-config` produces pattern is not from my notes; "match nothing on a slash-free conformant row" is D's run, not my E3 (mine: `iaRoutes` regexes routes only); Q2 Evidence cites `arch-wireframe/`, which does not exist — the path is `arch-create-wireframe/subroutines/extraction/ia-deliverable.md`.

No disagreement with the rest.
