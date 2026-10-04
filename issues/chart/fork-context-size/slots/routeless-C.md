# Routeless phases: slot C

2026-10-04, HEAD 89714d0ae. Independent: read forks/routeless-phases.md and forks/delivery.md only, no peer answer.

Method: every `*.md` under `.claude/workspaces/*/blueprints/` through `parseAllSelectablePhases` (so extension phases are included), route resolved as the injector does (`inject-context.ts:104-110`), size from the real injector with a minimal handoff, in characters. Sizes for routes that do not exist yet are computed from the same files and section format (calibrated: 23,225 computed against 23,242 real for `page-assembly-prep`). 135 handoff phase rows scanned: 86 carry `route:`, 49 do not.

## 1. Fix shape

Recommendation: `route:` on every blueprint or extension phase whose skill declares a `routes:` map, and the injector stops falling back to `default` in blueprint mode. `default` stays for Direct mode only.

- R1 This removes the class. Today `resolution.phase.route ?? 'default'` (`inject-context.ts:109`) turns a missing key into the largest route silently. With the fallback gone, a missing route is a loud start failure and a failed commit test, not a 207K load.
- R2 Scope as the route key does not work. Evidence: `seo-validation` has scope `validation` in three blueprints and needs three different routes (`validation-local` 35,217, `validation-national` 46,984, `validation-ecommerce` 61,951). `seo-planning` is the same with scope `planning`. `apply-approved-fixes` has scope `targeted` and route `apply-change` (71,156), while a route named `targeted` also exists and is larger (98,567). `development-render-verify` has scope `render` and uses `render-minimal` in the landing-page blueprint. Scope names the work. Route names the context. They are different keys.
- R3 Conditionals are kept. The per-blueprint route choice above is the conditional, and it lives in the blueprint where the operator can read it. Skills that branch on `handoff.phase` or scope inside a subroutine keep doing so.
- R4 It matches the existing lock: loading stays skill-owned through routes (library-load-residual). No new mechanism.

Rejected: a second resolution step that tries `scope` as a route name when `route:` is absent. It fixes 20 rows by coincidence of names and silently picks the wrong context in the R2 cases.

## 2. Prevention

- P1 Commit-time: `.claude/hooks/tests/blueprint-phase-split.test.ts`, next to test (c) at `:130-146`. Test (c) skips phases with no route (`:135 if (phase.route === undefined) continue`). New assertion: a phase whose skill has a `routes:` map must carry `route:`. Runs in `hooks:selftest`, so in `hooks:verify`.
- P2 The same test must cover every blueprint and every extension. Today `ENUMERATED_BLUEPRINTS` (`:22-29`) lists 6 of 12 blueprints and uses `parseBlueprintPhases`, which does not compose extensions. Missing: technical-seo-fix, technical-seo-audit, journey-strategy-audit, backlink-portfolio-audit, data-led-pr-campaign, client-pitch-presentation. Use a directory listing plus `parseAllSelectablePhases`, as my scan did. A hand-kept list is how the gap opened.
- P3 Extensions: `extension-verify-gates.test.ts:479-484` already checks that a phase-level route resolves. Add the same "route required" rule there, or let P2 cover it through composition.
- P4 Runtime: the injector fails in blueprint mode when the resolved phase has no route and the skill has routes. One line at `inject-context.ts:109`. The host then aborts the invocation (delivery fork, fail loud).
- P5 Size: the static size test from the delivery fork (every route under 280,000) already covers the new routes once they exist.

## 3. Scan rows, verified, with additions

### 3a. WHOLE rows from A's scan

| # | Phase (scope) | Today | Route it should get | New size | Information-loss risk |
|---|---|---|---|---|---|
| W1 | dev-build-astro development-component-build (component-build), 4 blueprints | `default` 207,300 | new `component-build`: `phases/mockup-analysis`, `phases/component-library-analysis`, `phases/component-build`. This is the plan the skill's own body names (`dev-build-astro/SKILL.md:430`) | 88,866. With `phases/plugin-dependency-setup` and `phases/font-setup` added: 131,576 | High. See L1 |
| W2 | dev-build-astro redirect-rebuild (build-verify), extension redirect-continuity | `default` 207,300 | new `build-verify`: `phases/build-verify`. The extension already says so (`extensions/redirect-continuity/extension.yaml:58-59`) | 47,916 | Low. `build-verify.md` covers Phase 15 and 16 of the whole default (runtime scripts pre-check, build, output check, JSON size check, mockup coverage). The sitemap finalizer note at `whole-skill-default.md:1380-1383` should be checked against it |
| W3 | test-audit-technical-seo seo-spider-crawl (crawl), technical-seo-audit | `default` 65,144 | existing `crawl` | 50,432 | None. Same subroutine file, three fewer |
| W4 | test-audit-technical-seo redirect-inventory-crawl (redirect-inventory), extension | `default` 65,144 | new `redirect-inventory`: `prep/redirect-inventory` (`extension.yaml:14-15`). The existing `prep` route pairs it with `prep/compute-audit-batches`, which this phase does not need | 6,520 | Medium. The subroutine is 1,800 characters and maps no library. The phase passes `inputs.scope: crawl` (`extension.yaml:12`), so it may rely on the crawl subroutine. If so the route is `phases/whole-skill-crawl` plus `prep/redirect-inventory`, about 52,000 |
| W5 | design-create-components design-components, local-business only | `default` 38,080 | keep the same content, named explicitly. Rename target: a route such as `whole` pointing at `phases/whole-skill-default` | 38,080 | None from the route. This is a real single-fork run: the other blueprints use `route: prep` (14,024) plus batch workers, local-business does not batch. The whole-skill file is 25,401 characters, while the seven leaf subroutines total 77,229 as a route, so the compact file is the right load |
| W6 | test-audit-design-impeccable design-system, design-components and composition-maps audits, 4 blueprints | `default` 15,494 | keep the same content, named explicitly. Composition audit: check whether `phases/composition-slot-audit` (16,332 as a route) is the intended subroutine | 15,494 | None for the first two. `whole-skill-default.md:48` has a Phase Branch section, so it is a real three-phase route, not a leftover |

L1, the W1 loss detail. The whole default holds rules that no phase subroutine holds: Phase 2 Setup, Phase 5 Tailwind Setup, Phase 6 Content Collections, Phase 7B Mockup Fidelity Check, Phase 8 Layouts, Phase 9 Islands (`whole-skill-default.md:232, 749, 772, 818, 999, 1043`). Term counts: "Layout" 0 in `component-build.md` against 22 in the whole default, "BaseLayout" 0 against 6, "astro.config" 0 against 6. So the narrow route needs those sections moved into phase subroutines first, or some other phase must own them. That is a content move, not a trim, and it belongs to this fix. Which blueprint phase builds layouts and islands today is not stated in any route. It needs one real component-build run log to settle.

### 3b. Rows A's scan missed or classified as fine

| # | Phase (scope) | Today | Should get | Problem |
|---|---|---|---|---|
| N1 | test-verify redirect-continuity-verify (redirect-continuity), extension, 4 blueprints | `default` 22,463: render, image, meta and nav coverage | existing `redirect-continuity` 4,383 (`extension.yaml:71-72`) | Wrong content. The fork gets four render checks and not the redirect check. The body says a route with entries is executed "in array order with no substitution" (`test-verify/SKILL.md:231`) |
| N2 | test-verify report-verify (report-coverage), journey-strategy-audit | `default` 22,463 | existing `report-coverage` 4,829 | Same as N1 |
| N3 | test-verify r0-substrate-verify (substrate-coverage), journey-strategy-audit | `default` 22,463 | unknown. No substrate subroutine exists under `test-verify/subroutines/verify/` | Wrong content and no right content to route to. Fog |
| N4 | test-verify fixture-evidence-review, fixture extension | `default` 22,463 | `fixture-final` 6,306, as its sibling phases use | Fixture only |
| N5 | test-audit-journey-strategy, 16 audit phases plus journey-strategy-distill from the journey-strategy-buildout extension | `default` 24,070 with an empty route, so no subroutine is injected | existing routes named like the scope: `intake`, `harvest`, `recon`, `sweep`, `keywords`, `substrate`, `diffusion-curve`, `reach`, `relevance`, `relatability`, `identity`, `manifesto`, `crm`, `nurture`, `reliance`, `reality-audit`, `reality-pr`, `distill` | 25,771 to 29,890. Today the phase document arrives only if the worker reads it itself (`test-audit-journey-strategy/SKILL.md:240`). That is the "step it can skip" the chart destination forbids. `promote` and `report` already carry routes |
| N6 | dev-build-redirects proposal, review-and-freeze, emission | `default` 7,975, all three subroutines | one subroutine each (`extension.yaml:26-27, 39-40, 48-49`), needs three new routes | Small. Each phase gets the other two phases' instructions |

Verified as real subsets, a `route:` key is still needed under R1: arch-create-wireframe wireframing 57,276, arch-create-ia information-architecture 37,766 (local-business only), design-create-design-system 23,164, dev-lens-connector 23,131, arch-discover-providers 21,548, dev-cf-pages-deploy 9,058, dev-render-satellite 7,375.

Exempt: phases whose skill has no `routes:` map (the batch workers and write-draft-pitch-copy).

### 3c. Extensions and the template

- E1 Extension phases carry a `subroutines:` list that nothing uses for dispatch. `extension-registry.ts:307` parses it. `extension-composition.md:58` says it is validated but "not carried into the handoff". The redirect-continuity extension has six of these and no `route:`. So the extension author declared the exact subset and the injector ignored it. W2, W4, N1 and N6 are this one defect. Blueprints already ban the key (`blueprint-phase-split.test.ts:116`). Extensions should follow: replace `subroutines:` with `route:`.
- E2 Extension contributions also add `subroutines` to a target phase (fixture extension adds `verify/invariant-adherence`). Per the same sentence they never reach the fork. Out of this fork's question, but the same class. Missing fork, see 5.
- E3 `_template.md:151` teaches the bug: "omit `route:` in frontmatter so the skill's default route applies", described as delegating to local planning. A's scan lists `_template` under W1. The template's real phases all carry routes (`:73-111`), and its placeholder phases use a placeholder skill. The defect in the template is this instruction. It must change to "every phase names a route".

## 4. Direct mode

- D1 What still uses `default`: any handoff with no `blueprint` (`inject-context.ts:107`) and no `route`. That is Direct-mode dispatch by the orchestrator, plus replay and test callers (`replay-injection.sh`, the live-replay scripts).
- D2 Whole-skill defaults should stay for Direct mode. A full build from scratch is a real request, and 207,300 fits the taken 280,000 limit. Nothing in the delivery fork needs them removed.
- D3 The name `default` is the problem, not the content. A route that loads the most should not be the one you get by saying nothing. Option for the operator: keep `default` in Direct mode as is, or require Direct handoffs to name a route too. I recommend keeping it for now. Direct mode is one fork started by a person, not a blueprint run repeated per phase.
- D4 Local planning is unreachable where `default` has entries. The dev-build-astro body says the skill local-plans only "when the resolved route carries no entries" (`SKILL.md` Dispatch and Local Planning), with scoped examples at `:430` and `:444`. Its `default` is `[phases/whole-skill-default]`, so a routeless handoff always runs the whole build and those examples never apply. test-audit-journey-strategy is the opposite case: empty `default`, so local planning by scope does run. Two skills, two meanings of `default`.

## 5. Pitfalls, missing forks, locks

Pitfalls:
- F1 W1 cannot be fixed by adding a route alone. Moving Layouts, Islands, Tailwind setup and the fidelity check out of the whole default comes first, or the component-build phase loses rules it follows today.
- F2 Narrow routes change worker behaviour. N1 and N2 workers currently receive the wrong checks and may have been passing phases without running the right one. Expect new failures after the fix. Acceptance needs one real run per corrected phase.
- F3 Pages and order. A route is an ordered array and the builder emits subroutines in that order (`inject-context.ts:219-222`), after libraries. New routes must list subroutines in execution order. The page-order contract in forks/delivery.md then holds without change.
- F4 Library maps. A new route only loads libraries mapped to its subroutines. `prep/redirect-inventory` maps none, `phases/build-verify` maps one. Check each new route's `context_loading.targets.subroutines` entries, and `hooks:verify-libraries` must pass.
- F5 `handoff.route` overrides the phase route (`inject-context.ts:106`). The orchestrator may already set it for some of these phases at dispatch. If so, some rows are fixed in practice and the blueprint is only misleading. Real handoffs for the N rows should be checked before counting impact.
- F6 `validate-log-route.ts` mirrors the injector's route resolution. It must change with P4 or logs for corrected phases will be judged against `default`.
- F7 `resolveHandoffPhaseDetailed` matches by name, skill and scope. Two phases with the same name, skill and scope but different routes would be ambiguous. None exist today.

Missing forks:
- M1 Extension contribution subroutines (E2): should a contribution be able to add context to a target phase, and how, given routes are static keys?
- M2 W1 ownership: which phase owns setup, layouts and islands in the split build, and does that content become new phase subroutines here or in skill-model-rewrite? I say here, since it is a move and a route is wrong without it.
- M3 N3: is a substrate-coverage verification subroutine missing, or is the render set intended?
- M4 D3: must Direct-mode handoffs name a route?

Locks touched:
- hooks-reports-import library-load-residual: held. Loading stays in routes. Its note "new intake if the full-set fallback is ever wanted changed" applies to P4, and this chart is that intake.
- skill-lane-argument-kind argument-kind-contract: not touched. Routes resolve inside the injector, the page lines do not change.
- `blueprint-phase-split.test.ts:116` (no `subroutines:` key in blueprint phases): extends to extensions under E1.
- skill-fork-lifecycle batch-concurrency: not touched. Batch workers have no routes and are exempt.
- Boundary with skill-model-rewrite: F1 moves text between files without rewriting it. If the operator counts that as rewriting, W1 gets the 88,866 route here only after that chart delivers the missing subroutines, and stays on the whole default until then.
