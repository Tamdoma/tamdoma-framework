# Meta Verification Coverage — Planning Brief

## User Intent Snapshot

**Requested change.** Close a verification-cadence gap in `test-verify`: deterministic meta-layer defects (per-route meta uniqueness, rendered-meta-vs-`seo-planning` correspondence, single-non-empty-H1, error-page indexability default, title and description length caps, title-vs-primary-keyword) currently surface for the first time at the downstream `seo-validation` phase even though the rendered HTML or the writer markdown carries everything needed to catch them at an earlier verification phase. Catch them where the inputs already exist.

**Outcome sought.** A blueprint run that ships a meta-layer uniqueness defect, a missing single non-empty H1, an over-cap title, or a per-route meta mapping that did not actually propagate from `seo-planning` into the rendered HTML must fail at `development-render-verify` (deterministic structural slice) or `content-writing-verify` (writer-source slice) — not at `seo-validation`. The `seo-validation` phase remains the gate for genuinely judgment-bound SEO-quality checks.

**Why this matters now.** The witness consumer project completed body-text uniqueness verification across multiple cycles with green verdicts at every gate, then `seo-validation` discovered 61 of 164 routes shared one fallback meta description. The framework's stated catch-early posture is honored for the body slice and silently delegated for the meta slice. The next consumer-project blueprint with a `seo-validation` phase will hit the same trap unless the verifier catalog gains a meta-slice reader.

**Constraints and exclusions.**

- Do not break the existing six `verify/*-coverage` subroutines. The change is additive.
- Do not subsume `seo-validation`. Keyword-density curves, link-graph anchor distribution, schema-quality judgments, anchor over-optimization, JSON-LD semantic validity beyond parse correctness, and route-class indexability policy remain at `seo-validation`.
- Do not require consumer-project blueprints to opt in manually. Website blueprints that already ship a `seo-validation` phase pick up the new upstream subroutine by default.
- Do not silently extend `verify/render-coverage` to read meta semantics. The cadence-allocation decision must be explicit, and verifier subroutines should declare their render-layer-slice scope.
- Do not collapse the title-vs-primary-keyword check into the render-time meta subroutine when the writer markdown side can catch it earlier with the same `seo-planning` artifact as input.
- Do not invent a new error-page override mechanism in this issue. Default 404 `noindex` is enforced unless an existing blueprint or handoff artifact already declares an override; if no such surface exists during implementation, do not create one.
- Do not perform a catalog-wide slice-header migration. Slice declarations land on the three subroutines this issue directly touches; other existing subroutines remain unchanged.
- Stay aligned with the operator-invariant primitive in the sibling seed `P-draft-handoff-constraint-propagation.md`: the new subroutine should be able to bind a future render-layer-slice declaration from that primitive without rewrites.

**Decision trigger.** Planning synthesis is approved when the operator signs off on this brief; the `## Decision` section below records the resolved forks.

## Scope

In-scope for this issue:

- A new verifier subroutine `verify/meta-content-coverage` under `.claude/skills/test-verify/subroutines/verify/` that exhausts deterministic checks against the rendered HTML meta slice: title presence, title length cap, description presence, description length cap, title and description per-route uniqueness, title and description correspondence to the `seo-planning` `meta-mapping.md` artifact when present, single non-empty `<h1>` per indexable route, error-page indexability default (`<meta name="robots" content="noindex">` on the 404 route).
- An extension to `verify/content-writing-coverage` that adds a title-vs-primary-keyword cross-reference at write time, sourcing the primary keyword from the writer's unit spec when present and falling back to the upstream `seo-planning` `meta-mapping.md` artifact. Gated on artifact discoverability (no behavior change when neither is present).
- A render-layer-slice vocabulary added to `concepts.md` and reflected in `llm-context.md`. Slice names: `body`, `meta`, `head`, `script`, `head-link`. Headers added only on the three subroutines this issue directly touches (`meta-content-coverage`, `render-coverage`, `content-writing-coverage`); the other existing subroutines remain unchanged.
- A cadence-doctrine update in `.claude/workflow/orchestrator/verification.md` that names the catch-early posture as an explicit Verifier Allocation Rule (deterministic defects detectable from an upstream artifact must be allocated to the earliest verification phase that holds that artifact; downstream audit phases serve only judgment-bound checks).
- Blueprint wiring at three named website blueprints — `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md` — each of which carries the `seo-planning` → `development-render-verify` → `seo-validation` chain. For each blueprint: append `verify/meta-content-coverage` to the `development-render-verify` subroutine array and add a new row to the blueprint's `## Phase Contracts` table naming the new verifier as the enforcement layer for cross-route meta uniqueness and plan-correspondence promises.
- `reference-index.md` updates for the touched skills, docs, and workflow files in the same edit pass that adds them, at the existing parent-skill granularity for `test-verify`.

Explicitly out of scope:

- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` is a Screaming-Frog external-crawl workflow with no preceding `development-render-verify` and no rendered-build artifact owned by the blueprint; wiring `verify/meta-content-coverage` there would have nothing to read.

## Non-Goals

- Consumer-project template defects (title double-suffix, description fallback resolver bugs) that produced the witness symptoms. Those belong in the consumer project's own remediation backlog.
- SEO-quality validations that need broader context (keyword-targeting density, internal-link-graph anchor distribution, schema-recommendation coverage, anchor over-optimization, route-class indexability policy, JSON-LD semantic validity beyond parse correctness). They stay at `seo-validation`.
- Implementing the operator-invariant primitive in the sibling seed. This issue must leave room for that primitive to bind a future render-layer-slice declaration, but must not block on it.
- A retroactive migration that forces every existing `verify/*-coverage` subroutine to declare its slice. The other four existing subroutines are explicitly out of scope for slice-header adoption in this issue.
- A new error-page indexability override system. The new subroutine enforces a default; override is only honored against an already-existing surface, not a freshly-introduced one.
- Near-duplicate detection (Jaccard, embedding-pairwise). Exact-string equality is the V1 primitive; the appropriate home for similarity detection remains `test-audit-pbn-network`.

## Deliverables

- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` — new subroutine following the existing one-page Read / Cross-reference / PASS / FAIL contract format.
- `.claude/skills/test-verify/SKILL.md` — `## Subroutines` table updated to register `verify/meta-content-coverage`.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — extended cross-reference adding the title-vs-primary-keyword check (unit spec preferred source, `meta-mapping.md` fallback); slice header added.
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — slice header added so the new subroutine's complementary scope is unambiguous.
- `.claude/docs/concepts.md` — add `Render-layer slice` row with the five named slices.
- `.claude/docs/llm-context.md` — add a short blurb under `test-verify` in the Skill Inventory naming the new subroutine and the slice vocabulary.
- `.claude/workflow/orchestrator/verification.md` — add an explicit Verifier Allocation Rule section.
- `.claude/workspaces/website/blueprints/local-business-website.md` — `development-render-verify` subroutine array updated and a new `## Phase Contracts` row added with a stable `PCC-LBW-` code following the existing series.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — same treatment with `PCC-NBW-` code.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — same treatment with `PCC-ECOM-` code.
- `.claude/skills/test-verify/scripts/<smoke>.ts` (or matching shell seam already established in that folder) — one fixture-driven smoke covering duplicate description and plan-mismatch as the primary failure cases, with missing H1, over-cap title, and indexable 404 added as additional cases inside the same script. No new fixture framework.
- `.claude/docs/reference-index.md` — Related Docs column updated for every touched file at parent-skill granularity for `test-verify`.

## Inputs Reviewed

- `issues/P-draft-meta-verification-coverage.md` — imported seed report (kept in place per the existing seed-import precedent of `P-draft-mockup-content-coverage`).
- `issues/P-draft-handoff-constraint-propagation.md` — sibling seed (operator-invariant primitive).
- `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/concepts.md`, `.claude/docs/validation.md`.
- `.claude/skills/test-verify/SKILL.md` and all six current subroutines under `subroutines/verify/`.
- `.claude/workflow/orchestrator/verification.md` and `.claude/workflow/skill-shape-contract.md`.
- `.claude/skills/_principles/principles-test.md`.
- `.claude/skills/test-audit-technical-seo/SKILL.md` (current first detector for the four defect classes).
- `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md` — three witness blueprints with both a render-verify and a seo-validation phase, each carrying a `## Phase Contracts` table with `PCC-LBW-023`, `PCC-NBW-023`, `PCC-ECOM-023` rows on the `development-render-verify` → `seo-validation` handoff.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — verified out-of-scope: `seo-spider-preflight` → `seo-spider-crawl` (external Screaming-Frog crawl) → `seo-analysis` → `seo-validation`, no rendered build owned by the blueprint.

## Findings

- **F1 — Catalog asymmetry.** The current six `verify/*-coverage` subroutines cover body, components, CSS, render structure, and remediation. None reads the meta-tag content slice of the rendered HTML. The closest neighbor, `verify/render-coverage`, runs a per-template sample grep for "expected content strings" — a presence check, not a cross-route semantic check, and not over the meta slice.
- **F2 — Phase-allocation asymmetry.** `development-render-verify` in the three website blueprints (phase 22 in local and national, equivalent position in ecommerce) is the only verification phase between page assembly and `seo-validation` (phase 23). Every deterministic meta-content defect that exists in the rendered HTML at phase 22 falls through to phase 23 by default.
- **F3 — Single-purpose subroutine convention.** Every existing subroutine reads one artifact slice and emits one PASS / FAIL. `verify/remediation-coverage` runs two sequential stages (COVERAGE then INTEGRITY) inside one subroutine and still emits one verdict. The new subroutine fits the same shape: one slice (`meta`), one verdict, several internal assertions.
- **F4 — Reader-contract is implicit.** No subroutine's header today states which render-layer slice it reads. The convention is inferred from the cross-reference description. The sibling-seed operator-invariant primitive cannot bind a `no-duplicate-content` invariant to "the meta layer of the rendered HTML" without that vocabulary.
- **F5 — Writer-side opportunity.** Title-vs-primary-keyword is the only one of the named defect classes that does not require rendered HTML. `write-content` prep already extracts the primary keyword into unit specs from `meta-mapping.md`, so `verify/content-writing-coverage` can catch primary-keyword presence in the writer's title at write time — strictly earlier than render-verify — sourcing the keyword from the unit spec when present and falling back to the upstream `meta-mapping.md` artifact when not.
- **F6 — Inputs already exist at the right phase.** At `development-render-verify`, the page-assembly output (rendered HTML) and the `seo-planning` `meta-mapping.md` are both on disk. The new subroutine needs no new orchestrator plumbing — it reads the same inputs the render-coverage subroutine already has, plus the `seo-planning` artifact (already a known fixed path resolvable via `previous_phase_handoff_path` traversal).
- **F7 — Uniqueness algorithm precedent.** Cross-page uniqueness exists in the framework: `test-audit-pbn-network` runs paragraph-embedding pairwise and URL-slug Jaccard checks. The new subroutine's uniqueness check uses exact-string equality across all indexable routes for `<title>` and `<meta name="description">` text (a stricter test than Jaccard, with no thresholding judgment). Pairwise similarity for near-duplicates is a future enhancement, out of scope here.
- **F8 — Three website blueprints share the chain.** All three of `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md` route through `seo-planning` → `development-render-verify` → `seo-validation` and carry matching `## Phase Contracts` rows. `.claude/workspaces/seo/blueprints/technical-seo-audit.md` does not — it crawls an external target.

## Decision

The four planning forks resolve as follows.

**Q1 — Subroutine shape: one subroutine.** Author one `verify/meta-content-coverage` exhausting the meta slice; multiple assertions inside, one verdict. Matches catalog convention; `verify/remediation-coverage` is precedent for multi-stage internal assertions emitting one verdict.

**Q2 — Reader-contract scope: vocabulary now, headers narrow.** Add `Render-layer slice` to `concepts.md` with the five named slices. Add a one-line header on the new subroutine, on `render-coverage`, and on `content-writing-coverage` (the three this issue directly touches). Do not migrate the other four existing subroutines in this issue; that migration is opportunistic and can be absorbed by the sibling operator-invariant primitive later.

**Q3 — Cadence allocation: render-verify for rendered-HTML checks, content-writing-verify for writer-source checks.** Rendered meta uniqueness, length caps, plan-correspondence, single non-empty H1, error-page indexability go to `development-render-verify`. Title-vs-primary-keyword (writer-source) goes to `content-writing-verify` as a `verify/content-writing-coverage` extension. `foundation-verify` is too early — rendered HTML does not yet exist there.

**Q4 — Plan-correspondence dependency: dual contract.** Optionality is a property of the subroutine; mandatory-via-handoff-contract is a property of the three website blueprints.

- Inside the subroutine itself: optional, gated on artifact discoverability via `previous_phase_handoff_path` traversal. A direct `test-verify` run against an arbitrary built site runs only the inputs-independent assertions when `meta-mapping.md` is absent.
- Inside the three website blueprints: each routes through `seo-planning` upstream, so absence of `meta-mapping.md` at `development-render-verify` is a handoff contract failure surfaced by the existing handoff-schema hook and named in the blueprint's `## Phase Contracts` row — not a quiet pass.

Additional decisions (resolved by the rebuttal round):

**Blueprint scope.** Three named website blueprints in scope; `.claude/workspaces/seo/blueprints/technical-seo-audit.md` explicitly out of scope.

**Phase Contracts updates.** Each of the three blueprints carries a `## Phase Contracts` table whose blocking rows are scanned by `framework:verify`. Adding the verifier to `subroutines:` frontmatter without updating that table would leave the executable phase list ahead of the documented enforcement surface. The implementation adds a new `## Phase Contracts` row per blueprint with stable PCC- codes following the existing `PCC-LBW-`, `PCC-NBW-`, `PCC-ECOM-` series.

**Subroutine spec sharpening.** The new subroutine declares two contract details inside its spec, not merely in the risk register:

- An indexable-route filter precedes uniqueness comparison. Utility pages, paginated routes, faceted ecommerce URLs, and intentionally non-indexable pages are excluded by filtering against the rendered `<meta name="robots">` content. The 404 `noindex` default check stays in scope; broader route-class indexability policy stays at `seo-validation`.
- A `meta-mapping.md` parser shape is declared. The subroutine specifies the accepted markdown table shape (or a small allowed set) and a route-key normalization rule (case, trailing slash, leading slash, fragment stripping) before comparison.

**Writer-side keyword source.** The writer's title is compared against the primary keyword sourced from the unit spec when present, falling back to `meta-mapping.md`. This preserves the catch-early posture inside the writer-source artifact chain.

**Fixture seam.** `.claude/skills/test-verify/scripts/` is the concrete target — that folder already exists for verifier support code in the parent skill. One smoke script covers all five named cases (duplicate description, plan-mismatch, missing H1, over-cap title, indexable 404), with duplicate-description and plan-mismatch as the primary verifying cases. No new fixture framework is created.

**Error-page override.** Default 404 `noindex` is enforced unless an already-existing blueprint or handoff artifact declares an override. If no such surface exists at implementation time, none is invented in this issue.

**Uniqueness algorithm.** Exact-string equality in V1. Jaccard / embedding-pairwise remains the responsibility of `test-audit-pbn-network`.

## Detailed Checklist

### A — Subroutine and skill contract

- [ ] Author `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` with the existing one-page contract shape:
  - Header line `Render-layer slice: meta`
  - `Read:` block listing `phase_handoff_path`, `previous_phase_handoff_path` for chain traversal back to the `seo-planning` artifact, the built output directory, the `seo-planning` `meta-mapping.md` path when discoverable, and the route inventory source used for the indexable-route filter
  - Indexable-route filter rule: routes whose rendered `<meta name="robots">` includes `noindex` are excluded from per-route uniqueness comparisons; the 404 route is still asserted for the `noindex` default
  - `meta-mapping.md` parser-shape declaration: accepted markdown table shape (one canonical shape, or a small allowed set documented inline) and a route-key normalization rule (case-insensitive, trailing slash trimmed, leading slash retained, fragments stripped) applied before correspondence comparison
  - `Cross-reference:` block with the named assertions: title presence per indexable route, title length cap (sourced from the seo-planning artifact when present; default 60 chars otherwise), description presence per indexable route, description length cap (default 160), title uniqueness per indexable route (exact-string equality), description uniqueness per indexable route, title-vs-plan correspondence, description-vs-plan correspondence, single non-empty `<h1>` per indexable route, error-page indexability default (404 route ships `<meta name="robots" content="noindex">` unless an already-existing blueprint or handoff artifact declares an override)
  - `PASS threshold:` only if every applicable assertion passes
  - `FAIL threshold:` with stable per-assertion citation codes (`META_TITLE_DUPLICATE`, `META_DESCRIPTION_DUPLICATE`, `META_TITLE_MISSING`, `META_DESCRIPTION_MISSING`, `META_TITLE_OVERCAP`, `META_DESCRIPTION_OVERCAP`, `META_PLAN_MISMATCH`, `META_H1_EMPTY`, `META_H1_MULTIPLE`, `META_ERROR_PAGE_INDEXABLE`)
- [ ] Register the new id in `.claude/skills/test-verify/SKILL.md` `## Subroutines` table.
- [ ] Confirm the new subroutine respects `model: sonnet, tools: Read, Glob, Grep, Bash` from the parent skill frontmatter — no new tool surfaces.

### B — Writer-side extension

- [ ] Extend `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` cross-reference: when a primary keyword is discoverable for an indexable route — preferring the writer's unit spec, falling back to the upstream `meta-mapping.md` artifact via `previous_phase_handoff_path` traversal — assert the writer-source title for that route contains the primary keyword.
- [ ] Gate the new assertion on artifact presence; do not change behavior when neither source is discoverable.
- [ ] Add a `Render-layer slice: body` header on this subroutine.

### C — Vocabulary and cadence docs

- [ ] Add `Render-layer slice` row to `.claude/docs/concepts.md` table with the named slices (`body`, `meta`, `head`, `script`, `head-link`).
- [ ] Update `.claude/docs/llm-context.md` test-verify entry to name the new subroutine and the slice vocabulary.
- [ ] Add a Verifier Allocation Rule section to `.claude/workflow/orchestrator/verification.md` naming the catch-early posture as explicit policy: deterministic defects detectable from an upstream artifact must be allocated to the earliest verification phase that holds that artifact; downstream audit phases serve only judgment-bound checks.
- [ ] Add a slice header `Render-layer slice: body + meta-presence-only` on `.claude/skills/test-verify/subroutines/verify/render-coverage.md` so the new subroutine's complementary scope is unambiguous.
- [ ] Light-touch update to `.claude/docs/framework-overview.md` only if the new subroutine changes a user-facing intent statement.

### D — Blueprint wiring (three named blueprints)

- [ ] `.claude/workspaces/website/blueprints/local-business-website.md`:
  - Append `verify/meta-content-coverage` to the `development-render-verify` subroutines list.
  - Add a new row to the blueprint's `## Phase Contracts` table for the new verifier, using the next stable code in the `PCC-LBW-` series, naming the enforcement layer as the new subroutine inside `test-verify` and citing it alongside the existing `PCC-LBW-023` handoff-schema row.
- [ ] `.claude/workspaces/website/blueprints/national-brand-website.md`:
  - Same wiring with a stable code in the `PCC-NBW-` series.
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md`:
  - Same wiring with a stable code in the `PCC-ECOM-` series.
- [ ] Explicitly leave `.claude/workspaces/seo/blueprints/technical-seo-audit.md` unwired — record the rationale (no rendered-build artifact owned by the blueprint) in the implementation plan.

### E — Reference index

- [ ] In the same edit pass, update `.claude/docs/reference-index.md`:
  - `test-verify` row's Related Docs column: add the new vocabulary doc references (`concepts.md`, `verification.md`).
  - Update at parent-skill granularity for `test-verify`; do not add per-subroutine rows unless an existing subroutine-row convention already exists.
  - Confirm no other touched file needs an index entry change.

### F — Verification and regression

- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] Add a fixture-driven smoke under `.claude/skills/test-verify/scripts/` covering duplicate description and plan-mismatch as the primary verifying cases, with missing H1, over-cap title, and indexable 404 as additional cases inside the same script. No new fixture framework is created.
- [ ] Confirm `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md` still parse and that no other blueprint regressed by running the skill-shape scanner referenced in `reference-index.md` (`scripts/scan-skill-shape.ts`).
- [ ] Confirm the merge-time `framework:verify` Phase Contracts scan passes against the three updated blueprints.

## Acceptance Criteria

1. `verify/meta-content-coverage` ships with the framework and is registered in `test-verify/SKILL.md`.
2. The three named website blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`) each invoke the new subroutine at `development-render-verify` and carry a new `## Phase Contracts` row referencing the new verifier as the enforcement layer.
3. `.claude/workspaces/seo/blueprints/technical-seo-audit.md` is unchanged.
4. A blueprint run that ships duplicate meta descriptions across routes, a missing single non-empty H1, an over-cap title, or a meta mapping that did not propagate from `seo-planning` into rendered HTML fails the upstream verification phase with a clear per-assertion citation.
5. `.claude/workflow/orchestrator/verification.md` names the catch-early posture as an explicit Verifier Allocation Rule and lists the meta-content checks under the upstream verification phase.
6. `.claude/docs/concepts.md` records the render-layer slice vocabulary.
7. The new subroutine declares its slice in a single-line header; `verify/render-coverage` and `verify/content-writing-coverage` declare theirs in the same edit pass. No other existing subroutine is modified for slice headers in this issue.
8. The new subroutine spec declares the indexable-route filter and the `meta-mapping.md` parser shape inside its `Read:` block — not only in the risk register.
9. The writer-side extension prefers the writer's unit spec as the primary-keyword source and falls back to `meta-mapping.md`; the extension is a no-op when neither source is discoverable.
10. The fixture smoke under `.claude/skills/test-verify/scripts/` ships in the same PR as the subroutine and covers all five named cases.
11. `reference-index.md` is updated in the same edit pass at parent-skill granularity for `test-verify` and the merge-time index audit passes.

## Done Means

The witness defect class (61 of 164 routes sharing one meta description, plus the template-hygiene checks named in the seed) is caught at `development-render-verify` rather than `seo-validation` in every shipped website blueprint that has both phases. The next consumer-project website blueprint with a `seo-validation` phase does not need any opt-in to gain the catch-early behavior. `.claude/workspaces/seo/blueprints/technical-seo-audit.md` is correctly left out of scope because it has no rendered-build artifact.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md` — current verification skill contract; gains a new subroutine row.
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — closest neighbor; gains slice header.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — gains the title-vs-primary-keyword extension and slice header.
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` — reference for one-page subroutine shape.
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md` — reference for single-purpose subroutine shape.
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` — reference for citation-code style (`FAIL: CSS_OUTPUT_MISSING_RULE:<class>`).
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — reference for multi-stage internal assertions emitting one verdict.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — current first detector for the four defect classes; not modified, just relieved of detection responsibility.
- `.claude/skills/_principles/principles-test.md` — `Bugs Are Cheaper Early`, `Specificity Over Vagueness`, and `Reproduce Before Report` are the directly relevant principles.

### Documentation

- `.claude/docs/reference-index.md` — must be updated in the same edit pass.
- `.claude/docs/framework-overview.md` — verification-cadence intent surface; Phase Contracts scanning ground.
- `.claude/docs/concepts.md` — gains the render-layer slice vocabulary.
- `.claude/docs/llm-context.md` — agent-facing quick reference; gains the new subroutine and slice vocabulary.
- `.claude/docs/validation.md` — explicit-verification-phase doctrine surface; cross-reference only.

### Workflow

- `.claude/workflow/orchestrator/verification.md` — gains the Verifier Allocation Rule.
- `.claude/workflow/skill-shape-contract.md` — the new subroutine must conform to the parent skill's tool / model contract; cross-reference only.
- `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md` — three blueprint wiring targets.

### Principles

- `.claude/skills/_principles/principles-test.md` — Bugs Are Cheaper Early, Specificity Over Vagueness, Reproduce Before Report.

### Root Artifacts

- `.claude/schemas/handoff-v1.schema.yaml` — the verified-input contract the new subroutine participates in; expected to remain untouched (the subroutine reads from the same handoff fields the catalog already reads from).

## Doc/Code Tensions

- `framework-overview.md` and `verification.md` describe the cadence as catch-early. The verifier subroutine catalog under `.claude/skills/test-verify/subroutines/verify/` enumerates one subroutine per artifact class and reads meta-tag presence only at render-coverage time, leaving meta semantics unread. The tension is between the documented cadence intent (exhaust deterministic checks where inputs exist) and the catalog's implicit per-artifact scope. The new Verifier Allocation Rule resolves this tension by naming the policy explicitly.
- `concepts.md` enumerates `Handoff`, `Checkpoint`, `Deterministic verification`, `Verification phase`, `Shared deliverable`, and `Verification gate script`, but names no render-layer slice. The framework names the artifact (rendered HTML) but not the layers within the artifact (`body`, `meta`, `head`, `script`, `head-link`), which leaves verifier scope ad hoc. The new `Render-layer slice` row resolves this.
- The downstream `test-audit-technical-seo` skill ships a `scope: validation` pass that today is the first detector of meta-content uniqueness, meta-vs-plan correspondence, empty headings, error-page indexability defaults, and title-length caps. The skill's own documented purpose is SEO-quality validation. The new subroutine relieves the audit skill of deterministic first-detector duty for these defect classes without modifying the audit skill itself.

## Addendum Log

- 2026-05-20 — Imported from `issues/P-draft-meta-verification-coverage.md` via `tamdoma-consult-issue`. Seed file kept in place per existing seed-import precedent (`P-draft-mockup-content-coverage.md` alongside `P-draft-mockup-content-coverage/`).
- 2026-05-22 — Deferred per `D-merge-phase-contract-coverage` Planning Fork 5 sibling-retirement matrix. Review for absorption or independent runtime owner once the merged coverage surface clarifies where the verifier owner should live. Classification source: the now-removed `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (folder removed by main commit `97d0840a`; matrix content preserved in the refresh-sibling-plans umbrella's planning brief `## Scope` prior to its own merge cleanup, and recoverable from main's git history at commit `97d0840a`'s parent).
- 2026-05-23 — Planning synthesis written. Both consultants converged on the structural decisions (one new subroutine; three blueprint wiring; render-verify allocation for rendered checks; content-writing-verify allocation for writer checks; narrow slice-header rollout; exact-string equality for V1 uniqueness). The rebuttal round resolved five sharpenings (plan-correspondence dual contract, explicit three-blueprint scope plus technical-seo-audit exclusion, Phase Contracts row updates per blueprint, indexable-route filter + parser-shape into the subroutine spec, writer-side unit-spec-preferred primary-keyword source) and one further Codex sharpening (no invented error-page override). No unresolved forks remain. Awaiting operator approval to advance to implementation drafting.
