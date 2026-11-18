# Tail forks: slot D

2026-11-15. No paid call, no browser call, no `.env` opened. `R` = `/home/ivan/Work/infra/tamdoma/framework/.claude`, `IA` = `R/skills/arch-create-ia`. Evidence tier T1 = framework source read today.

## Part 0

Agree, with one check. Reusing L3 for a hidden office whose `read_place` is another office's city leaves one owner per phrase and adds no rule.
The check: `read_place` must resolve in the saved `locations` output when the operator confirms it. A resident-known area such as "north westchester" may have no entry, and S10 then stops every read for that office. With the check, one field is enough and I withdraw my two-field defect.

## Trust factors

1. Pick: IA carries nothing for trust. No trust slots, no trust locks, no trust page role. Remove `trust_credentials_page` from the `page_role` enum. The About page stays an ordinary page. Cost: one enum value and no new step.
2. Rejected:
   - IA-level slots on core pages (intake Rule 3). IA owns no sections (map I1), and S13 gives placement to wireframing.
   - A required credentials page. It has no target query and is thin when facts are missing. S13 says gaps are never invented.
   - Trust locks on the landing page. Page-plan Taken: "Trust facts are not locks here."
3. Evidence (T1, 2026-11-15): signposts S7 and S13. IA has zero hits for trust page or slot terms. Record files that hold trust facts today, from `R/skills/_shared/business-data-discovery.md`: `customers/testimonials.md`, `team/overview.md`, `business/info.md`. No file is named for licenses, insurance, guarantees, awards or associations. `admin-add-business-records` writes any path in the `## Facts` format, create-only.
4. Pitfalls:
   - A dead enum value stays behind. Remove it in `IA/kit/contracts.md` in the same change.
   - Wireframing has no known file for licenses and guarantees. Name one record path in the wireframing chart.
   - The chart destination still promises trust slots. Update that text.
5. Not asked: who prompts the operator for the missing trust facts, and in which phase. It is not IA.

## Support hub

1. Pick: at launch IA writes no hub page, no footer link and no `footer_support_hub` role. The local route creates none today, so nothing is removed there except the enum value. The first article arrives through the existing `targeted` route: IA `targeted/apply-change` adds the hub row, the article row and the footer link in one change, then write-content's targeted change takes them as `add_unit_ids`. Cost: none now.
2. National: `mapping/content-hub` stays. It plans pillars and spokes that are written at launch, so the hub has articles. One rule to add: the hub row exists only when that mapping returns at least one article row.
3. Rejected:
   - Indexable empty hub. Thin page (map I5).
   - Noindex hub with a footer link. It links visitors to an empty page and is still a page to build.
   - A reserved-route field in the plan. No reader uses it, against S15. The nav placement field carried from page-plan is dropped for the same reason.
4. Evidence (T1): S14. Zero hits for support hub, blog or resources in the local kit, templates and subroutines. `content-hub.md` is national only. `R/skills/write-content/subroutines/targeted/apply-change.md`: a unit change "ends with a prep handoff carrying `retire_unit_ids`, `add_unit_ids` and `rewrite_unit_ids`".
5. Pitfall: no dedicated add-article route exists. Adding one page after launch runs IA targeted, write-content targeted and the later phases, and that chain is unproven. Put one added page in the end-to-end test (S12).
6. Not asked: who starts that chain after launch, and whether it runs as a mini-blueprint.

## IA speed

### Output fields

| Field or section | Reader | Mark |
|---|---|---|
| Tree: name, URL, TYPE, keyword | `R/skills/write-content/scripts/map-unit-types.ts` `parseIaRows`, `IA/scripts/check-keyword-duplicates.ts` | keep |
| Tree: pageType | `design-create-compositions` page-planner, write-content `extract-unit-specs` | keep |
| Tree: emoji, `## Legend` | none. `parseIaRows` strips it | drop |
| Business Context: type and name | `arch-create-wireframe` `extraction/ia-deliverable`, `test-audit-technical-seo` schema step | keep |
| Business Context: phone, headquarters | none. Records hold them | drop |
| Page Summary: type and count | wireframe extraction | keep |
| Page Summary: pages list | none. Repeats the tree | drop |
| Per-page sections, Page Details, Template Type Registry | wireframe extraction, `extract-unit-specs`, `design-create-components` | drop from IA. Map I1 gives sections to wireframing, so these readers move to the wireframe output (S6, S16) |
| Handoff Notes: Decisions, Open | operator checkpoint (`IA/kit/contracts.md`) | keep |
| Handoff Notes: Completed, Writer Note | none | drop |
| Content Hub Map | `test-audit-technical-seo` content-cluster step | keep |
| Catalog Taxonomy, Content-Commerce Map | none found | drop |
| Navigation file | wireframe, compositions, components, mockup, `dev-build-astro` fallback, orchestrator input check | keep, and declare it in `produces` |
| Subroutine outputs never written: `confidence`, `clarification_needed`, persona mapping, pain points, breadcrumb map, feature-flag map, funnel map, competitor gap analysis | none | drop |

"None" comes from greps. Some readers read the whole file as prose, so each drop needs one last grep for its heading.

### Smallest route lists

- `default`: `detection/competitors`, `mapping/local-pages`, `output/site-tree-diagram`.
- `national-brand`: `detection/competitors`, `mapping/solution-hierarchy`, `mapping/industry-verticals`, `mapping/content-hub`, `output/site-tree-diagram`.
- `ecommerce`: `detection/competitors`, `mapping/product-catalog`, `mapping/commerce-pages`, `mapping/buying-guides`, `output/site-tree-diagram`.
- `targeted`: `targeted/apply-change`.

### Reasons

1. `detection/business-type`, `business-scope`, `business-model` and `ecommerce-model` go. The blueprint names the route, so the scope is known. Type and model come from records. A missing fact halts through the existing Missing Business Records lane. That also ends the asks inside a forked skill.
2. The scope-check conflict disappears with the scope step. Delete SKILL.md's detect-scope text and the quickref decision tree, which checks in a different order.
3. `mapping/plb-locations` and `mapping/sab-service-areas` become one `mapping/local-pages`, because Locations made one local process.
4. `structure/url-design` goes. It restates the URL Rule and Slug Format in `IA/kit/contracts.md`, and the script does the duplicate check.
5. One home per step: steps live in subroutines. The three kit process files lose the restated steps and keep only their checklists. The tree format lives in contracts only.
6. `targeted/apply-change` loads all seven libraries. Load by scope.

### Rejected

Split routes per business type. Locations removed the split, and more routes leave more dead conditions.

### Pitfalls

- Readers still branch on PLB or SAB. Keep one type line in Business Context, derived from records.
- Tests pin route lists and the paid `keyword-intent` recording. Make every IA `SKILL.md` edit in one leaf to pay once.
- `R/skills/test-audit-deliverable/libraries/rules/architecture.md` expects a "Site Tree Diagram" heading and four columns. It is already stale and must change with the format.

### Not asked

The output file name disagrees in four places (`[project].md`, `architecture.md`, `[project]-navigation.md`, `ia_path/navigation.md`). Fix it in the same leaf.
