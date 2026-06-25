# Planning Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `03-scope-conformance`
Issue root: `issues/open/schema-handoff-and-scope/03-scope-conformance/04s-multi-scope-conformance/`

## User Intent Snapshot

Verify and complete end-to-end schema rendering for all three scopes (local, national, e-commerce) from each scope's recommendation through the renderer to the built page, proven by a registered schema-conformance verifier gate plus per-scope fixtures.

- **Requested change:** Add a schema-conformance verifier script and three per-scope fixtures (local, national, e-commerce) that assert the renderer emits the entity set and `@id` graph each scope's recommendation specifies; register the gate in `dev-build-astro`'s verification gates.
- **Outcome sought:** Local, national, and e-commerce builds each emit the structured data their scope's recommendation specifies — including `Product`/`Offer`/`AggregateRating` for e-commerce and the `WebSite`/`SearchAction`/national `areaServed` pattern for national — checkable deterministically in CI.
- **Why this matters now:** The current generator is local-business-flavored only and has no e-commerce or national types at all (`seo-structured-data.md`), so national and e-commerce builds emit essentially wrong or missing schema. The renderer leaf makes rendering data-driven; this leaf proves it across every scope.
- **Constraints and exclusions:** No producer-subroutine rewrite. The renderer (leaf `03s`) is read-only here. Framework-only — conformance is proven by fixtures and a verifier gate, not by rebuilding real client sites (operator-locked).
- **Decision trigger:** Depends on the `@graph`/`@id` renderer from leaf `03s`; this leaf is the dependency barrier for integration.

## Observed Symptom

Local builds emit flat, non-spec schema; national and e-commerce builds emit local-flavored or missing schema with no `Product`/`Offer`/`Organization`-scale entities.

Per-scope evidence (carried forward from the parent seed's three scope leaves, now collapsed):
- **Local:** flat, non-spec schema; service-area hub and city pages omit `Service` entities.
- **National:** the consumer has no national pattern; national builds emit local-flavored or missing schema (no `WebSite`/`SearchAction`, no national `areaServed`).
- **E-commerce:** the consumer has no e-commerce types at all; e-commerce builds emit no `Product`/`Offer`/`AggregateRating`/`ItemList` schema.

## Expected Behavior

Each scope's pages emit the `@graph`/`@id` entity set that scope's recommendation specifies, and a registered verifier gate proves it.

Full observable end state per scope:
- **Local:** `LocalBusiness` subtype, `Service`, `WebPage`, `BreadcrumbList` entities in one `@graph`, with `Service` entities present on service-area hub and city pages.
- **National:** `WebSite`/`SearchAction`, `Organization` at national scale, national `areaServed`, and `Product`/`AggregateRating` where the national recommendation specifies them.
- **E-commerce:** `Product`, `Offer`, `AggregateRating`, and collection `ItemList` in one `@graph`.
- A schema-conformance verifier gate scans rendered output and fails on missing or mismatched entities for the active scope; it passes when rendered output matches the recommendation's entity set and `@id` graph.

## Scope Of The Leaf

A schema-conformance verifier script plus three per-scope recommendation fixtures and their expected rendered-output assertions; the shared renderer is read-only here.

Named-surface inventory:
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (new) — gate script mirroring the existing gate scripts (`verify-404.js`, `verify-h1-meta-content.js`, `verify-consent-lifecycle.js`): scans built `dist/**/*.html` (or rendered fixtures) for the per-scope `@graph`/`@id` entity set.
- `.claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/` (new) — fixture corpus with local, national, and e-commerce recommendation inputs and expected rendered output.
- `.claude/skills/dev-build-astro/verification-gates.json` — register the new blocking `schema-conformance` gate on the schema/page-assembly phase, alongside the existing gates.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` — document the new gate.
- `.claude/docs/validation.md` — reference the new gate.

## Non-Goals

- No renderer changes — leaf `03s` owns the renderer; this leaf consumes it read-only.
- No producer-subroutine rewrite — recommendations are the source of truth.
- No input/edge or framework-binding-gate work (leaves `01p`/`02p`).
- No real client website rebuild; conformance is fixture-and-gate driven.

## Deliverables

- `verify-schema-conformance.js` gate script.
- Local, national, and e-commerce fixtures (recommendation input + expected rendered `@graph`/`@id` output).
- `schema-conformance` gate registered in `verification-gates.json`.
- Gate documentation in `verification-gates.md` and `validation.md`.

## Inputs Reviewed

- Sibling `planning/plan.md` of leaf `03s-graph-id-renderer` (the renderer this leaf verifies).
- Parent seed `issues/open/fix-upgrade-schema.md` (the three per-scope leaves now collapsed here).
- Operator-locked decisions: collapse the three scope leaves into one; verify via a fixture-driven verifier gate; framework-only.
- Producer per-scope subroutines (the entity sets each scope specifies).

## Findings

- The producer already emits scope-complete specs for all three scopes (`schema-recommendation.md` local, `national-schema-recommendation.md`, `ecommerce-schema-recommendation.md`), so the fixtures' recommendation inputs are taken from the real producer output shape, not invented.
- `dev-build-astro` already has an established gate pattern: per-gate `verify-*.js` script + `scripts/fixtures/<gate>/` corpus + registration in `verification-gates.json` + a fixture runner. This leaf reuses that pattern exactly; no new verification framework is introduced.
- Because the renderer is scope-agnostic and data-driven (leaf `03s`), per-scope correctness reduces to: supply each scope's recommendation fixture and assert the rendered entity set/`@id` graph matches. This is why the three scope leaves collapse cleanly into one fixture-bearing leaf.

## Decision Framing

- **Settled (operator-locked):** One collapsed leaf; conformance proven by a registered verifier gate + three per-scope fixtures.
- **Open:** Whether the gate scans real built `dist/**/*.html` or rendered fixtures directly. Default: fixtures for deterministic CI (mirroring the existing gate fixture corpora), with the integration leaf `05s` exercising a fuller render path.
- **Open:** The exact entity-presence assertion strictness per scope (required vs optional entities). Resolve from each producer recommendation's specified entity set during implementation.

## Detailed Checklist

### A. Local scope
- [ ] Fixture: local recommendation input + expected `@graph` (`LocalBusiness` subtype, `Service`, `WebPage`, `BreadcrumbList`), with `Service` present on service-area hub and city pages.
- [ ] Gate asserts local rendered output matches the local recommendation's entity set and `@id` graph.

### B. National scope
- [ ] Fixture: national recommendation input + expected `@graph` (`WebSite`/`SearchAction`, `Organization` at scale, national `areaServed`, `Product`/`AggregateRating` where specified).
- [ ] Gate asserts national rendered output matches the national recommendation's entity set and `@id` graph.

### C. E-commerce scope
- [ ] Fixture: e-commerce recommendation input + expected `@graph` (`Product`, `Offer`, `AggregateRating`, collection `ItemList`).
- [ ] Gate asserts e-commerce rendered output matches the e-commerce recommendation's entity set and `@id` graph.

### D. Gate script and registration
- [ ] Author `verify-schema-conformance.js` following the existing gate-script pattern.
- [ ] Register the blocking `schema-conformance` gate in `verification-gates.json`.
- [ ] Add a fixture runner consistent with the other `dev-build-astro` fixture runners.
- [ ] Document the gate in `verification-gates.md` and `validation.md`.

### E. Verification and regression
- [ ] Gate fails on a deliberately wrong-scope or missing-entity fixture (proves it bites).
- [ ] Gate passes on each correct per-scope fixture.
- [ ] `bun run hooks:verify` / `framework:verify` includes the new gate and passes.

## Acceptance Criteria

Local, national, and e-commerce rendered output each match their scope's recommendation entity set and `@id` graph, proven by a registered, blocking schema-conformance gate.

Individually checkable:
- [ ] `verify-schema-conformance.js` exists and is registered as a blocking gate.
- [ ] Local fixture passes (LocalBusiness subtype, Service, WebPage, BreadcrumbList; Service on hub/city pages).
- [ ] National fixture passes (WebSite/SearchAction, Organization scale, national areaServed, Product/AggregateRating where specified).
- [ ] E-commerce fixture passes (Product, Offer, AggregateRating, ItemList).
- [ ] The gate fails on a missing-entity/wrong-scope fixture.

## Constraints And Exclusions

Each scope owns its own recommendation fixtures and acceptance; the shared renderer is read-only here. No producer-subroutine rewrite. Inherited operator-locked decisions: three scope leaves collapsed into one; conformance proven by a fixture-driven verifier gate; framework-only.

## Done Means

A single registered gate proves the renderer emits the correct, scope-specific `@graph`/`@id` schema for local, national, and e-commerce inputs, so a scope-blind regression cannot ship silently.

## Grounding Anchors

- .claude/skills/dev-build-astro/verification-gates.json
- .claude/skills/dev-build-astro/subroutines/phases/verification-gates.md
- .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md
- .claude/docs/validation.md
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- `seo-structured-data.md` has no e-commerce or national types, contradicting the producer's scope-complete specs — confirmed; this leaf proves the renderer closes the gap for every scope.
- The seed split conformance into three parallel leaves; the operator collapsed them into one because the renderer is scope-agnostic — recorded here as the authoritative single-leaf conformance surface.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level and collapsed the seed's three scope-conformance leaves (`local-scope-schema`, `national-scope-schema`, `ecommerce-scope-schema`) into this one multi-scope leaf, verified by a fixture-driven verifier gate.
