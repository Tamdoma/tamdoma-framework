# Seeded Issue

## User Intent Snapshot

A planning skill produced a detailed schema/structured-data specification, but the built website does not implement it. The operator wants two things fixed together: (1) the framework-level **handoff binding** that let a produced planning artifact be silently dropped, including the dedicated build **subphase** that must consume it, and (2) **scope-correct schema implementation** so that local, national, and e-commerce websites each emit the right structured data — not just local. This is a complex, multi-leaf fix: repair the contract bug *and* build the missing per-scope rendering capability.

## Observed Symptom

`test-audit-technical-seo` (planning mode) generated a complete `schema-recommendations` deliverable (self-contained `@graph` architecture with `@id` cross-references). The built site emits none of it — flat, unconnected JSON-LD objects with no `@graph`/`@id`, and whole page classes missing their prescribed entities. Investigation shows the producer is complete for every scope (`schema-recommendation`, `national-schema-recommendation`, `ecommerce-schema-recommendation` all emit `@graph`/`@id`; national and e-commerce include `Product`/`Offer`/`AggregateRating`), but the consumer (`dev-build-astro`) ignores the spec and generates JSON-LD from its own internal library, which:

- is flat (no `@graph`, no `@id`) even for the local case,
- is local-business-flavored (`Organization`, `Article`, `LocalBusiness`/`Plumber`, `FAQPage`),
- has **no scope awareness** and **no e-commerce types at all** (no `Product`, `Offer`, `AggregateRating`, `ItemList`) and no national-scale `WebSite`/`SearchAction`/`areaServed` pattern.

Net effect: local builds get flat, non-spec schema; national and e-commerce builds get essentially wrong or missing schema.

## Expected Behavior

A planning deliverable that the producing skill advertises as feeding development should be *bound to a consumer*: the development skill that emits the corresponding output receives the artifact as a declared input and conforms its output to it — across every supported scope (local, national, e-commerce). A produced-but-never-consumed planning artifact should be impossible to leave silently; either the consumer ingests it or the framework surfaces the dangling deliverable.

## Violated Intent

`test-audit-technical-seo`'s contract states: *"Planning artifacts feed directly to development skills."* This is honored for one artifact and silently broken for another:

- `meta-mapping` **has** a consumer edge — the blueprint prep handoff passes `meta_mapping_path` into `write-content`.
- `schema-recommendations` **has no consumer edge** — no handoff carries it, and the JSON-LD-emitting build skill declares no input to receive it and instead regenerates schema from a generic, scope-blind internal library.

The advertised handoff is asymmetric and partially unbacked, and the consumer's fallback generator is not even scope-complete.

## Why This Is Systemic

1. **Producer advertises a handoff it does not own the binding for.** A skill description can claim "feeds development skills" with no enforced edge that makes it true.
2. **The consumer owns a competing, scope-blind from-scratch generator.** With no input path to the spec, the build skill cleanly produces *generic, local-flavored, flat* schema that shadows the planning spec — no error, just divergence — and cannot represent national or e-commerce structured data at all.
3. **No validation detects an unconsumed deliverable.** Nothing checks that every planning artifact declared as development-feeding is referenced by a downstream consumer input. The drop is invisible at every gate.

Any planning/development skill pair with this shape reproduces the failure; the scope-blindness compounds it for non-local sites.

## Broken Systemic Contract

The framework lacks a **deliverable consumption binding**: when a producing skill declares an artifact as feeding a development skill, there must be an enforced edge — a declared consumer input *and* a blueprint handoff that carries it — plus conformance of the consumer's output to that artifact across all supported scopes. Absent the binding, "feeds development skills" is unverified prose and the consumer's own (incomplete) generator becomes the de facto source of truth. This is a missing/unenforced handoff binding, not a sequencing bug.

## Scope Of The Problem

- The producer→consumer handoff contract between planning-type and development-type skills (the binding + blueprint edge).
- The build skill's **schema subphase**: it must ingest the recommendations and emit self-contained `@graph`/`@id` output instead of regenerating generic schema.
- **Scope-correct rendering** for local, national, and e-commerce — the consumer must render whatever its scope's recommendation specifies, including `Product`/`Offer`/`AggregateRating` and national patterns.
- The validation/gate layer that should flag an advertised development-feeding planning artifact with no consumer reference.
- Reference pattern in evidence: `meta_mapping_path` → `write-content` is the correctly-bound edge to mirror; the producer scope subroutines are already complete and are not in scope to rewrite.

## Recommended Direction

Fix the contract bug **and** build the missing per-scope rendering, in that dependency order. The binding must land first (so the builder can see the spec); the dedicated schema subphase consumes it; then scope conformance is built and verified per website type; a final integration pass proves it end-to-end. The producer scope subroutines are already `@graph`-complete and are treated as the source of truth, not rewritten.

### Issue Series Breakdown

```yaml
series_slug: schema-handoff-and-scope
phases:
  - phase_folder: 01-handoff-binding
    parallelization_claim:
      files_disjoint: "Leaf 1 edits the build skill input contract plus the blueprint handoff template; Leaf 2 adds a new standalone validation surface; no shared files."
      runtime_independent: "Binding wiring and the unconsumed-deliverable gate are built and tested independently."
      acceptance_independent: "Each leaf has its own pass condition (input+edge present; gate fires on missing binding)."
    leaves:
      - leaf_slug: consumer-input-binding
        leaf_file: 01p-consumer-input-binding.md
        summary: "Give the JSON-LD-emitting build skill a declared input for the schema-recommendations artifact and a blueprint handoff that carries it, mirroring the meta_mapping_path edge."
        scope: "dev-build-astro input contract + the orchestrator blueprint handoff template; demote the internal seo-structured-data library to an explicit fallback."
        observed_symptom: "The build skill declares no input for schema-recommendations and regenerates schema from its internal library, so the spec is dropped."
        expected_behavior: "The build skill accepts schema_recommendations_path as a declared input and a blueprint handoff passes it; the internal library is used only when the artifact is absent."
        recommended_direction: "Add the consumer input key, add the blueprint handoff edge, and mark the internal structured-data library as fallback-only."
        acceptance_criteria: "Build skill declares the schema-recommendations input; a blueprint handoff carries it; absence-only fallback is documented and enforced."
        constraints_and_exclusions: "Do not rewrite producer scope subroutines; do not regress the existing meta_mapping_path edge."
      - leaf_slug: unconsumed-deliverable-gate
        leaf_file: 02p-unconsumed-deliverable-gate.md
        summary: "Add a validation gate that fails or warns when a planning artifact advertised as development-feeding is not referenced by any consumer input in the active blueprint."
        scope: "A new validation/gate surface in the framework's validation layer."
        observed_symptom: "A produced planning artifact with no consumer reference passes every gate silently."
        expected_behavior: "The gate detects an advertised development-feeding artifact with no downstream consumer and surfaces it as a contract violation."
        recommended_direction: "Enumerate advertised development-feeding planning artifacts and assert each is referenced by some consumer input; fail/warn otherwise."
        acceptance_criteria: "Gate fires on the current unbound schema-recommendations case and passes once the binding from leaf 1 exists."
        constraints_and_exclusions: "Detection only; the gate does not auto-wire bindings or mutate skills."
  - phase_folder: 02-schema-subphase
    dependency_barrier: "Requires the consumer input binding from 01-handoff-binding."
    parallelization_claim:
      files_disjoint: "Single leaf; owns the build skill's schema definition subphase exclusively."
      runtime_independent: "Single leaf."
      acceptance_independent: "Single leaf."
    leaves:
      - leaf_slug: graph-id-renderer
        leaf_file: 03s-graph-id-renderer.md
        summary: "Split the build skill's Schema definition step into a dedicated subphase that ingests the recommendations and emits self-contained @graph/@id JSON-LD, scope-agnostic and data-driven from the spec."
        scope: "dev-build-astro phase 5.1a 'Schema definition' -> dedicated subphase that reads schema_recommendations and renders the @graph faithfully."
        observed_symptom: "Schema is generated inline from a generic library, producing flat, unconnected entities with no @graph/@id."
        expected_behavior: "A focused subphase reads the spec and emits one @graph block per page with resolving @id cross-references, conformant to the recommendation."
        recommended_direction: "Introduce the subphase, give it the recommendations input and bounded context, and render the @graph structure verbatim from the spec."
        acceptance_criteria: "Rendered pages emit a single @graph with @id cross-references that match the supplied recommendation; no placeholder tokens."
        constraints_and_exclusions: "Scope-agnostic renderer only; per-scope entity coverage is verified in 03-scope-conformance. No producer changes."
  - phase_folder: 03-scope-conformance
    dependency_barrier: "Requires the @graph/@id renderer subphase from 02-schema-subphase."
    parallelization_claim:
      files_disjoint: "Each leaf owns one scope's recommendation fixtures and acceptance; the shared renderer is read-only here."
      runtime_independent: "Local, national, and e-commerce conformance are verified independently."
      acceptance_independent: "Each scope has its own per-scope rendered-output acceptance."
    leaves:
      - leaf_slug: local-scope-schema
        leaf_file: 04p-local-scope-schema.md
        summary: "Verify and complete end-to-end local-scope schema rendering from schema-recommendation through the renderer to the built page."
        scope: "Local scope: LocalBusiness subtype, Service, WebPage, BreadcrumbList entities in one @graph."
        observed_symptom: "Local builds emit flat, non-spec schema; service-area hub and city pages omit Service entities."
        expected_behavior: "Local pages emit the full @graph/@id entity set the local recommendation specifies."
        recommended_direction: "Drive the renderer from the local recommendation and add a local-scope conformance fixture."
        acceptance_criteria: "Local rendered output matches the local recommendation's entity set and @id graph."
        constraints_and_exclusions: "Local scope only; no producer-subroutine rewrite."
      - leaf_slug: national-scope-schema
        leaf_file: 05p-national-scope-schema.md
        summary: "Build and verify national-scope schema rendering (Organization/WebSite scale, national areaServed) from national-schema-recommendation."
        scope: "National scope: WebSite/SearchAction, Organization, national areaServed and Product/AggregateRating where specified."
        observed_symptom: "The consumer has no national pattern; national builds emit local-flavored or missing schema."
        expected_behavior: "National pages emit the @graph/@id entity set the national recommendation specifies."
        recommended_direction: "Drive the renderer from the national recommendation and add a national-scope conformance fixture."
        acceptance_criteria: "National rendered output matches the national recommendation's entity set and @id graph."
        constraints_and_exclusions: "National scope only; no producer-subroutine rewrite."
      - leaf_slug: ecommerce-scope-schema
        leaf_file: 06p-ecommerce-scope-schema.md
        summary: "Build and verify e-commerce-scope schema rendering (Product, Offer, AggregateRating, ItemList) from ecommerce-schema-recommendation."
        scope: "E-commerce scope: Product/Offer/AggregateRating and collection ItemList in one @graph."
        observed_symptom: "The consumer has no e-commerce types at all; e-commerce builds emit no Product/Offer schema."
        expected_behavior: "E-commerce pages emit the @graph/@id entity set the e-commerce recommendation specifies."
        recommended_direction: "Drive the renderer from the e-commerce recommendation and add an e-commerce-scope conformance fixture."
        acceptance_criteria: "E-commerce rendered output matches the e-commerce recommendation's entity set and @id graph."
        constraints_and_exclusions: "E-commerce scope only; no producer-subroutine rewrite."
  - phase_folder: 04-integration
    is_integration_phase: true
    dependency_barrier: "Requires all scope-conformance leaves."
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    leaves:
      - leaf_slug: cross-scope-build-verify
        leaf_file: 07s-cross-scope-build-verify.md
        summary: "End-to-end: build all three scopes, verify rendered @graph/@id and scope entities, prove the unconsumed-deliverable gate fires, and confirm the meta_mapping edge is un-regressed."
        scope: "Cross-scope build verification plus gate-fires proof and meta-mapping regression check."
        observed_symptom: "No end-to-end check that a delivered schema spec survives to the rendered output across scopes."
        expected_behavior: "All three scopes render spec-conformant schema; the gate fires on a deliberately unbound artifact; meta-mapping still flows."
        recommended_direction: "Run builds for each scope, assert rendered schema against recommendations, and run the gate and meta-mapping regression checks."
        acceptance_criteria: "All scopes pass rendered-schema conformance; gate proven to fire and clear; meta_mapping_path edge intact."
        constraints_and_exclusions: "Verification and integration only; no new feature work introduced here."
```

## Acceptance Criteria

- Every planning artifact advertised as development-feeding has a declared consumer input key and a blueprint handoff carrying it; the binding is checkable, not prose-only.
- The build skill ingests the schema-recommendations artifact in a dedicated schema subphase and emits self-contained `@graph`/`@id` output conformant to the spec when the artifact is supplied.
- Local, national, and e-commerce builds each emit the structured data their scope's recommendation specifies (including `Product`/`Offer`/`AggregateRating` for e-commerce).
- The build skill's internal structured-data library is demoted to an explicit fallback used only in the artifact's absence.
- A validation gate fails or warns when an advertised development-feeding planning artifact is not referenced by any consumer input in the active blueprint.
- The existing `meta_mapping_path` → content edge remains intact and is documented as the canonical pattern.

## Constraints And Exclusions

- **Out of scope:** the one-off local remediation of this specific website's structured data (rebuilding its `seo.ts`, wiring its page templates). That is downstream app work tracked separately, not part of this systemic fix.
- **Out of scope:** rewriting the producer scope subroutines — they already emit complete `@graph`/`@id` specs for all three scopes and are the source of truth.
- Do not solve this by reordering phases — sequencing is already correct; the defect is a missing binding plus missing scope-aware rendering, not a wrong order.
- Preserve the existing working `meta_mapping_path` edge as the template; do not regress it.

## Sanitized Evidence Summary

- A planning skill advertises that its artifacts "feed directly to development skills," but only one of its two development-feeding artifacts has a consumer edge in the blueprint; the schema spec is produced to disk and never referenced by any consumer.
- The development skill that emits structured data declares no input for the schema spec and generates it from a generic, scope-blind internal library that lacks `@graph`/`@id` and has no e-commerce or national schema types.
- The producer's per-scope specs (local, national, e-commerce) are already `@graph`/`@id`-complete, so the gap is entirely on the consumer + binding side.
- No validation gate detects that an advertised development-feeding planning artifact has no downstream consumer, so the drop is invisible end to end.

## Grounding Anchors

- .claude/skills/test-audit-technical-seo/SKILL.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md
- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/workflow/orchestrator/parallel.md
- .claude/docs/reference-index.md

## Doc/Code Tensions

- `test-audit-technical-seo/SKILL.md` claims "Planning artifacts feed directly to development skills." Live surfaces diverge: `parallel.md` binds `meta_mapping_path` into `write-content` (honored), but no blueprint handoff or `dev-build-astro` input key carries `schema-recommendations` (unbacked). The doc states a universal contract the code honors only partially.
- `dev-build-astro`'s `libraries/seo-structured-data.md` presents a from-scratch JSON-LD generator (flat, local-flavored, no e-commerce/national types) as the build's schema source, with no reference to any upstream recommendation — contradicting both the producer's "feeds development" promise and the producer's own `@graph`/`@id`, `Product`/`Offer` scope coverage.
