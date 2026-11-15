# Page plan: what IA hands to wireframing and SEO planning

## Question

### Q1. In what form does IA hand each page's role, target query and locks forward?

Today IA writes one markdown file whose site tree has five columns (`Name | /url | TYPE | pageType | "keyword"`, `.claude/skills/arch-create-ia/kit/contracts.md`, Site Tree Format Specification). Four scripts parse that tree: `write-content/scripts/map-unit-types.ts`, `arch-create-ia/scripts/check-keyword-duplicates.ts`, `design-create-compositions/scripts/check-candidate-bindings.js`, `dev-build-astro/scripts/check-extracted-entries.js`. The intake asks IA to hand forward per page: `page_role` (gbp_landing_page, brand_homepage, core_service_page, trust_credentials_page, footer_support_hub), secondary GBP category H2 locks on each GBP landing page, query + city pairs and the upward parent link target on each core service page. Signpost S2 makes the role and query decide which pages get a paid SERP scrape. Options from the merged map (M3): a sixth tree column; derive role from TYPE by a rule table; a YAML page plan beside the IA markdown with a check script that refuses drift between tree and plan.

### Q2. Does IA still own page sections, or only named locks?

Three places claim sections today: IA's validation checklist demands "every page has sections listed" (`arch-create-ia/kit/process-local.md`, Validation Checklist); wireframe extraction reads IA "Sections:" blocks (`arch-create-wireframe/subroutines/extraction/ia-deliverable.md`) that the PLB template does not contain (`arch-create-ia/kit/architecture-template-physical-location-business.md`); the wireframe gate has an `ia_gap` source tier (`arch-create-wireframe/scripts/verify-section-traceability.ts`). Signpost S1 makes client facts win, then IA/GBP locks, then SERP evidence, and lets a GBP H2 lock drop only when the SERP punishes the topic. Options from the merged map (I1): IA owns no sections, only named locks (GBP secondary categories, trust facts); IA keeps section lists.

### Carries

- Signposts S1-S7 and needs N1-N9: `issues/chart/ia-revamp/forks/signposts.md` (copy; original in serp-wireframing).
- Merged opening map: `issues/chart/serp-wireframing/slots/map-merged.md` (M3, I1; M1-M2 stay in serp-wireframing).
- Lock: URL Rule from `issues/chart/website-url-rule` (#620), rule home `arch-create-ia/kit/contracts.md` URL Rule. Operator 2026-11-14 verbatim: "From my previous prompt, ignore the URL structure. We already resolved the URL structure, how it will be, but all the other principles stay."
- Operator 2026-11-14 verbatim, every chart this session: "I forgot to add that all of the technical aspects must fit the framework and not invent new mechanisms." and "When I say technical aspects, I mean subroutines, scripts, how the skills are built,  etc. Do it all according to the framework patterns."
- Operator 2026-11-14 verbatim (signpost 6): "make Sure, that all the other downstream phases are able to extract from this new updated skill and subroutines according to framework rules"
- M3 moved here from serp-wireframing 2026-11-14 because IA produces the page plan and ia-revamp hands off first; serp-wireframing consumes it.

## Findings

Exchange 2026-11-14: blind notes slots/page-plan-{B,C,D}.md, merged slots/page-plan-merged.md, rebuttals slots/page-plan-rebuttal-{B,C,D}.md. Research tier: better-than-training (inspected framework source, 2026-11-14) plus one primary outside source (D: Google, support.google.com/business/answer/3038177, fetched 2026-11-14: "Choose the fewest number of categories..."; no rule that pages or headings must match categories, so locks are operator policy). What it changed: removed the sixth-column and derive-from-TYPE options; split the scrape marker from the tree keyword; corrected which wireframe tier dies.

Q1:
- Plan beside tree, model writes both, blocking check refuses drift (B,C; D second). Pattern: wireframe sidecar YAML read by `verify-section-traceability.ts` `readYaml`; exit-code contract and `parseIaRows` import of `arch-create-ia/scripts/check-keyword-duplicates.ts`; the existing "Keyword Duplicate Check (BLOCKING, every route)" step in `arch-create-ia/SKILL.md`; a second `produces` key as in `arch-create-analytics-config/SKILL.md` (D).
- Plan as the only authored file, script renders the tree (A,D). Rebuttal C: no existing script renders a block into a deliverable (D PF5 agrees), the plan would have to carry name, TYPE, pageType, keyword, order and hierarchy (`childFlags` in `map-unit-types.ts`), and the model-written Page Summary tables can still drift. D: removes drift and ASCII drawing; second choice 1b.
- Sixth column rejected (A,B,C,D); B: an encoding could carry lists, at the cost of a new cell contract, which the operator's no-new-mechanism rule bars. Derive-from-TYPE rejected as storage (A,B,C,D); C keeps role-vs-TYPE validation inside the check.
- Scrape marker: optional `serp` object with `query` and `location`, presence marks the paid scrape, `query` must equal one of the row's keyword phrases (D RB2); C: `target_query` presence, since e-commerce PRODUCT and CATEGORY pages have no city (location then is the market, not a city).
- Check wiring: inside the existing blocking IA step (C) vs a `verification-gates.json` gate whose runs are recorded for `skill-completion.ts` (D RB3; plan path must derive from `${output_path}` via `bindDeclaredKey`).
- Placeholder routes (`/locations/[slug]`) never keys (C P1). Plan restates none of TYPE, pageType, unit_type (C P2). Upward link stored as parent route plus lock key, never a `#fragment` (C,D). Finished IA without a plan: one import on the `targeted` route from `parseIaRows` (D PF6). `iaRoutes` in check-candidate-bindings.js and check-extracted-entries.js reads only the root `/` from a slash-free tree (D E4 run, RB4).

Q2:
- IA owns no sections, only named locks (A,B,C,D). The IA section claim is dead text: `arch-create-ia/kit/process-local.md` Validation Checklist demands sections; none of the five `kit/architecture-template-*.md` has a slot; no IA subroutine writes them (C,D).
- Deleted by this chart's scope: the checklist line and the "page detail tables" note (C,D). Deleted downstream (serp-wireframing): `arch-create-wireframe/subroutines/extraction/ia-deliverable.md` Sections extraction, `ia-sections.yaml`, the `ia_extraction` tier (C,D). `ia_gap` is research-owned (`sourceKeys` reads `_section-research.yaml`), but its definition "missing from IA deliverable" goes meaningless once IA lists no sections; W6 redefines or deletes it (B,C,D after rebuttal). Merged map I1 named the wrong tier.
- A lock's omission needs a record; `hasConsensusWaiver` accepts only `consensus`, so extending the Omission Waiver Contract is named work in serp-wireframing (C RB5). Trust facts are not locks here; trust-factors fork decides (B RB3, C P10).
- Single-location homepage has no wireframe today (`arch-create-wireframe/kit/contracts.md` Template-to-Wireframe Mapping) and its H1 is the business name (`write-content/kit/contracts.md` Hero H1 canonical sources): both readers change in serp-wireframing W8/W12 (C,D).

Carried to other forks or charts: city-less SERVICE pages (C Q-C) to locations; nav placement field (D Q1c) to support-hub; location string vs provider code (D Q1e), H1 owner (D Q1f), per-page scrape count at the IA checkpoint (D Q1b), lock inside a differently named section and the landing page's child list (C Q6) to serp-wireframing.

## Taken
