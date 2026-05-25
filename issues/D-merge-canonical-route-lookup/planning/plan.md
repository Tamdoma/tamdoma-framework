# Planning Plan - canonical-route-lookup

## User Intent Snapshot

- Requested change: Create a real consult-issue root for the canonical route lookup leaf from `issues/P-draft-render-ready-producer.md`, replacing the temporary series seed materialization. The framework fix should make `dev-build-astro` components consume render-eligible URLs from canonical per-route data or an IA-derived route registry instead of synthesizing sibling-family routes inline.
- Outcome sought: Components emitted by `dev-build-astro` cannot create production links by string-replacing one slug family into another. The route source must come from upstream IA/content data that already owns the route.
- Why this matters now: A `local-business-website` blueprint walk shipped a section component that synthesized paths that did not exist. Recent commits improved adjacent canonical data and render coverage surfaces, but did not implement a general route-source discipline for component hrefs.
- Constraints and exclusions: No runtime URL-rewriting middleware, no consumer-app regex sweep, no Astro routing semantics change, and no fallback route generation. The fix belongs in producer contracts and verification gates.
- Decision trigger: Planning synthesis must choose the canonical route surface and the verifier shape that implementation will add.

## Scope

In scope:

- `.claude/skills/dev-build-astro/SKILL.md` Universal Rules and prohibited-operation language.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` where component props and hardcoded content rules are defined.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` where per-route data and composition sections are wired into pages.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` if a generated route registry or canonical route dataset is needed.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` and `verification-gates.json` for the blocking gate contract.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` or a sibling verifier if implementation adds a static check for inline URL synthesis.
- `.claude/skills/arch-create-ia/SKILL.md` and `.claude/skills/arch-create-ia/subroutines/structure/url-design.md` if implementation needs to advertise a canonical route-registry output from IA.
- `.claude/docs/canonical-data-sources.md` only if implementation extends the existing canonical data vocabulary; do not overload it silently.

Out of scope:

- The render-ready text-field leaf.
- Rewriting the already-generated consumer component.
- Adding middleware or redirect logic to hide bad links.
- Changing Astro file-based routes.

## Deliverables

- A `dev-build-astro` rule that render-eligible URLs are data, not component-local derivations from sibling slug strings.
- A chosen canonical route source: per-route `route` fields, a constrained IA-derived route registry, or another explicit upstream artifact picked during synthesis.
- Component-build/page-assembly instructions that pass URLs as props from the selected source rather than deriving them inside components.
- A blocking verification check or fixture lane that catches inline URL synthesis patterns in emitted `.astro` components/pages.
- If a new route registry artifact is introduced, a clear boundary showing it is route metadata only and not a centralized multi-page content bundle.

## Inputs Reviewed

- `issues/P-draft-render-ready-producer.md` - source seed and leaf breakdown.
- `.claude/docs/reference-index.md` - framework lookup map and ownership anchor.
- `.claude/docs/llm-context.md` - vocabulary anchor for IA, writing, and Astro build skill roles.
- `.claude/docs/framework-overview.md` - vocabulary anchor for canonical data source and verification concepts.
- `.claude/docs/canonical-data-sources.md` - existing canonical `dataSource` pattern for navigation-resident inventories.
- `.claude/skills/arch-create-ia/SKILL.md` - confirms IA owns URL hierarchy and page taxonomy.
- `.claude/skills/arch-create-ia/subroutines/structure/url-design.md` - confirms URL design returns a complete URL list and validates uniqueness.
- `.claude/skills/dev-build-astro/SKILL.md` - confirms content separation, render coverage, and composition-data vocabulary rules.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - confirms canonical datasets are generated from navigation/composition sources for specific projections.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` - confirms components receive props and should not hardcode text.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - confirms page assembly imports per-route data and passes it to components.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` and `verification-gates.json` - confirms blocking verification exists but does not currently claim inline route-synthesis enforcement.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` - confirms many component/page static checks exist, but no route-synthesis check is present.

## Findings

- `arch-create-ia` owns URL hierarchy and page taxonomy, and `structure/url-design` already produces a complete URL list with uniqueness checks.
- `dev-build-astro` content separation says text, links, images, and structured values live in per-route data files, but the live gates do not prohibit a component from computing a new href from a different slug family.
- The existing canonical `dataSource` contract is for navigation-resident structured inventories. It has one production projection family today and should not be treated as a generic route registry unless implementation deliberately extends that contract.
- `dev-build-astro` data granularity prohibits centralized multi-page content bundles. A route registry can be acceptable only if synthesis constrains it to route metadata and lookup keys, not copied page content.
- `verify-astro-architecture.js` already scans `.astro` files for architecture violations, content truncation, composition parity, and other patterns, which makes it the likely host for a small inline URL-synthesis check if AST or source scanning can be made precise.

## Judge Synthesis

Both planning consultants converged on the same producer-side path: extend canonical `dataSource` with explicit route-only projections; page assembly as the only route-prop broker; `verify-astro-architecture.js` Check 24 backed by a dedicated fixture lane and BLOCKING in `verification-gates.json`. Both rejected middleware, redirects, consumer sweeps, and Astro routing changes. Both named Step 2.6 of `phases/content-extraction.md` as the dispatch site (Claude named it explicitly; Codex's second rebuttal accepted the naming).

Inside that convergence, four secondary refinements emerged from the rebuttal round, and the synthesis adopts each on its evidence:

1. **Per-route href fields remain valid when the current route's own canonical data carries the target href.** Claude's rebuttal said per-route data "cannot" satisfy this bug class; Codex's second rebuttal corrected that. Canonical route projections are *preferred* for cross-route sibling inventories - the exact pattern the observed bug needed - while page-local href fields stay legal for routes that already own their hrefs. The Universal Rule and Check 24 do not distinguish between them; both prohibit only inline derivation.
2. **Per-projection allowed keys plus a global negative rule, not one global entry shape.** Claude's position locked `{ id, slug, label, href, isFeatured? }` as a universal shape; Codex's second rebuttal pushed back. The durable contract is projection-specific allowed keys plus a global negative rule excluding body copy, SEO meta, image fields, and descriptions. For `service-family-routes` and `location-family-routes` the locked shape IS `{ id, slug, label, href, isFeatured? }`; the fixture lane rejects extras.
3. **Multi-projection-per-section is out of scope.** Claude's Risks table sketched a multi-projection mapping for cross-family sections. Codex's second rebuttal correctly noted `dataSource` currently names a single content authority per section; allowing more than one projection per section is a composition-shape extension. That extension is deferred to a separate planning issue.
4. **Check 24 acceptance is fixture/behavior-based, not implementation-tech-locked.** Claude preferred string/regex scans to match the existing 23-check pattern; Codex accepted that as the right starting design without forbidding AST as a tightening. Synthesis takes both: Check 24 starts as a string/regex scan, the acceptance criterion is the seven-fixture set, and AST-grade is permitted as an internal upgrade inside the same check.

## Decision

- **Route source**: extend canonical `dataSource` with route-only projections `service-family-routes` (variant `default`, optional `<location-slug>` per-location variants) and `location-family-routes` (variant `default`, optional `<service-slug>` per-service variants). Per-route href fields in per-route data remain valid when the current route's own canonical data already carries the target href; the prohibition is on inline derivation, not on per-route ownership.
- **Consumer contract**: page assembly is the only route-prop broker. When a composition section declares `dataSource.projection` against the route-projection set, page assembly imports `src/data/shared/<projection>.json` (or the per-variant file) and passes the array as a typed `routes: RouteEntry[]` prop. Components render `route.href` they receive and never derive hrefs inline.
- **Route projection key contract**: per-projection allowed keys plus a global negative rule excluding body copy, SEO meta, image fields, and descriptions. For `service-family-routes` and `location-family-routes` the locked shape is `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>`. The fixture lane rejects projection JSON whose entries carry keys outside the allowed set.
- **Dispatch site**: Step 2.6 of `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, alongside the existing `county-grouped-cities` writer. The new projections read `_navigation-spec.json` (`navigation-spec-v1`). HALT codes: `HALT: UNKNOWN_CANONICAL_PROJECTION` (unknown projection name), `HALT: CANONICAL_VARIANT_UNKNOWN` (declared variant not derivable), `HALT: CANONICAL_DATASET_EMPTY` (resolved slice has zero entries).
- **Verifier**: add Check 24 (Inline URL synthesis detector) to `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. Initial implementation is a string/regex scan matching the existing 23-check pattern. Acceptance is fixture-based: the seven-fixture set in `dev-build-astro/test/route-source-fixtures/` (`pass-canonical-route-prop`, `pass-per-route-data-href`, `pass-css-class-replace`, `pass-alt-text-replace`, `fail-replace-sibling-slug`, `fail-template-href-from-slug`, `fail-replace-in-href-attr`). AST traversal is permitted as an internal upgrade inside the same check. A sibling `verify-route-source-fixtures.js` runner mirrors the existing `verify-canonical-data-source-fixtures.js` pattern. Wire Check 24 as BLOCKING in `verification-gates.json` and add it to Gate 3 (Post-Execution) in `verification-gates.md`.
- **Out of scope (deferred)**: multi-projection-per-section composition-shape extension; AST-grade verifier upgrade as a planning prerequisite; rewriting the existing offending consumer site.

## Detailed Checklist

Planning phase:

- [x] Import the leaf as a real `P-draft-*` issue root instead of a portable series seed.
- [x] Preserve the source seed path in this plan's inputs.
- [x] Ground the issue in the reference index, framework vocabulary docs, IA URL design, canonical data-source docs, and live `dev-build-astro` verification surfaces.
- [x] Obtain Claude's independent planning position.
- [x] Obtain Codex's independent planning position.
- [x] Complete one rebuttal addendum from each consultant (Claude's includes an operator-invoked round-2 response to Codex's rebuttal addendum).
- [x] Synthesize the planning decision into this `plan.md`.
- [x] Decide the canonical route source: extend canonical `dataSource` with route-only projections, with per-route href fields remaining legal when the current route already owns the href.
- [x] Decide the verifier owner: Check 24 in `verify-astro-architecture.js` plus a sibling `verify-route-source-fixtures.js` runner.

Implementation input contract:

- [ ] Add Universal Rule to `.claude/skills/dev-build-astro/SKILL.md`: "Route source discipline - render-eligible URLs come from canonical per-route data or a declared canonical `dataSource` route projection; components never derive hrefs from sibling slugs." Owner: `phases/component-build`, `phases/page-assembly`, `phases/verification-gates`.
- [ ] Add Prohibited Operation row in the same table: "Inline URL synthesis in components/pages - `.replace()` on hrefs, template-literal href construction from sibling slugs, or any other inline derivation."
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` Step 2 (Props Interface): href-bearing props are received from props/data and never derived inside the component body. Add Validation checklist item: "All href-bearing props come from per-route data or canonical route projections; no inline URL synthesis."
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`: when a composition section declares a `dataSource.projection` in the route-projection set, page-assembly imports `src/data/shared/<projection>.json` (or per-variant file) and passes the array as a typed `routes` prop. Single-projection-per-section only; multi-projection mapping is out of scope.
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 2.6: dispatch `service-family-routes` and `location-family-routes` from `_navigation-spec.json` through the same single-writer pre-pass that emits `county-grouped-cities`. Add HALT codes: `HALT: UNKNOWN_CANONICAL_PROJECTION`, `HALT: CANONICAL_VARIANT_UNKNOWN`, `HALT: CANONICAL_DATASET_EMPTY`.
- [ ] Extend `.claude/docs/canonical-data-sources.md` with `## Route Projections`: name `service-family-routes` and `location-family-routes`; lock the per-projection allowed keys for those two projections to `{ id, slug, label, href, isFeatured? }`; declare the global negative rule excluding body copy, SEO meta, image fields, and descriptions for all future route projections; document the per-service / per-location variant convention; reuse the existing HALT rules.
- [ ] Add Check 24 (inline URL synthesis) to `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. Initial pattern set: `.replace(` inside `href={...}`; template-literal href interpolating a slug-named identifier against a literal path segment; props named `/^(href|url|route)$/` whose value calls `.replace(` on a sibling family. AST traversal permitted as an internal upgrade inside the same check.
- [ ] Add fixture folder `.claude/skills/dev-build-astro/test/route-source-fixtures/` with cases `pass-canonical-route-prop/`, `pass-per-route-data-href/`, `pass-css-class-replace/`, `pass-alt-text-replace/`, `fail-replace-sibling-slug/`, `fail-template-href-from-slug/`, `fail-replace-in-href-attr/`.
- [ ] Add `.claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` mirroring `verify-canonical-data-source-fixtures.js`.
- [ ] Wire Check 24 as BLOCKING in `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` Gate 3 (Post-Execution) and add the entry to `.claude/skills/dev-build-astro/verification-gates.json`.
- [ ] Update `.claude/docs/reference-index.md`: add the new fixture folder, the new runner script, the route-projection extension on the `canonical-data-sources.md` row, and on the `verify-astro-architecture.js` row.
- [ ] Confirm no `arch-create-ia` files change in this issue.

Regression / preservation:

- [ ] Existing `county-grouped-cities` projection continues to work unchanged.
- [ ] Existing Check 1 (centralized bundles), Check 13 (markdownFields), Check 16 (composition parity), Check 18 (CUSTOM file strategy) keep passing on the new fixtures.
- [ ] No middleware, no redirect logic, no consumer-app sweep, no Astro routing semantics change.
- [ ] Route projection JSON entries for `service-family-routes` and `location-family-routes` contain only `{ id, slug, label, href, isFeatured? }`; the fixture lane proves a richer shape is rejected.
- [ ] False-positive pass fixtures (`pass-css-class-replace`, `pass-alt-text-replace`) ensure legitimate `.replace()` usage outside hrefs remains permitted.

## Acceptance Criteria

- `.claude/skills/dev-build-astro/SKILL.md` carries a Universal Rule mandating render-eligible URLs come from per-route data or a declared canonical `dataSource` route projection, plus a Prohibited Operation row banning inline URL synthesis.
- `.claude/docs/canonical-data-sources.md` carries a `## Route Projections` block naming `service-family-routes` and `location-family-routes` with the locked `{ id, slug, label, href, isFeatured? }` shape and the global negative rule for any future route projection.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 2.6 dispatches the two route projections from `_navigation-spec.json` and HALTs on unknown projection, unknown variant, and empty resolved slice using the three named HALT codes.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` imports `src/data/shared/<projection>.json` and passes the typed `routes` prop; components consume `route.href` without inline derivation.
- `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --strict` exits 0 on every `pass-*` fixture in `dev-build-astro/test/route-source-fixtures/` and exits 1 on every `fail-*` fixture with a stable, named violation code.
- `bun .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` exits 0 against the canonical fixture set and exits 1 on tampered fixtures, matching the existing `verify-canonical-data-source-fixtures.js` contract.
- `bun run framework:verify` continues to pass after the canonical-data-sources extension and the verification-gates wiring.
- No middleware, no redirect logic, no consumer-app sweep, no Astro routing semantics change.

## Done Means

Planning is done when both consultant positions and rebuttals are complete, this plan records the chosen route source and verifier shape, and the implementation phase can execute without guessing whether route lookup belongs to IA, content extraction, page assembly, or components.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md` - top-level build contract and Universal Rules.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - route/data artifact generation surface.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` - component prop and hardcoded-content contract.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - per-route data consumption and prop-passing surface.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - gate contract.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` - likely static verifier host.
- `.claude/skills/arch-create-ia/SKILL.md` - IA route ownership.
- `.claude/skills/arch-create-ia/subroutines/structure/url-design.md` - URL-list and uniqueness contract.

### Documentation

- `.claude/docs/reference-index.md` - required Tamdoma lookup surface.
- `.claude/docs/llm-context.md` - framework vocabulary anchor.
- `.claude/docs/framework-overview.md` - lifecycle and canonical-data vocabulary anchor.
- `.claude/docs/canonical-data-sources.md` - adjacent canonical inventory contract.

### Workflow

- `.claude/workflow/orchestrator.md` - activation marker and lifecycle context.

### Principles

- None consulted during this correction pass.

### Root Artifacts

- `issues/P-draft-render-ready-producer.md` - source seed report.

## Doc/Code Tensions

- `dev-build-astro` says links live in per-route data files, but the current live verification gates do not prevent emitted components from synthesizing hrefs inline.
- `arch-create-ia` owns URL hierarchy and complete URL lists, but no downstream `dev-build-astro` contract currently requires components to consume that route surface for sibling-family links.
- `.claude/docs/canonical-data-sources.md` defines canonical `dataSource` for navigation-resident inventories, while the observed bug needs a route lookup contract. Reusing `dataSource` without a deliberate extension would blur the existing vocabulary.
- `dev-build-astro` prohibits centralized multi-page content bundles, so any route registry must be route metadata only, not copied content.

## Addendum Log

- (initial real issue creation) Replaced the temporary `issues/render-ready-producer/` leaf seed materialization with this real consult-issue root. Source seed remains `issues/P-draft-render-ready-producer.md`.
- (planning synthesis) Synthesized both consultant positions and both rebuttal addendums. Both sides converged on extending canonical `dataSource` with route-only projections, page assembly as broker, and `verify-astro-architecture.js` Check 24 backed by a seven-fixture lane plus a sibling runner script. Adopted four secondary refinements from the rebuttal round: (a) per-route href fields remain legal when the current route owns its href - canonical projections are preferred for cross-route sibling inventories; (b) per-projection allowed keys plus a global negative rule (no body copy, SEO meta, image, or description fields) replace the previously proposed universal entry shape - for `service-family-routes` and `location-family-routes` the shape stays `{ id, slug, label, href, isFeatured? }`; (c) multi-projection-per-section composition-shape extension deferred to a separate planning issue; (d) Check 24 acceptance is fixture/behavior-based - string/regex scan matches the existing 23-check pattern, AST is a permitted internal upgrade. Three HALT codes locked: `HALT: UNKNOWN_CANONICAL_PROJECTION`, `HALT: CANONICAL_VARIANT_UNKNOWN`, `HALT: CANONICAL_DATASET_EMPTY`. Issue stays at `P-synth` until approval; prefix advances to `I-draft` only after approval.
