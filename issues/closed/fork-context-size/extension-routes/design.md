# Design: extension-routes

## Binding decisions, verbatim

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/extension-contributions.md`

### Answer (2026-10-04)

Operator: "22a | 23a".

- 22a: remove `subroutines` from contributions. A contribution carries `target_phase` and `inputs` only. Extra work is an inserted phase with its own route. The extension validator rejects the key in a contribution. Remove or fix: `extension-registry.ts:47,307`, `schemas/extension.schema.yaml:102-108`, `extension-composition.md:58,61-66,165`, `docs/extensions.md:35,39-45,105`, meta-create-extension (`write-definition.md:43`, `intent-normalization.md`, `sufficiency-analysis.md:52-74`). The fixture manifest and its consumer copies ship in the same release as the validator change.
- 23a: drop `verify/invariant-adherence` from the fixture contribution, keep its `inputs`. Rewrite `fixture-extension-proof/extension.md:64-71` to claim only what is proven (inserted phases with routes). One negative fixture: a contribution carrying `subroutines` is rejected. It replaces the contribution half of `fail-subroutine` and the three `fail-merge-subroutine-*` fixtures. The duplicate check against `phase.subroutines` (`extension-verify-gates.test.ts:334-361`) is deleted, not ported.
- Reason: no real extension uses the key, and the entry never ran.
- Input merge in code: its own issue (Off route).

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/routeless-phases.md`

### Answer
Operator 2026-10-04: "5a | 6a | 7a - make sure that all those are individual subroutines, too. That is too many steps for one thing. Or am I misunderstanding this? Eli, and explain to me. | 8a - this is a must. Also, eli explain: a route is just a set of subroutines that need to be loaded for that particular phase, right? I just need to upgrade my mental model |"
- Q5 5a: commit check in contracts-verify blueprint coverage, asserted from hooks/tests/contracts-verify.test.ts inside hooks:verify, covering raw blueprints, extensions, templates and composed phases. Handoff validation refuses a blueprint phase with no route before the fork starts, even when `handoff.route` is set. Silent `default` fallback removed from inject-context, subroutine-registry and validate-log-route; skill-shape-contract.md:88,100 and handoff-schema.md:162 updated. Direct mode and batch skills exempt. Explicit `route: default` allowed. Unknown routes error everywhere.
- Q6 6a: rows W2-W6, N1, N2, N5, N6, N7 as in slots/routeless-merged.md (After rebuttals). N3, N4 in Fog.
- Q7 7a plus operator addition: every job the whole-skill build does becomes its own subroutine. Existing: font-setup, plugin-dependency-setup, mockup-analysis, component-library-analysis, component-build, media-asset-integration, image-prop-wiring, team-data-integration, verification-gates, build-verify. To extract from whole-skill-default.md (move, no rewrite): Setup, Tailwind setup, Content Collections, Layouts, Islands. Then an ownership record assigns each subroutine to a blueprint phase (fresh, resumed, offer-scoped runs, one real run log as evidence), and routes are built from it. Until it lands, component-build keeps `default` (207K) and the parallel whole-build defect is recorded open. Owner phase per job is fork component-build-split.
- Q8 8a ("this is a must"): inserted extension phases move `subroutines:` to `route:`; the extension validator then rejects phase-level `subroutines:`. Contributions are fork 5.

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/routeless-merged.md`

### Rows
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

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/routeless-merged.md`

### After rebuttals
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

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/leftover-owners.md`

### Answer, part 1 (2026-10-04)

Operator: "24a | 25a | 26 - Analytics is usually added after the website goes live. Check that statement, because your answer mabe doesn't make sense? Challenge me, maybe I just don't understand it | 27a | 28 - look at my 26 question"

- 24a: test-verify route `substrate-coverage` = `[verify/substrate-coverage]`, content per left-merged "After rebuttals" X1. `r0-substrate-verify` names it. Fix `journey-strategy-audit.md:188,378` and `test-audit-journey-strategy/SKILL.md:262`.
- 25a: `fixture-evidence-review` names `route: invariant-adherence`, one injector test asserts it. Docs claim structural route resolution only.
- 27a: four entries in the analytics job, each provider file opens with a written guard on `container.type` that ends the step as not applicable and logs it. One sentence in `common-boilerplate.md:87`: an entry may end itself through its own written guard and must log that. Covers 9a `setup` and `prep/offer-reservation`.
- 26, 28: reopened by the operator. Checked against the blueprint (see Recheck).

### Excluded here

- From routeless: 8a and the 6a rows on inserted extension phases (W2, W4, N1, N6) belong here. 5a and the blueprint rows (W3, W5, W6, N2, N5, N7) are owned by route-required, 7a and W1 by component-build-split, N3 by substrate-verify-route. N4 is replaced by 25a here.
- From leftover part 1: only 25a belongs here. 24a is owned by substrate-verify-route, 27a by component-build-split and analytics-early-install.
- Merging contributed `inputs` in code: Off route, its own issue.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Cheapest sufficient test: validator unit tests on real extension manifests plus the one negative fixture (23a). One injector test proves the review phase receives `invariant-adherence`.
- 23a's negative fixture replaces the contribution half of `fail-subroutine` and the three `fail-merge-subroutine-*` fixtures, and the duplicate check at `extension-verify-gates.test.ts:334-361` is deleted (moved here from the brief, B).
- Delete outdated expectations with their reason: the three `fail-merge-subroutine-*` fixtures and the duplicate check are deleted as one batch, naming the negative fixture that still catches a contribution `subroutines` key.
- Release: the fixture manifest and its consumer copies ship in the same release as the validator change (22a).

## Leaf architecture

Owned surfaces (22a list): `extension-registry.ts:47,307`, `schemas/extension.schema.yaml:102-108`, `extension-composition.md:58,61-66,165`, `docs/extensions.md:35,39-45,105`, meta-create-extension (`write-definition.md:43`, `intent-normalization.md`, `sufficiency-analysis.md:52-74`), `extensions/fixture-extension-proof/`, every `extensions/*/extension.md` inserted phase, extension verify tests.

Also owned: `extensions/redirect-continuity/extension.yaml` and `.md` inserted phases, and the new routes in `dev-build-astro`, `test-audit-technical-seo` and `dev-build-redirects` SKILL.md `routes:` maps that rows W2, W4 and N6 name. Each inserted phase's `subroutines:` list is replaced by its row's `route:`. W2 checks the sitemap note `whole-skill-default.md:1380-1383`. W2's `build-verify` lists only phases/build-verify (C: verification-gates would make it 163K).

Exclusions: no input merge code, no change to how the orchestrator applies contributed inputs.

Line references were inspected at framework `89714d0ae`. origin/main was 26 commits ahead at handoff and none of those commits change the cited logic. If a line moved, find the same code by name.

Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/CHART.md`. Peer leaf review: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/leaf-review-B.md`, `leaf-review-C.md`. Tags (A), (B), (C) mark lines changed by that review.
