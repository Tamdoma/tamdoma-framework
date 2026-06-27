# Implementation Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `03-scope-conformance`
Issue root: `issues/open/schema-handoff-and-scope/03-scope-conformance/04s-multi-scope-conformance/`

## Inherited Intent Snapshot

Requested change: Build the registered, blocking `schema-conformance` verifier gate and its per-scope fixture corpus that the approved `planning/plan.md` decision specifies, proving the scope-agnostic renderer emits each scope's recommended `@graph`/`@id` entity set.
Execution outcome sought: One `verify-schema-conformance.js` dist-scanning gate (live + `--self-test`), local/national/e-commerce positive fixtures plus the five negative fixtures, gate registration, `test:schema-conformance` wired into `framework:verify`, and reference-index coverage — all green under `bun run framework:verify`.
Why this implementation matters now: This leaf is the dependency barrier for integration leaf `05s`; without the gate a scope-blind schema regression can ship silently, and national/e-commerce builds currently emit local-flavored or missing schema.
Constraints and exclusions: Renderer (`03s`) and producer subroutines stay read-only; framework-only (fixtures + gate, no real client rebuild); not a Schema.org semantic validator; does not claim `05s` complete.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Clone the `analytics-id-presence`/`h1-meta-content` precedent and reuse the shared `meta-slice` route primitives rather than layering a parallel validator; the gate holds no scope table and no route-selection engine.
Execution trigger: Implementation synthesis complete; awaiting operator approval to execute (advance to `I-ready`).

## Implementation Scope

One new gate script, its fixture corpus, the gate registration, CI wiring, docs, and reference-index rows under `dev-build-astro`. Named-surface inventory:

- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (new) — dist-output scanner cloning `verify-analytics-id.js`'s two-mode (live + `--self-test`) shape; reuses `_shared/libraries/meta-slice` `walkHtmlFiles`/`routeFromFile` and the `verify-h1-meta-content.js` `noindex` skip.
- `.claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/` (new) — per-case fixture projects, each carrying `dist/**/*.html`, a `schema-recommendations.json` binding source, and a route-keyed `expected.json` descriptor, shapes mirrored from the real producer output.
- `.claude/skills/dev-build-astro/verification-gates.json` — register the blocking `schema-conformance` development gate with `args: ["${project_path}", "--schema-recommendations-path", "${schema_recommendations_path}"]`.
- `package.json` — add `test:schema-conformance` running `--self-test`, appended to the `framework:verify` chain beside `test:analytics-id-gate`.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` — document the new gate.
- `.claude/docs/validation.md` — reference the gate without claiming the downstream `05s` cross-scope build leaf is complete.
- `.claude/docs/reference-index.md` — add the script row and fixture-corpus row, and extend the `dev-build-astro/` umbrella row and the `verification-gates.json` row to list `schema-conformance` (required by `docs:audit-drift`).

## Non-Goals

- No renderer changes — leaf `03s` owns the renderer; this leaf consumes its output read-only.
- No producer-subroutine rewrite — the recommendations are the source of truth.
- No input/edge or framework-binding-gate work (leaves `01p`/`02p`).
- No real client website rebuild; conformance is fixture-and-gate driven.
- Not a Schema.org semantic validator — the gate proves the renderer emitted the graph the recommendation specified, not Google rich-result eligibility or remote vocabulary validity.
- No hook-resolver changes unless the existing `${key}` placeholder lane proves insufficient during execution.
- Does not claim cross-scope build verification (`05s`) is done.

## Deliverables

- `verify-schema-conformance.js` gate script: a single mode-agnostic core called by two entry modes — live (`<project_path> --schema-recommendations-path <schema_recommendations_path>`) and `--self-test`.
- Descriptor-driven fixture corpus: `local/`, `national/`, `ecommerce/` positives plus `missing-entity`, `wrong-scope`, `dangling-id`, `residual-token`, and `double-jsonld` negatives; one positive additionally exercises live descriptor derivation **iff** decision gate D1 selects the derivation branch.
- `schema-conformance` gate registered in `verification-gates.json` (blocking, development, two args, `timeout_ms: 15000` to match sibling dist gates).
- `test:schema-conformance` npm script wired into `framework:verify`.
- `reference-index.md` script row + fixture-corpus row, with the umbrella and gate-registry rows updated.
- Gate documentation in `verification-gates.md` and `validation.md`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The gate is one CommonJS file in the established `dev-build-astro/scripts/*.js` style with internal parse/list/verify/self-test functions; route enumeration, route keys, and `noindex` skipping come from the shared `meta-slice` library, not a bespoke walker.

## Risks

Severity-ordered; each paired with the smallest safe fix and an explicit verification.

- **R1 (high) — Scope table hardcoded in the gate.** A local/national/e-commerce `@type` table inside the verifier re-freezes the producer catalogs into the builder and re-couples the gate to scope — the drift `03s` removed. *Fix:* descriptor-driven required/forbidden-`@type` carried per fixture and per route; no scope-named allow-list in gate source. *Verify:* a hypothetical fourth-scope fixture passes with zero gate edits.
- **R2 (high) — Under-strict JSON-LD selector unions blocks.** Unioning multiple `ld+json` blocks lets a leaked `seo-structured-data.md` fallback hide beside the bound graph. *Fix:* classify bound-graph blocks (`@context: "https://schema.org"` + array `@graph`); count them; fail `SCHEMA_DOUBLE_JSONLD` on more than one, never merge. *Verify:* the `double-jsonld` negative fails for that reason.
- **R3 (high) — Live descriptor derivation re-couples the gate to the renderer.** If `deriveDescriptor` reconstructs the renderer's route→page-type selection, it becomes a second renderer and partially rebuilds `03s` (the DRY tension this leaf exists to avoid). *Fix:* decision gate D1 (below) — derive only via a thin read of a route→page-type signal the artifact already carries; otherwise take the structural-invariants-only fallback and record the blocker; never grow a route-selection engine. *Verify:* gate source contains no site-structure→page-type inference; the derive-and-compare fixture exists only when the derivation branch is taken.
- **R4 (med) — Entity-presence-only assertion misses dangling `@id`.** A page can carry every correct `@type` yet point `provider`/`mainEntity` at an `@id` defined on no page. *Fix:* a same-page `@id`-resolution check that distinguishes reference nodes (`@id`-only property values) from defining nodes (`@id` + `@type`) → `SCHEMA_DANGLING_ID`. *Verify:* the `dangling-id` negative fails on resolution, not on presence.
- **R5 (med) — Empty-arg dangling flag.** The posttool resolver drops empty args, so an absent binding delivers `["<project>", "--schema-recommendations-path"]` — the flag with no value. *Fix:* `parseArgs` reads `args[index+1] || ''` exactly as `verify-analytics-id.js`, coercing the value-less trailing flag to `''`. *Verify:* the no-binding case passes as "not applicable."
- **R6 (med) — Empty-path semantics differ from analytics-id.** Do not clone analytics-id's "output exists but config empty → fail" rule; the renderer's no-binding branch legitimately emits generic JSON-LD via `seo-structured-data.md`. *Fix:* the three-branch applicability keys off the binding path, not off dist content — empty path passes as "not applicable" even when the page carries generic `ld+json`. *Verify:* a page with generic JSON-LD under an empty path passes.
- **R7 (med) — Self-test blind spot.** If `expected.json` is the only descriptor source, `--self-test` proves "dist matches expected.json" but never exercises the live derivation path — the self-test-only gate the brief forbids. *Fix:* when D1 selects derivation, add one derive-and-compare fixture asserting the derived descriptor equals its `expected.json`. *Verify:* that fixture runs in `--self-test`.
- **R8 (med) — Weak or inauthentic fixtures.** A negative that fails for a malformed-fixture reason, or a positive built on invented schema, proves nothing. *Fix:* each negative fails for its own reason; all shapes are taken verbatim from the three producer subroutines. *Verify:* each negative fails with its specific reason code; positives mirror the producer templates.
- **R9 (low) — Residual-token false positives.** *Fix:* anchor `TOKEN_PATTERN` on the producer's `[…]` placeholder shapes (`[Business Name]`, `[Service_URL]`); the `residual-token` negative uses a real producer token, not a synthetic `[X]`. *Verify:* the residual-token negative fails; positives with no brackets pass.
- **R10 (low, certain to fail CI if skipped) — Reference-index drift.** New files under `.claude/skills/` without index rows trip `docs:audit-drift` inside `framework:verify`. *Fix:* treat the script row, fixture-corpus row, umbrella row, and gate-registry row as deliverables. *Verify:* `bun run docs:audit-drift` passes.
- **R11 (low) — JSON-LD extraction fragility.** Pages may emit several blocks and escape literal `</script>` as `<\/script>`. *Fix:* extract every `ld+json` block, unescape, `JSON.parse` each, then classify. *Verify:* a fixture whose value contains an escaped `</script>` parses and asserts correctly.

## Ordered Execution Structure

**Decision gate D1 — live-mode descriptor source (resolve before writing the live comparison layer).** Both consultants converged that this is an evidence-gated decision the implementer makes by inspecting the actual bound `schema_recommendations_path` artifact shape, not a choice to hardcode now:

- **Branch A — artifact carries a route→page-type signal** sufficient to derive per-route `requiredTypes`/`forbiddenTypes`/required-`@id` without reimplementing renderer selection → live mode derives route-keyed descriptors from the artifact via a thin `deriveDescriptor(boundArtifact, routes)` read, and the corpus gains one derive-and-compare positive fixture asserting the derived descriptor equals its `expected.json`, so the live derivation path is covered in CI.
- **Branch B — artifact lacks the signal** → record the exact blocker in `## Rollout Notes` and `## Addendum Log`, and ship structural-invariants-only live mode (single bound block, `@context`/single `@graph`, same-page `@id` resolution, residual-token absence, `noindex` skip), with the page-type-specific required/forbidden-`@type` proof carried by the `--self-test` fixtures. This is the explicitly-approved fallback, never a quiet simplification. The gate must not grow a scope table or a route-selection engine to compensate.

1. **Author `scripts/verify-schema-conformance.js`** (mode-agnostic core + two entry modes).
   - `parseArgs`: positional `projectPath`, `--schema-recommendations-path <value>` via `args[index+1] || ''`, `--self-test`.
   - Dist walk + route key via shared `walkHtmlFiles`/`routeFromFile`; on `MetaSliceDistError` print the code and return `1` (mirror `verify-h1-meta-content.js`).
   - Parse with `node-html-parser`; skip routes whose `robots` meta includes `noindex`.
   - Collect every `<script type="application/ld+json">` block, unescape `<\/script>`, `JSON.parse` each, then classify bound-graph blocks; more than one bound block → `SCHEMA_DOUBLE_JSONLD`.
   - Structural invariants (both modes): same-page `@id` resolution distinguishing reference vs defining nodes → `SCHEMA_DANGLING_ID`; `TOKEN_PATTERN` residual scan → `SCHEMA_RESIDUAL_TOKEN`.
   - Route-keyed descriptor comparison: `requiredTypes` absent → `SCHEMA_MISSING_ENTITY`; `forbiddenTypes` present → `SCHEMA_WRONG_SCOPE`.
   - Wire the live comparison layer per D1; three-branch applicability: bound+readable → check; empty path → "not applicable" pass; declared-but-unreadable → `SCHEMA_SPEC_UNCONSUMED` fail.
   - `--self-test`: a `[name, expectedExit]` case table over `scripts/fixtures/schema-conformance/<case>/`, returning the first non-zero, mirroring `verify-analytics-id.js`.
   - Every finding names the route and the specific missing/mismatched/dangling/residual fact.
2. **Build the fixture corpus** under `scripts/fixtures/schema-conformance/` (see `## Regression Checklist`).
3. **Register the gate** in `verification-gates.json`: `phases:["development"]`, `blocking:true`, `script:"scripts/verify-schema-conformance.js"`, `args:["${project_path}", "--schema-recommendations-path", "${schema_recommendations_path}"]`, `timeout_ms:15000`.
4. **Wire CI:** add `test:schema-conformance` (`node …/verify-schema-conformance.js --self-test`) to `package.json` and append it to the `framework:verify` chain beside `test:analytics-id-gate`.
5. **Document** the gate in `subroutines/phases/verification-gates.md` and `.claude/docs/validation.md`, without claiming `05s` is complete.
6. **Add reference-index rows:** script row + fixture-corpus row, and extend the `dev-build-astro/` umbrella row and the `verification-gates.json` row to list `schema-conformance`.
7. **Verify:** run `bun run test:schema-conformance` first, then `bun run framework:verify` (incl. `docs:audit-drift`, `skills:scan`, `test:schema-conformance`). If `framework:verify` is too large for the execution turn, run the exact narrower chain (`test:schema-conformance` + `docs:audit-drift` + `skills:scan`) and record the residual full-run risk.

## Review Addendum

Pending implementation review.

## Regression Checklist

Fixture corpus (`scripts/fixtures/schema-conformance/`), each case carrying `dist/**/*.html`, a `schema-recommendations.json` binding source, and a route-keyed `expected.json`, all from the real producer output shape:

- [ ] `local/` positive: LocalBusiness subtype + WebPage + BreadcrumbList on home; `Service` + compact org on a service-area hub and a city page; `@id` refs resolve on-page.
- [ ] `national/` positive: Organization + WebSite/SearchAction on home; WebPage + BreadcrumbList inner pages; `Product` *or* `SoftwareApplication` on a SOLUTION page; no `AggregateRating` on a B2B page.
- [ ] `ecommerce/` positive: Organization + WebSite home; Product + Offer (+ conditional AggregateRating) on a PRODUCT page; ItemList + CollectionPage on a CATEGORY page; a `noindex` FUNCTIONAL page with no rich schema passes.
- [ ] `missing-entity` negative (PRODUCT page lacking `Offer`) fails for that reason.
- [ ] `wrong-scope` negative (national route emitting LocalBusiness) fails for that reason.
- [ ] `dangling-id` negative (`provider`/`mainEntity` ref with no on-page entity) fails on resolution, not presence.
- [ ] `residual-token` negative (a real producer token left in emitted JSON-LD) fails for that reason.
- [ ] `double-jsonld` negative (bound graph + leaked fallback block on one page) fails for that reason.
- [ ] derive-and-compare positive — present only if decision gate D1 selects Branch A.

Behavior and wiring preservation:

- [ ] Each positive fixture passes; each negative fails for its specific reason code.
- [ ] Bound fixture with an unreadable path fails (`SCHEMA_SPEC_UNCONSUMED`); the no-binding case passes as "not applicable."
- [ ] Existing dist gates (`analytics-id-presence`, `h1-meta-content`, `consent-lifecycle`) remain registered and green.
- [ ] `bun run framework:verify` passes end to end.
- [ ] Diff confined to: new gate script, new fixture corpus, `verification-gates.json`, `package.json`, `verification-gates.md`, `validation.md`, `reference-index.md`. No renderer, producer, or `01p`-landed surface touched.

## Rollout Notes

The single execution risk that can change the gate's live behavior is decision gate D1. The implementer records which branch was taken and why directly in `## Addendum Log` when D1 is resolved: Branch A (artifact-backed derivation + derive-and-compare fixture) or Branch B (structural-invariants-only live mode + recorded blocker). Branch B is a pre-approved fallback, not a silent reduction, and must never ship as a self-test-only gate. No other rollout risk: the gate is additive, blocking only at the development phase, and touches no runtime client code.

## Done Means

A single registered, blocking `schema-conformance` gate proves the renderer emits the correct, scope-specific `@graph`/`@id` schema for local, national, and e-commerce inputs — failing on missing entities, wrong-scope entities, dangling references, residual tokens, or a duplicated bound graph — so a scope-blind regression cannot ship silently, and `bun run framework:verify` exercises it through `test:schema-conformance` with reference-index coverage intact.

## Grounding Anchors

- .claude/skills/dev-build-astro/scripts/verify-analytics-id.js
- .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js
- .claude/skills/_shared/libraries/meta-slice/index.js
- .claude/skills/dev-build-astro/verification-gates.json
- .claude/skills/dev-build-astro/subroutines/phases/verification-gates.md
- .claude/skills/dev-build-astro/libraries/schema-graph-rendering.md
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/hooks/posttool/posttool-skill.ts
- .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md
- issues/.scripts/audit-reference-index-drift.ts
- package.json
- .claude/docs/validation.md
- .claude/docs/reference-index.md

## Doc/Code Tensions

None newly observed during the implementation synthesis pass. Confirmed: the producer recommendation artifacts are page-type-keyed (HOME / SOLUTION / PRODUCT / CATEGORY / SERVICE / LOCATION) while route→page-type assignment is the renderer's job (`national-schema-recommendation.md` §3; `ecommerce-schema-recommendation.md` §3; `schema-graph-rendering.md`) — this is the precise reason live-mode descriptor sourcing is gated on whether the bound artifact carries a route→page-type signal (decision gate D1), rather than assumed. The posttool empty-arg drop (`posttool-skill.ts`) and the `args[index+1] || ''` coercion precedent (`verify-analytics-id.js`) were confirmed to match the three-branch applicability design.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- Implementation synthesis written 2026-06-27 from both independent implementation positions and both rebuttal addendums, weighed through host-codebase fit and the six implementation lenses. Full convergence: one descriptor-driven `verify-schema-conformance.js` cloning `analytics-id-presence`/`h1-meta-content`, reusing `meta-slice` route/`noindex` primitives; two-arg three-branch applicability keyed on the binding path; single bound-graph block (no union); universal same-page `@id` resolution with page-type-specific required/forbidden-`@type` descriptors and no scope table; residual-token scan; full `missing-entity`/`wrong-scope`/`dangling-id`/`residual-token`/`double-jsonld` negative set; `test:schema-conformance` into `framework:verify`; reference-index rows; renderer/producer read-only. The one fork — live-mode descriptor source — was resolved by both rebuttals into decision gate D1: derive route descriptors from the bound artifact (plus a derive-and-compare fixture) when it carries a route→page-type signal, otherwise record the blocker and use structural-invariants-only live mode as the explicit fallback. No residual fork; awaiting operator approval to execute.
