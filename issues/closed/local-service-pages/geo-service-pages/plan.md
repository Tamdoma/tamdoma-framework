---
slug: geo-service-pages
phase: plan.synthesis
slot: A
base: 682e96b9eb1065277f01bd0f5a49a66662b37e51
mode: serial-solo
test_commit: 72ea48ab5
---

# Plan: geo-service-pages

## Read first

- `docs/reference-index.md` (IA spine line), `.claude/skills/AREA.md`
- `.claude/hooks/tests/fixtures/ia-spine/README.md` (stage 4 stamp note, stage 5 cut-scope, stage 6 replay, the new `plan-units-before/` note)
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (ROLE_TYPES, PLAN_ENTRY_SHAPE, `readStampedPlan`, `routeProblems`, `entryProblems`, `geoProblems`, `homeReads`, `officeCity`)
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts`, `ia-tree.ts`, `check-page-plan.ts`
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts`, `.claude/skills/_shared/libraries/wireframe/wireframe.ts` `resolveStem`
- `.claude/skills/arch-create-ia/kit/contracts.md` (Template Type Registry, Page Plan), `subroutines/mapping/local-pages.md`, `SKILL.md` Page Identity Stamp
- `.claude/skills/arch-create-wireframe/kit/contracts.md` (Stems, Geo Pages), `subroutines/prep/plan-units.md`
- Tests: `.claude/hooks/tests/ia-spine.test.ts` (`withRow`, `handInputs`, `writeLocalFacts`, `replaySet`, `planUnits`), `.claude/hooks/tests/page-identity.test.ts`
- `learnings/LESSONS.md`: no lesson names this surface. Gap: none found for the stamp or plan-units.

## Notes for review

- N1 (design vs live). Design point 6 says the existing route check refuses a colliding route. Live: a plan with `/locations` twice passes `check-page-plan.ts` at base (exit 0, observed on a copy of the Buffalo run). So D6 adds the refusal to `routeProblems`, the existing route check. This keeps the design's place for the refusal and closes the gap it assumed was closed.
- N2 (criterion 3 reading). "The five plan copies pass check-page-plan": four of the copies are cuts, and `check-page-plan.ts` on a cut refuses `ROUTE_UNPLANNED` by design (observed on `evidence/national/scope.yaml` at base). The observed result is that each copy is the cut of a stamped plan that passes the check, with every geo_area entry carrying the stamped `borrows` (pci-c1 copies test plus gsp-c3).
- N3. `carry-wireframe-briefs`' `sibling_place` mark does not exist at base (`grep -rln sibling_place .claude` is empty). The writer chart's town leaf adds the geo_service case when it lands second. This leaf adds nothing there.
- N4. The geo service keyword cell (main keyword + area) is one-main-keyword's contracts sentence. This leaf writes no keyword rule.
- N5. Credentials: the design names no variable. `akrogon status geo-service-pages` prints no `Missing:` line. No paid or live call is planned.

## Decisions

- D1. `ROLE_TYPES.geo_service = ['SERVICE-AREA-COMBO']` in `ia-plan.ts`. `classify` already maps SERVICE-AREA-COMBO to `service-page` on LOCAL, so `UNMAPPED_IA_PAGE` stays quiet.
- D2. `PLAN_ENTRY_SHAPE` gains `borrows: optional(text)`. `BORROWING_ROLES = ['geo_area', 'geo_service']` is exported from `ia-plan.ts`. `borrows` is a stamped key: the stamp writes or replaces it, the model never writes it.
- D3. One borrow function in `ia-plan.ts`, used by the stamp and the check:
  - `lenderKey(entry, offices)`: the office is `offices.find(o => o.office === entry.office)`, its city `officeCity(office)`. geo_area gives `city/<city>`. geo_service with exactly one service gives `city/<city>/<service>`. Anything else gives `undefined`.
  - `borrowsOf(entry, plan, offices)`: the route of the one plan entry whose `pages` holds `lenderKey`, else `undefined`.
  - The office landing key is always `city/<city>` because local phrases always carry `city/<city>` (`keyword-research.ts` pages). A landing at `/` holding `[home, city/<c>]` is found the same way.
- D4. Stamp (`stamp-page-plan.ts`): required flag `--phrases <phrases.yaml>`. `stampPlan(iaText, plan, offices: readonly OfficePhrases[])`. It validates the plan with the check's `PAGE_PLAN_SHAPE` (exported as a parser) to read typed entries, then writes keys in the order route, identity keys, `borrows` (borrowing roles only), every other key as written. A `borrows` the model wrote is replaced, and dropped on a non-borrowing role. A borrowing entry with no lender exits 1 with `stamp-page-plan: BORROW_UNKNOWN: <route>: <why>` (office not in phrases, not one service, or no route holds the key). Callers with no borrowing roles (`harness/stamped-plan.ts`, `run-batch-lane-trace.ts`) pass `[]`.
- D5. Check (`entryProblems`), for a borrowing entry, with `lender = borrowsOf(...)` recomputed:
  - `BORROWS_MISMATCH <route>: borrows is <x|absent>, must be <lender>; rerun arch-create-ia/scripts/stamp-page-plan.ts`. A lender that does not resolve prints the reason. A non-borrowing entry carrying `borrows` gets the same code.
  - Reads: expected = the ok reads holding any page of the recomputed lender. This replaces `homeReads` for geo_area. `homeReads` stays for `GEO_READ_MISSING`.
  - Services: geo_area stays as today (from its own pages, so `[]`). geo_service must hold exactly one service, and that service must be in the recomputed lender's services (`servicesOfPage` over its pages), else `SERVICES_MISMATCH`. A merged lender holds two services and passes.
- D6. Collision: `routeProblems` adds `ROUTE_TWICE <route> is on <n> page-plan entries` for a routeKey on more than one plan entry, and `ROUTE_TWICE <route> has <n> ia.md tree rows` for tree rows of one route with different TYPEs (the parser already drops same-route same-TYPE rows). Recorded trees hold no duplicate route (observed), so recorded plans stay green.
- D7. `geoProblems` adds `GEO_SERVICE_AREA <route>: office <o> area <a> match no geo_area entry` when no plan geo_area entry has the same office and area. A geo_service needs no URL rule and no volume (design point 4, N2 of the chart).
- D8. `readStampedPlan` refuses a borrowing entry with no `borrows` (`PAGE_PLAN_UNSTAMPED ... has no borrows; run arch-create-ia/scripts/stamp-page-plan.ts`). `StampedEntry` gains `borrows?: string`.
- D9. `plan-units.ts` `evidenceOf`: an entry with `borrows` takes `evidenceOf(entryOf(borrows))`. A read becomes `{kind: read, read, borrowed_from: borrows}`, and a facts-only lender is copied as is. The geo_area `parent` branch is deleted. `ownRead` already skips borrowed reads, so a borrowing page is never a unit and gets no `READ_NOTE`.
- D10. `resolveStem(entry: {route; type; borrows?}, stemOfRoute)`: `/` gives home, then a present `borrows` gives `stemOfRoute(borrows)`, then CUSTOM, then `ALL_BASE_STEMS`. The geo_area `parent` case and `page_role` input are deleted. A lender is never a borrowing role (D3 keys are landing and city-service keys), so `stemOf` cannot recurse past one hop.
- D11. Fixtures: rerun the stamp with `--phrases` on `ia/{buffalo,national,ecommerce}/run/page-plan.yaml`, rerun `scripts/cut-scope.ts --case <c>` for the three cases, then re-cut `wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml` with the README hand edits (the pci-c1 copies test states the edits). National and e-commerce plans change by nothing. The Buffalo plans gain `borrows` on the 25 geo_area entries only.
- D12. Model rule (`local-pages.md`): a geo_service row exists only when a business record asks for it, one row per asked service and geo area, under its geo_area row, TYPE and pageType SERVICE-AREA-COMBO, `page_role: geo_service`, `office`, `area`, `services: [<service>]`, `parent.route` the office landing, `reads` the office city-service route's reads. Each row is named under Handoff Notes with its record path. No volume is pulled. `contracts.md` gets the role row, the Local Template Type Registry row, the Page Plan key rows (`borrows` stamped, `office`/`area` on geo_area and geo_service) and the borrow rule.

## Interfaces

- `bun stamp-page-plan.ts --ia <ia.md> --plan <page-plan.yaml> --phrases <phrases.yaml>`. Exit 1 codes: `IA_TREE_INVALID`, `PAGE_PLAN_INVALID`, `STAMP_ROUTE_UNKNOWN`, `BORROW_UNKNOWN`.
- `check-page-plan.ts` new codes: `BORROWS_MISMATCH`, `GEO_SERVICE_AREA`, `ROUTE_TWICE`. Each problem line is `<CODE> <route>...`, with the route as the second token, which the tests read.
- `page-plan.yaml` entry `borrows: <route>` on geo_area and geo_service only.

## Units and waves

Serial-solo: every wave holds one unit, so A implements with no workers.

- Wave 1, U1 IA side. Owns `arch-create-ia/scripts/{ia-plan.ts,stamp-page-plan.ts,check-page-plan.ts}`, `arch-create-ia/{SKILL.md,kit/contracts.md,subroutines/mapping/local-pages.md}`, `.claude/hooks/tests/harness/stamped-plan.ts`, `.claude/workflow/scripts/run-batch-lane-trace.ts`, `.claude/hooks/tests/keyword-intent.test.ts` (stamp call gains `--phrases` with `fixtures/ia-spine/phrases/ecommerce/run/phrases.yaml`, which its README names as the recording's phrases), and the five plan copies plus three recorded plans (D11). Shared test resource: the ia-spine fixtures. Prerequisite: none.
- Wave 2, U2 wireframe side. Owns `arch-create-wireframe/scripts/plan-units.ts`, `_shared/libraries/wireframe/wireframe.ts` (`resolveStem`), `arch-create-wireframe/kit/contracts.md` (Stems, Geo Pages), `arch-create-wireframe/subroutines/prep/plan-units.md`. Prerequisite: U1 (`StampedEntry.borrows` and the re-stamped copies). It shares the same fixtures.

Checklist:
- [ ] D1–D8 in `ia-plan.ts` / stamp / check, with the header code lists in `check-page-plan.ts` and `stamp-page-plan.ts`
- [ ] D11 fixtures regenerated by script, with `Test-Change` trailers naming D11 and criterion 3
- [ ] D9, D10
- [ ] Docs, one line each:
  - `arch-create-ia/SKILL.md`: the Page Identity Stamp command gains `--phrases <phrases_path>`, the copied keys add `borrows`, and the exit list adds `BORROW_UNKNOWN`. The Page Plan Check code list, if it lists codes, gains the three new ones.
  - `arch-create-ia/kit/contracts.md`: the role row, the Local registry row, Page Plan keys, and the borrow rule.
  - `arch-create-ia/subroutines/mapping/local-pages.md`: the Geo Service Pages section (D12), a Template Types row and a Validation line.
  - `arch-create-wireframe/kit/contracts.md`: Stems says "a page with `borrows` uses the stem of its `borrows` route", and Geo Pages says the read comes from `borrows`, covering geo_service.
  - `arch-create-wireframe/subroutines/prep/plan-units.md`: "a page with `borrows` borrows that route's read and is never a unit".
  - `plan-units.ts` header comment: the same sentence.
  - `fixtures/ia-spine/README.md` stage 4: the stamp rerun takes `--phrases phrases/<case>/run/phrases.yaml`. The `plan-units-before/` paragraph is already written in the test commit.
  - No other agent or human doc is affected. `verify-section-traceability.ts` is unchanged (design correction).

## Criteria, observations and proofs

Kept outputs below are `akrogon run-check` logs under `implementation/`.

### Criterion 1: check-page-plan on hand plans

- Boundary: the `check-page-plan.ts` CLI on a copy of the recorded Buffalo run (`withRow`) and on a hand two-office merge set (`handInputs`), each stamped by the real stamp CLI.
- Before: a geo_service entry is `PAGE_PLAN_INVALID`. Once the role is added, it would hit SERVICES/READS_MISMATCH (#703). After: the pass cases exit 0 and each fail case prints exactly its code for the geo_service route.
- Product failure caught: a service-in-town page planned with another office's read, an orphan town, a stale stamp, or a route shadowing another page.
- Test: `ia-spine.test.ts` describe `[gsp-c1]`, six tests (pass, merged-lender pass, other-office read, no geo_area, differing borrows, collisions).
- Command: `akrogon run-check --name gsp-c1 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t "gsp-c1"`. Size: seconds. Rerun when `ia-plan.ts`, the stamp, the check, or the Buffalo recorded run changes.
- Red at planning: `check gsp-c1-red: 1 implementation/check-gsp-c1-red-1795060760681-2052119.log`, 0 pass / 6 fail. Every case stops at `stamp-page-plan: usage: Unknown option '--phrases'`. Base has no borrow, so base is the violation of every condition below.
- Merged-lender hand plan validity: the same plan without the geo_service row and with the old stamp call passed at base (1 pass, a temporary edit discarded before the commit). So the hand set is a valid plan and only the geo_service part is new.
- Conditions:
  - borrows must equal the recomputed lender (refused otherwise). Decision D5. Case: "differing borrows" (borrows edited to `/bed-bugs/sanborn-ny` after the stamp, giving `BORROWS_MISMATCH` and the stamp name).
  - reads must equal the lender's. D5. Case: "other-office read".
  - The one service must be among the lender's, merged lender included. D5. Case: "merged lender" pass (`bees` on `/ants-bees/alpha-ny`). Traced: containment follows from the recomputed lender whenever the lender resolves, so the reachable violation is a services count other than one, which the check refuses.
  - office and area must match a planned geo_area. D7. Case: "no geo_area" (`Nowhere`).
  - A colliding route is refused. D6. Cases: a different-TYPE collision on the Alden geo_area route, and a same-TYPE collision of two geo_service entries. Only `ROUTE_TWICE` refuses the second.
  - Stays fresh between the stamp and the check. Traced: the check recomputes `borrowsOf` from the current plan and phrases in the same invocation, so any plan edit after the stamp is the "differing borrows" case.
- Deliberate break at implementation, recorded in `implementation/report.md` beside the criterion: make `lenderKey` return `city/<city>` for geo_service (borrow the landing), rerun gsp-c1, and expect the pass cases red with `READS_MISMATCH`/`SERVICES_MISMATCH`. Then revert.

### Criterion 2: plan-units and resolveStem

- Boundary: the `plan-units.ts` CLI on the recorded Buffalo replay set (`replaySet`) with hand-stamped geo_service entries added to the scope, and on the four recorded replay scopes.
- Before: plan-units refuses `borrows` (`PAGE_PLAN_INVALID ... routes[42].borrows: unknown key`), and geo_area borrows through `parent`. After: geo_service `/locations/buffalo-ny/alden/bed-bugs` has `evidence {kind: read, read: <lender read>, borrowed_from: /bed-bugs/buffalo-ny}`, `stem` = the lender stem (`service-location`), and is in no unit and no READ_NOTE line. `/locations/buffalo-ny/alden/flies` copies the facts-only evidence of `/flies/buffalo-ny`. A geo_area without `borrows` is refused naming the stamp. All four recorded scopes give byte-equal output.
- Product failure caught: a town page that opens its own read unit, lands in a `service-area-combo` stem with no lender, or a migration that changes recorded stage-6 inputs.
- Tests: `ia-spine.test.ts` describe `[gsp-c2]`: the geo_service borrow case, the unstamped geo_area refusal, and four byte-equal cases (`buffalo`, `buffalo-first`, `national`, `ecommerce`). Byte-equal compares `route-facts.yaml` and `units/` with the recordings (observed byte-equal at base) and compares stdout, `manifest.yaml` and `_batch-assignments.yaml` with `fixtures/ia-spine/plan-units-before/<label>/` (captured at base 682e96b9e, run root written as `<root>`).
- Command: `akrogon run-check --name gsp-c2 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t "gsp-c2"`. Size: seconds. Rerun when plan-units, `resolveStem`, `readStampedPlan`, or the replay scopes change.
- Red at planning: `check gsp-c2-red: 1 implementation/check-gsp-c2-red-1795060770370-2053700.log`, with the borrow case red (`PAGE_PLAN_INVALID ... borrows: unknown key`) and the unstamped case red (exit 0, expected 1). The byte-equal cases are green at base by construction, so they were shown red by temporary edits discarded before the commit:
  - `borrowed_from: entry.route`: `check gsp-c2-bytes-break: 1 implementation/check-gsp-c2-bytes-break-1795060779689-2055934.log`. Buffalo and buffalo-first are red on `route-facts.yaml`. National and e-commerce stay green because they hold no borrowing page.
  - A changed ROUTE_FACTS stdout line: `check gsp-c2-stdout-break: 1 implementation/check-gsp-c2-stdout-break-1795060787598-2056644.log`, with all four red on stdout.
- Conditions:
  - A borrowing page is never a unit. D9. Case: the unit-routes and READ_NOTE assertions. Traced: `ownRead` returns null for `borrowed_from`, and the stamp's lender is never itself borrowing.
  - A read-less lender makes the page facts-only. D9. Case: `flies`.
  - The stem comes from the lender. D10. Case: `stem` equal to the lender's for both geo_service pages.
  - An old plan fails loud. D8. Case: the unstamped geo_area.
  - Output is unchanged on recorded cases. D9/D10 for geo_area (`borrows` = the same landing route as `parent`). Cases: the four byte-equal tests.

### Criterion 3: stamp writes borrows, the regenerated plans pass, the suite passes

- Boundary: the stamp CLI on the three recorded `ia.md` + phrases, the committed plans and copies, `check-page-plan.ts` on the recorded runs, and the whole ia-spine suite.
- Before: no plan carries `borrows`. After: the 25 Buffalo geo_area entries carry `borrows: /locations/buffalo-ny`, by the test's own reading (the route holding `city/<first read_place segment>`), no other entry carries one, and the copies carry the same value.
- Tests: `page-identity.test.ts` `[pci-c1]` (the committed plan equals the stamp output from an unstamped copy, now with `--phrases` and `borrows` stripped first; a model-written `borrows: /` on Alden is replaced) and `[gsp-c3]` (two tests). `[pci-c2]` covers the recorded plans passing the check. N2 gives the reading for the copies.
- Commands:
  - `akrogon run-check --name gsp-c3 -- bun test ./.claude/hooks/tests/page-identity.test.ts`, size seconds.
  - `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`, the full suite the brief names, size minutes.
  - Rerun when the stamp, the check, or any regenerated fixture changes.
- Red at planning:
  - `check gsp-c3-red: 1 implementation/check-gsp-c3-red-1795060792301-2056962.log`. The pci-c1 stamp cases are red on `Unknown option '--phrases'`, and gsp-c3 buffalo is red (`Expected "/locations/buffalo-ny", Received undefined`).
  - The copies case was green at base (undefined equal to undefined). It was tightened to require a string, and is now red: `check gsp-c3-red-2: 1 implementation/check-gsp-c3-red-2-1795060801746-2061265.log`.
- Condition: stays fresh. Stamp output replaces a model-written `borrows`. Case: the pci-c1 overwrite test.
- Existing tests that use the stamp CLI or `stampPlan` now pass `--phrases` or `[]`. These are interface updates. The ia-spine and page-identity ones are in the test commit, and keyword-intent, harness and trace are in U1.

### Criterion 4: model rule and registry rows (model choice)

- Model-choice reading: whether a run writes a geo_service row is the model's choice from records. No test, case or expected value holds that choice.
- Record paths the reviewing seat reads: `arch-create-ia/subroutines/mapping/local-pages.md` (rule and Handoff Notes line), `arch-create-ia/kit/contracts.md` (role row, Template Type Registry SERVICE-AREA-COMBO row, Page Plan keys).
- Function checks: the ROLE_TYPES row is proven by the gsp-c1 pass case (`ROLE_TYPE_MISMATCH` absent). The check refuses a geo_service row with no matching geo_area (gsp-c1).
- Unproven: no recorded run plans a geo_service row, because no fixture record asks for one, and no paid run is planned (design interpretation). Re-record trigger stays the stage 4 list in the README.

## Verification at implement end

1. `gsp-c1`, `gsp-c2`, `gsp-c3`, `ia-spine` commands above green, plus `akrogon run-check --name keyword-intent -- bun test ./.claude/hooks/tests/keyword-intent.test.ts` and `bun test ./.claude/hooks/tests/{url-rule,map-unit-types,keyword-duplicates}.test.ts` (callers of the harness).
2. The configured `cheap` check (typecheck, lint, scans).
3. The criterion 1 deliberate break recorded in `implementation/report.md`.

## Limits

- The geo_service URL form is not ruled (design gives none). Only collisions are refused.
- A geo_service lender read by another office's place cannot occur through the stamp (D3 keys on the entry's own office). The other-office case proves the check against a hand-written `reads`.

## Implementation notes (2026-11-19)

- I1 refines D4. The stamp does not run the check's strict `PAGE_PLAN_SHAPE`. It reads each entry openly and parses only `route`, `page_role`, `office`, `services` and `pages`, which `borrowOf` needs. An unknown key stays the check's `PAGE_PLAN_INVALID` refusal, as before this leaf.
- I2 refines D10. `resolveStem` checks `borrows` before CUSTOM. A borrowing role is never CUSTOM (SERVICE-AREA, SERVICE-AREA-COMBO), so no recorded stem changes. The four byte-equal cases hold.
- I3 refines D12 and the docs checklist. The Template Types row for SERVICE-AREA-COMBO in `local-pages.md` was dropped. `map-unit-types.test.ts` replays that table as the three location types, and `url-rule.test.ts` refuses a 4-segment example route outside `contracts.md`. The brief's registry row lives in `kit/contracts.md`.
- I4 refines the C3 test commit. Three more stamp calls in `page-identity.test.ts` needed `--phrases` (commit 3dc35a5da, planned-test correction).
- The C4 model-choice reading is unchanged: planning a geo_service row is the model's choice from records, and the reviewing seat reads `local-pages.md` and `contracts.md`.

- 2026-11-19 (F1). Enforce the lender's role in the shared resolver, as required by geo-service design point 2 and the brief's city-service lender contract.
- 2026-11-19 (F4). Preserve same-TYPE tree rows through route validation so the check can refuse every collision required by brief criterion 1 and design point 6.
- 2026-11-19 (F5). Validate each geo_service parent against its office landing, as required by the brief's What section and design point 1.

## Implementation notes (2026-11-19, check.fix)

- I5. On review-B F2, the operator amended brief criterion 3 to option O1. Each of the five plan copies is the cut of a stamped plan that passes check-page-plan and carries that plan's stamped `borrows`. This replaces the N2 reading. The proof uses existing tests in `page-identity.test.ts` and adds no new case:
  - `[pci-c2]` "the recorded plan passes": check-page-plan exits 0 on each of the three stamped plans.
  - `[pci-c1]` "the five plan copies are re-cut from the stamped plans": each copy equals the cut-scope output of its stamped plan, plus the README hand edits.
  - `[gsp-c3]` "the Buffalo plan copies carry the stamped borrows".
  - Command: `bun test ./.claude/hooks/tests/page-identity.test.ts`.
