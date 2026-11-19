# Final-shape check, chart local-page-plan, slot B

Checked 2026-11-19. Paths under `.claude/skills/` unless stated. Fixture = `.claude/hooks/tests/fixtures/ia-spine/`. Eight defects. Shapes not named have none.

## main-keyword.md

- D1 Point 2 makes the operator's own keyword unreachable.
  - Evidence: the pin is refused unless its term is a provider term. "bee removal" is in fixture `phrases/buffalo/run/groups.yaml` `assignments.bees` and not in `provider.bees` (it fails T1 in `arch-research-keywords/subroutines/mapping/group-terms.md` step 3: a job name counts only with "service" or "near me"). Point 1 on that fixture gives "bee exterminator". The operator's main keyword is "bee removal" (INTAKE #696 "Operator's rule").
  - Consequence: neither the rule nor the pin can produce it, so the operator edits 3 or more cells by hand at every IA run, the workaround #696 reports.
  - Fix: accept a pin that is any term of the service's group, still without "near me" or an office city.

- D2 Point 1 has no result when the candidate list is empty.
  - Evidence: `group-terms.md` step 3 allows a service with no provider term ("A service may have none"), `provider: {}`, and no `provider` key on national and e-commerce routes. A service whose provider terms all hold "near me" is also empty after the filter. The current `hubHead` in `arch-research-keywords/scripts/keyword-research.ts` has a fallback (record phrase); point 1 names none, and says "every service at any office count".
  - Consequence: `build-phrases.ts` throws or writes no term, and every cell of that service has nothing to print.
  - Fix: state the fallback (the record phrase) and the routes the key exists on.

- D3 Point 4 cannot print the geo service cell.
  - Evidence: it prints "one cell per place-family page key". A `geo_service` entry has no page key (geo-service-pages.md point 1 lists no `pages`), and the model picks those rows from a business record after `plan-pages.ts` has run (`arch-create-ia/SKILL.md` "1. Selection").
  - Consequence: the model composes those cells itself (52 on Buffalo), the step the shape removes.
  - Fix: print the cell for every service of an office against each of its `geo_pages` rows, or print it from the plan after the rows exist.

- D4 Point 4 with market-region.md point 4: when no region covers every office, `market_regions` holds every candidate, and `/<service>` takes the first. That region covers only some offices by the record's own `offices` list.
  - Consequence: a hub for all offices silently targets a partial region. Fix: name the rule for that case (for example main keyword alone).

## geo-service-pages.md

- D5 Point 2 checks `services` against the lender, which fails on a merged lender.
  - Evidence: a merged pair shares one route holding two services (`arch-create-ia/subroutines/mapping/local-pages.md` "Service Pages and Merges"). Point 1 gives a `geo_service` entry one service.
  - Consequence: every town page of a merged service gets `SERVICES_MISMATCH`. Fix: `reads` equal the lender's, the one service must be among the lender's services.

- D6 The stem of a `geo_service` page is not stated, and the default is wrong.
  - Evidence: `_shared/libraries/wireframe/wireframe.ts` `resolveStem` special-cases `geo_area` only, then falls to `ALL_BASE_STEMS`, which maps SERVICE-AREA-COMBO to `service-area-combo`. Units come only from a page's own read (`arch-create-wireframe/scripts/plan-units.ts` `ownRead`), so that stem has no unit and no card. Point 2 names `plan-units.ts` and the `geo_area` branch there, not `resolveStem`.
  - Consequence: 52 Buffalo pages land in a stem with no evidence of its own. What finalize does with such a stem is unverified. Fix: `resolveStem` takes the stem of the `borrows` route for every borrowing role.

## market-region.md

- D7 Point 3 ("fresh runs still request it") breaks a $0 test that point 6 does not cover.
  - Evidence: un-refusing "Buffalo Niagara" adds the phrase "pest control buffalo niagara" to the volume tasks (`keyword-research.ts` `cutIdeas`, the `plan.regions` line). The fixture has no saved answer for it. `.claude/hooks/tests/ia-spine.test.ts` `targetedRun` runs the real search-volume command on every non-empty task file under a fetch stub and the kig-c7 test claims $0. Not run by me.
  - Consequence: that test goes red, or the leaf needs a paid pull, which N2 forbids.
  - Fix: add the saved Buffalo answer (`Buffalo: workspaces/website/deliverables/architecture/keywords/page-terms/answers/search-volume-129fb5bfdf2d62cf.json` holds the term at New York state, null; N6 allows saved volumes) to the fixture answers and say so in point 6.

## seed-decision-703.md, second Finding

- D8 "`hasEcommerce`, which check-page-plan derives from the business records" gives the IA and the writer two sources.
  - Evidence: the writer's flag is the handoff input `has_ecommerce` (`write-content/SKILL.md` inputs, passed as `--has-ecommerce` per `write-content/subroutines/prep/extract-unit-specs.md` Step 4). The Finding names no record key.
  - Consequence: on a local site with the e-commerce add-on the two can disagree, so a PRODUCT row passes the IA and fails the writer, or the reverse. The lock's stated aim is that "the IA and the writer cannot disagree". Fix: name the one record key and have the writer's flag read the same key, or pass the same handoff flag to the check.
