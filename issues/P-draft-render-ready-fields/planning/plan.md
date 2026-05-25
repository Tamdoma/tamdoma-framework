# Planning Plan - render-ready-fields

## User Intent Snapshot

- Requested change: Create a real consult-issue root for the render-ready text-field leaf from `issues/P-draft-render-ready-producer.md`, replacing the temporary series seed materialization. The framework fix should make `write-content` emit visible-copy fields that are already safe to render, without authoring labels or IA taxonomy slug particles leaking into headings, anchor labels, or other rendered string surfaces.
- Outcome sought: Producer skills, not renderers or downstream cleanup passes, own the content-shape contract for every render-eligible visible-copy string they emit.
- Why this matters now: A `local-business-website` blueprint walk shipped H2/H1 strings containing author-internal labels and taxonomy particles into production-visible Astro components. Recent framework commits improved adjacent structural contracts, but did not implement this field-value render-readiness rule.
- Constraints and exclusions: No defensive renderer cleanup, no consumer-app data sweep, no broad content-schema hardening, and no fallback behavior. Keep the remedy in producer-side `write-content` contracts, unit instructions, and a deterministic verification lane.
- Decision trigger: Planning synthesis must choose the exact producer contract surface and fixture/check shape that implementation will add.

## Scope

In scope:

- `.claude/skills/write-content/SKILL.md` as the top-level skill contract surface.
- `.claude/skills/write-content/kit/contracts.md` as the durable content-shape contract surface.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` where IA-owned taxonomy and page identity are projected into unit specs.
- `.claude/skills/write-content/subroutines/units/service-page.md` and any sibling unit subroutine that emits rendered heading or anchor-label fields from slug-derived or section-framing data.
- `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` as the existing co-anchor for renderable content vs producer-internal metadata.
- A small fixture-backed verification lane owned by `write-content` unless planning synthesis finds an existing verifier primitive that already fits.

Out of scope:

- Rewriting the already-generated consumer Astro data files.
- Adding renderer-side stripping helpers or tolerant schemas.
- Changing Astro content collection Zod shapes just to catch producer-owned string mistakes.
- The separate canonical-route lookup issue.

## Deliverables

- A named render-ready visible-copy contract in `write-content` that covers headings, link text, CTA labels, anchor labels, and section labels that are rendered verbatim downstream.
- Explicit slug-to-display derivation guidance that strips IA-owned taxonomy parent segments before title-casing or otherwise deriving display copy.
- Unit-spec or unit-writer instructions that tell agents to use IA/editorial display labels where available rather than deriving display text from raw route slugs.
- A deterministic test fixture or verifier that fails on both leak classes from the seed: authoring-label prefixes such as `Local anchor:` and taxonomy slug particles such as `Services ` prepended to a service-page H1.
- Reference-index updates only if implementation adds, renames, or removes framework files.

## Inputs Reviewed

- `issues/P-draft-render-ready-producer.md` - source seed and leaf breakdown.
- `.claude/docs/reference-index.md` - framework lookup map and ownership anchor.
- `.claude/docs/llm-context.md` - vocabulary anchor for `arch-create-ia`, `write-content`, and `dev-build-astro`.
- `.claude/docs/framework-overview.md` - vocabulary anchor for skills, phases, checkpoints, and verification.
- `.claude/docs/canonical-data-sources.md` - related producer-side source-of-truth pattern; relevant by analogy, not the direct text-field solution.
- `.claude/skills/write-content/SKILL.md` - confirms `write-content` writes copy and does not own IA.
- `.claude/skills/write-content/kit/contracts.md` - confirms unit-spec contracts exist but no visible-copy render-readiness contract is present.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - confirms a prep-time canonical-source refusal pattern already exists for IA-owned entity sets.
- `.claude/skills/write-content/subroutines/units/service-page.md` - confirms unit writers receive `unit_id`, `route`, and editorial inputs, and currently anchor the metadata boundary only at the document delimiter.
- `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` - confirms producer-internal metadata is separated at the deliverable level, not at individual field values.

## Findings

- The existing `write-content` contract is spec-first and producer-strict about missing unit data, but it does not classify rendered string fields by content shape.
- The metadata boundary convention prevents entire metadata sections from flowing into downstream consumers, but it does not prevent authoring labels from being embedded inside otherwise-renderable field values.
- `prep/extract-unit-specs.md` already has a useful model for refusing writer duplication of IA-owned entity sets with `CANONICAL_SOURCE_VIOLATION`; the render-ready field fix should follow that producer-side posture rather than add renderer cleanup.
- Service-page unit writers receive `unit_id` and `route`, which are identifiers, alongside human display inputs such as primary service/location. The contract does not currently say that identifiers are not display-copy sources unless an explicit derivation rule strips IA taxonomy.
- `dev-build-astro` render coverage can account for whether a field is consumed, but it does not prove that the consumed string is suitable production copy.

## Decision Framing

Planning synthesis should resolve three choices:

- Contract placement: whether the primary rule lives only in `kit/contracts.md` with `SKILL.md` pointing to it, or whether `SKILL.md` also gets a short Universal-Rule-style row for high visibility.
- Taxonomy authority: whether unit specs must carry explicit display labels from IA/writer prep, or whether unit writers may derive display labels from `unit_id`/`route` after applying a required IA-parent stripping rule.
- Verification lane: whether to add a new `write-content` fixture runner, extend an existing framework fixture suite, or add a narrower static scan tied only to unit-writer output examples.

## Detailed Checklist

Planning phase:

- [x] Import the leaf as a real `P-draft-*` issue root instead of a portable series seed.
- [x] Preserve the source seed path in this plan's inputs.
- [x] Ground the issue in the reference index, framework vocabulary docs, `write-content` contracts, and the shared metadata-boundary convention.
- [ ] Obtain Claude's independent planning position.
- [ ] Complete one rebuttal addendum from each consultant.
- [ ] Synthesize the planning decision into this `plan.md`.
- [ ] Decide the exact contract placement and fixture/check shape.
- [ ] Decide whether the implementation should create a new package script for the render-ready fixture lane or run it through an existing verification command.

Implementation input:

- [ ] Add the render-ready visible-copy rule to the chosen `write-content` contract surface.
- [ ] Add the slug-to-display rule so taxonomy parent particles owned by IA are stripped before display text is produced.
- [ ] Update unit-writer instructions for service/location/local-business surfaces that emit rendered headings or anchor labels.
- [ ] Add fixture coverage for authoring-label leakage.
- [ ] Add fixture coverage for taxonomy-slug-particle leakage.
- [ ] Wire the fixture/check into the narrowest existing verification path that keeps it deterministic and discoverable.
- [ ] Update `.claude/docs/reference-index.md` if new framework files are added or existing indexed files change in a way that requires related-doc maintenance.

## Acceptance Criteria

- `write-content` advertises a producer-owned render-ready visible-copy contract for fields that downstream components render verbatim.
- The contract explicitly rejects authoring metadata inside visible-copy field values, including organizational labels such as local-anchor markers.
- The contract explicitly rejects raw taxonomy slug particles in display headings when those particles belong to the IA parent hierarchy.
- Synthetic fixture coverage fails before the fix and passes after the fix for both observed leak classes.
- The implementation does not add renderer-side stripping, URL-route work, or consumer-app data repair.

## Done Means

Planning is done when both consultant positions and rebuttals are complete, this plan records the chosen producer contract and verification shape, and the implementation phase can execute without guessing which files own the rule.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md` - top-level copy producer contract.
- `.claude/skills/write-content/kit/contracts.md` - unit-spec and content contract surface.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - prep-time source authority pattern.
- `.claude/skills/write-content/subroutines/units/service-page.md` - representative unit writer for slug-derived service headings.
- `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` - existing renderable-content vs producer-metadata convention.

### Documentation

- `.claude/docs/reference-index.md` - required Tamdoma lookup surface.
- `.claude/docs/llm-context.md` - framework vocabulary anchor.
- `.claude/docs/framework-overview.md` - lifecycle and verification vocabulary anchor.
- `.claude/docs/canonical-data-sources.md` - adjacent producer-owned source-of-truth pattern.

### Workflow

- `.claude/workflow/orchestrator.md` - activation marker and lifecycle context.

### Principles

- None consulted during this correction pass.

### Root Artifacts

- `issues/P-draft-render-ready-producer.md` - source seed report.

## Doc/Code Tensions

- `write-content` owns text production, but its live contract does not currently classify visible-copy fields as render-ready values that must exclude authoring labels.
- `_shared/subroutines/conventions/deliverable-metadata-boundary.md` defines a document-level metadata split, while the observed failure is a field-value-level metadata leak.
- `dev-build-astro` render coverage can determine that a field renders or is classified, but the current live surface does not prove the rendered value is production-ready copy.
- `prep/extract-unit-specs.md` refuses IA-owned entity duplication, but no equivalent prep/unit rule prevents IA-owned taxonomy parent segments from being promoted into display headings.

## Addendum Log

- (initial real issue creation) Replaced the temporary `issues/render-ready-producer/` leaf seed materialization with this real consult-issue root. Source seed remains `issues/P-draft-render-ready-producer.md`.
