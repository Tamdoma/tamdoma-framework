# Position

This leaf should proceed as a verifier-gate planning issue, not as a renderer or producer change. The renderer contract has already moved to Phase 12 SEO through `schema-graph-rendering.md`, and that contract explicitly says the bound `schema_recommendations_path` artifact owns the `@graph` content while the builder owns consumption, token resolution, same-page `@id` preservation, and safe emission (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). The conformance gate should therefore verify the observable output of that contract across local, national, and e-commerce scope fixtures, while leaving the renderer and producer recommendation subroutines untouched.

The planning brief is correct to collapse the former three scope leaves into one issue. The shared risk is not that local, national, and e-commerce need three different gate mechanisms; the shared risk is that a scope-blind regression can pass because `dev-build-astro` historically had a local-business-flavored structured-data guide and no blocking conformance check for national or e-commerce JSON-LD (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`). One verifier can cover all three if each fixture declares the expected graph facts for its scope and the script applies the same contract checks to every rendered page.

The gate should be strict about graph contract facts, but not attempt to become a Schema.org semantic validator. It should parse rendered HTML, extract JSON-LD scripts, assert the bound-graph branch emits exactly one parseable object with `@context` and `@graph`, assert no residual producer tokens remain, assert every referenced `@id` resolves within the same page graph, and compare required per-scope entity facts against fixture expectations. That matches the renderer contract and producer recommendation docs without duplicating the producer template catalog inside the verifier (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`).

The registered gate should accept the normal build-gate inputs rather than inventing a separate runtime lane. `verification-gates.json` already supports script gates with placeholder args such as `${project_path}`, `${composition_maps_path}`, and `${analytics_config_path}`; this leaf should add `schema-conformance` with `${project_path}` and `${schema_recommendations_path}` so bound builds are checked and no-binding builds can report that the gate is not applicable without treating generic-library JSON-LD as passing spec conformance (`.claude/skills/dev-build-astro/verification-gates.json`). The script should also have a fixture/self-test lane, following the existing `verify-consent-lifecycle.js` pattern of positive and negative fixtures, so framework verification proves the gate bites before it is trusted in live builds (`.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`, `package.json`).

The plan's one weak spot is the phrase "rendered fixtures directly" versus "built `dist/**/*.html`." I would resolve it as both, with one script and no parallel validator. In live gate mode, the script scans the project's built `dist/**/*.html` and compares against the bound recommendation/expectation data passed through `schema_recommendations_path`. In self-test mode, the same script reads fixture projects under `scripts/fixtures/schema-conformance/`, where each case contains small `dist/**/*.html` files plus expected graph facts. That keeps CI deterministic without weakening the real gate's responsibility to inspect built output.

# Recommended Direction

Implement a single `verify-schema-conformance.js` gate with two explicit modes:

1. Live gate mode: `node scripts/verify-schema-conformance.js <project_path> --schema-recommendations-path <schema_recommendations_path>`.
2. Self-test mode: `node scripts/verify-schema-conformance.js --self-test`.

In live mode, when `schema_recommendations_path` is supplied, the script should read built HTML from `<project_path>/dist`, extract JSON-LD, and validate it against the expected graph facts derived from the bound recommendation artifact. When `schema_recommendations_path` is empty, the script should pass with a clear "not applicable: no schema recommendations binding" status because the no-binding branch uses `seo-structured-data.md` as generic fallback, not as a scope-conformance target (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). It should fail when a bound path is supplied but unreadable, because the renderer contract already defines that as `SCHEMA_SPEC_UNCONSUMED`.

Use fixture data that states expected graph facts, not a second copy of the entire producer template catalog. A good fixture shape is:

- `project/dist/<route>/index.html` or `project/dist/index.html`: minimal built HTML with the emitted JSON-LD.
- `schema-recommendations.json`: the bound recommendation/expectation source for the fixture.
- `expected.json`: route-keyed assertions such as required `@type` values, required `@id` definitions, required `@id` references, required properties by path when they matter, and forbidden residual token patterns.

The required fixture matrix should include:

- `local-pass`: local graph with a specific LocalBusiness subtype, `Service`, `WebPage`, and `BreadcrumbList`, including service-area hub/city service entities.
- `national-pass`: national graph with `Organization`, `WebSite` plus `SearchAction` when specified, `WebPage`/breadcrumb coverage, national `areaServed` where specified, and `Product` or `AggregateRating` only where the national recommendation requires it.
- `ecommerce-pass`: e-commerce graph with `Product`, nested `Offer`, conditional `AggregateRating`, category or collection `ItemList`, and breadcrumbs.
- `missing-entity-fail`: omits a required scope entity.
- `wrong-scope-fail`: emits local-only schema for a national or e-commerce fixture.
- `dangling-id-fail`: references an `@id` not defined in the same page graph.
- `residual-token-fail`: leaves a `[Token]` placeholder in emitted JSON-LD.
- `double-jsonld-fail`: emits both the bound graph and a fallback library JSON-LD block for the same page.

Register the gate in `.claude/skills/dev-build-astro/verification-gates.json` as blocking on the development phase, document it in `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`, and add a package-script self-test so `framework:verify` exercises the fixture matrix. The current package scripts already include fixture runners for similar framework checks, so adding `test:schema-conformance` is the local pattern for durable coverage (`package.json`).

The implementation plan should preserve the renderer read-only boundary. It can inspect `schema-graph-rendering.md` and producer recommendation docs to derive expected assertions, but it should not edit `whole-skill-default.md`, `schema-graph-rendering.md`, or producer subroutines unless synthesis later discovers an actual doc/code tension. The current live surfaces already reflect the Phase 12 renderer correction from the prior leaf (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`).

# Risks

The largest risk is accidentally creating a second source of truth. If fixtures copy whole producer templates and the verifier compares complete graph equality, the gate will freeze old producer recommendations instead of validating the renderer contract. Keep fixtures assertion-oriented: required entities, required `@id` definitions/references, token absence, script count, parseability, and selected scope-critical properties.

The second risk is making the gate pass in normal runs without proving anything. A self-test-only script would satisfy fixture CI but leave built output unguarded. The gate must be registered against `dev-build-astro` and run against built `dist/**/*.html` when `schema_recommendations_path` is bound (`.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`).

The third risk is over-validating Schema.org. The gate should not try to decide every Google-rich-result nuance, validate remote Schema.org vocabulary, or infer business eligibility. Those decisions belong to the producer recommendation subroutines. This gate's job is narrower: prove the renderer emitted the graph the recommendation specified for the active scope.

The fourth risk is mishandling national and e-commerce `@id` architecture. The local producer doc requires self-contained page graphs, while the national and e-commerce docs describe homepage-only `Organization` and `WebSite` conventions plus per-page references (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`). The verifier should enforce same-page reference resolution only for references that the rendered graph actually makes, and its expected fixtures should encode the scope-specific graph shape instead of assuming local-business compact organization rules apply everywhere.

The fifth risk is drift in verification documentation. `validation.md` currently says producer-consumer live enforcement is staged for `05s-cross-scope-build-verify`; this leaf should not claim that cross-scope build verification is done here. This leaf adds the schema-conformance gate and fixture proof; the downstream `05s` leaf can validate the whole cross-scope build path (`.claude/docs/validation.md`, `issues/open/schema-handoff-and-scope/SERIES.md`).

# Simpler Alternative

The simplest acceptable alternative is a fixture-only verifier that does not register as a live `dev-build-astro` gate yet. I do not recommend it because the issue's acceptance criteria explicitly call for a registered blocking gate, and the existing verification-gate registry is already the right extension point.

I would only accept the simpler path if implementation discovers that `verification-gates.json` cannot receive `schema_recommendations_path` through placeholder args. Even then, the fallback should be to record the exact blocker in the implementation plan and leave the live-gate registration for `05s-cross-scope-build-verify`, not to silently ship a self-test-only gate as if it met this leaf.

# Checklist

Planning synthesis should make these decisions explicit:

- [ ] Resolve the open "dist scan vs rendered fixtures" fork as one script with live gate mode plus self-test fixture mode.
- [ ] Keep the renderer, producer subroutines, input binding, and blueprint edges out of scope unless a direct doc/code mismatch is found.
- [ ] Define the fixture expectation format before implementation starts.
- [ ] Require positive local, national, and e-commerce cases plus negative missing-entity, wrong-scope, dangling-`@id`, residual-token, and double-JSON-LD cases.
- [ ] Register `schema-conformance` in `verification-gates.json` with `project_path` and `schema_recommendations_path` args.
- [ ] Add a package script, preferably `test:schema-conformance`, and wire it into `framework:verify`.
- [ ] Document the gate in `verification-gates.md` and `.claude/docs/validation.md` without claiming the downstream `05s` integration build leaf is complete.

Implementation should verify these concrete outcomes:

- [ ] Bound fixtures fail when `schema_recommendations_path` is unreadable.
- [ ] No-binding fixture or live mode passes as "not applicable" without treating fallback JSON-LD as spec conformance.
- [ ] Every extracted JSON-LD object parses with `JSON.parse`.
- [ ] Bound pages emit exactly one JSON-LD graph object for the conformance branch.
- [ ] The graph has `@context: "https://schema.org"` and an array-valued `@graph`.
- [ ] Every route-level expected `@type` is present.
- [ ] Every route-level expected `@id` is defined.
- [ ] Every `{"@id": "..."}` reference inside the graph resolves to a defined entity when the fixture expects same-page resolution.
- [ ] No emitted graph contains `[Token]`-style residual placeholders.
- [ ] Negative fixtures fail with specific finding codes that name the route and missing/mismatched fact.
- [ ] `bun run test:schema-conformance` passes.
- [ ] `bun run framework:verify` passes after the new test is wired.

## Rebuttal Addendum

Claude's position improves the implementation shape in three places and I would fold those improvements into synthesis.

First, Claude is right that the closest live precedent is `analytics-id-presence`, not just `consent-lifecycle`: it scans shipped `dist/**/*.html`, carries an in-script `--self-test` fixture lane, is registered as a blocking `development` gate, and is wired into `framework:verify` through `test:analytics-id-gate` (`.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`, `.claude/skills/dev-build-astro/verification-gates.json`, `package.json`). My independent position already wanted one script with live mode plus self-test mode, but Claude's precedent is more exact and should become the named pattern in the synthesized plan.

Second, Claude is right to make the fixture expectation format descriptor-driven. My position said fixtures should contain expected graph facts and should not copy the full producer template catalog; Claude states the sharper rule: the gate itself must not contain a local/national/ecommerce table. Required `@type`, required `@id`, and route/page-type expectations should come from per-fixture descriptors, while the generic checker only knows how to parse JSON-LD, collect graph entities, compare declared facts, skip noindex routes, and resolve same-page `@id` references (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`). That closes the two-sources-of-truth risk better than my wording did.

Third, Claude correctly identifies two missing planning surfaces: `.claude/docs/reference-index.md` and the `package.json` self-test wiring. The configured drift audit uses `grounding.indexed_scopes` from `issues/config.yaml`, and `framework:verify` already runs `docs:audit-drift`; new files under `.claude/skills/dev-build-astro/scripts/` and `scripts/fixtures/` need index coverage following the existing gate rows (`issues/.scripts/audit-reference-index-drift.ts`, `.claude/docs/reference-index.md`, `package.json`). The synthesis should add reference-index updates to deliverables and acceptance, not treat them as incidental cleanup.

I would push back on one part of Claude's recommendation: registering the live gate with only `args: ["${project_path}"]` is too weak for the issue's original "from recommendation through renderer to built page" contract. The live gate should still accept `--schema-recommendations-path ${schema_recommendations_path}` when the gate runner can supply it, because the bound/unbound distinction is the renderer contract's key branch (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). Descriptor fixtures are the right self-test authority, but live conformance should fail a declared unreadable binding instead of silently becoming an output-only "whatever descriptor was bundled elsewhere" check. If implementation proves that `verification-gates.json` cannot pass this placeholder, the plan should record that exact blocker and fall back to output-only live registration plus descriptor self-tests as a scoped compromise.

I would also narrow Claude's "every `@id` reference resolves on the same page" statement to the renderer contract's emitted-page invariant. The local producer requires fully self-contained page graphs; national and ecommerce docs define homepage-only `Organization`/`WebSite` conventions for some entities, while the renderer leaf says emitted pages must define every `@id` they actually reference within that page's graph (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`). Synthesis should enforce same-page resolution for references present in emitted JSON-LD, but should not force every national/ecommerce homepage-only entity to appear on every inner-page descriptor unless that descriptor references it.

Net: adopt Claude's descriptor-driven scanner, noindex skip, analytics-id self-test precedent, reference-index updates, and package-script wiring. Preserve Codex's live binding argument and exact one-script/two-mode shape, with `schema_recommendations_path` passed when the registry can provide it. That merged path is lower drift than either position alone.

### Rebuttal Of Rebuttal Addendum

Claude's second pass removes the only material uncertainty around the live gate signature. The posttool gate runner substitutes any `${key}` from `handoff.inputs` and filters absent values, so `--schema-recommendations-path ${schema_recommendations_path}` can use the same generic mechanism already used by `analytics_config_path` without new hook machinery (`.claude/hooks/posttool/posttool-skill.ts`, `.claude/skills/dev-build-astro/verification-gates.json`). That means synthesis should make the two-arg live gate mandatory: project path plus recommendation path when bound, empty recommendation path as an explicit not-applicable branch, and declared-but-unreadable recommendation path as a conformance failure matching `SCHEMA_SPEC_UNCONSUMED` (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`).

Claude is also right to correct the "union every JSON-LD block" phrasing from its independent position. The bound renderer contract says one emitted page graph lives in exactly one JSON-LD script, so the gate should fail multiple JSON-LD blocks in the bound branch rather than unioning them into a pass (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). That keeps the `double-jsonld-fail` fixture from becoming cosmetic and proves fallback JSON-LD did not leak beside the bound graph.

On the two points Claude says it is holding, Codex already agrees and synthesis should treat them as resolved requirements, not live disagreement. `noindex` routes should skip rich-schema entity assertions because the e-commerce recommendation marks FUNCTIONAL pages `noindex` with no rich schema, and the closest existing dist gate already skips noindex records through the shared meta-slice path (`.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`, `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`). Reference-index rows are likewise mandatory because `docs:audit-drift` uses `grounding.indexed_scopes` and sibling gate rows already index both scripts and fixture corpora; the implementation checklist should include the new script row, fixture-corpus row, umbrella row update, and `verification-gates.json` row update (`issues/config.yaml`, `issues/.scripts/audit-reference-index-drift.ts`, `.claude/docs/reference-index.md`).

Net after the extra round: there is no remaining planning fork that needs another debate loop. The synthesized plan should require one descriptor-driven gate script with live and self-test modes, a two-arg live registration, exactly-one-bound-block enforcement, noindex skip behavior, recommendation-derived live expectations, descriptor-derived self-test expectations, the combined negative fixture set, `package.json` self-test wiring, docs updates, and reference-index coverage. The only implementation-time fallback to record is if the runner cannot supply `schema_recommendations_path` in a real handoff despite the hook resolver supporting it; that would be a discovered integration blocker, not the default plan.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- Codex independent planning position written on 2026-06-27 after reading the planning brief, series state/index, configured grounding docs, the prior renderer leaf synthesis, the live Phase 12 renderer contract, producer scope recommendation docs, existing gate scripts, gate registry, validation docs, and package verification scripts. The peer consultant file was not read.
- Codex planning rebuttal addendum written on 2026-06-27 after reading the planning brief, Codex independent position, Claude's independent position only, configured grounding docs, gate registry/scripts, reference-index drift audit, producer scope recommendation docs, validation docs, package verification scripts, and the prior renderer contract.
- Codex rebuttal-of-rebuttal addendum written on 2026-06-27 after the operator explicitly requested a deeper debate pass; read both consultant files including Claude's rebuttal, then confirmed the hook placeholder resolver, gate registry, renderer contract, noindex precedent, reference-index drift audit, package verification wiring, and scope recommendation docs.
