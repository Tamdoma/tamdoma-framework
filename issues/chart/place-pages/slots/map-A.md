# Opening map, place-pages, slot A (2026-11-19)

Inspected at framework HEAD a8cf0aa87 (source tree, `.claude/skills/`).

## Shared root

One stage knows a place page's identity (office, area, role, tree parent): the IA page plan, carried into `route-facts.yaml` by `plan-units.ts` (office and area copied only when the plan entry sets them, `arch-create-wireframe/scripts/plan-units.ts` pages map). Every defect in this chart is a later stage working without that identity:
- assembly copies one sidecar `source_name` to every page (`assemble-wireframes.ts` `pageSection`, `source: { kind: section.source_tier, ref: section.source_name }`) (#710);
- `PageBrief` has no office, area or role field (`_shared/libraries/wireframe/wireframe.ts` `PageBrief`), so a brief cannot name its town (#709) and an operator topic cannot target a role (#709 related case);
- write-content Step 5b gives "every other area-using unit" every place of the office (`write-content/subroutines/prep/extract-unit-specs.md` Step 5b point 2), and `allocate-area-facts.ts` fixes the count (`wanted = perPlace ? covered.length : 2`) and scores by place/type novelty only, never by the unit's service (#719);
- `carry-wireframe-briefs.ts` writes only the up link from `parent` (`lockLinks`), never down links (#711).

Systemic fix: the page brief carries the page's own identity fields from route facts (office, area, page_role), and every later consumer reads them; nothing re-derives office or area from prose or from the stem.

## Forks

F1 · Page identity on the page brief (#709, #710, #719 shared). Options: 1a `PageBrief` gains `office`, `area` (when route facts have them) and `page_role`, written by assembly from route facts; `sectionBriefs`/`read-wireframes.ts` expose them; Step 5b and the writer read them. 1b each consumer reads route-facts.yaml or the page plan itself. Pick 1a: one carrier, already the writer's input path (`carry-wireframe-briefs.ts` `page_brief`). Cost: brief schema change, recorded page briefs regenerate by running assembly (script stage). Seed #710 step 1 (`officeOf` in plan-units) supplies office on every local page, so 1a reuses it.

F2 · How a place page's local sections point at its own area (#709). Options: 2a assembly appends to every `local-area`-pattern section (and any section whose sidecar tier is `client_fact` with a `locations/` ref) the page's own area ref, e.g. `facts/local.md#<area>`; 2b the writer brief says "local sections use `inputs.area_facts` for `inputs.area`" once, keyed on the new field; 2c both. Pick 2b with 1a: the writer already receives `inputs.area_facts` per spec; one writer rule keyed on a field, no per-section text. 2a adds refs that `verify-section-traceability.ts` must then resolve (new acceptance). Cost of 2b: model-facing writer-brief change, so the write-batch recording that covers place pages re-records under a grant (pending N1 host allowance).

F3 · Sibling difference in section set or order (#709 "can differ"). Options: 3a pool-stems model may write per-route section order (`route_orders: {route: [section ids]}`) in the sidecar, recorded with reason, assembly applies it; 3b the writer may reorder sections within the stem set, recorded in the spec; 3c no order change: difference comes from own area, own facts and own brief only. Pick 3c for this chart, recorded as the door's reading of "can": the decision's must is own area and own facts; order variance by model is the model's choice and needs no new field to be possible later. Cost: siblings keep one order; a reviewer may still judge pages too alike (model reading, not a gate). Challenge: the operator said "Maybe also different orders" (2026-11-18) — 3a is the minimal mechanism if wanted.

F4 · Role-targeted operator topics (#709 related case). Options: 4a `required_topics` entries gain optional `page_roles: [geo_area, geo_service, ...]`, assembly filters by the page's role; 4b leave text conditions. Pick 4a only if #714's settled override shape allows a new optional key (forks in wireframe-brief-control); else record. Cost: override validator change.

F5 · Area-fact selection (#719). Options: 5a script partitions each place's facts among the pages covering that place (geo page + its service-in-town pages), all facts handed out, exclusive, round-robin; 5b the prep model assigns each place's fact ids to the place's pages by subject fit (pest, home), with a reason per page, and leaves trivia unused; the script checks one-right-answer properties only: every id exists, belongs to the page's own area, no id on two pages, held ids untouched; 5c the writer picks at write time from the full place pool. Pick 5b: which fact fits which pest is a model's choice (standing-design model-choice line; signposts 3a); exclusivity and place are mechanical. 5a keeps wrong-pest facts; 5c cannot keep siblings exclusive across parallel writers. Cost: prep instruction change (model-facing): re-record the prep stage if a spine records it.

F6 · What a service-in-town page covers (#719/#709). Step 5b point 2 gives it every office place. Pick: a page with `area` covers only its own area (same rule as geo pages), read from F1's field. One rule, no prose "location it serves".

F7 · #711 Done when vs "No new check". The Done when asks "a check confirms every non-nav page has an inbound link from its parent"; the decision names `nav-closure` (reachability from `/`, `.claude/docs/canonical-data-sources.md` nav-closure paragraph), which does not prove "from its parent". A's reading: the check is the leaf's own proof (carry-wireframe-briefs writes every tree child of an enabled route into `inputs.internal_links`, shown on a fixture), not a new product gate. Also: the Done when says "each parent page"; the decision makes the section opt-in per stem. A's reading: proven on a fixture with the section enabled for every parent stem.

F8 · #710 R1 (landing with several offices, `offices[0]` arbitrary). Check whether `multi-office-home` (handed off, local-page-plan) makes `/` the only multi-office landing; then R1 is `/`, whose local-area source then names its first office. Open: should `/` keep the sidecar ref unchanged (no office substitution) when `offices.length > 1`?

## Pitfalls

- P1 #713/#714 leaves also change `pageSection` in flight; #710's edit merges at rebase (file overlap is not blocked-by).
- P2 `page-plan-carries-identity` stamps `tree_parent`; #711 consumes it → blocked-by. `geo-service-pages` adds role `geo_service` with `office` and `area`; F6 relies on that role having `area` → blocked-by for the #719 leaf only if its proof needs a geo_service entry (synthetic fixture can carry `area` on any role, so likely not).
- P3 Writer table → `child-listing` role binding is unverified (#711 report). A charting probe: run `extract-template-family.ts` parse on a hand section with a two-row link table and confirm `items` (free, script).
- P4 Heading rule for child-links is model-facing text in `section-patterns.md`; a pattern purpose change alters pool-stems input → recorded wireframe stages may need re-record (check which spine stage reads `section-patterns.md`).
- P5 Exclusivity across rewrite: `heldIds` already protects untouched specs; keep it.

## Proposed leaves

1. `page-brief-office-source` (#710): seed O1 as written plus F1 fields. No blocked-by.
2. `place-page-own-area` (#709, #719): F2, F5, F6. blocked-by page-brief-office-source (consumes `area`/`office` on the brief).
3. `parent-links-children` (#711): blocked-by page-plan-carries-identity (consumes `tree_parent`).
F3/F4 recorded unless a peer finds a must.

## Questions for the Buffalo agent

- Did prep-4's own-area and pest-filtered facts (decisions 4, 6) come from the model picking ids, or by hand?
