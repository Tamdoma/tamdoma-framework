# Seeded Framework Issue

## User Intent Snapshot

A consumer-project operator running a multi-phase blueprint expected the framework's verification cadence to catch every variant of the "no-duplicate-content" doorway-pages risk before the late SEO-audit phase. The operator had explicitly declared a forward-binding uniqueness invariant at an early phase (see sibling seed `P-draft-handoff-constraint-propagation.md`). The framework's existing body-text uniqueness verifier upheld that invariant on the body layer through every phase, including a dedicated mini-blueprint remediation. The same risk in the meta layer (page title, meta description, single-H1 content) was not caught by any phase until the late, post-build SEO audit, by which point the artifacts had already been generated and remediation required going back through the data-extraction and build cycle. The operator wants the framework to detect this class of defect at the earliest phase where it is detectable, not at the last phase where it is detectable.

## Observed Symptom

A blueprint completes its foundation-verify pass with a green body-text uniqueness verdict and its render-verify pass with a green meta-presence verdict. The downstream SEO-validation phase then discovers that a large fraction of the rendered routes (in the witness project, 61 of 164) carry a single shared meta-description string because the per-route description spec authored at the SEO-planning phase never reached the page-render layer. The same SEO-validation phase also surfaces template-hygiene defects (empty heading tags, error-page missing `robots=noindex`, title-length cap exceeded) that are deterministic structural failures, not SEO-quality judgments. Both defect classes are detectable at strictly earlier phases:

1. **Meta-content uniqueness** — the same Jaccard-style comparison that the body uniqueness verifier runs on rendered body text can run on rendered `<title>`, `<meta name="description">`, and `<h1>` text. There is no machine reason it must wait for the SEO-audit phase.
2. **Per-route meta-vs-plan correspondence** — the seo-planning phase emits an authoritative per-route meta-mapping artifact. A verifier can compare the rendered meta tags against that artifact at the same point the structural render-verify phase runs.
3. **Template-hygiene structural checks** — empty headings, error-page indexability defaults, and title-length caps are content-free deterministic checks. They belong in the structural render-verify phase, not in the SEO-audit phase.
4. **Title-vs-primary-keyword alignment** — the content-writing-verify phase already has every input it needs (the writer markdown, the primary keyword from the SEO-planning artifact). It can fail at write time, not at audit time.

The downstream SEO-audit phase therefore serves as the only line of defense for defect classes that the earlier verification surfaces already had everything needed to detect.

## Expected Behavior

The framework's verification cadence should follow a cascade-and-catch-early posture, so each verification phase catches the defect classes for which it already holds all required inputs. Specifically:

1. The content-writing-verify phase should catch any per-route title or H1 that is missing the primary keyword recorded in the seo-planning artifact.
2. The foundation-verify phase should catch any rendered meta-tag content that fails the operator-declared uniqueness invariant on the meta layer, parallel to how it catches it on the body layer.
3. The development-render-verify phase should catch deterministic structural meta defects: empty heading tags, error-page indexability defaults, title-length cap exceeded, meta-tag-vs-planning-artifact correspondence.
4. The downstream SEO-audit phase should be the gate for SEO-quality concerns that the earlier phases cannot decide on their own: keyword-targeting density, internal-link-graph anchor distribution, schema-recommendation coverage, indexability policy at the route-class level, anchor over-optimization, JSON-LD semantic validity beyond parse correctness.

When a project completes through the SEO-audit phase, the only defects surfaced there should be the ones the earlier phases provably could not have caught on their own.

## Violated Framework Intent

The framework's stated intent (per `framework-overview.md`) is that each verification phase verifies the artifacts produced by the immediately preceding development or content phase, and that the verification cadence is structured to detect defects at the earliest phase where detection is possible. Verifier subroutines under `/.claude/skills/test-verify/subroutines/verify/` are organized by artifact class (content, components, render, CSS, remediation), not by defect class, and each subroutine is expected to exhaust the deterministic checks available against its artifact class. The current subroutine catalog exhausts deterministic checks on the body-text artifact class but does not exhaust them on the meta-tag artifact class.

A second violated intent is the framework's verification-coverage doctrine, which holds that a downstream verification phase should not be the first detector of a defect class the upstream verifier already had every input to catch. The SEO-audit phase being the first detector of meta-layer uniqueness and template-hygiene defects is a coverage gap, not a phase responsibility.

A third violated intent is the framework's commitment to the operator-declared invariant primitive (subject of sibling seed `P-draft-handoff-constraint-propagation.md`). An invariant declared as "no duplicate content under the doorway-pages rule" binds the entire rendered page, including the meta layer. The current verifier catalog reads invariants as body-scoped by default. The invariant primitive and the verifier catalog disagree about the scope of the artifact under verification.

## Why This Is Framework-Owned

The defect is in the framework's verification subroutine catalog, the cadence documentation, and the implicit artifact-scope convention that defines what a verifier reads from. A consumer project cannot fix it from inside its own scope:

- The subroutine catalog under `/.claude/skills/test-verify/subroutines/verify/` is the framework's enumeration of what gets checked at each verification phase. A consumer project cannot add a `verify/meta-content-coverage` subroutine that downstream blueprints would automatically pick up.
- The verifier-reader contract that determines which slice of a rendered artifact a verifier inspects (body text only versus body plus meta) is a framework-side convention not a consumer-project flag. Today the convention is implicit: `verify/render-coverage` reads structural attributes and presence; `verify/content-writing-coverage` reads body prose. Neither reads meta-tag content.
- The cadence documentation that prescribes which defect class is detected at which phase lives in `/.claude/workflow/orchestrator/verification.md` and the blueprint phase definitions under `/.claude/workflow/blueprints/`. A consumer project cannot rewrite the cadence without forking the blueprint.
- The operator-invariant primitive proposed in sibling seed `P-draft-handoff-constraint-propagation.md` needs a documented artifact-scope vocabulary so a declaration can specify whether it binds body, meta, both, or some other render-layer slice. That vocabulary is a framework-side schema concern.

A consumer project can patch its own templates and ship; the framework gap remains and the next consumer project hits it again.

## Broken Systemic Contract

The verifier-subroutine catalog under `/.claude/skills/test-verify/subroutines/verify/` is the framework's enumerated promise about what gets verified. The current enumeration covers:

- `verify/content-extraction-coverage` — that body content emitted into route data files matches the writer source
- `verify/content-writing-coverage` — that the writer markdown is shaped and complete per the writing-coverage contract
- `verify/component-coverage` — that the declared component inventory is present in the build
- `verify/css-output-coverage` — that the CSS contract holds at the build layer
- `verify/render-coverage` — that the rendered HTML is structurally valid and the build did not omit pages
- `verify/remediation-coverage` — that a remediation cycle's targeted output matches its handoff promise

Each subroutine's scope is implicit. The render-coverage subroutine in particular has no documented contract about whether it reads meta-tag content quality versus only meta-tag presence; in practice it reads presence. The catalog has no subroutine whose name or contract covers meta-tag content quality, per-route meta-vs-plan correspondence, single-H1-with-non-empty-content, error-page indexability defaults, or title-length cap. The closest neighbor is `verify/render-coverage`, which today does not extend into meta semantics.

The cadence documentation in `/.claude/workflow/orchestrator/verification.md` describes verification phases as "catching deterministic failures before downstream audits." Deterministic failures detectable from the rendered HTML alone include all four defect classes named above. The cadence is therefore not currently honoring its own documented intent.

Between the subroutine catalog (which has no meta-content-coverage subroutine) and the cadence documentation (which prescribes catch-early but is not enforced for meta artifacts), there is a gap. Downstream contracts fail silently:

- A blueprint that runs the full verification cadence can pass every phase and still ship 61 of 164 routes with identical meta descriptions, because no verifier in the upstream cadence reads meta-tag content uniqueness.
- The downstream SEO-audit phase then surfaces the defect at the most expensive point in the lifecycle (post-build, pre-launch), forcing a regeneration cycle.
- The operator-declared uniqueness invariant is effectively under-enforced even when every verifier reports green, because the invariant's binding scope was never machine-checked across artifact layers.

## Scope Of The Framework Problem

In scope:

- A new verifier subroutine (working name `verify/meta-content-coverage`) under `/.claude/skills/test-verify/subroutines/verify/` that exhausts deterministic checks against rendered meta tags: title presence, title length cap, title uniqueness, title-vs-planning-artifact correspondence, description presence, description length cap, description uniqueness, description-vs-planning-artifact correspondence, single-non-empty-H1, error-page indexability defaults.
- An extension to the verifier-reader contract (or new explicit contract) that allows a subroutine to declare which render-layer slice it reads, so the operator-invariant primitive can bind named slices instead of an implicit body-only default.
- A vocabulary clarification in `concepts.md` and `llm-context.md` distinguishing structural meta checks (deterministic, belongs at render-verify) from SEO-quality meta checks (judgment-based, belongs at SEO-audit). The current implicit grouping puts both at SEO-audit.
- A cadence-documentation update in `/.claude/workflow/orchestrator/verification.md` formalizing the catch-early posture as a verifier-allocation rule rather than a convention.
- A blueprint-side phase declaration update for any blueprint that ships an SEO-audit phase, ensuring it lists meta-content-coverage as a prerequisite verification subroutine at an earlier phase, not as the SEO-audit's first detection responsibility.

Out of scope:

- Implementation of the consumer-project-specific resolver bug that produced the witness symptoms (title double-suffix, description fallback). Those are consumer-project template defects and fall under the consumer-project's own remediation backlog, not the framework's.
- SEO-quality judgments that genuinely require the SEO-audit phase's broader context (keyword-targeting density curves, link-graph anchor distribution, schema-recommendation coverage). The seed proposes moving deterministic checks earlier, not collapsing the SEO-audit phase.
- The relationship between the operator-invariant primitive (sibling seed) and this seed's verifier-catalog extension. The two seeds are mutually reinforcing but independently consultable; the consult phase for each can proceed without the other being resolved first.

## Recommended Direction

Treat this as a `consult-issue` candidate. The framework anchors to read first during consult are `verification.md`, `framework-overview.md`, the existing verifier subroutine inventory under `/.claude/skills/test-verify/subroutines/verify/`, and the blueprint phase declarations for any blueprint that has an SEO-audit phase. The consult should answer four questions before implementation planning:

1. **Subroutine shape.** Is `verify/meta-content-coverage` a single subroutine that exhausts meta-layer deterministic checks, or two subroutines split by responsibility (uniqueness versus plan-correspondence)?
2. **Reader-contract scope.** Should the framework formalize an explicit render-layer-slice declaration on every verifier subroutine, or is meta-content-coverage a one-off extension to the implicit reader convention?
3. **Cadence allocation.** Do meta-content checks live at foundation-verify (next to body dc-1), at development-render-verify (next to structural HTML checks), or both with different responsibilities?
4. **Plan-correspondence dependency.** Does the new subroutine require the seo-planning artifact as a verified input, or does it run against rendered meta alone for cross-page uniqueness checks and skip the plan-correspondence check when the artifact is absent?

## Acceptance Criteria

The framework change is accepted when:

1. A new verifier subroutine ships with the framework that exhausts deterministic checks against rendered meta tags: uniqueness, length caps, plan-correspondence, single-non-empty-H1, error-page indexability defaults, title-length cap, description-length cap.
2. At least one upstream verification phase (foundation-verify or development-render-verify, per consult outcome) is wired to invoke the new subroutine by default in any blueprint that ships an SEO-audit phase.
3. The cadence documentation in `/.claude/workflow/orchestrator/verification.md` names the catch-early posture as a verifier-allocation rule, lists meta-content checks under the upstream verification phase, and explicitly carves out the SEO-quality checks that remain at the SEO-audit phase.
4. The verifier-reader contract clarifies (in `verification.md` or a sibling doc) that verifier subroutines declare their render-layer-slice scope, so operator-declared invariants can bind named slices.
5. A blueprint run that ships a meta-layer uniqueness defect fails the upstream verification phase with a clear, actionable error citing the specific meta-content-coverage assertion that failed.
6. A worked example in a blueprint demonstrates the new cadence: meta-content-coverage fails at the upstream phase, the operator fixes it before the build is generated, the SEO-audit phase no longer reports the defect class it used to be first detector for.

## Constraints And Exclusions

- Do not break existing verifier subroutines. The new subroutine is additive. Existing consumer-project blueprints that do not invoke it continue to behave identically.
- Do not subsume the SEO-audit phase. Keyword-targeting density, link-graph analysis, schema-quality judgments, anchor-distribution checks, and route-class indexability policy remain at the SEO-audit phase. The seed proposes moving only the deterministic-and-cheap checks upstream.
- Do not collapse meta-content-coverage into render-coverage by extending the latter silently. The cadence-allocation decision must be explicit so blueprints can read the contract and verifiers can declare their scope.
- Do not require consumer-project changes to existing blueprints to benefit from the new subroutine. A blueprint that does not invoke the subroutine should behave identically before and after this change; only blueprints that opt in (or that the framework wires in by default to those shipping an SEO-audit phase) gain the catch-early behavior.

## Sanitized Evidence Summary

A consumer project running a multi-phase blueprint completed body-text uniqueness verification across multiple cycles, including a dedicated mini-blueprint remediation, with a green verdict at every gate. The downstream SEO-audit phase then surfaced that a large fraction of the rendered routes shared a single fallback meta-description string, an analog of the body-text doorway-pages risk the upstream verifier had been built to detect on the body layer. The same SEO-audit phase also surfaced template-hygiene defects (empty heading tags, error-page missing the indexability default, title-length cap exceeded) that were deterministic structural failures and required no SEO-quality judgment to detect. Both defect classes were detectable from the rendered HTML alone at the immediately upstream verification phase, but no verifier subroutine in the framework's existing catalog read the meta-tag content slice of the rendered HTML. The consumer project's outcome demonstrates that the framework's verification cadence currently honors the catch-early posture for body-layer defects and silently delegates meta-layer defects to the latest possible phase.

## Framework Context Anchors

### Skills

- `/.claude/skills/test-verify/SKILL.md` — current verification skill contract; no documented render-layer-slice declaration on subroutines
- `/.claude/skills/test-verify/subroutines/verify/render-coverage.md` — current structural HTML verifier; reads meta-tag presence only
- `/.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` — current body-content verifier
- `/.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — current writer-source verifier
- `/.claude/skills/test-audit-technical-seo/SKILL.md` — current downstream SEO audit; first detector of meta-content defect classes today

### Documentation

- `/.claude/docs/framework-overview.md` — declares verification-cadence intent
- `/.claude/docs/concepts.md` — current vocabulary (verification phase, deterministic verification); no render-layer-slice vocabulary
- `/.claude/docs/llm-context.md` — agent-facing quick reference; no meta-content-coverage entry

### Workflow

- `/.claude/workflow/orchestrator/verification.md` — current verification behavior contract; describes catch-early posture but does not enforce it via verifier-allocation rule
- `/.claude/workflow/blueprints/local-business-website*` — current blueprint that ships both a render-verify phase and a downstream SEO-audit phase; meta-content responsibilities currently allocated to the latter

### Principles

- `_principles/*` (any principle articulating "exhaust the deterministic checks at every verification phase" or "downstream audits do not serve as the first defect detector for upstream-detectable defects") — to be consulted for the prevailing posture

### Root Artifacts

- `/.claude/schemas/handoff-v1.schema.yaml` — referenced for the verified-input contract that the new subroutine will participate in

## Doc/Code Tensions

`framework-overview.md` and `verification.md` describe the verification cadence as catch-early: each verification phase exhausts the deterministic checks available against its artifact class. The verifier subroutine catalog under `/.claude/skills/test-verify/subroutines/verify/` enumerates one subroutine per artifact class but does not document a render-layer-slice scope on each one. In practice the render-coverage subroutine reads presence-and-shape on meta tags and stops; content-writing-coverage reads writer markdown and stops; no subroutine reads meta-tag content. The tension is between the documented cadence intent (exhaust deterministic checks) and the catalog's implicit per-artifact scope (which leaves meta-tag content unread).

`concepts.md` enumerates Verification phase, Deterministic verification, and Verification gate script. It does not enumerate a render-layer-slice vocabulary. The tension is in the vocabulary itself: the framework names the artifact (rendered HTML) but does not name the layers within the artifact (body, meta, head, script, head-link), which makes verifier-scope declarations ad hoc and undocumented.

The downstream SEO-audit skill (`test-audit-technical-seo`) ships with a scope=validation pass that today serves as the first detector of meta-content uniqueness, meta-vs-plan correspondence, empty headings, error-page indexability defaults, and title-length caps. The skill's own purpose, as documented, is SEO-quality validation (keyword targeting, link-graph analysis, schema-quality judgment). The tension is between the documented purpose of the SEO-audit skill (quality) and its operational role in the current cadence (deterministic-defect first detector by default).
