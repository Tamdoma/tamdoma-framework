# Leaf Review (Slot C): review-by-template

## render-coverage-inline-html

none

## review-capture-by-unit

1. **Unowned test & missing kit `.page-map.json` break `hooks:verify`:** `design.md` `Owned` covers only `test-verify/test/`, omitting `.claude/hooks/tests/finished-site-review.test.ts`, whose `stub capture writes 6 routes x 2 widths on acceptable` runs real `run-site-capture.ts` against `.claude/skills/test-verify/kit/fixtures/finished-site-review/acceptable/project` (which has no `.page-map.json`) and asserts 12 PNGs across 6 routes. Either own `finished-site-review.test.ts` + kit `.page-map.json` or specify fallback when `.page-map.json` is absent.
2. **Fixture & signature cannot satisfy Criterion 1's `(page file, composition template)` pair:** Criterion 1 cuts only Buffalo's `website/.page-map.json` and light 360 measurements, but `.page-map.json`'s `template` is the Astro layout, not `templates/*.json` (`composition-page-map-resolver.js` `routeFamilies` matches `templates/*.json` `pages[]`). The fixture needs Buffalo's `templates/*.json`, and `captureFinishedSite` needs `compositionMapsPath` (currently only inside `dependsOn[]`).
3. **Wrong code fact in `design.md` (`How the lines apply here`):** Directs deleting a site-capture *"a shared asset reruns every route"* assertion from `route-verdicts.test.ts`. That file tests generic `openRouteVerdicts` (`checker: 'probe'`), guarding the three retained checkers (`first-paint`, `lighthouse-floor`, `text-contrast`)—deleting it contradicts Criterion 6.

## review-findings-by-cause

1. **Wrong code fact / unowned sanctions resolver (`brief.md` What + Criterion 3, `design.md` `Owned`):** Both name *"the review's sanction resolution"* / *"inside the review's resolver"*, which does not exist on main (`test-verify/SKILL.md` Step 3 calls `sanctions-register/index.js check` from the model; `gate-repairs.ts` and `batch-lane.ts` never import `sanctions-register`). Name and own the script (`gate-repairs.ts` or a new helper) that loads `sanctions.yaml`, drops sanctioned causes from `operator_dispositions`, prints the WARN line, commented entry, and unused sanctions.
2. **Criterion 1 contradicts `design.md` `Interfaces` and breaks other `gate-repairs.ts` routes:** `design.md` keeps `findings.json` entries per-unit (`unit_id`, `path`, `kind`, `items`, plus `cause`), whereas Criterion 1 describes `site-review.json`-shaped entries (`cause`, `judgment`, `producer`, `summary`, `routes[]`, `evidence`) and refuses empty `routes[]` or unknown `judgment`. On main, `gate-repairs.ts` `mapFindings`/`checkFinding` validates all 8 `ROUTE_KINDS` routes (`failing_checks` has no `routes[]`/`judgment`). Scope the new validation to `route === 'development-render-verify' && kind === 'rendered_review'` and align Criterion 1 with the per-unit fields. Also own updating `test-verify/test/operator-dispositions.test.ts` (its fixture omits `cause`/`routes[]`).
3. **Missing single-source judgment list (signpost 3a / standing-design):** Criterion 1 enforces *"a judgment name outside the Step 2 table"* in `gate-repairs.ts`, but `design.md` `Owned` names no shared constant/schema module or agreement test between `gate-repairs.ts` and `finished-site-review.md`.

## repair-round-bound

1. **`phase_entered_at` does not exist in mini-blueprints (contradicts #829 and `mini-blueprint-plan.md`):** `brief.md` targets Buffalo's mini-blueprint walk (#829), and Criteria 1/3 + `design.md` `Interfaces` bound counting by `state.md` `phase_entered_at`. On main (`state-template.md`, `hook-state-checkpoint.ts`), `phase_entered_at` is written only in blueprint mode (`advance-phase.ts`, `enter-blueprint.ts`, `rewind-phase.ts`, `reconcile-phase.ts`). Mini-blueprints run in direct mode (`admin-design-mini-blueprint/SKILL.md`; `mini-blueprint-plan.md` `## Non-Goals` forbids new state fields), where `phase_entered_at` is `null` or stale—so counting either fails on mini-blueprints or trips on prior-walk envelopes. Specify the direct-mode boundary from existing product state (or state how `phase_entered_at === null` is bounded).
2. **False `sources` in `state.draft.yaml`:** Lists `#804`, `#827`, `#828`, `#829`, contradicting `design.md` (`Exclusion: seeds #804, #827 and #828... this leaf enforces only the round bound`); keep `#829` only.

## site-review-rerecord-by-unit

1. **`design.md` *"Driver unchanged"* makes `brief.md` Criteria 1–2 impossible:** `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` currently: (a) supports only `SITE_REVIEW_CASE=acceptable|unacceptable` and wipes `LANE_ABS` per run (no carry round); (b) puts every route in a distinct `src/pages/*.astro` (`SLUGS`) and writes `.page-map.json` with `sources: []` (zero multi-route template families); (c) hardcodes `product-first-screen` in `SEEDED` and *"Judge every route in dist_root/.build-origin.json"* in `buildHandoff`. Either own updating `capture.ts` in this leaf or add a prerequisite leaf to update the driver/fixture.
2. **Missing grant in `readiness.yaml`:** `grants: []` is empty; must record the operator's paid-launch grant (bound + stop line) before handoff (signpost N2 / standing-design).
