# Meta Verification Coverage — Planning Brief

## User Intent Snapshot

**Requested change.** Close a verification-cadence gap in `test-verify`: deterministic meta-layer defects (per-route meta uniqueness, rendered-meta-vs-`seo-planning` correspondence, single-non-empty-H1, error-page indexability default, title and description length caps, title-vs-primary-keyword) currently surface for the first time at the downstream `seo-validation` phase even though the rendered HTML or the writer markdown carries everything needed to catch them at an earlier verification phase. Catch them where the inputs already exist.

**Outcome sought.** A blueprint run that ships a meta-layer uniqueness defect, a missing single non-empty H1, an over-cap title, or a per-route meta mapping that did not actually propagate from `seo-planning` into the rendered HTML must fail at `development-render-verify` (deterministic structural slice) or `content-writing-verify` (writer-source slice) — not at `seo-validation`. The `seo-validation` phase remains the gate for genuinely judgment-bound SEO-quality checks.

**Why this matters now.** The witness consumer project completed body-text uniqueness verification across multiple cycles with green verdicts at every gate, then `seo-validation` discovered 61 of 164 routes shared one fallback meta description. The framework's stated catch-early posture is honored for the body slice and silently delegated for the meta slice. The next consumer-project blueprint with a `seo-validation` phase will hit the same trap unless the verifier catalog gains a meta-slice reader.

**Constraints and exclusions.**

- Do not break the existing six `verify/*-coverage` subroutines. The change is additive.
- Do not subsume `seo-validation`. Keyword-density curves, link-graph anchor distribution, schema-quality judgments, anchor over-optimization, JSON-LD semantic validity beyond parse correctness, and route-class indexability policy remain at `seo-validation`.
- Do not require consumer-project blueprints to opt in manually. Blueprints that ship a `seo-validation` phase should pick up the new upstream subroutine by default.
- Do not silently extend `verify/render-coverage` to read meta semantics. The cadence-allocation decision must be explicit, and verifier subroutines should declare their render-layer-slice scope.
- Do not collapse the title-vs-primary-keyword check into the render-time meta subroutine when the writer markdown side can catch it earlier with the same `seo-planning` artifact as input.
- Stay aligned with the operator-invariant primitive in the sibling seed `P-draft-handoff-constraint-propagation.md`: the new subroutine should be able to bind a future render-layer-slice declaration from that primitive without rewrites.

**Decision trigger.** Planning synthesis is approved once the four consult questions in `Decision framing` are resolved with one chosen path per question, the checklist below has explicit target files, and the addendum log records the import provenance.

## Scope

In-scope for this issue:

- A new verifier subroutine `verify/meta-content-coverage` under `.claude/skills/test-verify/subroutines/verify/` that exhausts deterministic checks against the rendered HTML meta slice: title presence, title length cap, description presence, description length cap, title and description per-route uniqueness, title and description correspondence to the `seo-planning` `meta-mapping.md` artifact when present, single non-empty `<h1>` per indexable route, error-page indexability default (`<meta name="robots" content="noindex">` on the 404 route).
- An extension to `verify/content-writing-coverage` that adds a title-vs-primary-keyword cross-reference at write time, gated on the presence of the upstream `seo-planning` artifact (no behavior change when the artifact is absent).
- A render-layer-slice vocabulary added to `concepts.md` and reflected in `llm-context.md`. Slice names: `body`, `meta`, `head`, `script`, `head-link`. Each `verify/*-coverage` subroutine names the slice it reads in a single-line header.
- A cadence-doctrine update in `.claude/workflow/orchestrator/verification.md` that names the catch-early posture as an explicit verifier-allocation rule (deterministic defects detectable from an upstream artifact must be allocated to the earliest verification phase that holds that artifact; downstream audit phases serve only judgment-bound checks).
- Wiring the new subroutine into `local-business-website.md` at the `development-render-verify` phase, alongside `verify/render-coverage`, and adding the extension to `content-writing-verify`. Apply the same wiring to any other blueprint that already lists `seo-validation`.
- `reference-index.md` updates for the touched skills, docs, and workflow files in the same edit pass that adds them.

## Non-Goals

- Consumer-project template defects (title double-suffix, description fallback resolver bugs) that produced the witness symptoms. Those belong in the consumer project's own remediation backlog.
- SEO-quality validations that need broader context (keyword-targeting density, internal-link-graph anchor distribution, schema-recommendation coverage, anchor over-optimization, route-class indexability policy, JSON-LD semantic validity beyond parse correctness). They stay at `seo-validation`.
- Implementing the operator-invariant primitive in the sibling seed. This issue must leave room for that primitive to bind a future render-layer-slice declaration, but must not block on it.
- A retroactive migration that forces every existing `verify/*-coverage` subroutine to declare its slice in a single pass. Slice declarations on existing subroutines are an opportunistic doc improvement and can land in the same PR or a follow-up.

## Deliverables

- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` — new subroutine following the existing one-page Read / Cross-reference / PASS / FAIL contract format.
- `.claude/skills/test-verify/SKILL.md` — Subroutines table updated to register `verify/meta-content-coverage`.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — extended cross-reference adding the title-vs-primary-keyword check, gated on the `seo-planning` artifact.
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — optional one-line header declaring its render-layer-slice scope (`body` plus presence-only meta) so the new subroutine's complementary scope is unambiguous in the catalog.
- `.claude/docs/concepts.md` — add `Render-layer slice` row with the five named slices.
- `.claude/docs/llm-context.md` — add a short blurb under `test-verify` in the Skill Inventory naming the new subroutine and the slice vocabulary.
- `.claude/workflow/orchestrator/verification.md` — add an explicit Verifier Allocation Rule section.
- `.claude/workspaces/website/blueprints/local-business-website.md` — `development-render-verify` and `content-writing-verify` subroutine arrays updated.
- Any other shipped blueprint that already lists a `seo-validation` (or equivalent SEO-audit) phase — same wiring update in the same edit pass.
- `.claude/docs/reference-index.md` — Related Docs column updated for every touched file.

## Inputs Reviewed

- `issues/P-draft-meta-verification-coverage.md` — imported seed report (kept in place per the existing seed-import precedent of `P-draft-mockup-content-coverage`).
- `issues/P-draft-handoff-constraint-propagation.md` — sibling seed (operator-invariant primitive).
- `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/concepts.md`, `.claude/docs/validation.md`.
- `.claude/skills/test-verify/SKILL.md` and all six current subroutines under `subroutines/verify/`.
- `.claude/workflow/orchestrator/verification.md`.
- `.claude/skills/_principles/principles-test.md`.
- `.claude/skills/test-audit-technical-seo/SKILL.md` (current first detector for the four defect classes).
- `.claude/workspaces/website/blueprints/local-business-website.md` (witness blueprint with both a render-verify and a seo-validation phase).

## Findings

- **F1 — Catalog asymmetry.** The current six `verify/*-coverage` subroutines cover body, components, CSS, render structure, and remediation. None reads the meta-tag content slice of the rendered HTML. The closest neighbor, `verify/render-coverage`, runs a per-template sample grep for "expected content strings" — a presence check, not a cross-route semantic check, and not over the meta slice.
- **F2 — Phase-allocation asymmetry.** `development-render-verify` in `local-business-website.md` (phase 22) is the only verification phase between page assembly and `seo-validation` (phase 23). Every deterministic meta-content defect that exists in the rendered HTML at phase 22 falls through to phase 23 by default.
- **F3 — Single-purpose subroutine convention.** Every existing subroutine reads one artifact slice and emits one PASS / FAIL. `verify/remediation-coverage` runs two sequential stages (COVERAGE then INTEGRITY) inside one subroutine and still emits one verdict. The new subroutine fits the same shape: one slice (`meta`), one verdict, several internal assertions.
- **F4 — Reader-contract is implicit.** No subroutine's header today states which render-layer slice it reads. The convention is inferred from the cross-reference description. The sibling-seed operator-invariant primitive cannot bind a `no-duplicate-content` invariant to "the meta layer of the rendered HTML" without that vocabulary.
- **F5 — Writer-side opportunity.** Title-vs-primary-keyword is the only one of the five defect classes the seed names that does not require rendered HTML. `write-content` already consumes the `seo-planning` `meta-mapping.md` artifact through the writer's input chain, so `verify/content-writing-coverage` can catch primary-keyword presence in the writer's title at write time — strictly earlier than render-verify.
- **F6 — Inputs already exist at the right phase.** At `development-render-verify`, the page-assembly output (rendered HTML) and the `seo-planning` `meta-mapping.md` are both on disk. The new subroutine needs no new orchestrator plumbing — it reads the same inputs the render-coverage subroutine already has, plus the `seo-planning` artifact (already a known fixed path).
- **F7 — Uniqueness algorithm precedent.** Cross-page uniqueness exists in the framework: `test-audit-pbn-network` runs paragraph-embedding pairwise and URL-slug Jaccard checks. The new subroutine's uniqueness check should reuse the simpler exact-string equality across all routes for `<title>` and `<meta name="description">` text (a stricter test than Jaccard, with no thresholding judgment). Pairwise similarity for near-duplicates is a future enhancement, out of scope here.

## Decision Framing

Four forks the planning consult must resolve before implementation:

1. **Subroutine shape (Q1).** One subroutine `verify/meta-content-coverage` exhausting the meta slice, or two split by responsibility (uniqueness vs plan-correspondence)? **Provisional:** one subroutine, matching catalog convention; multiple assertions inside, one verdict.
2. **Reader-contract scope (Q2).** Formalize an explicit render-layer-slice declaration on every subroutine, or one-off slice header on the new subroutine only? **Provisional:** add the slice vocabulary to `concepts.md` now, add a one-line header to the new subroutine and to `render-coverage` for contrast, and treat slice declarations on the other four subroutines as opportunistic same-pass updates without forcing a catalog-wide migration.
3. **Cadence allocation (Q3).** `foundation-verify`, `development-render-verify`, or both? **Provisional:** rendered-meta checks at `development-render-verify` (rendered HTML exists, page-assembly is the upstream phase). Writer-side title-vs-primary-keyword as an extension of `verify/content-writing-coverage` at `content-writing-verify`. `foundation-verify` is too early — rendered HTML does not yet exist there.
4. **Plan-correspondence dependency (Q4).** Required input or optional? **Provisional:** optional. When the `seo-planning` `meta-mapping.md` is present (verified via the `previous_phase_handoff_path` chain or a fixed deliverable path), run the plan-correspondence check; when absent, skip just that check and run the inputs-independent checks (uniqueness, length caps, single non-empty H1, error-page indexability).

## Detailed Checklist

### A — Subroutine and skill contract

- [ ] Author `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` with the existing one-page contract shape:
  - Header line `Render-layer slice: meta`
  - `Read:` block listing `phase_handoff_path`, `previous_phase_handoff_path` for chain traversal back to the `seo-planning` artifact, the built output directory, the `seo-planning` `meta-mapping.md` path when discoverable
  - `Cross-reference:` block with the named assertions: title presence per indexable route, title length cap (use the seo-planning cap; default 60 chars if unspecified), description presence per indexable route, description length cap (default 160), title uniqueness per route (exact-string equality across all rendered routes), description uniqueness per route, title-vs-plan correspondence, description-vs-plan correspondence, single non-empty `<h1>` per indexable route, error-page indexability default (404 route ships `<meta name="robots" content="noindex">` unless the blueprint overrides)
  - `PASS threshold:` only if every applicable assertion passes
  - `FAIL threshold:` with stable per-assertion citation codes (`FAIL: META_TITLE_DUPLICATE:<slug-a>,<slug-b>`, `FAIL: META_DESCRIPTION_MISSING:<slug>`, `FAIL: META_PLAN_MISMATCH:<slug>:<field>`, `FAIL: META_H1_EMPTY:<slug>`, `FAIL: META_TITLE_OVERCAP:<slug>:<len>`, `FAIL: META_ERROR_PAGE_INDEXABLE:<slug>`)
- [ ] Register the new id in `.claude/skills/test-verify/SKILL.md` `## Subroutines` table.
- [ ] Confirm the new subroutine respects `model: sonnet, tools: Read, Glob, Grep, Bash` from the parent skill frontmatter — no new tool surfaces.

### B — Writer-side extension

- [ ] Extend `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` cross-reference to add: when the `seo-planning` `meta-mapping.md` artifact is discoverable through `previous_phase_handoff_path`, assert the writer-source title for each indexable route contains the primary keyword recorded in the artifact.
- [ ] Gate the new assertion on artifact presence; do not change behavior when the artifact is absent.
- [ ] Add a `Render-layer slice: body` header on this subroutine.

### C — Vocabulary and cadence docs

- [ ] Add `Render-layer slice` row to `.claude/docs/concepts.md` table with the named slices (`body`, `meta`, `head`, `script`, `head-link`).
- [ ] Update `.claude/docs/llm-context.md` test-verify entry to name the new subroutine and the slice vocabulary.
- [ ] Add a Verifier Allocation Rule section to `.claude/workflow/orchestrator/verification.md` that names the catch-early posture as explicit policy: deterministic defects detectable from an upstream artifact must be allocated to the earliest verification phase that holds that artifact; downstream audit phases serve only judgment-bound checks.
- [ ] Light-touch update to `.claude/docs/framework-overview.md` only if the new subroutine changes a user-facing intent statement.

### D — Blueprint wiring

- [ ] Update `.claude/workspaces/website/blueprints/local-business-website.md`:
  - `development-render-verify` subroutines list: append `verify/meta-content-coverage`.
  - `content-writing-verify` subroutines list: no list change (the extension lives inside `verify/content-writing-coverage`); no-op confirmation only.
- [ ] Scan every other shipped blueprint that lists `test-audit-technical-seo` at `scope: validation` and apply the same wiring.

### E — Reference index

- [ ] In the same edit pass, update `.claude/docs/reference-index.md`:
  - `test-verify` row's Related Docs column: add the new vocabulary doc references (`concepts.md`, `verification.md`).
  - Add a new row for the new subroutine if the index conventionally lists subroutines (today only some are listed; match the existing pattern — no extra row is required if subroutines are not enumerated for `test-verify`).
  - Confirm no other touched file needs an index entry change.

### F — Verification and regression

- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] Add a fixture-style smoke that drives the new subroutine over a built site with a deliberate duplicate description and confirms FAIL with the right citation code (placement: `.claude/skills/test-verify/scripts/` or a sibling test surface — pick the seam already established by the skill).
- [ ] Confirm `local-business-website.md` blueprint still parses and that no other blueprint regressed by running the skill-shape scanner referenced in `reference-index.md` (`scripts/scan-skill-shape.ts`).

## Acceptance Criteria

1. `verify/meta-content-coverage` ships with the framework and is registered in `test-verify/SKILL.md`.
2. `local-business-website.md` (and every other shipped blueprint listing a `seo-validation` phase) invokes the new subroutine at the upstream verification phase by default.
3. A blueprint run that ships duplicate meta descriptions across routes, a missing single non-empty H1, an over-cap title, or a meta mapping that did not propagate from `seo-planning` into rendered HTML fails the upstream verification phase with a clear per-assertion citation.
4. `.claude/workflow/orchestrator/verification.md` names the catch-early posture as an explicit Verifier Allocation Rule and lists the meta-content checks under the upstream verification phase.
5. `.claude/docs/concepts.md` records the render-layer slice vocabulary.
6. The new subroutine declares its slice in a single-line header, and at least `verify/render-coverage` does the same so the contrast is visible.
7. `reference-index.md` is updated in the same edit pass for every touched file and the merge-time index audit passes.
8. A worked example (in the blueprint commit message or a short fixture run) demonstrates: meta-content-coverage fails at `development-render-verify`, the operator fixes the resolver, the `seo-validation` phase no longer reports the defect class it used to be first detector for.

## Done Means

The witness defect class (61 of 164 routes sharing one meta description, plus the template-hygiene checks named in the seed) is caught at `development-render-verify` rather than `seo-validation` in every shipped blueprint that has both phases. The next consumer-project blueprint with a `seo-validation` phase does not need any opt-in to gain the catch-early behavior.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md` — current verification skill contract; gains a new subroutine row.
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — closest neighbor; presence-only meta read today.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — gains the title-vs-primary-keyword extension.
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` — reference for one-page subroutine shape.
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md` — reference for single-purpose subroutine shape.
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` — reference for citation-code style (`FAIL: CSS_OUTPUT_MISSING_RULE:<class>`).
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — reference for multi-stage internal assertions emitting one verdict.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — current first detector for the four defect classes; not modified, just relieved of detection responsibility.
- `.claude/skills/_principles/principles-test.md` — `Bugs Are Cheaper Early` and `Reproduce Before Report` are the directly relevant principles.

### Documentation

- `.claude/docs/reference-index.md` — must be updated in the same edit pass.
- `.claude/docs/framework-overview.md` — verification-cadence intent surface.
- `.claude/docs/concepts.md` — gains the render-layer slice vocabulary.
- `.claude/docs/llm-context.md` — agent-facing quick reference, gains the new subroutine and slice vocabulary.
- `.claude/docs/validation.md` — explicit-verification-phase doctrine surface; cross-reference only.

### Workflow

- `.claude/workflow/orchestrator/verification.md` — gains the Verifier Allocation Rule.
- `.claude/workspaces/website/blueprints/local-business-website.md` — witness blueprint wiring.
- Any other blueprint under `.claude/workspaces/**/blueprints/*.md` that lists `test-audit-technical-seo` at `scope: validation`.

### Principles

- `.claude/skills/_principles/principles-test.md` — Bugs Are Cheaper Early, Specificity Over Vagueness, Reproduce Before Report.

### Root Artifacts

- `.claude/schemas/handoff-v1.schema.yaml` — the verified-input contract the new subroutine participates in; expected to remain untouched (the subroutine reads from the same handoff fields the catalog already reads from).

## Doc/Code Tensions

- `framework-overview.md` and `verification.md` describe the cadence as catch-early. The verifier subroutine catalog under `.claude/skills/test-verify/subroutines/verify/` enumerates one subroutine per artifact class and reads meta-tag presence only at render-coverage time, leaving meta semantics unread. The tension is between the documented cadence intent (exhaust deterministic checks where inputs exist) and the catalog's implicit per-artifact scope.
- `concepts.md` enumerates `Handoff`, `Checkpoint`, `Deterministic verification`, `Verification phase`, `Shared deliverable`, and `Verification gate script`, but names no render-layer slice. The framework names the artifact (rendered HTML) but not the layers within the artifact (`body`, `meta`, `head`, `script`, `head-link`), which leaves verifier scope ad hoc.
- The downstream `test-audit-technical-seo` skill ships a `scope: validation` pass that today is the first detector of meta-content uniqueness, meta-vs-plan correspondence, empty headings, error-page indexability defaults, and title-length caps. The skill's own documented purpose is SEO-quality validation. The tension is between the documented purpose (quality) and the operational role (deterministic-defect first detector).

## Addendum Log

- 2026-05-20 — Imported from `issues/P-draft-meta-verification-coverage.md` via `tamdoma-consult-issue`. Seed file kept in place per existing seed-import precedent (`P-draft-mockup-content-coverage.md` alongside `P-draft-mockup-content-coverage/`).
- 2026-05-22: Deferred per `D-merge-phase-contract-coverage` Planning Fork 5 sibling-retirement matrix. Review for absorption or independent runtime owner once the merged coverage surface clarifies where the verifier owner should live. Classification source: the now-removed `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (folder removed by main commit `97d0840a`; matrix content preserved in the refresh-sibling-plans umbrella's planning brief `## Scope` prior to its own merge cleanup, and recoverable from main's git history at commit `97d0840a`'s parent).
