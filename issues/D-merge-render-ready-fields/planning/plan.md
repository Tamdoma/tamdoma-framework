# Planning Plan - render-ready-fields

## User Intent Snapshot

- Requested change: Create a real consult-issue root for the render-ready text-field leaf from `issues/P-draft-render-ready-producer.md`, replacing the temporary series seed materialization. The framework fix should make `write-content` emit visible-copy fields that are already safe to render, without authoring labels or IA taxonomy slug particles leaking into headings, anchor labels, or other rendered string surfaces.
- Outcome sought: Producer skills, not renderers or downstream cleanup passes, own the content-shape contract for every render-eligible visible-copy string they emit.
- Why this matters now: A `local-business-website` blueprint walk shipped H2/H1 strings containing author-internal labels and taxonomy particles into production-visible Astro components. Recent framework commits improved adjacent structural contracts, but did not implement this field-value render-readiness rule.
- Constraints and exclusions: No defensive renderer cleanup, no consumer-app data sweep, no broad content-schema hardening, and no fallback behavior. Keep the remedy in producer-side `write-content` contracts, unit instructions, and a deterministic verification lane.
- Decision trigger: Synthesized below in `## Decision`.

## Scope

In scope:

- `.claude/skills/write-content/SKILL.md` as the top-level skill contract surface.
- `.claude/skills/write-content/kit/contracts.md` as the durable content-shape contract surface.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` where IA-owned taxonomy and page identity are projected into unit specs.
- `.claude/skills/write-content/subroutines/units/service-page.md` and any sibling unit subroutine that emits rendered heading or anchor-label fields from slug-derived or section-framing data, edited only where the unit actually emits a render-eligible entity-named surface.
- `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` as the existing co-anchor for renderable content vs producer-internal metadata.
- A `render-ready-fields` rule pack extension to the existing `.claude/skills/test-content-quality/` gate, plus fixtures under `.claude/skills/test-content-quality/test/render-ready-fields/`, wired through the existing `bun run test:content-quality` script and `framework:verify` dependency.
- A `_shared/constants/<name>.json` authoring-label prohibition list, only if both the contract section and the validator consume it.

Out of scope:

- Rewriting the already-generated consumer Astro data files.
- Adding renderer-side stripping helpers or tolerant schemas.
- Changing Astro content collection Zod shapes just to catch producer-owned string mistakes.
- The separate canonical-route lookup issue.
- Adding a new top-level `write-content` package script or a parallel verification path.
- Adding new `inputs.primary_*_label` fields or a new prep step.
- A general English noun-phrase heuristic in the verifier.

## Deliverables

- A named `## Render-Ready Field Contract` section in `.claude/skills/write-content/kit/contracts.md` covering H1 hero headings, H2 section headings, anchor text, CTA labels, section labels, and any field whose value is interpolated verbatim into a downstream component prop.
- A short pointer paragraph in `.claude/skills/write-content/SKILL.md` `## Output -> ## Page Format`, immediately below the existing `<!-- METADATA -->` parser-contract paragraph, that links to the new `kit/contracts.md` section. Two-surface idiom mirroring how the document-level metadata boundary is currently surfaced.
- Annotations on `inputs.primary_service`, `inputs.primary_location`, and unit-type analogues (`solution_name`, `industry_name`, `product_name`, `category_name`, etc.) in `kit/contracts.md` `## Parallel Unit Contract`, naming them explicitly as render-ready display labels.
- A tightened `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 3 wording so the render-ready display-label invariant is explicit at the population site: the field's purpose line and source-projection rule make clear the value must come from IA's editorial display label, not from the route slug or unit identifier. Clarification edit, not a new prep step.
- Updates to each unit subroutine that actually emits a render-eligible entity-named heading or label so the rendered surface is interpolated verbatim from the explicit display field. Inspect-then-edit posture: subroutines that do not emit such surfaces are not touched.
- A `render-ready-fields` rule pack inside `.claude/skills/test-content-quality/` containing two deterministic checks, both scoped to the render-eligible field class defined in the new contract section:
  - `authoring-label-leak` - scans values in that class for prohibition-list prefixes (`Local anchor:`, `Internal anchor:`, `Anchor:`, `TODO:`, `Note to editor:` as the seed list).
  - `taxonomy-particle-leak` - scans values in that class for a literal title-cased segment of the page's own `route` parent slug as the leading word.
- Fixtures under `.claude/skills/test-content-quality/test/render-ready-fields/`: `pass/`, `fail-authoring-label/`, `fail-taxonomy-particle/`, `pass-h1-equals-primary-service/`, and one ambiguous-positive fixture to lock the taxonomy-particle check's narrow scope.
- A halt-on-missing-display-label posture at prep, modeled on the existing `CANONICAL_SOURCE_VIOLATION` refusal pattern at `prep/extract-unit-specs.md` Step 2.6b. If implementation discovers a page kind whose IA source is slug-only today, that surfaces as an `arch-create-ia` contract correction to escalate, not a prep-side normalization to engineer.
- Reference-index updates only for added files (new constants JSON, fixture tree) and the `test-content-quality` row Purpose annotation.

## Inputs Reviewed

- `issues/P-draft-render-ready-producer.md` - source seed and leaf breakdown.
- `.claude/docs/reference-index.md` - framework lookup map and ownership anchor.
- `.claude/docs/llm-context.md` - vocabulary anchor for `arch-create-ia`, `write-content`, and `dev-build-astro`.
- `.claude/docs/framework-overview.md` - vocabulary anchor for skills, phases, checkpoints, and verification.
- `.claude/docs/canonical-data-sources.md` - related producer-side source-of-truth pattern; relevant by analogy, not the direct text-field solution.
- `.claude/docs/validation.md` - layered deterministic verification surface.
- `.claude/skills/write-content/SKILL.md` - confirms `write-content` writes copy and does not own IA; `## Validation Contract` (line 442) delegates body-content validation to `test-content-quality`.
- `.claude/skills/write-content/kit/contracts.md` - confirms unit-spec contracts exist but no visible-copy render-readiness contract is present.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - confirms a prep-time canonical-source refusal pattern (Step 2.6b `CANONICAL_SOURCE_VIOLATION`) already exists for IA-owned entity sets; Step 3 currently labels `primary_service` only as "Service being described".
- `.claude/skills/write-content/subroutines/units/service-page.md` - confirms unit writers receive `unit_id`, `route`, and editorial inputs, and the H1 template was silent on whether the heading must come verbatim from `inputs.primary_service`.
- `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` - existing two-surface idiom precedent.
- `.claude/skills/test-content-quality/SKILL.md` - existing post-write deterministic gate identity, dispatch surface, and grouped-report shape.
- `package.json` lines 23 and 36 - `test:content-quality` already wired into `framework:verify`.

## Findings

- The existing `write-content` contract is spec-first and producer-strict about missing unit data, but it does not classify rendered string fields by content shape. The two seed leaks are two surfaces of one missing rule.
- The `<!-- METADATA -->` document-level boundary is canonical in `kit/contracts.md` and surfaced from `SKILL.md` `## Output -> ## Page Format` with a short pointer. The render-ready field rule must follow that exact two-surface idiom; a new "Universal-Rule-style" row would invent a doc shape `SKILL.md` does not currently use.
- The taxonomy leak (`Services Drain Cleaning` as H1) is a writer-derivation bug, not a missing-input bug. The unit spec already carries `inputs.primary_service`; the writer derived from `route` because the template was silent on which was authoritative.
- The authoring-label leak (`Local anchor: Schedule Service`) is the field-value analogue of the document-level metadata problem and warrants the same data-owned prohibition treatment.
- `test-content-quality` is the existing content-shape verifier primitive. Adding a parallel `write-content`-owned verifier and package script would create a second post-write gate for the same producer surface.
- The `CANONICAL_SOURCE_VIOLATION` pattern at `prep/extract-unit-specs.md` Step 2.6b establishes the producer-side no-fallback precedent: when IA-owned data is missing or unsuitable, prep halts rather than recovers.
- The prep Step 3 population site is currently semantically vague ("Service being described" / `[value]`) and must be tightened so the render-ready display-label invariant is explicit at the population site, not only in the downstream contract.

## Judge Synthesis

Both consultants converged on contract placement (two-surface idiom: `kit/contracts.md` section plus short pointer in `SKILL.md` `## Page Format`), producer-side enforcement, no renderer cleanup, no consumer data sweep, and fixture coverage that fails deterministically on both observed leak classes. Four items locked across the rebuttal rounds:

1. Verification lane - extend `test-content-quality` with a `render-ready-fields` rule pack rather than spinning up a `write-content`-owned verifier. Grounded in `write-content/SKILL.md` `## Validation Contract` and the existing `test:content-quality` / `framework:verify` wiring.
2. Two-surface contract idiom - follow the live `<!-- METADATA -->` precedent rather than invent a parallel doc shape.
3. Unit-writer derivation ban - writers interpolate `inputs.primary_service` / `primary_location` / unit-type analogues verbatim; no derivation from `route` or `unit_id` for any render-eligible string.
4. Inspect-then-edit unit-subroutine blast radius, verifier scope tied to the render-eligible field class, and prep Step 3 wording tightened at the population site.

The remaining real fork was a prep-boundary fallback posture: halt-only on slug-only IA source vs. permit a one-shot IA-parent stripping rule before halt. The plan's own `## Constraints and Exclusions` explicitly says "no fallback behavior," and the live `prep/extract-unit-specs.md` Step 2.6b `CANONICAL_SOURCE_VIOLATION` refusal pattern is the established producer-side precedent. Both signals point to halt-only; permitting a stripping rule at prep would relocate the same backfill foot-gun one boundary up where the verifier (which runs against rendered markdown) cannot see it. Decision resolves to halt-only.

The remaining IA display-label coverage risk - a page kind whose IA source is in fact slug-only today - is preserved as a documented risk, not closed pre-implementation. If implementation discovers such a gap, it surfaces as an `arch-create-ia` contract correction to escalate, not a `write-content` workaround to engineer.

## Decision

- Place the render-ready rule in two surfaces: a new `## Render-Ready Field Contract` section in `.claude/skills/write-content/kit/contracts.md` (durable definition), plus a short pointer paragraph in `.claude/skills/write-content/SKILL.md` `## Output -> ## Page Format` immediately below the existing `<!-- METADATA -->` paragraph (discoverability).
- Tighten existing display-label fields at both surfaces. In `kit/contracts.md` `## Parallel Unit Contract`, annotate `inputs.primary_service`, `inputs.primary_location`, and unit-type analogues as render-ready display labels. In `prep/extract-unit-specs.md` Step 3, change the field purpose wording from "Service being described" to an explicit render-ready display label, and make the source-projection rule explicit (IA editorial display label, not the route slug or unit identifier). Clarification edits at the existing population site; no new prep step, no new `inputs.primary_*_label` fields.
- Forbid unit-writer derivation from `route` or `unit_id` for render-eligible strings. Unit subroutines that emit render-eligible entity-named surfaces (H1, H2, anchor text, CTA labels, section labels) must interpolate the explicit display field verbatim. Inspect-then-edit posture: walk every unit subroutine in the inventory and edit only those that actually emit such surfaces; leave the rest untouched.
- Halt-only at prep on missing or unsuitable IA display-label source, modeled on the existing `CANONICAL_SOURCE_VIOLATION` refusal pattern at `prep/extract-unit-specs.md` Step 2.6b. No one-shot stripping rule, no title-casing fallback. If implementation discovers a page kind whose IA source is slug-only today, escalate as an `arch-create-ia` contract correction rather than recovering at prep.
- Extend `test-content-quality` with a `render-ready-fields` rule pack containing two deterministic checks (`authoring-label-leak`, `taxonomy-particle-leak`), both scoped to the render-eligible field class defined in the new contract section. Reuse the existing `bun run test:content-quality` script and inherit `framework:verify` coverage. No new top-level package script. Wire the rule pack through the existing `test/run-fixtures.ts` runner.
- Ship the authoring-label prohibition list as a `_shared/constants/<name>.json` file (initial tokens: `Local anchor:`, `Internal anchor:`, `Anchor:`, `TODO:`, `Note to editor:`), consumed by both the contract section text and the `authoring-label-leak` check.
- Update `.claude/docs/reference-index.md` only for added files (new constants JSON, new fixture tree) and the `test-content-quality` row Purpose annotation.

## Detailed Checklist

Planning phase:

- [x] Import the leaf as a real `P-draft-*` issue root instead of a portable series seed.
- [x] Preserve the source seed path in this plan's inputs.
- [x] Ground the issue in the reference index, framework vocabulary docs, `write-content` contracts, and the shared metadata-boundary convention.
- [x] Obtain Claude's independent planning position.
- [x] Obtain Codex's independent planning position.
- [x] Complete one rebuttal addendum from each consultant.
- [x] Complete one rebuttal-of-rebuttal addendum from each consultant (operator-invoked deeper-debate round).
- [x] Synthesize the planning decision into this `plan.md`.

Implementation input (handed to the implementation phase):

- [ ] Add `## Render-Ready Field Contract` to `.claude/skills/write-content/kit/contracts.md`. Define the render-eligible field surface (H1, H2, anchor text, CTA labels, section labels, any field interpolated verbatim into a downstream component prop). Define the authoring-label prohibition (data-owned via `_shared/constants/<name>.json`). Define the slug-derivation prohibition (writers must use the explicit display field; deriving from `route` or `unit_id` is forbidden).
- [ ] Add a short pointer paragraph to `.claude/skills/write-content/SKILL.md` `## Output -> ## Page Format`, immediately below the existing `<!-- METADATA -->` paragraph, linking to the new `kit/contracts.md` section.
- [ ] Annotate `inputs.primary_service`, `inputs.primary_location`, `solution_name`, `industry_name`, `product_name`, `category_name`, and other primary-entity-naming fields in `kit/contracts.md` `## Parallel Unit Contract` as render-ready display labels.
- [ ] Tighten `prep/extract-unit-specs.md` Step 3 wording: change the field purpose from "Service being described" to an explicit render-ready display label, and make the source-projection rule explicit. Clarification edit at the existing population site.
- [ ] Add a halt rule at `prep/extract-unit-specs.md` for missing or slug-only IA display-label source, modeled on the Step 2.6b `CANONICAL_SOURCE_VIOLATION` refusal pattern. Surface as a render-ready violation; do not normalize, do not title-case, do not strip.
- [ ] Walk this unit-subroutine inventory and apply the verbatim-interpolation rule **only** where the subroutine actually emits a render-eligible heading or label naming a primary entity: `units/service-page.md`, `units/location-page.md`, `units/solution-page.md`, `units/industry-page.md`, `units/product-page.md`, `units/category-page.md`, `units/core-pricing.md`, `units/buying-guide.md`, `units/comparison-page.md`, `units/case-study-page.md`. Leave subroutines that do not emit such surfaces untouched.
- [ ] Ship the `_shared/constants/<name>.json` authoring-label prohibition list with the seed tokens `Local anchor:`, `Internal anchor:`, `Anchor:`, `TODO:`, `Note to editor:`. Both the contract text and the validator consume this file; if only one consumes it, collapse it back into the validator and skip the constants file.
- [ ] Add a `render-ready-fields` rule pack to `.claude/skills/test-content-quality/`:
  - [ ] `authoring-label-leak` check: scans render-eligible field values for prohibition-list prefixes. Fails on match.
  - [ ] `taxonomy-particle-leak` check: scans render-eligible field values for a leading word that is a literal title-cased segment of the page's own `route` parent slug. Fails on match. Narrowly parameterized by the page's own data; not a general English heuristic.
- [ ] Add fixtures under `.claude/skills/test-content-quality/test/render-ready-fields/`: `pass/`, `fail-authoring-label/`, `fail-taxonomy-particle/`, `pass-h1-equals-primary-service/`, and one ambiguous-positive fixture to lock the taxonomy-particle check's narrow scope.
- [ ] Wire the new rule pack into the existing `test/run-fixtures.ts` so it runs as part of `bun run test:content-quality`. No new top-level package script.
- [ ] Run a representative `local-business-website` blueprint walk and confirm every page kind's primary-entity field is populated from IA with a display-ready string. If any page kind today sources display copy from a slug, halt and surface as an `arch-create-ia` contract correction rather than backfilling at prep.
- [ ] Update `.claude/docs/reference-index.md` only for: new constants JSON, new fixture tree, and the `test-content-quality` row Purpose annotation.
- [ ] Regression preservation: the document-level `<!-- METADATA -->` boundary, the existing `CANONICAL_SOURCE_VIOLATION` refusal pattern at `prep/extract-unit-specs.md` Step 2.6b, the existing canonical-section framing emission at Step 2.6c, and the existing humanizer-validator rules must all continue to pass against the same fixture set after the new pack lands.

## Acceptance Criteria

- `write-content` advertises a producer-owned render-ready visible-copy contract for fields that downstream components render verbatim. The contract lives in `kit/contracts.md` and is discoverable from `SKILL.md` `## Page Format`.
- The contract explicitly rejects authoring metadata inside visible-copy field values, including organizational labels such as local-anchor markers.
- The contract explicitly rejects raw taxonomy slug particles in display headings when those particles belong to the IA parent hierarchy.
- `inputs.primary_service`, `inputs.primary_location`, and unit-type analogues are annotated as render-ready display labels at both the contract site (`kit/contracts.md`) and the population site (`prep/extract-unit-specs.md` Step 3).
- Unit subroutines that emit render-eligible entity-named surfaces interpolate the explicit display field verbatim; derivation from `route` or `unit_id` is forbidden by the live template wording.
- The `render-ready-fields` rule pack in `test-content-quality` runs as part of `bun run test:content-quality` and is reached transitively via `framework:verify`.
- Fixture coverage fails before the fix and passes after the fix for both observed leak classes (authoring-label and taxonomy-particle), plus an ambiguous-positive fixture exercises the taxonomy-particle check's narrow scope.
- The implementation does not add renderer-side stripping, URL-route work, consumer-app data repair, a new top-level package script, a new `inputs.primary_*_label` field, or a new prep step.
- If implementation discovers an IA display-label coverage gap, the issue halts and that gap is escalated as an `arch-create-ia` contract correction rather than worked around at prep.

## Done Means

Planning is done when both consultant positions, both rebuttals, and both rebuttal-of-rebuttal addendums are complete (achieved), this plan records the chosen producer contract and verification shape (achieved by this synthesis), and the implementation phase can execute without guessing which files own the rule.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md` - top-level copy producer contract; `## Validation Contract` (line 442) delegates body-content validation to `test-content-quality`.
- `.claude/skills/write-content/kit/contracts.md` - unit-spec and content contract surface; target site for the new `## Render-Ready Field Contract` section.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - prep-time source authority pattern; Step 2.6b `CANONICAL_SOURCE_VIOLATION` is the no-fallback precedent; Step 3 is the population site for tightening.
- `.claude/skills/write-content/subroutines/units/service-page.md` - representative unit writer for slug-derived service headings.
- `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` - existing two-surface-idiom precedent.
- `.claude/skills/test-content-quality/SKILL.md` - existing content-shape verifier primitive; target gate for the `render-ready-fields` rule pack.

### Documentation

- `.claude/docs/reference-index.md` - required Tamdoma lookup surface.
- `.claude/docs/llm-context.md` - framework vocabulary anchor.
- `.claude/docs/framework-overview.md` - lifecycle and verification vocabulary anchor.
- `.claude/docs/canonical-data-sources.md` - adjacent producer-owned source-of-truth pattern.
- `.claude/docs/validation.md` - layered deterministic verification surface.

### Workflow

- `.claude/workflow/orchestrator.md` - activation marker and lifecycle context.

### Principles

- None consulted during this planning pass.

### Root Artifacts

- `issues/P-draft-render-ready-producer.md` - source seed report.

## Doc/Code Tensions

- `write-content` owns text production, but its live contract does not yet classify visible-copy fields as render-ready values that must exclude authoring labels. The merged plan closes this in `kit/contracts.md` and surfaces it from `SKILL.md`.
- `_shared/subroutines/conventions/deliverable-metadata-boundary.md` defines a document-level metadata split, while the observed failure is a field-value-level metadata leak. The merged plan adds the field-value-level peer rule without changing the document-level one.
- `dev-build-astro` render coverage can determine that a field renders or is classified, but the current live surface does not prove the rendered value is production-ready copy. The merged plan addresses this at producer rather than at the renderer.
- `prep/extract-unit-specs.md` refuses IA-owned entity duplication at Step 2.6b, but Step 3's population wording for `primary_service` / `primary_location` is semantically vague. The merged plan tightens Step 3 wording without adding a new step.
- The unit-writer template at `subroutines/units/service-page.md` Step 4 / Step 5 was silent on whether the H1 must come verbatim from `inputs.primary_service`. The merged plan closes the silence inspect-then-edit across the unit-subroutine inventory.

## Addendum Log

- (initial real issue creation) Replaced the temporary `issues/render-ready-producer/` leaf seed materialization with this real consult-issue root. Source seed remains `issues/P-draft-render-ready-producer.md`.
- (initial independent planning position) Claude wrote first independent planning position grounded in the reference index, `write-content` skill surfaces, `prep/extract-unit-specs.md`, the deliverable-metadata-boundary convention, and the host-codebase `package.json` script registry.
- (initial independent planning position) Codex wrote independent planning position recommending a `write-content`-owned fixture/check, a contract section in `kit/contracts.md` with a `SKILL.md` pointer, and an explicit IA-parent stripping rule for unavoidable slug-to-display derivation.
- (planning rebuttal addendum) Codex revised verification placement toward `test-content-quality` and accepted the two-surface contract idiom; preserved an explicit prep-boundary display-label contract before unit writers consume primary entity fields and qualified the taxonomy-particle verifier shape.
- (planning rebuttal addendum) Claude argued that `test-content-quality` is the existing content-shape verifier primitive (`SKILL.md` line 442 + `package.json` lines 23 and 36), and that the seed bug is a derivation foot-gun whose clean fix is a producer-side derivation ban modeled on the existing `CANONICAL_SOURCE_VIOLATION` refusal pattern.
- (planning rebuttal-of-rebuttal addendum) Operator explicitly invoked deeper-debate round. Codex settled Fork 1 (verification placement) toward Claude, preserved a boundary-placement argument that current `inputs.primary_*` fields are not yet display-ready until prep contract is corrected, and softened the taxonomy-particle verifier shape.
- (planning rebuttal-of-rebuttal addendum) Claude accepted three sharpening concessions (prep Step 3 wording, inspect-vs-edit blast radius, verifier-scope tied to render-eligible field class) and held the line against Codex's revised "prep may normalize once under a stripping rule" lane, citing symmetry with the existing `CANONICAL_SOURCE_VIOLATION` refusal pattern and the plan's own "no fallback behavior" constraint.
- (planning synthesis) Synthesized this `plan.md` integrating both consultants' positions, both rebuttal addendums, and both rebuttal-of-rebuttal addendums. Eight convergence items locked; one open item (prep-boundary halt-only vs. normalize-once-then-halt) resolved to halt-only on evidence: the plan's `## Constraints and Exclusions` explicitly forbids fallback behavior, and the live `prep/extract-unit-specs.md` Step 2.6b `CANONICAL_SOURCE_VIOLATION` pattern is the established producer-side refusal precedent. No user choice required.
