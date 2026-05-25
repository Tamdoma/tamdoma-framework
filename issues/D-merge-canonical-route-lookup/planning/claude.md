# Position

The route-source gap should be closed by extending the existing canonical `dataSource` vocabulary with explicit route-only projections, not by introducing a new "route registry" abstraction or new placement location. `arch-create-ia/subroutines/structure/url-design.md` already owns URL hierarchy and produces the complete URL list, and `_navigation-spec.json` already carries that hierarchy into `dev-build-astro` (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). The pre-pass at Step 2.6 already proves the pattern with `county-grouped-cities`: a navigation-resident slice projected into `src/data/shared/<projection>.json`, then consumed by components via typed Props. The render-time bug is not a missing primitive - it is missing discipline on top of an existing primitive: components in the offending emitted site computed sibling hrefs inline instead of consuming a canonical route slice from data.

The fix must live entirely on the producer side - `dev-build-astro` rules plus a blocking static verifier - and reuse the canonical `dataSource` contract. Components must receive URLs as props from per-route data or from a declared canonical route projection. Page assembly stays the broker. The verifier owner is `scripts/verify-astro-architecture.js`, which already hosts 23 architecture checks and matches the host-codebase pattern for fixture-backed inline-content scans (`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`).

Three planning-fork answers, stated up front:

- Route source: extend `dataSource` with explicit route-only projections. Do not add a parallel "route registry" artifact and do not allow components to fetch route data themselves.
- Consumer contract: page assembly resolves all sibling URLs and passes them as typed props. Components remain stateless on routing.
- Verification: add Check 24 to `verify-astro-architecture.js` plus fixtures under `dev-build-astro/test/route-source-fixtures/`. Wire as a BLOCKING gate in `verification-gates.md` / `verification-gates.json`.

# Recommended Direction

## 1. Route source - extend the existing canonical `dataSource` vocabulary

`canonical-data-sources.md` already defines the rule: a composition section that renders a navigation-resident inventory uses `dataSource`, not `content_source` (`.claude/docs/canonical-data-sources.md`). The production projection `county-grouped-cities` already proves the route-bearing shape works in production. The framework already enforces unknown projections / variants -> HALT.

Extend the production table in `canonical-data-sources.md` with route-only projections that own sibling-family route lookups. Suggested initial production projections:

- `service-family-routes` (variant `default`, optional `<location-slug>` per-location variant).
- `location-family-routes` (variant `default`, optional `<service-slug>` per-service variant).

The shape is intentionally tight, so route projections never become a "centralized multi-page content bundle" (the prohibition is explicit in `.claude/skills/dev-build-astro/SKILL.md` Prohibited Operations):

```
Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>
```

No body copy, no images, no descriptions, no SEO fields. Anything richer belongs in per-route data files, not in a shared projection.

Dispatch lives in `phases/content-extraction.md` Step 2.6, alongside `county-grouped-cities`. The new projections read `_navigation-spec.json` (`navigation-spec-v1`), the same single source IA already publishes through `arch-create-ia`. No new IA-side artifact, no new naming convention, no new placement location.

## 2. Consumer contract - page assembly passes URLs as typed props

`dev-build-astro`'s Universal Rules already state: "Text, links, images, and structured values live in per-route data files, never inline page/component prose" (`.claude/skills/dev-build-astro/SKILL.md`). `phases/page-assembly.md` already imports `src/data/pages/<slug>.json` and per-section composition entries and passes them to components via spread props. Extend that pattern to canonical route projections:

- Section component Props for any href-bearing block declare a `routes: RouteEntry[]` (or `route: RouteEntry`) prop.
- Page assembly imports `src/data/shared/<projection>.json` (or per-variant file) when the composition declares `dataSource.projection` in the route-projection set and passes it to the component as that prop.
- Components NEVER derive hrefs from another slug, never call `.replace()` against a sibling-family path, never template-build a route from `Astro.params` plus a literal segment.

Document this discipline as a new Universal Rule and a new Prohibited Operation in `dev-build-astro/SKILL.md`. Mirror the existing language under `Content separation` and `Centralized multi-page bundles`.

## 3. Verification - extend `verify-astro-architecture.js` with Check 24 plus fixtures

`scripts/verify-astro-architecture.js` already runs 23 partitioned `.astro` checks (Check 1 prohibited bundles, Check 10 truncation, Check 13 markdownFields, Check 16 composition parity, Check 18 CUSTOM file strategy, etc.). The dominant host-codebase pattern is `function checkX(projectPath) { ... }` + a wired entry in `verification-gates.json` + fixtures under `dev-build-astro/test/<feature>-fixtures/`.

Add Check 24: **Inline URL synthesis detector**. Conservative initial rules:

1. Inside any `.astro` file under `src/components/` or `src/pages/`, flag any `href={...}` expression whose body contains a `.replace(` call or a template-literal with an interpolated identifier whose name matches `/(slug|service|location|category|product)/i` against a string-literal segment.
2. Flag any expression assigned to a prop whose key matches `/^(href|url|route)$/` and that uses `.replace(` against a sibling-family literal.
3. Allow expressions that pull `href` directly from a typed prop (`route.href`, `entry.href`, `item.href`), from imported per-route data (`data.*.href`), or from `Astro.props.href`.

The check is fixture-backed. Add `dev-build-astro/test/route-source-fixtures/` with at minimum:

- `pass-canonical-route-prop/` - component spreads `route.href` from a `routes: RouteEntry[]` prop.
- `pass-per-route-data-href/` - component reads `data.sections.relatedServices.routes[i].href`.
- `fail-replace-sibling-slug/` - component does `${pathname.replace('plumbing','electrical')}`.
- `fail-template-href-from-slug/` - component does `` `/services/${other.slug}/` `` with `other` reconstructed inline.
- `fail-replace-in-href-attr/` - direct `.replace()` inside `href={...}`.

Wire the check as BLOCKING in `verification-gates.json` and add it to Gate 3 in `verification-gates.md` (post-build) alongside the existing strict mode entry-points (`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`). Wire a sibling `scripts/verify-route-source-fixtures.js` runner mirroring the existing `verify-canonical-data-source-fixtures.js` and `verify-image-prop-wiring-fixtures.js` patterns (`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`).

## 4. Docs alignment

- Extend `canonical-data-sources.md` with a `## Route Projections` block: name the new production projections, lock the route-only entry shape, and reserve unknown projections / variants -> HALT (`.claude/docs/canonical-data-sources.md`).
- Update `.claude/docs/reference-index.md` so the new fixture folder, the new runner script, and the canonical-data-sources extension are indexed under their respective table rows (`.claude/docs/reference-index.md`).
- No `arch-create-ia` change needed in this issue. `_navigation-spec.json` already carries the URL list; `url-design.md` already publishes uniqueness checks. The route projections derive from that existing artifact.

# Risks

| risk | mitigation |
|---|---|
| A "route registry" projection could quietly grow into a centralized multi-page content bundle, which `dev-build-astro` explicitly prohibits (`.claude/skills/dev-build-astro/SKILL.md`). | Lock the route entry shape to `{ id, slug, label, href, isFeatured? }`. Reject any extension that adds copy, images, or body fields. The verifier can fixture-check that route projection JSON only carries those keys. |
| A regex-grade inline-URL detector will false-positive on legitimate `.replace()` calls (CSS class normalization, alt-text sanitization, slug-to-id helpers). | Restrict the check to expressions inside `href={...}` attributes and to props whose key matches `/^(href\|url\|route)$/`. Lock the false-positive surface with explicit pass fixtures (`pass-css-class-replace/`, `pass-alt-text-replace/`) so future tightening cannot regress. |
| Components in legitimate per-service-slug variants need URL rewriting (the existing `county-grouped-cities--<service-slug>` variant already does this for cities). A naive check would block that path. | The rewrite happens in `phases/content-extraction.md` Step 2.6 inside the single-writer pre-pass, NOT in a component. Components consume the already-projected file. The verifier targets `.astro` files only; pre-pass code in `subroutines/` is out of scope by directory. |
| Some sections need cross-family routes (e.g., a service-area grid that lists cities AND services). Multiple projections per section need a clean way to enter component props. | Composition's `dataSource` already supports `projection` + `variant`. Allow a section to declare more than one projection by mapping each to a distinct prop key in the component's Props interface. Document the mapping in `page-assembly.md`; do not invent a new shape. |
| The two new projections cover services and locations but not every future blueprint. | Treat the projection set as extensible through the same canonical-data-sources extension point. The existing extension contract (`flat-link-list`, `category-grouped-services` reserved slots) shows how the dispatcher accommodates additional projections behind the HALT-on-unknown safety net (`.claude/docs/canonical-data-sources.md`). |
| Implementation could drift toward also fixing the existing offending site's emitted component. That is out of scope. | The plan's Non-Goals already exclude "Rewriting the already-generated consumer component." Keep the issue purely framework-side. |

# Simpler Alternative

If extending `dataSource` feels heavy, the smallest possible fix is:

1. Add the Universal Rule and Prohibited Operation entries to `dev-build-astro/SKILL.md`.
2. Add Check 24 to `verify-astro-architecture.js` with the same conservative pattern set and the same fixture coverage.
3. Skip the canonical projection extension. Each blueprint that needs sibling routes hand-rolls a per-route data field (e.g., `relatedServices: Array<{ label, href }>`) inside its existing per-route data file. Page assembly passes that field to the component as a prop.

Cost of the simpler path: every section that needs sibling-family routes has to hand-roll the cross-walk inside `phases/content-extraction.md`, blueprint by blueprint, instead of declaring a `dataSource: { projection: "service-family-routes" }` once. The verifier still catches the bug, but the producer side does not get a shared declarative path. For a single observed bug, that may be acceptable; for the framework, the canonical-projection path is consistent with how `county-grouped-cities` already solved the structurally identical problem.

The Recommended Direction is the better long-term fit. The Simpler Alternative is a real fallback if synthesis decides the canonical-projection extension is premature.

# Checklist

## Planning-phase decisions to lock in

- [ ] Confirm route source: extend canonical `dataSource` with route-only projections (`service-family-routes`, `location-family-routes`) rather than introduce a parallel route registry artifact.
- [ ] Confirm consumer contract: page-assembly resolves sibling URLs from per-route data or canonical route projections and passes them via typed props; components never derive hrefs.
- [ ] Confirm verification owner: `scripts/verify-astro-architecture.js` adds Check 24; new sibling runner `scripts/verify-route-source-fixtures.js` for fixture coverage.
- [ ] Confirm the canonical route entry shape: `{ id, slug, label, href, isFeatured? }` and nothing else.
- [ ] Confirm `arch-create-ia` and `url-design.md` need no change in this issue; `_navigation-spec.json` remains the upstream IA route source.

## Implementation-phase input contract (to land in `implementation/plan.md`)

- [ ] Add Universal Rule to `.claude/skills/dev-build-astro/SKILL.md`: "Route source discipline - render-eligible URLs come from canonical per-route data or a declared canonical `dataSource` route projection; components never derive hrefs from sibling slugs." Owner: `phases/component-build`, `phases/page-assembly`, `phases/verification-gates`.
- [ ] Add Prohibited Operation row in the same table: "Inline URL synthesis in components/pages - `.replace()` on hrefs, template-literal href construction from sibling slugs, or any other inline derivation."
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` Step 2 (Props Interface) to state that href-bearing props are received from props/data and never derived inside the component body; add a Validation checklist item: "All href-bearing props come from per-route data or canonical route projections; no inline URL synthesis."
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` to state that when a composition section declares a `dataSource.projection` in the route-projection set, page-assembly imports `src/data/shared/<projection>.json` (or per-variant file) and passes the array as a typed `routes` prop.
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 2.6 to dispatch the new projections through the same single-writer pre-pass that already emits `county-grouped-cities`. Add: unknown route projection -> `HALT: UNKNOWN_CANONICAL_PROJECTION`; unknown route variant -> `HALT: CANONICAL_VARIANT_UNKNOWN`; empty resolved route slice -> `HALT: CANONICAL_DATASET_EMPTY`.
- [ ] Extend `.claude/docs/canonical-data-sources.md` with `## Route Projections`: name `service-family-routes` and `location-family-routes`, lock the route-only entry shape, document the per-service / per-location variant convention, and reuse the existing HALT rules.
- [ ] Add Check 24 (inline URL synthesis) to `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. Conservative pattern set: `.replace(` inside `href={...}`; template-literal href interpolating a slug-named identifier against a literal path segment; props named `/^(href|url|route)$/` whose value calls `.replace(` on a sibling family.
- [ ] Add fixture folder `.claude/skills/dev-build-astro/test/route-source-fixtures/` with cases `pass-canonical-route-prop/`, `pass-per-route-data-href/`, `pass-css-class-replace/` (false-positive guard), `pass-alt-text-replace/` (false-positive guard), `fail-replace-sibling-slug/`, `fail-template-href-from-slug/`, `fail-replace-in-href-attr/`.
- [ ] Add `.claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` mirroring `verify-canonical-data-source-fixtures.js` / `verify-image-prop-wiring-fixtures.js`.
- [ ] Wire Check 24 as BLOCKING in `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` Gate 3 (Post-Execution) and add the entry to `.claude/skills/dev-build-astro/verification-gates.json`.
- [ ] Update `.claude/docs/reference-index.md` rows: add the new fixture folder, the new runner script, the route-projection extension on the `canonical-data-sources.md` row, and on the `verify-astro-architecture.js` row.
- [ ] Confirm no `arch-create-ia` files change in this issue.

## Regression / preservation checklist

- [ ] Existing `county-grouped-cities` projection continues to work unchanged.
- [ ] Existing Check 1 (centralized bundles), Check 13 (markdownFields), Check 16 (composition parity), and Check 18 (CUSTOM file strategy) keep passing on the new fixtures.
- [ ] No middleware, no redirect logic, no consumer-app sweep, no Astro routing semantics change.
- [ ] Route projection JSON files contain only the locked route entry shape; the fixture lane proves a richer shape is rejected.
- [ ] False-positive pass fixtures (`pass-css-class-replace`, `pass-alt-text-replace`) ensure legitimate `.replace()` usage outside hrefs remains permitted.

## Acceptance verification

- [ ] `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --strict` returns exit 0 on `pass-*` fixtures.
- [ ] The same command returns exit 1 on every `fail-*` fixture with a stable, named violation code.
- [ ] `bun run framework:verify` continues to pass after the canonical-data-sources extension and the verification-gates wiring.
- [ ] The fixture runner script exits 0 against the canonical fixture set and exits 1 on tampered fixtures, matching the existing `verify-canonical-data-source-fixtures.js` contract.

## Rebuttal Addendum

### Convergence

Codex and I agree the fix is producer-side: a Universal Rule plus Prohibited Operation in `dev-build-astro/SKILL.md`, page assembly as the broker that resolves sibling URLs and passes them as props, components that consume URLs without deriving them, `verify-astro-architecture.js` as the verifier host, and BLOCKING wiring in `verification-gates.json`. We both reject middleware, redirects, consumer-app sweeps, and any Astro routing semantics change. We both also reject Codex's stated "simpler alternative" of a single sentence in `component-build.md` - the framework already carries broad content-separation language and still missed this bug, so wording-without-gate is not enough.

### Where I disagree with Codex's independent position

**1. Codex defers the central route-source fork instead of resolving it.**

Codex writes: "a constrained route registry only if per-route data alone cannot satisfy sibling lookups." Per-route data alone cannot satisfy this bug class. The offending component lived on one route (a service page) and was constructing hrefs to siblings it does not own per-route data for - that is what made `.replace('plumbing','electrical')` look attractive. Punting the route-source choice into implementation reopens the central planning fork at execution time. Planning synthesis should commit now.

**2. "Overloading `dataSource`" is the wrong risk to flag; introducing a parallel route-registry abstraction is the real one.**

Codex raises overloading `dataSource` as a third risk and floats "a separate named route-source contract" as a possible escape valve. The host-codebase reality runs the other way (`.claude/docs/canonical-data-sources.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). The production projection `county-grouped-cities` already carries href-bearing entries - route lookup IS already a job `dataSource` does. The HALT-on-unknown-projection / variant rule is already the safety net that keeps the contract narrow. The `## Standard Review Sequence` host-codebase-reuse rule says new abstractions or placement locations are permitted only when no existing primitive covers the need; "a separate named route-source contract" is exactly the parallel abstraction that rule blocks. Extend the existing primitive with route-only projections under a locked, narrow shape; trust the existing HALT contract to prevent drift.

**3. Codex's route entry shape pulls toward content metadata; the locked shape is what an `<a>` actually needs.**

Codex describes the registry shape as "stable lookup key, page family/type, slug identity, and route." `page family/type` is content metadata, not rendering data, and including it weakens Codex's own "must not become a centralized content bundle" guarantee (`.claude/skills/dev-build-astro/SKILL.md`). The locked shape `{ id, slug, label, href, isFeatured? }` carries exactly what a sibling `<a>` needs and nothing more. `isFeatured?` mirrors the parity field already present in `county-grouped-cities`, keeping the projection set vocabulary-consistent. The fixture lane should also reject route projection JSON whose entries carry extra keys, so the locked shape stays enforceable rather than aspirational.

**4. Babel AST scanning does not fit the host-codebase verifier pattern.**

Codex suggests Babel parser/traverse "because the repo already depends on" it. The 23 existing checks in `verify-astro-architecture.js` are string/regex scans, not AST traversals - Check 1 (centralized bundles), Check 10 (truncation), Check 16 (composition parity), and Check 18 (CUSTOM file strategy) all work that way. The host-codebase-fit rule prefers matching that pattern: scope the scan to `href={...}` expressions and to props whose key matches `/^(href|url|route)$/`, then lock the false-positive surface with explicit pass fixtures (`pass-css-class-replace/`, `pass-alt-text-replace/`). AST grade is acceptable later as a tightening inside the same check; it is not a planning prerequisite.

**5. Codex understates fixture density and omits the sibling runner script.**

Codex's checklist names one failing fixture and one passing fixture. The host-codebase pattern (`dev-build-astro/test/canonical-data-source-fixtures/`, `dev-build-astro/test/image-prop-wiring-fixtures/`, each with its own `verify-*-fixtures.js` runner) carries dense per-scenario coverage plus a dedicated runner. Planning should commit to the dense set (`pass-canonical-route-prop`, `pass-per-route-data-href`, `pass-css-class-replace`, `pass-alt-text-replace`, `fail-replace-sibling-slug`, `fail-template-href-from-slug`, `fail-replace-in-href-attr`) and to `scripts/verify-route-source-fixtures.js`. Without the runner, the fixture lane has no dedicated regression entry point - which is how Check 1 / Check 13 / Check 18 currently stay locked against drift.

**6. Codex does not name the dispatch site; that is where the proven pattern already lives.**

Step 2.6 of `phases/content-extraction.md` already dispatches `county-grouped-cities` from `_navigation-spec.json` in a single-writer pre-pass that emits `src/data/shared/<projection>.json` (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). Naming Step 2.6 as the dispatch site for `service-family-routes` and `location-family-routes` removes ambiguity about who computes the href and when, and prevents implementation from rediscovering the pre-pass. Page assembly stays the importer/prop-passer; content-extraction stays the writer. Codex's brief leaves the writer location implicit.

### Net adjustment to my recommendation

None. The three fork answers stay locked: extend canonical `dataSource` with route-only projections (`service-family-routes`, `location-family-routes`); page assembly remains the broker passing typed `routes` props; `verify-astro-architecture.js` Check 24 plus a sibling `verify-route-source-fixtures.js` runner backed by the seven-fixture set. The route entry shape stays `{ id, slug, label, href, isFeatured? }`. The dispatch site stays Step 2.6.

The Simpler Alternative (skip the canonical projection extension, hand-roll per-blueprint sibling-route fields inside per-route data) remains the legitimate fallback for synthesis if it concludes the projection extension is premature. Once Codex's "separate route-source contract" branch is rejected, both positions converge on roughly the same Simpler Alternative.

### Round 2 (response to Codex's rebuttal addendum)

Codex's rebuttal addendum is materially a convergence: it adopts the canonical `dataSource` route-projection path, page assembly as the only route-prop broker, `verify-astro-architecture.js` Check 24 as the inline-synthesis owner, and HALT-on-unresolvable as the safety net. Two residual claims still need direct answers; everything else can move to synthesis.

**1. "Implementation should not merely add two projection names in prose" misreads my Checklist, not its content.**

Codex's rebuttal lists four required updates - canonical data-source contract, composition contract vocabulary if new projections are legal there, the content-extraction dispatcher, and the fixture harness proving unknown projections and variants still halt. Every item on that list is already a Checklist line in my independent position:

- The contract update is the new `## Route Projections` block in `.claude/docs/canonical-data-sources.md` under the Implementation-phase input contract. That is a contract extension under the existing canonical doc, not a prose mention.
- The composition contract vocabulary requires no separate change. The existing `dataSource: { projection, variant }` already accepts new projection names; the Risks table item on cross-family routes already addresses how a section with multiple route projections enters component props (mapping each projection to a distinct prop key).
- The content-extraction dispatcher addition is the Checklist line that updates `phases/content-extraction.md` Step 2.6, alongside the three named HALT codes (`HALT: UNKNOWN_CANONICAL_PROJECTION`, `HALT: CANONICAL_VARIANT_UNKNOWN`, `HALT: CANONICAL_DATASET_EMPTY`).
- The fixture HALT harness is the seven-fixture set plus the sibling `scripts/verify-route-source-fixtures.js` runner, mirroring the existing `verify-canonical-data-source-fixtures.js` pattern.

Codex's tightening is a reformulation of items the Checklist already locks. Synthesis should adopt the Checklist verbatim rather than carry a parallel restatement of the same scope.

**2. The "labels plus marketing copy" caution conflates anchor text with content body.**

Codex cautions that the route entry shape "should not grow into labels plus marketing copy, images, descriptions, or SEO fields." The locked shape `{ id, slug, label, href, isFeatured? }` already excludes descriptions, images, and SEO meta. `label` in this shape is the anchor's `textContent` - the string the user sees inside `<a>...</a>`. Excluding `label` would force every consumer to recompute the display name from the slug, which is exactly the inline derivation this issue prohibits. The host-codebase reality already accepts the distinction: `county-grouped-cities` entries already carry city display names in production, and that projection has not drifted into a centralized content bundle (`.claude/docs/canonical-data-sources.md`). The boundary is precise: anchor display string yes; body content no. The Risks table item on bundle-drift already commits the fixture lane to rejecting route projection JSON whose entries carry extra keys, so the boundary is verifier-enforced, not aspirational. The genuine prohibited fields Codex names (descriptions, body copy, SEO meta, images) are already outside the locked shape.

### Convergence point

With those two answers, both positions converge on the same synthesis-ready path: extend canonical `dataSource` with the two route-only projections under the locked shape `{ id, slug, label, href, isFeatured? }`; dispatch from Step 2.6 of `phases/content-extraction.md`; page assembly imports the projected file and passes typed `routes` props; `verify-astro-architecture.js` adds Check 24 backed by the dense seven-fixture set and the sibling `verify-route-source-fixtures.js` runner; `verification-gates.json` wires Check 24 BLOCKING in Gate 3; HALT-on-unknown-projection / variant / empty slice remains the safety net. Planning synthesis can proceed without a remaining real fork.

## Addendum Log

- (initial) Placeholder file created during real issue creation.
- (claude initial independent planning position) Recommended extending canonical `dataSource` vocabulary with route-only projections (`service-family-routes`, `location-family-routes`), keeping page-assembly as the broker that passes typed `routes` props, and adding `verify-astro-architecture.js` Check 24 with `test/route-source-fixtures/` coverage. Locked the route entry shape to prevent drift into a centralized multi-page content bundle. Recorded the Simpler Alternative (skip canonical projections, hand-roll per-blueprint).
- (claude planning rebuttal addendum) Held all three fork answers from the independent position. Pushed back on Codex's deferral of the route-source choice, on the "overloading dataSource" framing (the real risk is a parallel route-registry abstraction), on the `page family/type` shape leak, on Babel AST scanning vs. the existing regex-scan pattern in `verify-astro-architecture.js`, on Codex's thin fixture coverage, and on Codex omitting the sibling runner script. Named Step 2.6 of `phases/content-extraction.md` as the dispatch site since Codex's brief leaves the writer location implicit. Rebuttal targeted Codex's independent position only; Codex's rebuttal addendum was still a pending placeholder at the time of writing.
- (claude planning rebuttal addendum - round 2, operator-invoked) Codex's substantive rebuttal addendum is materially a convergence. Answered the two residual claims: (a) Codex's "merely add two projection names in prose" tightening is already covered as separate Checklist items (`canonical-data-sources.md` `## Route Projections` block, the reused `dataSource: { projection, variant }` composition shape, Step 2.6 dispatcher with three HALT codes, the seven-fixture set plus sibling runner); (b) Codex's "labels plus marketing copy" caution conflates anchor `textContent` with content body - the locked shape `{ id, slug, label, href, isFeatured? }` already excludes descriptions, images, and SEO meta, and `label` is the anchor display string that `county-grouped-cities` already carries in production. Both positions now converge on a synthesis-ready path with no remaining real fork.
