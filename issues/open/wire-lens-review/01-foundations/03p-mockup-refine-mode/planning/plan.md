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
- Decision trigger: operator-locked in the series grill (rounds 2 and 3); all planning forks resolved by the consult synthesis below.

## Observed Symptom

design-create-mockup only generates variant sets; no lane consumes client feedback to produce the final.html the blueprints already reference, and client content edits cannot reach the Phase 3 content deliverables.

Concretely: `design-create-mockup` produces `variant-01-[style].html` through `variant-07-[style].html` plus notes (`.claude/workspaces/website/blueprints/local-business-website.md` Phase 4b), while Phase 4c consumes `chosen_variant_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html` — a file no skill writes. The mockup-content-coverage verifier (`verify/mockup-content-coverage`) asserts writer paragraphs appear in mockup HTML, which means any content divergence between an edited homepage and the Phase 3 deliverables becomes a standing verification lie unless edits flow both ways.

## Expected Behavior

Refine mode consumes the chosen variant and the annotations.latest.json artifact, applies design and content edits, writes final.html at chosen_variant_path, patches homepage-scoped written-content deliverables, and re-passes content coverage.

Fully expanded:

1. Inputs: the operator-relayed chosen variant filename, the pulled Lens annotations snapshot (`.temp/integrations/lens/<project-id>/annotations.latest.json` — camelCase artifact shape), the design system tokens, and the Phase 3 written-content deliverables resolved via the producer handoff and writer manifest.
2. Page-scope filter (named step, before classification): each annotation's `pageUrl` is mapped to the chosen base (the variant file on round 1, `final.html` on later rounds); non-matching annotations are recorded as `out_of_scope` in the manifest, never silently dropped and never applied.
3. The subroutine classifies each in-scope open annotation as design-affecting, content-affecting, or ambiguous; ambiguous items become `needs_operator` and are surfaced to the operator at the phase checkpoint rather than guessed.
4. Design edits are applied to a copy of the chosen variant; layout identity is preserved (same sections, same structure — edits, not redesign).
5. Content edits derive one accepted replacement string and write that same string into both the homepage HTML and the resolved content-deliverable section in the same subroutine step (one shared string; exact parity).
6. Output: `final.html` at the existing `chosen_variant_path`; `_applied-annotations.json` beside it with an appended round block (leaf 04's batch resolve consumes the applied ids); the patched content deliverable.
7. `verify/mockup-content-coverage` re-runs against the refined output and passes.

## Scope Of The Leaf

.claude/skills/design-create-mockup/** (new refine subroutine, SKILL.md dispatch) and its interplay with verify/mockup-content-coverage.

Named surfaces:

- `.claude/skills/design-create-mockup/SKILL.md` dispatch table + `subroutines/phases/whole-skill-mockup-refine.md` (matching the existing `whole-skill-homepage-variants` / `whole-skill-page-mockups` naming).
- The mockups deliverable folder contract (`final.html`, `_applied-annotations.json` residence).
- Content write-back against the Phase 3 writing deliverables, target resolved from the producer handoff and writer manifest per-unit `path` fields (`.claude/skills/write-content/kit/contracts.md`).
- `verify/mockup-content-coverage` invocation contract (re-run, not modification).

## Non-Goals

- No Lens API interaction (pull/resolve belong to the integration and leaf 04); this subroutine consumes an artifact file.
- No variant-set regeneration and no changes to the existing variant-generation subroutines beyond dispatch registration.
- No non-homepage content changes: the write-back is scoped to the paired page artifact only.
- No blueprint edits (leaf 05 owns phase wiring).
- No automatic resolution of ambiguous annotations, and no automatic re-application of changed annotation payloads.
- No general content rewriting: content mutations are limited to annotation-backed changes in the paired source page before `<!-- METADATA -->`.

## Deliverables

- `subroutines/phases/whole-skill-mockup-refine.md` registered in the SKILL.md dispatch table per the skill-shape contract (`meta-update-skill-subroutines` conventions, including the Phase Contracts impact gate — both blueprint families hard-pin `design-create-mockup` subroutines).
- `final.html` output contract at `chosen_variant_path`.
- `_applied-annotations.json` contract: append-per-round blocks with snake_case dispositions for leaf 04's batch resolve.
- Content write-back procedure with handoff/manifest-resolved targets covering both blueprint families (website `core-pages/[slug].md`, landing pages `landing-page-copy/[project]/landing-page.md`).
- Fixture coverage: fixture annotations + fixture chosen variant → deterministic refine assertions, including a second-round re-entry run.

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with operator-locked decisions.
- Operator grill answers (rounds 2-3): refine mode on the same skill; write-back to content deliverables; operator-gated loop; batch resolve needs applied ids.
- Both consultant positions plus both rebuttal addendums and the operator-requested deeper round (`planning/claude.md`, `planning/codex.md`).
- The live Lens product source (`C:/Code/tamdoma-lens/packages/shared/src/types.ts`, pulled in parallel by the operator for this synthesis).
- Grounded surfaces under `## Grounding Anchors`.

## Findings

- `design-create-mockup` already dispatches between two whole-skill phase subroutines from resolved handoff inputs: page-mockups mode when `chosen_variant_path` and `composition_maps_path` are both present, variant mode when both are absent, `NEEDS_CLARIFICATION` otherwise. A refine handoff (chosen variant present, composition maps absent, annotations artifact present) lands exactly in that otherwise-dead branch, so refine extends the existing discriminator rather than inventing a new orchestration vocabulary (`.claude/skills/design-create-mockup/SKILL.md`).
- `verify/mockup-content-coverage` is a verbatim-parity check: every non-skipped writer paragraph must appear in every paired mockup HTML file. It guards only the writer→HTML direction — it cannot detect an HTML-side edit that never reached the deliverable — so it is a necessary gate, not a sufficient one (`.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`).
- The framework integration parses the pull into `LensAnnotation` (`{ id, pageUrl, pageTitle, targetType, target, comment, status, createdAt, updatedAt, resolvedAt }`, `target` an untyped object) and tolerates `targetType` ∈ element/text/page (`integrations/lens/shared.ts`).
- The live Lens product is narrower and differently shaped than the framework's defensive union: `targetType` is only `'text' | 'element'` (no `page` in the live product), targets are `kind`-discriminated, text targets carry `exact`/`prefix`/`suffix` (plus optional `xpath_hint`/`css_hint`), element targets carry `css_selector`/`xpath`/`attrs`/`rect`/`tag`/`old_content`, and both target kinds may carry `replacement_image(s)` payloads — client-uploaded image swaps with a hosted `url` (`C:/Code/tamdoma-lens/packages/shared/src/types.ts`). Refine's classification must treat a replacement-image annotation as a design edit (media swap), a case neither consultant's independent position covered.
- Annotations are keyed by the deployed preview's `pageUrl` and the snapshot can contain annotations against non-chosen variants (all variants are deployed for client review per Phase 4b of both blueprints) — hence the mandatory page-scope filter step.
- The `write-content` File Naming Contract places core pages at `[output_path]/core-pages/[slug].md` with frontmatter, `<!-- section: {id} -->` markers, and a `<!-- METADATA -->` parser boundary; the landing-page family writes `deliverables/writing/landing-page-copy/[project]/landing-page.md`. Only handoff/manifest resolution covers both families (`.claude/skills/write-content/kit/contracts.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).
- `_shared/subroutines/targeted/apply-change.md` is contractually one objective, one bounded edit — a refine round (N heterogeneous edits + classification + filtering + dual-surface write-back + manifest) exceeds that contract, so a new phase subroutine is justified under the absence-of-primitive rule.

## Recommended Direction

One new whole-skill phase subroutine at `subroutines/phases/whole-skill-mockup-refine.md`, selected by extending the existing Direct Mode discriminator, with the lens pull JSON artifact as its input contract.

Expanded: implement refine as a same-skill mode selected by handoff dispatch — never a new skill, never a `targeted/apply-change` loop, no prep/batch/finalize split. Drive edits from a page-scope filter followed by a classification pass, keep the chosen variant's layout inviolate, write the HTML edit and the content patch from one shared string in one invocation, and append a round block to `_applied-annotations.json` so resolution stays decoupled (leaf 04 resolves; this leaf only records what was applied).

## Judge Synthesis

Both consultants independently landed on the same skill shape, the same manifest residence, and the same verifier posture; the rebuttal rounds resolved every remaining fork with explicit concessions on both sides. The merged decisions, with provenance:

1. **Route and naming (both, Codex's name):** `phases/whole-skill-mockup-refine`, one advertised route, dispatch discriminator = `chosen_variant_path` present + `annotations_path` present + `composition_maps_path` absent. Codex's `finalize/refined-variant` split is rejected on its own simpler-alternative grounds.
2. **Fork 1 — write-back mechanics (Claude's atomicity, Codex's target resolution):** in-place patch inside the refine invocation, no content-delta artifact. The target file is resolved from the producer handoff and writer manifest per-unit `path` fields — never hardcoded (Claude's flat blueprint path and a website-only `core-pages/homepage.md` were both wrong for at least one family). Patch only the content region before `<!-- METADATA -->`, preserving frontmatter, section markers, heading hierarchy, and section order. The one-shared-string parity rule is prohibition-level in the subroutine contract: any quality/normalization pass that rewrites one side after the other is written is forbidden unless re-synced before coverage runs, because the verifier only guards writer→HTML.
3. **Fork 2 — manifest residence and shape (Claude's structure, Codex's casing):** `_applied-annotations.json` beside `final.html`, following the skill's `_`-prefixed metadata-artifact convention. Append-per-round blocks, never overwrite (overwrite would orphan leaf 04's resolve queue). Each round block: round number, base file, Lens snapshot timestamp, pageUrl filter results, annotation ids, payload fingerprints, dispositions, touched files, content section ids. Dispositions are snake_case: `applied_design`, `applied_content`, `needs_operator`, `out_of_scope`, `already_applied`.
4. **Fork 3 — ambiguity protocol (both):** one source of truth, two surfaces. `needs_operator` is a manifest disposition; the operator checkpoint list is rendered from the manifest's `needs_operator` entries, not a second data structure.
5. **Fork 4 — re-entry semantics (Claude's routing, converged in the deeper round):** on round N>1 the base is `final.html` and the fresh snapshot is diffed against all prior round blocks. Known id + identical payload fingerprint → `already_applied`. Known id + changed fingerprint → `needs_operator` with old and new fingerprints recorded — never silent re-application against an already-mutated base. The client's correction channel is a fresh annotation on the refreshed preview, which the operator-gated loop provides.
6. **Page-scope filter (Claude, conceded by Codex):** a named process step before classification, producing `out_of_scope` dispositions; the largest hidden-defect risk in the original brief, now first-class.
7. **Verification (Codex's correction accepted):** keep the skill's own completion-contract checks (`bun run skills:scan --json` et al.) where the skill names them, and run `bun run framework:verify` as the broad repo gate — the latter subsumes hooks checks but does not replace skill-local contract invocations.
8. **New in synthesis (from the live Lens source):** the input contract tolerates both the framework's defensive union (element/text/page) and the live producer shape (`kind`-discriminated targets, text = `exact`/`prefix`/`suffix`, element = `css_selector`/`xpath`, no live `page` type), and classifies `replacement_image(s)` payloads as design edits (media swap using the hosted image URL). Non-resolving selectors/quotes degrade to `needs_operator` with the target quoted in the manifest — never a silent skip, never a guessed nearest-match.

No unresolved fork remains; no user choice is required.

## Decision

Author `subroutines/phases/whole-skill-mockup-refine.md` mirroring the `whole-skill-page-mockups.md` process shape (blocking Step 0 handoff load, blocking input validation, numbered process, execution log contract), register it in the SKILL.md dispatch table, extend local planning with the annotations-present discriminator, and implement the process as: validate → page-scope filter → classify → apply design edits (including replacement-image swaps) → dual-write content edits from one shared string → write `final.html` + append manifest round block → re-run `verify/mockup-content-coverage`.

## Detailed Checklist

- [ ] Subroutine authoring
  - [ ] Author `subroutines/phases/whole-skill-mockup-refine.md` mirroring the `whole-skill-page-mockups.md` shape (blocking Step 0 handoff load, blocking input validation, execution log to `handoff.outputs.log_path`).
  - [ ] Register the subroutine row in the SKILL.md dispatch table; extend the local-planning paragraph with the discriminator (`chosen_variant_path` + `annotations_path` present, `composition_maps_path` absent); bump skill version.
  - [ ] Add `annotations_path` to SKILL.md optional inputs; document the round-N `chosen_variant_path = final.html` re-entry convention; reuse `content_path` for write-back resolution — no parallel input vocabulary.
  - [ ] Run the `meta-update-skill-subroutines` Phase Contracts impact gate against both blueprint families' hard-pinned `design-create-mockup` phases.
- [ ] Input contract
  - [ ] Pin to the JSON artifact (`annotations.latest.json`), citing `integrations/lens/shared.ts` (`LensAnnotation`) and the live producer shape in `tamdoma-lens/packages/shared/src/types.ts`; the Markdown export is explicitly not a contract surface.
  - [ ] Tolerate both target shapes: framework defensive union (element/text/page; `selector`/`quote` summaries) and live producer shape (`kind`-discriminated; text `exact`/`prefix`/`suffix`, element `css_selector`/`xpath`/`attrs`/`old_content`).
  - [ ] Handle `replacement_image(s)` payloads on either target kind as design edits (media swap via hosted URL); record the swap in the manifest entry.
  - [ ] Input validation with HALT codes: chosen variant exists among produced variants (or is `final.html` on re-entry), annotations artifact parses, tokens and content deliverables resolve from the handoff.
- [ ] Annotation processing
  - [ ] Page-scope filter as a named step before classification: map each annotation's `pageUrl` to the chosen base; non-matching → `out_of_scope`, never applied, never silently dropped.
  - [ ] Classification pass (`design` / `content` / `ambiguous`) with per-annotation disposition recorded; `ambiguous` → `needs_operator`, never guessed.
  - [ ] Out-of-contract requests (new sections, reordering — redesign, not edit) → `needs_operator`, protecting layout identity.
  - [ ] Non-resolving selectors/quotes against the local HTML → `needs_operator` with the target quoted in the manifest.
  - [ ] Re-entry: known id + identical fingerprint → `already_applied`; known id + changed fingerprint → `needs_operator` with both fingerprints recorded; never re-apply.
- [ ] Outputs
  - [ ] `final.html` at the blueprint's `chosen_variant_path`; layout identity preserved as a prohibition-level rule.
  - [ ] `_applied-annotations.json` beside `final.html`: append-per-round blocks (round number, base file, snapshot timestamp, filter results, ids, fingerprints, snake_case dispositions, touched files, section ids); prior rounds never overwritten.
  - [ ] Content write-back: resolve the paired artifact from the producer handoff + writer manifest per-unit `path`; patch only before `<!-- METADATA -->`; preserve frontmatter, `<!-- section: {id} -->` markers, heading hierarchy, section order; one shared string writes both HTML and deliverable.
  - [ ] Operator checkpoint list rendered from the manifest's `needs_operator` entries (no second data structure).
- [ ] Verification and regression
  - [ ] `verify/mockup-content-coverage` passes against the refined output and patched content (invocation, not modification).
  - [ ] Fixture pair covering design-only, content-only, ambiguous, out-of-scope, replacement-image, and non-resolving-target cases → deterministic assertions on `final.html`, the manifest, and the patched content file.
  - [ ] Second-round fixture run against the produced `final.html` with a fresh snapshot (re-entry: `already_applied` and changed-fingerprint routing asserted).
  - [ ] Variant files and existing subroutines byte-identical before/after; variant-generation behavior unchanged.
  - [ ] Skill-local completion checks (`bun run skills:scan --json`) plus `bun run framework:verify` as the broad gate.

## Acceptance Criteria

Given fixture annotations and a chosen variant, refine emits final.html plus the content patch, mockup-content-coverage passes, and no other variant is regenerated.

Individually checkable:

1. Refine on fixtures produces `final.html` at `chosen_variant_path` with the fixture edits applied and layout preserved.
2. The resolved content-deliverable sections reflect the content-type fixture annotations verbatim (one shared string, both surfaces).
3. `_applied-annotations.json` enumerates exactly the processed ids with snake_case dispositions in an appended round block.
4. Out-of-scope fixture annotations (foreign `pageUrl`) appear as `out_of_scope` and produce no edit; ambiguous and non-resolving fixtures appear as `needs_operator`.
5. `verify/mockup-content-coverage` passes post-refine.
6. Variant files and existing subroutines are byte-identical before/after.
7. A second refine run against `final.html` with a fresh fixture snapshot succeeds: unchanged known ids → `already_applied`, changed-fingerprint known ids → `needs_operator`, prior round block intact.

## Constraints And Exclusions

Never regenerates the variant set; preserves the chosen variant's layout; input contract is the existing lens pull artifact shape.

Inherited bindings: write-back scoped to the paired page artifact only; ambiguity goes to the operator; resolution of annotations in Lens is out of this leaf (manifest hands ids to leaf 04); changed annotation payloads are never auto-re-applied.

## Done Means

An operator can hand the skill a chosen variant and a pulled annotations snapshot and get back the canonical `final.html`, consistent content deliverables, and a manifest of exactly what was applied — repeatably, across as many loop rounds as the client needs.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md`
- `.claude/skills/_shared/subroutines/targeted/apply-change.md`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `integrations/lens/README.md`
- `integrations/lens/shared.ts`
- `C:/Code/tamdoma-lens/packages/shared/src/types.ts` (live Lens product source, operator-provided parallel checkout)
- `package.json`
- `issues/open/wire-lens-review.md` (parent seed)

## Doc/Code Tensions

- The blueprints reference `chosen_variant_path .../final.html` as an existing input while no producer exists — this leaf closes that standing doc-vs-runtime gap rather than introducing a new surface.
- The originally cited anchor `issues/open/lens-target-summary.md` no longer exists on disk (observed 2026-07-05); the target-shape contract is re-anchored to `integrations/lens/shared.ts` and the live product source.
- The blueprint's Phase 3b output line names `deliverables/writing/pages/[project]/[page-name].md` (flat), while the `write-content` File Naming Contract places core pages at `[output_path]/core-pages/[slug].md` and the landing-page family writes `landing-page-copy/[project]/landing-page.md` — no live deliverable on disk arbitrates. Resolved: the refine write-back target is pinned via the producer handoff + writer manifest per-unit `path` fields, never a hardcoded string.
- The framework integration's `LensAnnotation` tolerates `targetType` ∈ element/text/page and its Markdown summary formatter reads `target.quote`/`target.selector`, but the live Lens product (`tamdoma-lens/packages/shared/src/types.ts`, observed 2026-07-05 during the synthesis pass) emits only `text | element` target types, `kind`-discriminated targets, `exact`/`prefix`/`suffix` for text, `css_selector`/`xpath` for element, and optional `replacement_image(s)` payloads the framework never surfaces. Resolved for this leaf: the refine input contract tolerates both shapes, treats `page` as accepted-but-unused defensiveness, and classifies replacement-image payloads as design edits. The framework-side summary-formatter mismatch (`quote`/`selector` fields the live product never emits) is a latent integration defect outside this leaf's scope — flagged for the series, not absorbed here.

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
- 2026-07-05: Planning synthesis: merged both independent positions, both rebuttals, and the operator-requested deeper round into this brief; all four forks resolved (no user choice required); input contract re-verified against the operator-provided live tamdoma-lens checkout, adding the replacement-image case and the live-vs-integration target-shape tension.
