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

Pending rebuttal addendum. The rebuttal pass runs after Claude's independent planning position exists.

## Addendum Log

- (initial) Codex independent planning position written during real issue creation.
