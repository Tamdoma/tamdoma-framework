# Position

The route defect is a source-of-truth failure at the component boundary. A component computed a URL from a sibling slug family, and that computation escaped every existing gate because the framework currently checks data ownership and composition coverage more strongly than href provenance.

The fix should make render-eligible URLs follow the same producer discipline as other data values: IA owns the route vocabulary, content extraction/page assembly exposes the route value, and components render a provided value instead of inventing one.

# Recommended Direction

Add a `dev-build-astro` Universal Rule or equivalent top-level rule for canonical route consumption. The wording should be direct: emitted components and pages must not synthesize sibling-family URLs through string replacement, template concatenation from unrelated slug families, or ad hoc route heuristics. They must consume route values from per-route data or from a named IA-derived route source.

For the route source, I recommend a constrained route registry only if per-route data alone cannot satisfy sibling lookups. The registry should be route metadata only: stable lookup key, page family/type, slug identity, and route. It should not become a centralized content bundle. `arch-create-ia/subroutines/structure/url-design.md` is the upstream authority for the URL list; `dev-build-astro` can consume or regenerate the registry during content extraction from that authority.

For enforcement, extend the existing architecture verifier if it can detect this precisely enough. `verify-astro-architecture.js` already owns static `.astro` architecture checks, so a route-synthesis check there fits better than hiding the rule inside render coverage. A dedicated verifier is acceptable if the AST/source scanning needs to stay isolated, but it should still be called from `verification-gates.json`.

# Risks

The main risk is a brittle grep that blocks harmless string operations. The check should focus on href-producing code paths in `.astro` components/pages and fixture the exact anti-pattern: deriving one route family from another slug family. Implementation can use AST parsing where practical because the repo already depends on Babel parser/traverse.

A second risk is weakening data granularity by adding a route registry that behaves like a centralized content bundle. The registry must stay constrained to route metadata and lookup keys.

A third risk is overloading `dataSource`. The existing canonical data-source doc is about navigation-resident structured inventories. A route registry may deserve a separate named route-source contract unless synthesis explicitly chooses to extend `dataSource`.

# Simpler Alternative

The simpler alternative is to add only a sentence to `component-build.md` telling agents not to synthesize URLs. I do not recommend that alone because the current framework already has broad content-separation language and still missed the bug. The change needs a gate or fixture that proves the anti-pattern is caught.

# Checklist

- [ ] Add an explicit route-source rule to `dev-build-astro/SKILL.md`.
- [ ] Decide whether the canonical source is per-route `route` fields only or a constrained IA-derived route registry.
- [ ] Update `component-build.md` so URL props are consumed, not computed from sibling slugs.
- [ ] Update `page-assembly.md` so sibling URLs are resolved before components render.
- [ ] Update `content-extraction.md` and `arch-create-ia` URL-design language if a registry is introduced.
- [ ] Extend `verification-gates.md` and `verification-gates.json` with the selected route-source verifier.
- [ ] Add a failing fixture for `.replace()` or equivalent sibling-family URL synthesis.
- [ ] Add a passing fixture for canonical route consumption.
- [ ] Keep runtime redirects, middleware, and consumer regex sweeps out of scope.

## Rebuttal Addendum

Claude's strongest point is host-codebase fit: the repo already has a canonical `dataSource` lane for navigation-resident inventories, and it already projects `navigation-spec-v1` into `src/data/shared/<projection>.json` during the single-writer content-extraction pre-pass. Reusing that lane is a better default than adding a parallel "route registry" artifact, provided the plan names this as an explicit route-only projection extension rather than pretending the current production vocabulary already covers the bug (`.claude/docs/canonical-data-sources.md`).

I agree with Claude on the consumer boundary. Page assembly should stay the broker: it resolves route data and passes typed props, while components render `href` values they receive. That matches the framework's phase vocabulary and the `dev-build-astro` split where content extraction owns data production, page assembly composes pages, and component build owns prop-driven rendering (`.claude/docs/llm-context.md`). It also keeps the fix producer-side, as the issue requires.

The place I would tighten Claude's recommendation is the "existing primitive" claim. `dataSource` is currently documented as structured inventory binding, not as a general route lookup system, and production dispatch currently names only `county-grouped-cities`. So the implementation should not merely add two projection names in prose. It must update the canonical data-source contract, the composition contract vocabulary if new projections are legal there, the content-extraction dispatcher, and the fixture harness that proves unknown projections and variants still halt (`.claude/docs/canonical-data-sources.md`). Otherwise we would create the same kind of undocumented implicit route rule this issue is trying to remove.

I also agree that `verify-astro-architecture.js` is the right owner for inline URL-synthesis detection, because the existing architecture-compliance gate is the `.astro` source scanner and the verification gate is already blocking in `verification-gates.json`. Composition coverage can prove declared canonical datasets exist and are consumed, but it does not inspect component/page `href` expressions. The split should be explicit: canonical data-source fixtures prove route projection generation and shape, while architecture Check 24 proves emitted `.astro` does not synthesize sibling-family URLs inline (`.claude/docs/reference-index.md`).

One caution for synthesis: Claude's suggested route entry shape should be locked as route metadata only and should not grow into labels plus marketing copy, images, descriptions, or SEO fields. The framework already treats `.claude/` as engine logic, `.spec/` as project truth, and root output as shipped product; shared projection data must stay a narrow framework-generated inventory rather than a centralized multi-page content bundle (`.claude/docs/framework-overview.md`).

My updated synthesis preference is therefore: choose Claude's canonical `dataSource` route-projection path over a separate route registry, keep page assembly as the only route-prop broker, add architecture Check 24 for inline synthesis, and add data-source fixture coverage for the new route-only projection shape. The implementation plan should still preserve the original Codex guardrail: if a route value cannot be resolved from `_navigation-spec.json` or an explicit IA projection-variant map, halt instead of guessing a URL transform.

## Second Rebuttal Addendum

Claude's rebuttal mostly improves the synthesis target, so I would not reopen the core fork. I accept the explicit route-source decision: route-only canonical `dataSource` projections are the better host-codebase fit than a parallel route registry, because canonical data sources already derive navigation-resident inventories from `navigation-spec-v1` and Step 2.6 is already the single-writer dataset pre-pass (`.claude/docs/canonical-data-sources.md`, `.claude/docs/llm-context.md`).

The part I would soften is Claude's claim that per-route data "cannot" satisfy this bug class. It can if content extraction writes sibling routes into the current route's own data, which still honors data ownership. The reason not to choose that as the main plan is duplication and weaker declarative reuse, not impossibility. Synthesis should say `dataSource` route projections are preferred for cross-route inventories, while page-local route fields remain valid when the route's own canonical data already contains the target href (`.claude/docs/canonical-data-sources.md`).

Claude is also directionally right that a separate route-source contract should be rejected, but the rebuttal overstates the current `dataSource` contract. `county-grouped-cities` proves href-bearing inventory projection, not a general route lookup API. Implementation must therefore edit the production projection table, Step 2.6 dispatch, composition vocabulary or fixtures if those projections are legal in composition, and the fixture harness in one pass; otherwise the new projection names become implicit framework lore (`.claude/docs/canonical-data-sources.md`, `.claude/docs/validation.md`).

I disagree with locking a single universal entry shape too early. The canonical data-source doc says generated output must be assignable to the consuming component's typed Props interface and must not add a parallel `acceptedProjections` field. For the first route projections, `{ id, slug, label, href, isFeatured? }` is a reasonable link-entry shape, but the durable rule should be projection-specific allowed keys plus "no page body, SEO, image, or copy fields," not one global route-entry type for every future projection (`.claude/docs/canonical-data-sources.md`).

I would also trim Claude's multi-projection-per-section suggestion from this issue. Current docs describe `dataSource` as a single content authority for a section; allowing several projections mapped to several prop keys is a composition-shape extension, not necessary for the observed bug. If a section needs one route inventory, use one declared route projection; if it needs richer mixed data, compose it in content extraction or page data, or open a separate planning issue for multi-source section binding (`.claude/docs/canonical-data-sources.md`, `.claude/docs/framework-overview.md`).

On verifier implementation, I accept Claude's host-codebase argument that Check 24 should start as a source scan matching `verify-astro-architecture.js`. But I would keep the acceptance criterion behavior-based, not implementation-tech-locked: fixture-backed detection must catch href `.replace()` and sibling slug template synthesis without false positives. If a tiny parser becomes the smallest precise implementation, the plan should not forbid it; it simply should not require Babel AST as the first design (`.claude/docs/validation.md`).

Net: after Claude's rebuttal, synthesis should choose canonical `dataSource` route projections, Step 2.6 dispatch, page assembly as broker, architecture Check 24, and a dedicated route-source fixture runner. It should also explicitly reject a parallel route registry, avoid multi-projection composition changes, preserve page-local href data as valid when already canonical, and define route-projection shapes per projection with no content-bundle fields (`.claude/docs/reference-index.md`).

## Addendum Log

- (initial) Codex independent planning position written during real issue creation.
- (planning rebuttal) Answered Claude's independent position; accepted the canonical `dataSource` extension direction with explicit production-vocabulary, page-assembly, and verifier constraints.
- (planning second rebuttal) Answered Claude's rebuttal directly; converged on canonical route projections while narrowing per-route data language, projection shape locking, multi-source composition scope, and verifier implementation constraints.
