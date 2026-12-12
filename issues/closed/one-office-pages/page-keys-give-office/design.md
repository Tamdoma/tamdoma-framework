# Design: page-keys-give-office

## Binding decisions, verbatim

From issues/chart/one-office-local/forks/one-office-path.md `## Taken`, answer 2a. Answers 1a and 3a belong to the leaf keyword-order-and-names and are excluded here.

A's pick under Full autopilot, 2026-12-10, not operator words.

- 2a: both readers derive the office and the full page from page keys the plan already holds. Reason: signpost 1a read against the evidence, since the maker already wrote the fact. Rejected: 2b IA writes `office` (a second copy, existing plans rerun), an only-one-office fallback, a layout test. The `parent` walk stays, after the page key (C). The full-page fallback counts only when exactly one city_service entry lists the service (B).

Trap avoided: linking a page to the wrong town when a several-city plan has lost its main service page, by the exactly-one rule (criterion 3).

From issues/chart/one-office-local/forks/signposts.md `## Taken`, session direction:

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.

The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Standing design: /home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md. Here: criteria 1 and 2 are recorded runs, red on the base. Criteria 3 and 4 use the kept ia-spine tests. No new kept test unless the keep rule gives a reason. No model, paid or outside call.

## Leaf architecture

- Owned: one exported office lookup in `.claude/skills/arch-create-ia/scripts/ia-plan.ts`; `officeOf` in `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` and the `officeByRoute` map in `.claude/skills/test-audit-live-site/scripts/plan-audit.ts`, both replaced by it (C found the second); the lookup copied in that skill's `test/evidence-run.ts`, whose expected result stays independent; `siblingParent` and the header comment in `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts`; the office rule in `.claude/skills/arch-create-wireframe/kit/contracts.md`; the `sibling_place` sentence in `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`.
- Office order: the page's own `office`; the first office of the `gbp_landing_page` entry holding `city/<city>`, for a page with a `city/<city>/<service>` key; the page's own `offices`; the `parent` walk. No page-plan field is added and IA writes nothing new.
- `siblingParent` for a geo_service or city_service page: the full page is the entry whose `pages` hold `service/<services[0]>`, else the one city_service entry listing that service, when exactly one does. A page that is its own full page gets no mark. No full page stops `SIBLING_PARENT_MISSING` as today. The `town` flag goes. The geo_area branch does not change.
- Why a one-city plan has no `service/` key: `buildPhrases` in `keyword-research.ts` writes them only with more than one office city, and `check-page-plan.ts` refuses a key that is not in `phrases.yaml`. Why each key sits on one route: `pageProblems` in `ia-plan.ts` refuses `PAGE_UNCOVERED` and `PAGE_TWICE`.
- Consumers of the changed state: `officeRef` and the page brief in `assemble-wireframes.ts` and `verify-section-traceability.ts` read the route-facts office; `carrySpec` turns it into `inputs.office_type` and stops `OFFICE_UNKNOWN` when no landing names it, which cannot happen for an office read from a landing. `hasRouteFacts` in `wireframe-scripts.ts` turns true for a page that gains an office, so that page gets a page brief; a city service page has `services`, so it had one already. In the audit, `records.ts` writes `office_service_ids` only for a route with an office.
- Inputs for the runs: `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/inputs/scope.yaml` holds one landing and 12 city service rows; removing their `parent` must leave route facts unchanged. The several-city plan is `ia-spine/ia/buffalo/run/page-plan.yaml`, 36 city service rows; `plan-units.ts` refuses its 22 Niagara Falls and Sanborn reads, which `evidence/buffalo/reads.yaml` does not hold, so a scratch copy drops `reads` on those rows (B).
- The kept `[wfu-c4]` cases in `ia-spine.test.ts` should stay green: their plan with no main page leaves two city_service entries listing `ants` (C, read, not run).
- Not here: keyword research, `page-plan.yaml` fields, `check-page-plan.ts`, `local-pages.md`.
