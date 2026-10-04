# Merged: routeless phases

Sources: routeless-A.md, routeless-B.md, routeless-C.md. 2026-10-04, HEAD 89714d0ae. Sizes are characters with a minimal handoff, so slot numbers differ by about 100.

## Agreed
- X1 (A,B,C) Every blueprint and extension phase whose skill declares `routes:` names `route:`. Scope is not the route key: `seo-validation` scope `validation` needs three routes, `apply-approved-fixes` scope `targeted` uses `apply-change`, redirect-inventory has phase scope `redirect-inventory` but input scope `crawl` (C R2, B D1).
- X2 (A,B,C) A missing route is a phase defect, not a request for the whole skill. Batch skills (no `routes:` map) are exempt (B D2, C).
- X3 (A,B,C) This is a behaviour bug as well as a size bug. Route entries run "in array order with no substitution", so a routeless component-build phase is told to run the whole 18-phase build in parallel with extraction.
- X4 (A,B,C) Direct mode keeps whole-skill defaults. A full build from scratch is a real request and 207K fits under 280K.
- X5 (A,B,C) Route content moves stay inside the delivery page-order contract: subroutines are emitted in route order after libraries (`inject-context.ts:219-222`).
- X6 (B,C) `_template.md` teaches the bug (`:151` "omit `route:`... default route applies", example `:78-81`). It must say every phase names a route.
- X7 (B,C) Extension phases declare `subroutines:` that the injector ignores (`extension-registry.ts:307`, `extension-composition.md:58`). redirect-continuity declares the exact right subset in six phases and none takes effect.

## Rows
| # | Phase | Today | Route | New size | Loss risk | Slots |
|---|---|---|---|---|---|---|
| W1 | dev-build-astro development-component-build (4 blueprints) | default 207K | new `component-build` | 79-132K, set disputed | High: Layouts, Islands, Tailwind setup, Content Collections, Fidelity check, CSS preservation exist only in whole-skill-default (C L1, B F1) | A,B,C |
| W2 | dev-build-astro redirect-rebuild (extension) | default 207K | new `build-verify`: phases/build-verify | 47.8K | Low. Check sitemap note `whole-skill-default.md:1380-1383` (C) | A,B,C |
| W3 | test-audit-technical-seo seo-spider-crawl | default 65K | existing `crawl` | 50.3K | None | A,B,C |
| W4 | test-audit-technical-seo redirect-inventory-crawl (extension) | default 65K | new `redirect-inventory`: prep/redirect-inventory | 6.4K | B: none, one pull. C: may also need whole-skill-crawl (52K) | B,C |
| W5 | design-create-components design-components (local-business) | default 38K | same content, explicit full route | 38K | None. Single-fork there, the other blueprints batch | B,C |
| W6 | test-audit-design-impeccable 3 audits (4 blueprints) | default 15K | explicit route. Composition audit: B `composition-slots` route; C unsure | 15-16K | B: composition branches before the process; fix log `composition-slot-audit.md:126` and `SKILL.md:87` | B,C |
| N1 | test-verify redirect-continuity-verify (4 blueprints) | default 22K, render checks | existing `redirect-continuity` | 4.4K | Today runs the wrong checks | C |
| N2 | test-verify report-verify (journey) | default 22K | existing `report-coverage` | 4.8K | Wrong checks today | C |
| N3 | test-verify r0-substrate-verify (journey) | default 22K | none exists | - | No substrate verify subroutine. Fog | C |
| N4 | test-verify fixture-evidence-review | default 22K | `fixture-final` | 6.3K | Fixture only | B,C |
| N5 | test-audit-journey-strategy, 17 phases | default has no entries, phase doc not injected | existing routes named like the scope | 25.8-29.9K | Worker reads its phase doc only if it chooses to: the skippable step the destination forbids | C |
| N6 | dev-build-redirects proposal, review-and-freeze, emission | default 8K, all three | three new routes, one subroutine each | 4.2-5.2K | Each phase gets the other two phases' work | B,C |
| N7 | real subsets: arch-create-wireframe, arch-create-ia, design-create-design-system, dev-lens-connector, arch-discover-providers, dev-cf-pages-deploy, dev-render-satellite | default | name it explicitly | same | None | A,C |

## Disputed
- Y1 Prevention home. (A) a blueprint test. (B) `contracts:verify` `runBlueprintCoverageChecks` (`contracts-verify.ts:853-877`), covering raw blueprints, extensions and composed phases. (C) `hooks/tests/blueprint-phase-split.test.ts` (which lists 6 of 12 blueprints, `:22-29`, and skips routeless phases, `:135`) plus `extension-verify-gates.test.ts:479-484`.
- Y2 Runtime. (C) the injector fails in blueprint mode when the phase has no route (`inject-context.ts:109`), with `validate-log-route.ts` changed to match. (A,B) silent on removing the fallback. (B) unknown routes: `subroutine-registry.ts:160-162` returns empty entries while the injector rejects, so make them consistent.
- Y3 W1 route set. (A) phases/component-build alone, ~79K. (B) component-library-analysis, component-build, plugin-dependency-setup, 90.8K. (C) mockup-analysis, component-library-analysis, component-build (the skill's own example plan, `SKILL.md:430`), 88.9K, or 131.6K with plugin-dependency-setup and font-setup.
- Y4 W1 boundary. (C) moving Layouts/Islands/Tailwind/Collections/Fidelity sections out of the whole default is a move, not a rewrite, and belongs here; if counted as rewriting, W1 stays on the whole default until skill-model-rewrite delivers. (B) preserve the rules or place their checks in the foundation phase; do not inject all of verification-gates. (A) ledger per route. Which phase builds layouts and islands today is unstated: one real run log settles it (C).
- Y5 Extension `subroutines:`. (C) replace with `route:` in extensions, as blueprints already ban the key (`blueprint-phase-split.test.ts:116`). (B) correct routes at the extension owner and check contributions are not discarded.

## New forks proposed
- Z1 (B,C) Extension contribution subroutines (fixture extension adds `verify/invariant-adherence` to a target phase) never reach the fork. Can a contribution add context, given routes are static keys?
- Z2 (C) N3: is a substrate-coverage verify subroutine missing, or is the render set intended?
- Z3 (B,C) Must Direct-mode handoffs name a route? (C recommends not now.)

## Pitfalls
- (B,C) Narrow routes change behaviour: N1/N2 workers ran the wrong checks and may start failing. Acceptance needs one real run per corrected phase.
- (B) Check each route's input manifest, outputs and log route, not only size.
- (B,C) Do not delete conditionals (offer paths, CSS source, navigation, ecommerce, image branches).
- (C) `handoff.route` overrides the phase route; the orchestrator may already set it for some rows. Check real handoffs before counting impact.
- (C) `hooks:verify-libraries` must pass for new routes' library maps.
- (B) A filename containing `whole-skill` is not a sound test of over-loading (N6 proves it).

## After rebuttals
- W4 (B,C) prep/redirect-inventory alone, 6.4K. C withdrew the crawl add-on.
- W6 (B,C) composition audit gets its own `composition-slots` route (`whole-skill-default.md:48-50`), with log `:126` and `SKILL.md:87` fixes.
- N4 (B) unresolved: `fixture-final` is render coverage only and the review phase declares no subset.
- Y1 (B,C) rule lives in `contracts-verify.ts` blueprint coverage (finds every blueprint, raw extensions, templates, composed phases), asserted from `hooks/tests/contracts-verify.test.ts` so it runs inside `hooks:verify` (`contracts:verify` alone is outside it, `package.json:164`).
- Y2 (B,C) remove the silent fallback. It lives in `inject-context.ts:109`, `subroutine-registry.ts:160-162`, `validate-log-route.ts`, documented at `handoff-schema.md:162`. (C) refuse in the handoff validator (`validate-handoff-schema.ts:1375`, pretool, before the fork starts). (B) refuse even when `handoff.route` is set, so the override cannot bypass it. Direct mode and batch exempt, explicit `route: default` allowed. Unknown routes error everywhere.
- Y3/Y4 (B,C) W1 set is not a pick. (C) Ten subroutines reach a blueprint run only through the whole default: font-setup, plugin-dependency-setup, component-library-analysis, mockup-analysis, component-build, media-asset-integration, image-prop-wiring, team-data-integration, verification-gates, build-verify; plus sections with no subroutine: Setup, Tailwind setup, Content Collections, Layouts, Islands. (B) fidelity check exists in `verification-gates.md:128-137`. (B,C) W1 needs an ownership record (which phase must do each step on fresh, resumed and offer-scoped runs) before narrowing. (C) separate leaf, after the other rows; 207K fits 280K so delivery is not blocked; the parallel-whole-build defect stays open until then. (C) the test-verify foundation phase verifies, it does not build.
- W2 (C) no verification-gates in `build-verify` (would make it 163K).
- Y5 (B,C) inserted phases move `subroutines:` to `route:`, and the extension validator then rejects phase-level `subroutines:`. Contributions (Z1) stay open and blocking: do not delete them until a route carries that work.
- Fog (C): whether the orchestrator already sets `handoff.route` for N1, N2, N5. Decides live defect vs misleading blueprint.
- Fog settled (A): `handoff-resolver.ts:495-498` sets `draft.route` only from a user overlay. Blueprint dispatch carries no route, so N1, N2, N5 and the W rows are live defects. `skill-shape-contract.md:88,100` documents the default fallback as intended and must change with Y2.
