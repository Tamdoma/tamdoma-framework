# Planning Brief

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `01-foundations`
Issue root: `issues/open/wire-lens-review/01-foundations/03p-mockup-refine-mode/`

## User Intent Snapshot

Add a refine subroutine to design-create-mockup that turns the chosen variant plus the Lens annotations snapshot into one canonical final.html and a homepage-scoped content write-back.

- Requested change: a second operating mode on the existing mockup skill — "use the same homepage mockup variant phase two times" (operator's words): once to generate variants, once to refine the client-chosen one into the canon.
- Outcome sought: the client-approved variant, with the client's design and content edits applied, exists at the exact `chosen_variant_path` the blueprints already reference, and the client's copy edits survive into the built site.
- Why this matters now: blueprints reference `final.html` as the design-components input but nothing produces it; client content edits currently have no path back into the Phase 3 written-content deliverables that `design-create-compositions` and `dev-build-astro` consume.
- Constraints and exclusions: never regenerates the variant set; preserves the chosen variant's layout; input contract is the existing lens pull artifact shape.
- Decision trigger: operator-locked in the series grill (rounds 2 and 3); remaining forks below.

## Observed Symptom

design-create-mockup only generates variant sets; no lane consumes client feedback to produce the final.html the blueprints already reference, and client content edits cannot reach the Phase 3 content deliverables.

Concretely: `design-create-mockup` produces `variant-01-[style].html` through `variant-07-[style].html` plus notes (`.claude/workspaces/website/blueprints/local-business-website.md` Phase 4b), while Phase 4c consumes `chosen_variant_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html` — a file no skill writes. The mockup-content-coverage verifier (`verify/mockup-content-coverage`) asserts writer paragraphs appear in mockup HTML, which means any content divergence between an edited homepage and the Phase 3 deliverables becomes a standing verification lie unless edits flow both ways.

## Expected Behavior

Refine mode consumes the chosen variant and the annotations.latest.json artifact, applies design and content edits, writes final.html at chosen_variant_path, patches homepage-scoped written-content deliverables, and re-passes content coverage.

Fully expanded:

1. Inputs: the operator-relayed chosen variant filename, the pulled Lens annotations snapshot (`.temp/integrations/lens/<project-id>/annotations.latest.json` — camelCase artifact shape with `target.type` ∈ element/text/page), the design system tokens, and the Phase 3 written-content deliverables.
2. The subroutine classifies each open annotation as design-affecting, content-affecting, or ambiguous; ambiguous items are surfaced to the operator at the phase checkpoint rather than guessed.
3. Design edits are applied to a copy of the chosen variant; layout identity is preserved (same sections, same structure — edits, not redesign).
4. Content edits are applied to the homepage HTML and simultaneously written back into the homepage-scoped sections of the Phase 3 content deliverables so downstream composition/build phases inherit them.
5. Output: `final.html` at the existing `chosen_variant_path`; an applied-annotations manifest enumerating which annotation ids were applied (leaf 04's batch resolve consumes these ids); the content-deliverable patch.
6. `verify/mockup-content-coverage` re-runs against the refined output and passes.

## Scope Of The Leaf

.claude/skills/design-create-mockup/** (new refine subroutine, SKILL.md dispatch) and its interplay with verify/mockup-content-coverage.

Named surfaces:

- `.claude/skills/design-create-mockup/SKILL.md` dispatch table + a new partitioned subroutine (e.g. `subroutines/phases/refine-canonical.md` — final residence per the skill's existing subroutine layout).
- The mockups deliverable folder contract (`final.html`, applied-annotations manifest residence).
- Homepage-scoped write-back contract against the Phase 3 writing deliverables (surface named precisely during planning consult from the write-content deliverable layout).
- `verify/mockup-content-coverage` invocation contract (re-run, not modification, unless a gap is proven).

## Non-Goals

- No Lens API interaction (pull/resolve belong to the integration and leaf 04); this subroutine consumes an artifact file.
- No variant-set regeneration and no changes to the existing variant-generation subroutines beyond dispatch registration.
- No non-homepage content changes: the write-back is homepage-scoped only.
- No blueprint edits (leaf 05 owns phase wiring).
- No automatic resolution of ambiguous annotations.

## Deliverables

- New refine subroutine registered in the SKILL.md dispatch table per the skill-shape contract (`meta-update-skill-subroutines` conventions, including the Phase Contracts impact gate if the mockups phase is hard-pinned).
- `final.html` output contract at `chosen_variant_path`.
- Applied-annotations manifest contract (ids + disposition) for leaf 04's batch resolve.
- Homepage-scoped content write-back procedure with its precise deliverable targets.
- Fixture coverage: fixture annotations + fixture chosen variant → deterministic refine assertions.

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with operator-locked decisions.
- Operator grill answers (rounds 2-3): refine mode on the same skill; write-back to content deliverables; operator-gated loop; batch resolve needs applied ids.
- Grounded surfaces under `## Grounding Anchors`.

## Findings

- `design-create-mockup` already has partitioned subroutines (`prep/variant-planner`, `validation/above-the-fold`, `validation/mobile-first` — cited by the advertising-landing-page blueprint), so a refine subroutine extends an existing partitioning pattern rather than inventing one.
- The lens pull artifact is the correct input seam: `integrations/lens/README.md` documents `annotations.latest.json` as the machine-readable snapshot, with `target_json` parsed by the integration and `target.type` allowing `element`, `text`, and `page`. The open `lens-target-summary` issue records that live element targets carry `css_selector`-style fields — the refine subroutine must treat the JSON artifact (not the Markdown summary) as its contract and tolerate the live target field shapes.
- `verify/mockup-content-coverage` runs against the `design-create-mockup` handoff in both blueprint families ("Verify every writer paragraph appears in the produced mockup HTML") — the write-back decision (operator-locked) is what keeps this verifier honest after client edits.
- Blueprint checkpoint culture (Phase 4b/4c checkpoints) gives the natural surface for surfacing ambiguous annotations to the operator.

## Recommended Direction

New partitioned subroutine per the skill-shape contract with the lens pull artifact shape as its input contract.

Expanded: implement refine as a same-skill mode selected by handoff/subroutine dispatch, never a new skill — the operator explicitly wants "the same homepage mockup variant phase" reused. Drive edits from an annotation classification pass, keep the chosen variant's layout inviolate, and emit the applied-annotations manifest so resolution stays decoupled (leaf 04 resolves; this leaf only records what was applied).

## Decision Framing

Inherited settled decisions: refine mode on `design-create-mockup` (not apply-change, not regeneration); content write-back happens; annotations artifact is the input; operator gates the loop.

Open forks for the consults:

1. Write-back mechanics: patch the Phase 3 written-content deliverable files in place vs emit a content-delta artifact that the writing skill applies — DRY against the existing `_shared/subroutines/targeted/apply-change.md` lane the design skills already cite.
2. Applied-annotations manifest residence and shape: alongside `final.html` in the mockups deliverable folder vs under `.temp` — durability across the operator-gated loop argues for the deliverable folder.
3. Ambiguity protocol: checkpoint-listed open questions vs a structured `needs-operator` section in the manifest vs both.
4. Re-entry semantics across the loop: second refine round consumes the new annotations snapshot against `final.html` itself — confirm the subroutine is idempotently re-runnable with `final.html` as the new base.

## Detailed Checklist

- [ ] Subroutine design
  - [ ] Author the refine subroutine per skill-shape contract; register in SKILL.md dispatch.
  - [ ] Run the `meta-update-skill-subroutines` Phase Contracts impact gate for hard-pinned blueprint usage of `design-create-mockup`.
  - [ ] Input validation: chosen variant exists among produced variants; annotations artifact parses; HALT codes for missing/verbatim-mismatched inputs.
- [ ] Annotation processing
  - [ ] Classification pass (design/content/ambiguous) with per-annotation disposition recorded.
  - [ ] Element/text/page target handling per the live target shapes (JSON artifact contract).
  - [ ] Ambiguous items surfaced per fork 3; never silently guessed.
- [ ] Outputs
  - [ ] `final.html` at `chosen_variant_path`; layout identity preserved.
  - [ ] Applied-annotations manifest (ids + dispositions) at the fork-2 residence.
  - [ ] Homepage-scoped content write-back per fork 1.
- [ ] Verification and regression
  - [ ] `verify/mockup-content-coverage` passes against the refined output and patched content.
  - [ ] Fixture pair (annotations + chosen variant) with deterministic assertions on all three outputs.
  - [ ] Variant-generation behavior byte-stable; existing subroutines untouched.
  - [ ] Loop re-entry: refine re-run against `final.html` + fresh annotations behaves idempotently.
  - [ ] `bun run hooks:typecheck` / `bun run hooks:verify` pass.

## Acceptance Criteria

Given fixture annotations and a chosen variant, refine emits final.html plus the content patch, mockup-content-coverage passes, and no other variant is regenerated.

Individually checkable:

1. Refine on fixtures produces `final.html` at `chosen_variant_path` with the fixture edits applied and layout preserved.
2. The homepage-scoped content deliverable sections reflect the content-type fixture annotations.
3. The applied-annotations manifest enumerates exactly the applied ids with dispositions.
4. `verify/mockup-content-coverage` passes post-refine.
5. Variant files and existing subroutines are byte-identical before/after.
6. A second refine run against `final.html` with a fresh fixture snapshot succeeds (loop re-entry).

## Constraints And Exclusions

Never regenerates the variant set; preserves the chosen variant's layout; input contract is the existing lens pull artifact shape.

Inherited bindings: homepage scope only for write-back; ambiguity goes to the operator; resolution of annotations in Lens is out of this leaf (manifest hands ids to leaf 04).

## Done Means

An operator can hand the skill a chosen variant and a pulled annotations snapshot and get back the canonical `final.html`, consistent content deliverables, and a manifest of exactly what was applied — repeatably, across as many loop rounds as the client needs.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `integrations/lens/README.md`
- `issues/open/lens-target-summary.md`
- `issues/open/wire-lens-review.md` (parent seed)

## Doc/Code Tensions

- The blueprints reference `chosen_variant_path .../final.html` as an existing input while no producer exists — this leaf closes that standing doc-vs-runtime gap rather than introducing a new surface.
- `lens-target-summary` records that the Markdown artifact's target summaries are unreliable for live shapes; the refine input contract is therefore pinned to the JSON artifact, and that pin must be stated in the subroutine contract.
- The cited anchor `issues/open/lens-target-summary.md` no longer exists on disk (observed 2026-07-05 during the planning grounding pass); the live target-shape contract is confirmed directly in `integrations/lens/shared.ts` (`LensAnnotation`, element targets carrying `selector` or `css_selector`, text targets carrying `quote`), which should replace the dead anchor as the citation.
- The blueprint's Phase 3b output line names `deliverables/writing/pages/[project]/[page-name].md` (flat), while the `write-content` File Naming Contract places core pages at `[output_path]/core-pages/[slug].md` (`.claude/skills/write-content/kit/contracts.md`) — observed 2026-07-05 during the planning rebuttal pass, with no live deliverable on disk to arbitrate. The refine write-back target should be pinned via the writer manifest's per-unit `path` fields rather than either hardcoded string.

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
