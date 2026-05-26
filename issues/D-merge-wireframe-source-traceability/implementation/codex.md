# Position

Codex supports the implementation brief's main path: implement traceability as a skill-internal `arch-create-wireframe` correction, with one new `finalize/section-traceability` subroutine, template-local sidecars, and fixture-backed verification. The live skill already has the needed partition shape: research runs before batching, template definition is the parallel lane, and `finalize/wireframe-merge` is the sequential convergence point, so this should reuse that shape instead of adding a new partition or a parallel verification framework (`.claude/workflow/skill-shape-contract.md`; `.claude/docs/validation.md`).

The implementation should treat public wireframe markdown as frozen. The live hook validator only validates markdown files under the architecture wireframe paths as `## Sections` plus sequential numbered kebab-case IDs, and it excludes `_wireframe-notes.md` and `_section-research.yaml`. That makes `_section-source-map/<template>.yaml` the right place for traceability metadata, not inline annotations in `wireframes/<template>.md` (`.claude/docs/validation.md`).

The one implementation detail I would sharpen before execution is the finalize sequencing. The brief says the gate should read omission waivers from `_wireframe-notes.md`, but the live `wireframe-merge` subroutine currently creates `_wireframe-notes.md` during finalize. To keep the gate pre-completion and avoid a circular dependency, `wireframe-merge` should assemble the waiver block as candidate notes content, pass that candidate waiver data into `section-traceability`, and write `_wireframe-notes.md` only after the gate passes. If implementation keeps the existing batch behavior where per-template markdown files are already written before finalize, the safety guarantee should be "downstream progression is blocked by a finalize HALT," not "no draft markdown file ever appears on disk" (`.claude/workflow/orchestrator/verification.md`; `.claude/docs/validation.md`).

# Recommended Direction

Implement the mandatory path only. Do not create the optional `test-verify/verify/wireframe-section-coverage` recipe in the first pass unless implementation synthesis explicitly adds it. The existing `test-verify` skill is a normal explicit verification phase, while this defect is detectable inside `arch-create-wireframe` once `_section-research.yaml`, per-template wireframes, sidecars, and waiver candidates coexist at finalize (`.claude/workflow/orchestrator/verification.md`).

Recommended implementation order:

1. Update the contracts first: `kit/contracts.md`, `kit/process-wireframing.md`, `research/page-section-intelligence.md`, and `definition/section-skeleton.md`.
2. Update the batch writer contract so each batch writes only its own template markdown and `_section-source-map/<template>.yaml`, never a shared notes or research artifact.
3. Add `subroutines/finalize/section-traceability.md` and update `finalize/wireframe-merge.md` to call it after batch completion and before final notes/return.
4. Update `SKILL.md` subroutine catalogs and `.claude/docs/reference-index.md`.
5. Add skill-local executable fixture coverage under `.claude/skills/arch-create-wireframe/`, then wire it into `framework:verify` through the existing package script style if no existing runner can own it.

Schema details to lock in:

- `source_tier` is exactly `consensus | ia_gap | opportunity | ia_extraction`.
- `source_name` stores the upstream normalized `section_key`, not a display label.
- Every upstream collection that can be cited by a sidecar record exposes `section_key`.
- `discovery_signal` is exactly `heading | landmark | article | widget | structured_data | accordion | lazy_media`.
- The extraction boundary should emit normalized structural labels and closed enum signals, not raw HTML or long arbitrary competitor copy.

Finalize gate order should be deterministic:

1. Missing `_section-source-map/<template>.yaml` -> `HALT: SOURCE_MAP_MISSING`.
2. Public wireframe section ID without a same-ID sidecar record -> `HALT: UNBACKED_SECTION`.
3. Sidecar record with a tier outside the closed set -> `HALT: INVALID_SOURCE_TIER`.
4. Sidecar record whose `{ source_tier, source_name }` cannot be found in the matching upstream collection -> `HALT: UNBACKED_SECTION`.
5. Consensus `section_key` missing from that template's public section list and absent from candidate waiver records -> `HALT: UNADDRESSED_CONSENSUS_SECTION`.

# Risks

The main risk is an inert fixture set. The brief asks for fixtures, but the repo currently has no `arch-create-wireframe` test runner for this traceability contract. A folder of examples would not prove the HALT matrix. Add a small skill-local runner or equivalent verification script so the fixtures actually exercise the contract, then wire it into `framework:verify` if the implementation intends "fixture coverage" to be merge-gating (`.claude/docs/validation.md`).

The second risk is source-map drift. If a batch writes public markdown and sidecar records through separate instructions without a same-template validation item, it can produce a public section list that no longer matches the sidecar. The batch checklist should verify both files for the same template before marking the manifest entry complete.

The third risk is waiver ambiguity. Waivers must be omission-only and template-scoped. They should never clear `UNBACKED_SECTION`, and they should cite the same normalized `section_key` stored as `source_name`.

The fourth risk is over-expanding extraction. Pass 2 should use a closed allowlist, visibility filtering, nested candidate dedupe, and a per-page cap. Without those bounds, widget discovery can become noisy and turn the research artifact into a grab bag rather than a structural inventory.

# Simpler Alternative

If the implementation needs to shrink, keep the required `finalize/section-traceability` path and drop only the optional `test-verify` recipe. The smaller acceptable cut is: update the research/definition/batch/finalize contracts, add the sidecar shape, add the finalize gate, add executable skill-local fixtures, and update the reference index. That preserves the framework's earliest-artifact verification rule without adding a second verification phase (`.claude/workflow/orchestrator/verification.md`).

# Checklist

- [ ] Preserve the public `wireframes/<template>.md` format as a numbered `## Sections` list of kebab-case IDs.
- [ ] Define the `_section-source-map/<template>.yaml` schema in `kit/contracts.md`.
- [ ] Define normalized `section_key` production for research tiers and IA extraction.
- [ ] Update `research/page-section-intelligence.md` with two-pass extraction and the closed `discovery_signal` enum.
- [ ] Update `definition/section-skeleton.md` so every emitted section records `{ id, source_tier, source_name }`.
- [ ] Close Opportunity sections to research-originated `opportunity_sections`, not domain reasoning invented during definition.
- [ ] Update `batch/template-build-batch.md` to write the template-local sidecar and validate it against the public template markdown before manifest completion.
- [ ] Create `finalize/section-traceability.md` under the existing `finalize/` partition.
- [ ] Update `finalize/wireframe-merge.md` to assemble candidate waiver data, run the traceability gate, then write final notes and complete.
- [ ] Add the new subroutine row to both visible `SKILL.md` subroutine catalogs.
- [ ] Update `.claude/docs/reference-index.md` for every added or materially changed framework surface.
- [ ] Add skill-local fixtures for pass, missing sidecar, public-only section, invalid tier, missing upstream source, unaddressed consensus, valid omission waiver, and invalid waiver against unbacked addition.
- [ ] Verify `framework:verify` passes, including reference-index drift and any new fixture runner.

## Rebuttal Addendum

Claude's implementation position improves my first pass in two places. First, the phrase "update `wireframe-merge.md` to call `section-traceability`" should be narrowed. Subroutines are leaf executors and must not dispatch to sibling subroutines, so the implementation should encode ordered execution in the `SKILL.md` / `kit/process-wireframing.md` route and make `wireframe-merge` run only after `finalize/section-traceability` has passed. That is a contract correction, not a new planning fork (`.claude/workflow/skill-shape-contract.md`).

I still disagree with reducing the `wireframe-merge.md` edit to a Purpose note only. `wireframe-merge` should not rerun traceability and should not dispatch the sibling gate, but it does need a small process edit: consume the validated omission-waiver records and render them into final `_wireframe-notes.md`. Otherwise the gate could clear `UNADDRESSED_CONSENSUS_SECTION` while the durable notes artifact never records the waiver evidence that made the omission acceptable (`.claude/workflow/orchestrator/verification.md`).

On waiver staging, I would not use a single appended `_wireframe-notes-staging.yaml`. The live batch subroutine is safe because it writes template-local outputs and does not write shared notes artifacts; a shared append file would add coordination the brief does not need. The lowest-complexity staging shape is template-local: either embed an `omission_waivers` collection inside `_section-source-map/<template>.yaml` or write an adjacent `_section-source-map/<template>.waivers.yaml`. Synthesis should prefer embedding the omission waivers in the same source-map sidecar unless the schema becomes unclear, because the traceability gate can then read one template-local artifact and `wireframe-merge` can later promote the validated waiver records into `_wireframe-notes.md` (`.claude/workflow/skill-shape-contract.md`; `.claude/docs/validation.md`).

I agree with Claude that `subroutines/extraction/ia-deliverable.md` needs to be audited and probably edited. The planning decision includes `source_tier: ia_extraction`, but the live IA extraction subroutine currently returns sections per template without a normalized `section_key`. The implementation plan should add a small edit anchor for IA extraction instead of making the new gate infer that display labels already equal stable keys (`.claude/docs/naming-convention.md`).

I disagree with wiring the fixture runner through `skills:scan` by implication. `skills:scan` is the skill-shape scanner; it will verify catalog and shape, not execute section-traceability fixtures. The acceptance runner should be explicit, for example `test:section-traceability`, and then included in `framework:verify` beside the existing skill-local fixture scripts. The optional `test-verify` recipe can remain deferred because the deterministic defect is still owned by the earliest skill-internal gate that holds the relevant artifacts (`.claude/docs/validation.md`; `.claude/workflow/orchestrator/verification.md`).

Net: I accept Claude's leaf-executor correction and IA-extraction audit. I would synthesize the final execution brief with three locked refinements: ordered route in `SKILL.md` / `kit/process-wireframing.md`, template-local waiver staging in or beside the source map, and an executable `framework:verify` fixture runner rather than inert fixtures.

## Addendum Log

- Added Codex independent implementation position against `implementation/plan.md` and inherited `planning/plan.md`.
- Added Codex rebuttal against Claude's independent implementation position.
