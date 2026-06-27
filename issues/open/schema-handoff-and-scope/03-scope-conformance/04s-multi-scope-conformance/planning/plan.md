# Planning Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `03-scope-conformance`
Issue root: `issues/open/schema-handoff-and-scope/03-scope-conformance/04s-multi-scope-conformance/`

## User Intent Snapshot

Verify and complete end-to-end schema rendering for all three scopes (local, national, e-commerce) from each scope's recommendation through the renderer to the built page, proven by a registered schema-conformance verifier gate plus per-scope fixtures.

- **Requested change:** Add a schema-conformance verifier script and per-scope fixtures (local, national, e-commerce) that assert the renderer emits the entity set and `@id` graph each scope's recommendation specifies; register the gate in `dev-build-astro`'s verification gates.
- **Outcome sought:** Local, national, and e-commerce builds each emit the structured data their scope's recommendation specifies — including `Product`/`Offer`/conditional `AggregateRating` for e-commerce and the `WebSite`/`SearchAction`/national `areaServed` pattern for national — checkable deterministically in CI.
- **Why this matters now:** The current generator is local-business-flavored only and has no e-commerce or national types at all (`seo-structured-data.md`), so national and e-commerce builds emit essentially wrong or missing schema. The renderer leaf makes rendering data-driven; this leaf proves it across every scope.
- **Constraints and exclusions:** No producer-subroutine rewrite. The renderer (leaf `03s`) is read-only here. Framework-only — conformance is proven by fixtures and a verifier gate, not by rebuilding real client sites (operator-locked).
- **Decision trigger:** Depends on the `@graph`/`@id` renderer from leaf `03s` (now at `D-merge`); this leaf is the dependency barrier for integration leaf `05s`.

## Observed Symptom

Local builds emit flat, non-spec schema; national and e-commerce builds emit local-flavored or missing schema with no `Product`/`Offer`/`Organization`-scale entities.

Per-scope evidence (carried forward from the parent seed's three scope leaves, now collapsed):
- **Local:** flat, non-spec schema; service-area hub and city pages omit `Service` entities.
- **National:** the consumer has no national pattern; national builds emit local-flavored or missing schema (no `WebSite`/`SearchAction`, no national `areaServed`).
- **E-commerce:** the consumer has no e-commerce types at all; e-commerce builds emit no `Product`/`Offer`/`AggregateRating`/`ItemList` schema.

## Expected Behavior

Each scope's pages emit the `@graph`/`@id` entity set that scope's recommendation specifies, and a registered verifier gate proves it.

Full observable end state per scope:
- **Local:** `LocalBusiness` subtype, `Service`, `WebPage`, `BreadcrumbList` entities in one `@graph`, with `Service` entities present on service-area hub and city pages, and a compact organization inlined on subpages so `provider`/`mainEntity` `@id` refs resolve on-page.
- **National:** `WebSite`/`SearchAction` and `Organization` at national scale on HOME, `WebPage`+`BreadcrumbList` everywhere, national `areaServed`, and `Product` **or** `SoftwareApplication` on SOLUTION pages; `AggregateRating` only where the national recommendation permits it (forbidden for B2B).
- **E-commerce:** `Organization`+`WebSite` on HOME, `Product`+`Offer` (+ conditional `AggregateRating`) on PRODUCT, `ItemList`+`CollectionPage` on CATEGORY/COLLECTION, and FUNCTIONAL pages `noindex` with no rich schema.
- A schema-conformance verifier gate scans rendered output and fails on missing or mismatched entities, dangling `@id` references, residual tokens, or a duplicated bound graph for the active scope; it passes when rendered output matches the recommendation's entity set and `@id` graph.

## Scope Of The Leaf

A single schema-conformance verifier script with a live gate mode and a self-test mode, plus a descriptor-driven per-scope fixture corpus and its expected rendered-output assertions; the shared renderer is read-only here.

Named-surface inventory:
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (new) — dist-output scanner cloning the `analytics-id-presence` + `h1-meta-content` precedent: in live mode it walks built `dist/**/*.html` and checks them against the bound recommendation passed via `--schema-recommendations-path`; in `--self-test` mode it runs the fixture corpus. Skips `noindex` routes like `verify-h1-meta-content.js`.
- `.claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/` (new) — fixture corpus with local, national, and e-commerce positive cases plus the negative cases, each holding minimal `dist/**/*.html`, a `schema-recommendations.json` binding source, and a route-keyed `expected.json` descriptor. No scope table lives in the gate.
- `.claude/skills/dev-build-astro/verification-gates.json` — register the new blocking `schema-conformance` gate on the development phase with two args, `${project_path}` and `${schema_recommendations_path}`.
- `package.json` — add a `test:schema-conformance` script running the gate's `--self-test` and append it to the `framework:verify` chain, mirroring `test:analytics-id-gate`.
- `.claude/docs/reference-index.md` — add the new script row and fixture-corpus row, and update the `dev-build-astro/` umbrella row and the `verification-gates.json` row to list `schema-conformance` (required by `docs:audit-drift`).
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` — document the new gate.
- `.claude/docs/validation.md` — reference the new gate without claiming the downstream `05s` cross-scope build leaf is complete.

## Non-Goals

- No renderer changes — leaf `03s` owns the renderer; this leaf consumes it read-only.
- No producer-subroutine rewrite — recommendations are the source of truth.
- No input/edge or framework-binding-gate work (leaves `01p`/`02p`).
- No real client website rebuild; conformance is fixture-and-gate driven.
- Not a Schema.org semantic validator — the gate proves the renderer emitted the graph the recommendation specified, not Google rich-result eligibility or remote vocabulary validity.
- Does not claim cross-scope build verification (`05s`) is done here.

## Deliverables

- `verify-schema-conformance.js` gate script with two modes: live (`<project_path> --schema-recommendations-path <schema_recommendations_path>`) and `--self-test`.
- Descriptor-driven fixture corpus: local, national, and e-commerce positive cases plus `missing-entity`, `wrong-scope`, `dangling-id`, `residual-token`, and `double-jsonld` negative cases.
- `schema-conformance` gate registered in `verification-gates.json` (blocking, development phase, two args).
- `test:schema-conformance` npm script wired into `framework:verify`.
- `reference-index.md` script row + fixture-corpus row, with umbrella and gate-registry rows updated.
- Gate documentation in `verification-gates.md` and `validation.md`.

## Inputs Reviewed

- Sibling `planning/plan.md` and `implementation/plan.md` of leaf `03s-graph-id-renderer` (the renderer this leaf verifies, now merged).
- Parent seed `issues/open/fix-upgrade-schema.md` (the three per-scope leaves now collapsed here).
- Operator-locked decisions: collapse the three scope leaves into one; verify via a fixture-driven verifier gate; framework-only.
- Producer per-scope subroutines (the entity sets each scope specifies): `schema-recommendation.md`, `national-schema-recommendation.md`, `ecommerce-schema-recommendation.md`.
- The live renderer/consumption contract `schema-graph-rendering.md`, the gate registry and sibling gate scripts, the gate-arg resolver `posttool-skill.ts`, the reference-index drift audit, and `package.json` verification scripts.

## Findings

- The producer already emits scope-complete specs for all three scopes (`schema-recommendation.md` local, `national-schema-recommendation.md`, `ecommerce-schema-recommendation.md`), so the fixtures' recommendation inputs are taken from the real producer output shape, not invented.
- `dev-build-astro` already has an exact precedent to clone: `analytics-id-presence` is a blocking `development` gate whose script scans shipped `dist/**/*.html`, carries an in-script `--self-test` fixture lane under `scripts/fixtures/analytics-id/`, and is wired into `framework:verify` through `test:analytics-id-gate`. `h1-meta-content` is the same shape and additionally **skips `noindex` routes** before asserting. This leaf reuses that pattern exactly; no new verification framework is introduced.
- The renderer (`03s`) is scope-agnostic passthrough by design and must stay that way. So per-scope correctness reduces to: supply each scope's recommendation/descriptor and assert the rendered entity set and `@id` graph match. A gate holding its own per-scope entity table would re-introduce the two-sources-of-truth/scope-coupling drift `03s` removed; the assertion core must be **descriptor-driven**, with required `@type`/`@id` expectations carried per fixture and per route.
- The gate-arg resolver substitutes any `${key}` from `handoff.inputs[key]` and returns empty string when absent (`posttool-skill.ts`), so a second arg `${schema_recommendations_path}` resolves through the same generic lane that already feeds `${analytics_config_path}` — no new placeholder machinery. This makes a three-branch applicability real and host-grounded: bound+readable → check; empty path → "not applicable" pass (the established empty-config branch); declared-but-unreadable → fail (the live `SCHEMA_SPEC_UNCONSUMED` contract).
- The bound branch must emit **exactly one** `<script type="application/ld+json">` block containing one object with `@context: "https://schema.org"` and a single `@graph` (`schema-graph-rendering.md`). The gate must therefore detect multiple bound-graph blocks and fail, not union them — otherwise a leaked `seo-structured-data.md` fallback block beside the bound graph passes silently.
- Same-page `@id` resolution is universal over the references each page actually emits, while the required-`@type` set is page-type-specific: `schema-graph-rendering.md:53` requires every emitted page to define every `@id` it references within that page's single `@graph` and to keep a compact `Organization` inline on subpages. Homepage-only entities (`Organization`/`WebSite` on national/e-commerce) are not forced onto inner-page descriptors; a page that references an `@id` it does not define on-page is a real `dangling-id` failure.
- `docs:audit-drift` (`audit-reference-index-drift.ts`) audits everything under `.claude/skills/` (it is in `grounding.indexed_scopes`), so a new gate script and fixture corpus without index rows fail `framework:verify`. Reference-index rows are a deliverable, not incidental cleanup.

## Judge Synthesis

Both consultants reached the same design, and the operator-invoked deeper round confirmed there is **no residual planning fork**. The merged plan is the union of both positions, weighed through the six planning lenses (QA, Systems, Security, Scale, Intent, DRY) and host-codebase fit:

- **One script, two modes, cloned from the closest precedent.** A single `verify-schema-conformance.js` scanning `dist/**/*.html` in live mode and the fixture corpus in `--self-test` mode — the `analytics-id-presence` + `h1-meta-content` shape. (DRY, Systems: reuses the established gate primitive end-to-end; no parallel validator.)
- **Descriptor-driven, no scope table.** Required `@type`/`@id`/property expectations come from per-fixture route-keyed descriptors; the gate's only knowledge is parse JSON-LD → collect graph entities → compare declared facts → skip `noindex` → resolve same-page references. (DRY, Intent: keeps the renderer's scope-agnostic contract intact; a fourth scope needs zero gate edits.)
- **Two-arg, three-branch live registration.** `${project_path}` + `${schema_recommendations_path}`: bound+readable checks against the recommendation, empty path passes as "not applicable," declared-but-unreadable fails as `SCHEMA_SPEC_UNCONSUMED`. The leaf's core acceptance — prove the renderer emits each scope's *specified* set — needs the bound artifact at build time, so the second arg is necessary, not optional. (Intent, Security: a real binding cannot silently degrade to generic JSON-LD.)
- **Single bound-graph block, not union.** Detect and fail multiple bound blocks. (QA: makes `double-jsonld` bite instead of being cosmetic.)
- **Universal same-page `@id` resolution + page-type-specific required-`@type` set.** Resolution is enforced for references a page actually emits; descriptors do not force homepage-only entities onto inner pages. (QA, Scale: handles B2B/B2C and page-type conditionality without false failures.)
- **`noindex` skip and the full negative set.** Skip FUNCTIONAL `noindex` pages; ship the union of both negative corpora — `missing-entity`, `wrong-scope`, `dangling-id`, `residual-token`, `double-jsonld`. (QA: each negative proves the gate bites for a distinct reason.)
- **CI wiring and index coverage are first-class.** `test:schema-conformance` appended to `framework:verify`, plus `reference-index.md` rows; without them the plan fails its own acceptance gate. (Systems: the deterministic CI proof the acceptance criteria require.)

Authorship was not weighed: the descriptor-driven core, `noindex` skip, `analytics-id` precedent, and reference-index rows originated with Claude; the two-arg live registration, three-branch applicability, exact one-script/two-mode shape, and the `@id`-resolution narrowing originated with Codex. Both rebuttals and the deeper round converged on adopting all of them.

## Decision

Implement one descriptor-driven `verify-schema-conformance.js` gate cloning the `analytics-id-presence`/`h1-meta-content` precedent, registered as a blocking development gate with `${project_path}` + `${schema_recommendations_path}` (three-branch applicability), enforcing exactly one bound-graph block, universal same-page `@id` resolution, page-type-specific required-`@type` descriptors, and the `noindex` skip; backed by local/national/e-commerce positive fixtures and the `missing-entity`/`wrong-scope`/`dangling-id`/`residual-token`/`double-jsonld` negatives; wired into `framework:verify` via `test:schema-conformance` and covered by `reference-index.md` rows; renderer and producer subroutines stay read-only. This is the planning decision; it awaits operator approval to begin implementation planning.

## Decision Framing

- **Settled (operator-locked):** One collapsed leaf; conformance proven by a registered verifier gate + per-scope fixtures; framework-only; renderer read-only.
- **Resolved in synthesis — dist scan vs rendered fixtures:** one script, both ways — live mode scans built `dist/**/*.html` against the bound recommendation; `--self-test` mode reads fixture `dist` corpora with route-keyed descriptors. No parallel validator.
- **Resolved in synthesis — assertion strictness per scope:** descriptor-driven per fixture and per route. Required-`@type` set is page-type-specific; same-page `@id` resolution is universal over emitted references; `noindex` pages are skipped; `AggregateRating` is asserted only where the scope recommendation permits.
- **Sole implementation-time fallback to record (not the default):** if the gate runner cannot supply `schema_recommendations_path` in a real handoff despite the hook resolver supporting it, record that exact integration blocker in the implementation plan and fall back to output-only live registration plus descriptor self-tests — never silently ship a self-test-only gate.

## Detailed Checklist

### A. Gate script (`scripts/verify-schema-conformance.js`)
- [ ] Dist-walk over indexable `dist/**/*.html`; skip `noindex` routes (reuse `verify-h1-meta-content.js` / shared meta-slice path).
- [ ] Extract all `<script type="application/ld+json">` blocks per page, unescape `<\/script>`, `JSON.parse` each.
- [ ] Bound branch: assert exactly one bound-graph block (one object with `@context: "https://schema.org"` and array-valued `@graph`); fail on multiple bound blocks rather than unioning.
- [ ] Required-`@type` / required-`@id` assertions sourced from the per-fixture route-keyed descriptor; no scope-named table in the gate.
- [ ] Universal on-page `@id`-resolution: every `{"@id": ...}` reference a page emits resolves to an entity defined in that page's graph.
- [ ] Residual-token assertion: no `[Token]`-style placeholder remains in emitted JSON-LD.
- [ ] Live mode: `<project_path> --schema-recommendations-path <schema_recommendations_path>`; bound+readable → check; empty → "not applicable" pass; declared-but-unreadable → fail (`SCHEMA_SPEC_UNCONSUMED`).
- [ ] `--self-test` mode iterating the fixture corpus, mirroring `verify-analytics-id.js`.
- [ ] Negative findings name the route and the specific missing/mismatched fact.

### B. Fixture corpus (`scripts/fixtures/schema-conformance/`)
- [ ] `local/` positive: LocalBusiness subtype + WebPage + BreadcrumbList on home; `Service` + compact org on a service-area hub and a city page; `@id` refs resolve on-page.
- [ ] `national/` positive: Organization + WebSite/SearchAction on home; WebPage+BreadcrumbList inner pages; Product *or* SoftwareApplication on a SOLUTION page; no AggregateRating on a B2B page.
- [ ] `ecommerce/` positive: Organization+WebSite home; Product+Offer (+ conditional AggregateRating) on a PRODUCT page; ItemList+CollectionPage on a CATEGORY page; a `noindex` FUNCTIONAL page with no rich schema passes.
- [ ] `missing-entity` negative (e-commerce PRODUCT page lacking `Offer`) fails.
- [ ] `wrong-scope` negative (national page emitting LocalBusiness) fails.
- [ ] `dangling-id` negative (a `provider`/`mainEntity` ref with no on-page entity) fails on resolution, not presence.
- [ ] `residual-token` negative (a `[Token]` left in emitted JSON-LD) fails.
- [ ] `double-jsonld` negative (bound graph plus a leaked fallback block on one page) fails.
- [ ] Each fixture case carries `dist/**/*.html`, a `schema-recommendations.json` binding source, and a route-keyed `expected.json` descriptor taken from the real producer output shape, not invented schema.

### C. Gate registration
- [ ] `schema-conformance` gate in `verification-gates.json`: `phases:["development"]`, `blocking:true`, `script: scripts/verify-schema-conformance.js`, `args:["${project_path}", "--schema-recommendations-path", "${schema_recommendations_path}"]`, `timeout_ms` matching sibling dist gates.

### D. CI wiring and docs
- [ ] `test:schema-conformance` npm script running `--self-test`, appended to the `framework:verify` chain next to `test:analytics-id-gate`.
- [ ] Gate documented in `verification-gates.md` (Gate 3 post-execution Content Safety list + commands) and in `validation.md` — without claiming `05s` is complete.

### E. Reference index
- [ ] Script row + fixture-corpus row in `reference-index.md` mirroring the existing gate rows.
- [ ] Update the `dev-build-astro/` umbrella row and the `verification-gates.json` row to list `schema-conformance`.

### F. Verification and regression
- [ ] Each negative fixture fails for its specific reason; each positive fixture passes.
- [ ] Bound fixture with an unreadable `schema_recommendations_path` fails; no-binding case passes as "not applicable."
- [ ] `bun run framework:verify` (incl. `docs:audit-drift`, `skills:scan`, `test:schema-conformance`) passes.
- [ ] Diff confined to: new gate script, new fixture corpus, `verification-gates.json`, `package.json`, `verification-gates.md`, `validation.md`, `reference-index.md`. No renderer, producer, or `01p`-landed surface touched.
- [ ] Gate holds no per-scope entity table and asserts `@id` resolution, single bound block, residual-token absence, and the `noindex` skip.

## Acceptance Criteria

Local, national, and e-commerce rendered output each match their scope's recommendation entity set and `@id` graph, proven by a registered, blocking schema-conformance gate that also bites on dangling references, residual tokens, and duplicated bound graphs.

Individually checkable:
- [ ] `verify-schema-conformance.js` exists and is registered as a blocking gate with `${project_path}` + `${schema_recommendations_path}` args.
- [ ] Local fixture passes (LocalBusiness subtype, Service, WebPage, BreadcrumbList; Service + compact org on hub/city pages; refs resolve).
- [ ] National fixture passes (WebSite/SearchAction, Organization scale, national areaServed, Product *or* SoftwareApplication on SOLUTION; no AggregateRating on B2B).
- [ ] E-commerce fixture passes (Product, Offer, conditional AggregateRating, ItemList+CollectionPage; `noindex` FUNCTIONAL page with no rich schema passes).
- [ ] Negatives fail for their specific reason: `missing-entity`, `wrong-scope`, `dangling-id`, `residual-token`, `double-jsonld`.
- [ ] Empty `schema_recommendations_path` passes as "not applicable"; declared-but-unreadable fails.
- [ ] `test:schema-conformance` is wired into `framework:verify` and `reference-index.md` carries the new rows, so `bun run framework:verify` passes.

## Constraints And Exclusions

Each scope owns its own recommendation fixtures and acceptance; the shared renderer is read-only here. No producer-subroutine rewrite. The gate is not a Schema.org semantic validator and does not claim `05s` cross-scope build verification. Inherited operator-locked decisions: three scope leaves collapsed into one; conformance proven by a fixture-driven verifier gate; framework-only.

## Done Means

A single registered, blocking gate proves the renderer emits the correct, scope-specific `@graph`/`@id` schema for local, national, and e-commerce inputs — failing on missing entities, dangling references, residual tokens, or a duplicated bound graph — so a scope-blind regression cannot ship silently, and CI exercises it through `framework:verify`.

## Grounding Anchors

- .claude/skills/dev-build-astro/verification-gates.json
- .claude/skills/dev-build-astro/subroutines/phases/verification-gates.md
- .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js
- .claude/skills/dev-build-astro/scripts/verify-analytics-id.js
- .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js
- .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/skills/dev-build-astro/libraries/schema-graph-rendering.md
- .claude/hooks/posttool/posttool-skill.ts
- .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md
- issues/.scripts/audit-reference-index-drift.ts
- package.json
- .claude/docs/validation.md
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- `seo-structured-data.md` has no e-commerce or national types, contradicting the producer's scope-complete specs — confirmed; this leaf proves the renderer closes the gap for every scope.
- The seed split conformance into three parallel leaves; the operator collapsed them into one because the renderer is scope-agnostic — recorded here as the authoritative single-leaf conformance surface.
- None newly observed during the planning synthesis pass: `schema-graph-rendering.md:53` (same-page `@id` resolution + compact-org inline) and `posttool-skill.ts` (generic `${key}` resolver) were confirmed to match the cited contracts, reconciling the descriptor-driven and live-binding designs.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level and collapsed the seed's three scope-conformance leaves (`local-scope-schema`, `national-scope-schema`, `ecommerce-scope-schema`) into this one multi-scope leaf, verified by a fixture-driven verifier gate.
- Planning synthesis written on 2026-06-27 from both consultant independent positions, both rebuttal addendums, and the operator-invoked deeper round. Outcome: full convergence, no residual fork. Merged the descriptor-driven dist-scanning gate (cloning `analytics-id-presence`/`h1-meta-content`), the two-arg `${project_path}` + `${schema_recommendations_path}` three-branch applicability, single bound-graph-block enforcement, universal same-page `@id` resolution with page-type-specific required-`@type` descriptors, the `noindex` skip, the union negative-fixture set, `test:schema-conformance` wiring, and `reference-index.md` rows into one decision brief. Phase stays at `P-synth` pending operator approval of implementation planning.
