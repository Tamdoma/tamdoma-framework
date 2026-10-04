# Fork: routeless phases

## Question
Which blueprint phases send a skill no `route:` and fall back to a whole-skill `default`, which route should each one get, and how is a new routeless phase prevented?

## Operator
- 2026-10-04, D1: "d1 yes of course. This needs to be fixed."
- 2026-10-04: "I definitely want to keep conditionals."

## Mechanism
- `inject-context.ts:104-110` picks argv route, then `handoff.route`, then the resolved blueprint phase's `route:`, then `default`. Scope never picks a route.
- `handoff-route.ts:41-98` resolves the phase by name, skill and scope. Direct mode (no blueprint) and phases with no `route:` load `default`.

## Scan (A, 2026-10-04)
Every phase of every workspace blueprint through `parseAllSelectablePhases`, skill routes from SKILL.md, sizes from the injector with a minimal handoff. Routeless phases whose `default` is a whole-skill subroutine (WHOLE):

| Skill | Phase (scope) | Blueprints | `default` size | Nearest existing route |
|---|---|---|---|---|
| dev-build-astro | development-component-build (component-build) | national-brand, local-business, ecommerce, advertising-landing-page, _template | 208,139 | none. phases/component-build.md exists, no route uses it alone |
| dev-build-astro | redirect-rebuild (build-verify) | technical-seo-fix, national-brand, local-business, ecommerce | 208,139 | none. phases/build-verify.md exists |
| test-audit-technical-seo | seo-spider-crawl (crawl) | technical-seo-audit | 65,079 | `crawl` 50,345 exists, unused by the phase |
| test-audit-technical-seo | redirect-inventory-crawl (redirect-inventory) | technical-seo-fix, national-brand, local-business, ecommerce | 65,079 | unknown |
| design-create-components | design-components | local-business | 37,967 | `prep` 13,934, `targeted` 13,561 |
| test-audit-design-impeccable | design-system / design-components / composition-maps impeccable audits | national-brand, local-business, ecommerce, advertising-landing-page | 15,373 | `rendered-variants` 19,424 |

Routeless phases whose `default` is a real subset (not this bug): arch-create-wireframe wireframing 57,264, arch-create-ia information-architecture 38,733, test-audit-journey-strategy (17 phases) 24,305, design-create-design-system 23,210, dev-lens-connector 23,076, test-verify 22,359, arch-discover-providers 21,438, dev-cf-pages-deploy, dev-build-redirects, dev-render-satellite (under 9K).

Limits: minimal handoff, so real sizes run slightly higher. Whether each whole-skill default branches on scope inside its text is unchecked.

## Round (2026-10-04)
Territory: slots/routeless-merged.md (rows W1-W6, N1-N7, disputes Y1-Y5, new forks Z1-Z3), rebuttals slots/routeless-rebuttal-B.md, -C.md.
- Q5 enforcement: commit check in contracts-verify blueprint coverage asserted inside hooks:verify, plus refusal at handoff validation, silent fallback removed (recommended, B,C) / commit check only.
- Q6 approve rows W2-W6, N1, N2, N5, N6, N7 as listed. N3, N4 unresolved.
- Q7 W1 component-build: ownership record first, separate leaf, full default until then (recommended) / narrow now with a candidate set / send to skill-model-rewrite.
- Q8 extension inserted phases: `subroutines:` → `route:`, reject the key afterwards. Contributions become fork Z1.

## Answer
Operator 2026-10-04: "5a | 6a | 7a - make sure that all those are individual subroutines, too. That is too many steps for one thing. Or am I misunderstanding this? Eli, and explain to me. | 8a - this is a must. Also, eli explain: a route is just a set of subroutines that need to be loaded for that particular phase, right? I just need to upgrade my mental model |"
- Q5 5a: commit check in contracts-verify blueprint coverage, asserted from hooks/tests/contracts-verify.test.ts inside hooks:verify, covering raw blueprints, extensions, templates and composed phases. Handoff validation refuses a blueprint phase with no route before the fork starts, even when `handoff.route` is set. Silent `default` fallback removed from inject-context, subroutine-registry and validate-log-route; skill-shape-contract.md:88,100 and handoff-schema.md:162 updated. Direct mode and batch skills exempt. Explicit `route: default` allowed. Unknown routes error everywhere.
- Q6 6a: rows W2-W6, N1, N2, N5, N6, N7 as in slots/routeless-merged.md (After rebuttals). N3, N4 in Fog.
- Q7 7a plus operator addition: every job the whole-skill build does becomes its own subroutine. Existing: font-setup, plugin-dependency-setup, mockup-analysis, component-library-analysis, component-build, media-asset-integration, image-prop-wiring, team-data-integration, verification-gates, build-verify. To extract from whole-skill-default.md (move, no rewrite): Setup, Tailwind setup, Content Collections, Layouts, Islands. Then an ownership record assigns each subroutine to a blueprint phase (fresh, resumed, offer-scoped runs, one real run log as evidence), and routes are built from it. Until it lands, component-build keeps `default` (207K) and the parallel whole-build defect is recorded open. Owner phase per job is fork component-build-split.
- Q8 8a ("this is a must"): inserted extension phases move `subroutines:` to `route:`; the extension validator then rejects phase-level `subroutines:`. Contributions are fork 5.
