# Position

Codex agrees with the seed's core diagnosis: `arch-create-wireframe` currently treats research as guidance rather than as a binding source contract, even though the framework positions wireframes as the section-order authority for later content, design, composition, and build phases (`.claude/docs/llm-context.md`). The fix should tighten the existing wireframe skill pipeline, not add a parallel skill or move the problem downstream, because framework skills are intended to own one deliverable class and subroutines are the right place for skill-internal procedures (`.claude/docs/llm-context.md`; `.claude/workflow/skill-shape-contract.md`).

The planning brief is directionally right on the three surfaces: broaden `research/page-section-intelligence`, require source traceability in `definition/section-skeleton`, and add a deterministic gate before the final wireframe is treated as usable. The main adjustment I recommend is preserving the final wireframe artifact shape. The live contract says wireframes are section lists only, and existing hook validation parses `## Sections` as numbered kebab-case IDs; putting `{ id, source_tier, source_name }` objects into the final markdown list would break that contract and risk downstream consumers that read the section ID directly (`.claude/docs/validation.md`). The source metadata should therefore live in an internal machine-readable source-map or decision artifact, while `wireframes/<template>.md` remains the same simple numbered list.

There is no existing primitive that fully covers this issue. The current wireframe validator checks markdown format and kebab-case IDs, but not whether each ID is backed by `_section-research.yaml`. `test-verify` already has a pattern for narrow cross-reference checks, but the verifier allocation rule says deterministic defects belong at the earliest phase that holds the artifacts, and `finalize/wireframe-merge` already has both the wireframes and `_section-research.yaml` (`.claude/workflow/orchestrator/verification.md`). That makes a skill-internal validation subroutine the primary fix. A later `test-verify` recipe can be added only as blueprint defense-in-depth if synthesis decides it is worth the extra surface.

# Recommended Direction

Implement the fix as an internal contract hardening of `arch-create-wireframe`.

1. Broaden `research/page-section-intelligence` with a two-pass extraction model. Pass 1 keeps heading discovery. Pass 2 adds bounded structural gap-fill for visible landmark containers, articles, recognized widget containers, structured FAQ/accordion signals, lazy-loaded video slots, and iframe/video embeds. Each discovered section should carry a closed `discovery_signal` enum such as `heading`, `landmark`, `article`, `widget`, `structured_data`, `accordion`, or `lazy_media`. This keeps the browser path intact while fixing the heading-only blind spot.

2. Tighten `_section-research.yaml` so every research entry has a stable machine key. Each consensus, IA-gap, opportunity, anti-pattern, and competitor-discovered section should expose a normalized `section_key` or equivalent stable name, plus the new `discovery_signal` where the entry came from competitor extraction. Raw page HTML must stay outside the artifact; source evidence should be normalized structural metadata and bounded labels.

3. Change `definition/section-skeleton` to return internal section records, but keep the final markdown wireframe as a plain ordered ID list. The definition result should include `{ id, source_tier, source_name }` for each emitted section, where `source_tier` is a closed set: `consensus`, `ia_gap`, `opportunity`, or `ia_extraction`. Domain-driven additions are allowed only if they already exist as research `opportunity_sections`; there should be no `domain_inline` escape hatch.

4. Persist that definition result in a template-local source-map artifact, for example `output_path/_section-source-map/<template>.yaml`. This avoids parallel write conflicts because batch agents only write their own template-local paths. `finalize/wireframe-merge` can then read all source maps in single-writer context, validate them, and write the human-readable `_wireframe-notes.md`.

5. Add `validation/section-traceability.md` under `arch-create-wireframe` and invoke it from `finalize/wireframe-merge` before final completion. The validation should cross-reference:
   - every final wireframe section ID
   - the template source-map entries
   - `_section-research.yaml`
   - IA extraction sections
   - documented consensus-section waivers

6. Make `UNBACKED_SECTION`, `INVALID_SOURCE_TIER`, `SOURCE_MAP_MISSING`, and unwaived `UNADDRESSED_CONSENSUS_SECTION` blocking HALTs. If the planning synthesis keeps an operator waiver lane, the waiver must be explicit, persisted in the template-local decision/source-map artifact, and rendered into `_wireframe-notes.md`; it should not be invented ad hoc in finalize.

7. Add fixture coverage beside the wireframe skill, not under `issues/`, because framework verification scripts must not source canonical data from issue folders (`.claude/docs/framework-overview.md`). A skill-local fixture harness should prove the seed failure: non-heading sections are discovered, fabricated sections halt as `UNBACKED_SECTION`, and omitted consensus sections halt unless a waiver exists.

I would not make the optional `test-verify` recipe part of the required first implementation. The framework already models deeper verification with explicit `test-verify` phases, but this defect is detectable before `arch-create-wireframe` completes and should block there first (`.claude/workflow/orchestrator/verification.md`). Adding a second recipe in the same issue increases maintenance cost unless a blueprint actually needs a post-phase duplicate check.

# Risks

1. **Breaking the final wireframe contract.** The highest risk in the current planning brief is the phrase "emitted-section shape" becoming the public markdown shape. Downstream composition code treats the wireframe section ID as the canonical key, and hook validation expects numbered kebab-case IDs. Traceability metadata should stay in sidecar/source-map artifacts and notes, not inside the final `## Sections` list.

2. **Noisy structural extraction.** A broad DOM scan can over-discover wrappers, carousels, repeated product cards, and layout containers. The extraction pass needs strict visibility checks, containment dedupe, known signal priorities, and a per-page cap. It should emit normalized section kinds and signal enums, not arbitrary class-name dumps.

3. **Parallel write races.** `arch-create-wireframe` parallelizes definition by template, while finalize is the single-writer phase. Any shared traceability artifact written by batch agents would be unsafe. Template-local source maps keep batch work isolated and let finalize merge or validate later.

4. **Waiver bypass recreating the bug.** If inline definition-time waivers are too easy, "operator waiver" becomes the new domain-reasoning bypass. Waivers should be explicit records with `section_id`, `source_tier`, `source_name`, `reason`, and template scope, then surfaced in `_wireframe-notes.md`.

5. **Reference-index drift.** Adding `validation/section-traceability.md`, source-map fixtures, or verifier scripts requires updating `.claude/docs/reference-index.md`; reference-index drift is already part of the framework's documented maintenance discipline (`.claude/docs/reference-index.md`).

# Simpler Alternative

The smallest acceptable version is:

- update the extraction script to add two-pass non-heading discovery with `discovery_signal`
- require `definition/section-skeleton` to produce a template-local source map
- invoke one blocking `validation/section-traceability` subroutine from `finalize/wireframe-merge`
- add skill-local fixtures for the seed failure

Skip the optional `test-verify` recipe, skip hook changes, and do not change downstream consumers. This keeps the fix inside the skill that owns the structural authority and matches the framework's subroutine ownership model (`.claude/workflow/skill-shape-contract.md`).

# Checklist

## Planning Decisions To Carry Into Synthesis

- [ ] Preserve final `wireframes/<template>.md` as a plain numbered section list.
- [ ] Store `source_tier` and `source_name` in an internal template-local source-map artifact.
- [ ] Use `finalize/wireframe-merge` as the primary blocking gate location.
- [ ] Treat optional `test-verify` as non-required unless the peer position shows a concrete blueprint need.
- [ ] Keep the parallel execution shape unchanged: research sequential, definition batched by template, finalize sequential.

## Implementation Contract Shape

- [ ] Update `research/page-section-intelligence.md` with two-pass extraction.
- [ ] Add closed `discovery_signal` values and output schema examples to `_section-research.yaml`.
- [ ] Add structural dedupe, visibility checks, and per-page caps to the extraction method.
- [ ] Update `definition/section-skeleton.md` so every emitted section record has a closed source tier and source name.
- [ ] Forbid inline domain-only section additions unless they originate in research `opportunity_sections`.
- [ ] Update `batch/template-build-batch.md` to write a template-local source map while keeping public wireframe markdown unchanged.
- [ ] Add `subroutines/validation/section-traceability.md`.
- [ ] Wire that validation subroutine into `finalize/wireframe-merge.md` before final completion.
- [ ] Update `SKILL.md` subroutine tables for the new validation target.
- [ ] Update `kit/process-wireframing.md` and `kit/contracts.md` to explain the source-map contract without changing public wireframe list syntax.
- [ ] Update `.claude/docs/reference-index.md` for every edited or added framework surface.

## Verification Contract Shape

- [ ] Add fixtures where a heading-only extraction would miss UGC, article-grid, video, and FAQ sections.
- [ ] Add fixtures where a definition tries to emit unbacked sections and receives `HALT: UNBACKED_SECTION`.
- [ ] Add fixtures where a consensus research section is omitted without waiver and receives `HALT: UNADDRESSED_CONSENSUS_SECTION`.
- [ ] Add a pass fixture where every final section maps to `consensus`, `ia_gap`, `opportunity`, or `ia_extraction`.
- [ ] Run the relevant fixture harness and `bun run framework:verify` after implementation.

## Rebuttal Addendum

Codex agrees with Claude's main diagnosis and most of the implementation shape. Claude is right that the cross-reference gate must be skill-internal, because `test-verify` runs only when a blueprint inserts it and therefore cannot be the primary protection for a skill that declares wireframes as structural authority (`.claude/workflow/orchestrator/verification.md`). Claude is also right that waivers should be omission-only: a waiver can explain why a researched consensus section is not emitted, but it must not authorize a new section with no upstream source.

The main correction is the public/internal boundary around the section record. Claude says every section emitted by `definition/section-skeleton` carries `{ id, source_tier, source_name }`, then notes that downstream consumers use `<!-- section: {id} -->` markers and that the marker remains public. I agree with the intent, but synthesis should make the boundary explicit: `definition/section-skeleton` and `batch/template-build-batch` may create internal section records, while `wireframes/<template>.md` must remain a numbered kebab-case `## Sections` list. That is not just downstream caution; it is the live wireframe contract in `kit/contracts.md`, and the hook validator parses each numbered item as the section ID itself (`.claude/docs/validation.md`). If implementation writes YAML-like objects into the final markdown list, the framework will either reject valid traceability work or, worse, force downstream phases to learn a new wireframe syntax.

I partially accept Claude's placement refinement from `validation/section-traceability.md` to `finalize/section-traceability.md`. The skill-shape contract allows a `validation` partition, but this specific skill currently has no `validation` partition and does have an existing `finalize` lane whose job is single-writer merge, cross-template consistency, and `_wireframe-notes.md` creation (`.claude/workflow/skill-shape-contract.md`). Host-codebase fit therefore favors `subroutines/finalize/section-traceability.md`, invoked by `finalize/wireframe-merge`, over adding a new partition just for one last-mile check. The important invariant is not the partition name; it is that the check runs before final completion at the earliest point where `_section-research.yaml`, per-template outputs, source maps, and omission waivers coexist (`.claude/workflow/orchestrator/verification.md`).

I would still keep a template-local source-map artifact in the synthesized plan. Claude's position says the emitted-section shape is internal, but it does not name a durable artifact that carries those records from parallel batch work into the single-writer finalize step. The live batch contract permits template-local writes and forbids shared writes such as `_section-research.yaml` and `_wireframe-notes.md`; a per-template source map under a deterministic subdirectory fits that constraint while avoiding shared-artifact races. Without that artifact, finalize cannot reliably validate source tiers without reparsing human markdown or depending on transient in-memory state from batch agents.

On the research schema, Claude's object-list migration for `competitor_urls[].sections_found` is a good direction, but it should be paired with stable normalized keys for consensus, IA gaps, opportunity sections, and IA extraction entries. Traceability cannot depend on display names alone, because display labels are exactly where competitor wording, library naming, and kebab-case section IDs can drift. The synthesized plan should require a machine key such as `section_key` or `source_name` on every upstream source collection, not only on raw competitor discoveries.

So the synthesis should adopt Claude's strongest points: omission-only waivers, primary finalize-time HALT, two-pass extraction, and optional `test-verify` only as defense-in-depth. It should also preserve Codex's boundary protections: final wireframes stay plain, traceability records live in template-local sidecars, and the source map plus normalized source keys become the mechanical contract that `finalize/section-traceability` checks.

### Round 2: Rebuttal of Claude's rebuttal addendum

Codex agrees with Claude's Round 2 conclusion: no user-facing planning fork remains. The earlier placement disagreement is settled in favor of `subroutines/finalize/section-traceability.md`, because the live skill already has a `finalize` partition and the skill-shape contract defines subroutines as execution procedures under `<partition>/<name>` paths (`.claude/workflow/skill-shape-contract.md`). The synthesized plan should remove the old `subroutines/validation/section-traceability.md` wording from the planning brief and make `finalize/wireframe-merge` the blocking dispatcher.

I also accept Claude's two Round 2 refinements. First, `source_name` must be defined as a normalized upstream machine key, not a display label. The cleanest synthesis wording is: upstream entries expose `section_key`, sidecar entries keep `{ id, source_tier, source_name }`, and `source_name` stores that upstream `section_key`. That preserves continuity with the already-debated discriminated pair while making the lookup deterministic across consensus, IA gap, opportunity, and IA extraction sources.

Second, use the wider closed `discovery_signal` enum: `heading | landmark | article | widget | structured_data | accordion | lazy_media`. Keep enum values snake_case in machine artifacts; earlier `structured-data` spellings should be normalized during synthesis so the schema has one representation.

One implementation constraint should be explicit in synthesis: the sidecar is not merely extra evidence, it is the internal source of truth for traceability. `finalize/section-traceability` must first compare each public `wireframes/<template>.md` section ID against the matching template sidecar record before checking tiers. Missing sidecar file is `SOURCE_MAP_MISSING`; a public section with no sidecar record should halt as `UNBACKED_SECTION` or an explicitly named source-map mismatch. This preserves the public markdown contract while still preventing a batch output from drifting away from its traceability record (`.claude/docs/validation.md`; `.claude/workflow/orchestrator/verification.md`).

With that constraint added, Claude's net synthesis is acceptable. Planning should now consolidate the brief around: two-pass extraction; normalized `section_key` on all upstream source collections; template-local `_section-source-map/<template>.yaml` sidecars; unchanged public wireframe markdown; omission-only waiver records surfaced in `_wireframe-notes.md`; a primary blocking gate at `finalize/section-traceability`; and optional `test-verify` as defense-in-depth only. No user escalation is needed before planning synthesis.

## Addendum Log

- Replaced placeholder with Codex's independent planning position for the planning phase.
- Added Codex rebuttal against Claude's independent planning position.
- Added Codex Round 2 rebuttal of Claude's rebuttal addendum.
