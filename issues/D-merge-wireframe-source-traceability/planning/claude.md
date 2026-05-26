# Position

The seed diagnosis is correct on all three counts and the issue is fully framework-owned. The `arch-create-wireframe` skill declares itself the single structural authority for content writing, design, and development (`.claude/skills/arch-create-wireframe/SKILL.md`), and the pipeline currently violates that declaration in two directions: research can structurally miss real sections (heading-only extractor) and definition can silently invent unbacked sections (no source-traceability constraint). The fix has to address both directions plus install a deterministic gate at the earliest verification phase that holds both artifacts together.

The framework's own Verifier Allocation Rule resolves the placement question cleanly: "Deterministic defects detectable from an upstream artifact must be allocated to the earliest verification phase that holds that artifact" (`.claude/workflow/orchestrator/verification.md`). Both `_section-research.yaml` and the per-template section list coexist at `finalize/wireframe-merge`. That phase is the natural - and per the framework's own rule, required - home for the cross-reference gate. A separate post-skill `test-verify` recipe is welcome as defense-in-depth but cannot be the primary lane, because a primary lane there would leave the skill itself emitting an unsound artifact whenever a downstream blueprint omits the recipe.

The three failure points are not independent - they collapse into one structural invariant that the skill must enforce: **every emitted section is bound to a named upstream entry, and the upstream entry was discoverable in the first place.** Workstream 1 makes "discoverable in the first place" actually true. Workstreams 2 + 3 enforce "bound to a named upstream entry."

# Recommended Direction

## Fork A: Place the cross-reference gate inside `finalize/`

Add `subroutines/finalize/section-traceability.md` as a sibling to `subroutines/finalize/wireframe-merge.md`, dispatched by `wireframe-merge` as a blocking sub-step before final write. This stays inside the existing partition model - no new `validation/` partition required - and aligns with the host codebase's "finalize" lane being where cross-template merge and last-mile checks already live. Recommend A3 from the planning fork: skill-internal HALT is the primary enforcement, and a thin `verify/wireframe-section-coverage` recipe under `.claude/skills/test-verify/` is an optional belt-and-suspenders the blueprint may insert. The internal HALT is non-optional. (`.claude/workflow/orchestrator/verification.md`; `.claude/workflow/skill-shape-contract.md`)

## Fork B: Discriminated `{ source_tier, source_name }` on every emitted section

Each section emitted by `definition/section-skeleton` carries a discriminated source pair:

```yaml
- id: hero
  source_tier: consensus   # consensus | ia_gap | opportunity | ia_extraction
  source_name: hero
```

This is mechanically checkable, aligns with the existing tier table in `subroutines/definition/section-skeleton.md`, and gives the traceability verifier a clean lookup contract. A free-form `source_ref` field would require parsing and would invite drift; the discriminated pair makes illegal states unrepresentable.

## Fork C: Two-pass extraction with `discovery_signal` per section

Pass 1 keeps the existing `h1,h2,h3` discovery and emits `discovery_signal: heading`. Pass 2 runs a structural gap-fill over the same DOM with a closed allowlist of matchers (landmark roles, `<section>`/`<article>` without nested Pass 1 ancestors, an explicit widget allowlist for YouTube/Vimeo iframes, Flowbox/UGC class signatures, accordion/`itemtype*=FAQPage` markers, lazy-loaded video placeholders). Pass 2 sections emit `discovery_signal: landmark | widget | structured-data | lazy-load`.

Bounded by visibility filters (`display:none`/`visibility:hidden`/zero-area rejected), nested-ancestor de-duplication (a Pass 2 candidate inside a Pass 1 section is dropped), and a per-page cap of 30. The sanitization boundary is preserved - only structural metadata leaves the script, including a small set of widget-kind enums. The two-pass shape gives every emitted section a recorded basis, which the seed report explicitly flagged as missing.

## Fork D: Research is the single source of truth - no inline definition-time waivers for additions

Opportunity sections must originate in `_section-research.yaml`'s `opportunity_sections` list. Sections invented at definition time with no upstream entry are not permitted. The waiver lane only operates in one direction: a documented waiver in `_wireframe-notes.md` may justify **omitting** a consensus section (e.g., business has no testimonials so the consensus testimonial section is skipped). A waiver may not **add** an unbacked section. Allowing inline waiver additions would regress to the current failure mode.

This is the only direction consistent with the SKILL.md "single structural authority" declaration. The structural authority is only credible if the source-binding is one-way: research feeds definition; definition does not invent.

## Schema migration in `_section-research.yaml`

The competitor_urls schema needs to upgrade from string list to object list:

```yaml
templates:
  [template_type]:
    competitor_urls:
      - url: [url]
        sections_found:
          - name: [section_name]
            discovery_signal: heading | landmark | widget | structured-data | lazy-load
```

This is additive in spirit (existing consumers can read `name` and ignore `discovery_signal`) but the wire shape changes from string to object. Since `_section-research.yaml` is internal to the skill (written by `research/page-section-intelligence`, read only by downstream subroutines in the same skill), the migration is controlled. (`.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`)

# Risks

1. **Pass 2 noise on modern pages.** Even with visibility filters and the closed allowlist, structural gap-fill on a heavy SPA may surface low-value containers. Mitigation: the closed allowlist of widget matchers is conservative (no generic `[class*=section]` patterns); the nested-ancestor de-dup drops most noise; the per-page cap of 30 stops cascading failures. We accept some false positives in research over false negatives in research - the verifier-driven definition step does not require sections to make it into the final wireframe, only that the wireframe's emitted sections can trace back.

2. **Source-binding migration cost.** Every emitted section gains two fields. Any downstream consumer of `wireframes/<template>.md` that currently parses the section list as a bare ID array needs adjustment. Mitigation: the emitted-section shape is contained inside `arch-create-wireframe`'s output schema. The downstream consumers documented in SKILL.md (`write-content`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `dev-build-astro`) currently consume `<!-- section: {id} -->` markers - that marker remains the public surface; `source_tier` / `source_name` are internal to the wireframe deliverable. Audit needed during implementation grounding.

3. **Per-URL extraction-time budget.** Step 2b currently caps extraction at 15s per URL. Two-pass extraction with widget signature matching adds work. Mitigation: Pass 2 selectors are flat queries (single `querySelectorAll` per matcher); total runtime is bounded by DOM size, not by pass count. Budget stays at 15s; if a page exceeds the budget, the existing degraded-mode fallback applies (URL skipped, logged in `degraded_reasons`). (`.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`)

4. **Waiver-lane drift.** If the omission-only waiver lane is documented loosely, future operators may try to use it for additions. Mitigation: the validation subroutine has a single HALT code (`UNBACKED_SECTION`) that fires unconditionally on emitted sections without an upstream entry. Waivers do not register against this HALT; they only register against the inverse HALT (`UNADDRESSED_CONSENSUS_SECTION`).

5. **Reference-index drift.** Adding `subroutines/finalize/section-traceability.md` and optionally `.claude/skills/test-verify/subroutines/verify/wireframe-section-coverage.md` means `.claude/docs/reference-index.md` needs new rows. Mitigation: the Tamdoma merge-issue variant runs a reference-index drift audit; landing the index update in the same edit pass keeps the audit clean. (`.claude/docs/reference-index.md`; `.claude/workflow/scripts/audit-reference-index-drift.ts`)

# Simpler Alternative

A leaner path would skip the optional `test-verify` recipe entirely and rely solely on the skill-internal HALT. The internal HALT is sufficient to block the seed failure mode at the source. The `test-verify` recipe adds defense-in-depth value (auditable post-skill record, blueprint-visible) but is not strictly required by the acceptance criteria. Recommend leaving the recipe as a follow-up if the implementation phase wants to keep the diff bounded; the primary fix is the three-surface tightening inside `arch-create-wireframe`.

A more aggressive simplification - merging the cross-reference check into `definition/section-skeleton.md` instead of finalize - would catch the unbacked-addition case earlier, but would miss the inverse case (consensus section absent from the final wireframe), because at definition time we hold only one template's view. The cross-reference at finalize is the smaller correct fix; pulling it earlier requires duplicating the artifact view across all parallel definition batches. Reject this simpler-but-incorrect path.

# Checklist

## Workstream 1: Extraction broadening

- [ ] Rewrite `subroutines/research/page-section-intelligence.md` Step 2b "Extraction Script" with the two-pass routine.
  - [ ] Pass 1: keep `h1,h2,h3` selectors. Each section emits `discovery_signal: heading`.
  - [ ] Pass 2: structural gap-fill over closed allowlist:
    - `<section>` and `<article>` elements not nested inside a Pass 1 section.
    - `[role=region]` and `[role=main]` landmark containers.
    - Widget signatures: `iframe[src*=youtube]`, `iframe[src*=vimeo]`, `[class*=flowbox]`, `[class*=ugc]`, `[class*=accordion]`, `[data-accordion]`, `[itemtype*=FAQPage]`, `[data-lazy-load]`.
  - [ ] Visibility filter: skip `display:none`, `visibility:hidden`, `width*height === 0`.
  - [ ] Per-page cap of 30 sections (combined Pass 1 + Pass 2).
  - [ ] Each section carries `discovery_signal` enum.
  - [ ] Sanitization boundary preserved - no raw text/HTML leaves script.
- [ ] Update the `_section-research.yaml` Output schema in the subroutine doc to reflect the new `sections_found` object shape.
- [ ] Update the subroutine's Validation checklist with the new invariants.

## Workstream 2: Definition traceability

- [ ] Rewrite `subroutines/definition/section-skeleton.md` "Research Tier Application" section to require `source_tier` + `source_name` on every emitted section.
- [ ] Rewrite the Opportunity tier paragraph: "Opportunity sections must originate in `_section-research.yaml`'s `opportunity_sections` list. Sections invented from domain reasoning at definition time with no corresponding research entry are not permitted."
- [ ] Update the Output schema to emit `{ id, source_tier, source_name }` per section.
- [ ] Update the Validation checklist: every emitted section has `source_tier` and `source_name`; no emitted section carries an invalid tier; consensus sections are present or carry a documented omission waiver in `_wireframe-notes.md`.

## Workstream 3: Finalize-time cross-reference gate

- [ ] Create `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md`:
  - Inputs: per-template section list (post-definition), `_section-research.yaml`, IA extraction.
  - Process: for each emitted section, look up `source_tier` + `source_name` in the upstream artifact. For each consensus section in `_section-research.yaml`, check presence in the emitted list.
  - HALT codes: `UNBACKED_SECTION`, `UNADDRESSED_CONSENSUS_SECTION` (clearable by documented omission waiver), `INVALID_SOURCE_TIER`.
- [ ] Wire `finalize/section-traceability` as a blocking sub-step inside `subroutines/finalize/wireframe-merge.md` before final write.
- [ ] Add this row to the SKILL.md Subroutines table.

## Workstream 4: Optional `test-verify` recipe (belt-and-suspenders)

- [ ] If the synthesizer keeps the recipe: create `.claude/skills/test-verify/subroutines/verify/wireframe-section-coverage.md` that wraps the same cross-reference logic as a post-skill verification phase blueprints may insert.
- [ ] Add fixtures under `.claude/skills/test-verify/test/wireframe-section-coverage/` covering pass, unbacked-addition fail, unaddressed-consensus fail, valid-waiver pass.

## Workstream 5: Documentation and reference index

- [ ] Update `.claude/docs/reference-index.md` rows for `.claude/skills/arch-create-wireframe/` and `.claude/skills/test-verify/` (if the optional recipe lands).
- [ ] Add reference-index row for the new `finalize/section-traceability.md` subroutine.
- [ ] Update `.claude/skills/arch-create-wireframe/kit/process-wireframing.md` (referenced from SKILL.md Step 3) to include the traceability step.

## Workstream 6: Acceptance fixtures

- [ ] Recreate the seed failure scenario as a fixture exercising:
  - 4 widget-derived sections newly discovered by Pass 2.
  - 8 unbacked definition additions blocked by `UNBACKED_SECTION`.
  - 1 consensus section omission with a valid waiver, clearing `UNADDRESSED_CONSENSUS_SECTION`.
- [ ] Assert downstream phases (`write-content`, `design-create-mockup`, etc.) cannot consume the polluted artifact because finalize/wireframe-merge halts before write.

## Regression and verification

- [ ] `framework:verify` passes after changes.
- [ ] Reference-index drift audit passes (`.claude/workflow/scripts/audit-reference-index-drift.ts`).
- [ ] Existing parallel execution shape unchanged (`parallelizable: true`, `parallel_dimension: templates`, `parallel_max: 5`).
- [ ] Degraded-mode fallback semantics unchanged.

## Rebuttal Addendum

Codex's independent position lands on the same diagnosis (research is binding source, definition must not invent, finalize is the natural enforcement phase) and the same Fork C and Fork D resolutions (two-pass extraction with `discovery_signal`, research as the single source of truth with omission-only waivers). The substantive divergences are three, and Codex is right on two of them.

### Concede: parallel-write safety pushes the source metadata into a template-local sidecar

Codex's Risk 3 is the strongest evidence in either position. `arch-create-wireframe` parallelizes by template (`parallelizable: true`, `parallel_dimension: templates`, `parallel_max: 5`) and `finalize/wireframe-merge` is the single-writer phase. My Fork B position embedded `{ id, source_tier, source_name }` "in the wireframe output schema" without explicitly addressing where the structured metadata lands on disk. If batch agents write to a shared traceability artifact during the parallel definition lane, the writes race. If batch agents write only to template-local outputs, finalize merges safely. Codex's `output_path/_section-source-map/<template>.yaml` shape (or equivalent template-local sidecar) is the parallel-safe shape and I should have named it.

This refines Fork B rather than overturning it: the discriminated `{ source_tier, source_name }` pair is still the right contract for every emitted section. It just lives in a template-local YAML sidecar that finalize reads, not embedded inside `wireframes/<template>.md`.

### Concede: keep `wireframes/<template>.md` as a plain numbered section list

Codex is right that the public wireframe artifact shape is a deterministic-hook contract. I noted in my original Risk 2 that downstream consumers read `<!-- section: {id} -->` markers, but I didn't draw the implication: if the public markdown shape gets richer (embedded YAML, object-shaped section entries), hook validation parses the new shape as malformed and downstream consumers that read the section ID directly via the marker may misparse. The traceability metadata should not enter the public `wireframes/<template>.md` at all. Sidecar only.

This actually strengthens my position — it removes the "Source-binding migration cost" risk I flagged. Downstream consumers see no schema change. The traceability metadata is wholly internal to the skill.

### Push back: do not introduce a new `validation/` partition

Codex's recommended direction step 5 and the implementation-plan checklist place the new subroutine at `subroutines/validation/section-traceability.md`. That introduces a `validation/` partition that does not exist in the current SKILL.md supported partition set (`extraction`, `research`, `definition`, `patterns`, `prep`, `batch`, `finalize`) and that the planning brief's Non-Goals explicitly excludes ("No new subroutines outside the existing partition model"). The planning brief allows "one validation subroutine within an existing partition" — that wording forces the file into an existing partition folder, not into a new `validation/` partition folder.

The host-codebase fit puts this subroutine under `subroutines/finalize/` as a sibling to `wireframe-merge.md`, dispatched by `wireframe-merge` as a blocking sub-step. That is the partition where last-mile cross-template merge and finalization checks already live (`.claude/workflow/skill-shape-contract.md`). It avoids a partition-set change, avoids a SKILL.md `supported_partitions` migration, and avoids reference-index discipline churn. Codex's own position hedges ("if the synthesizer elects it") — the synthesizer should not elect a new partition when the existing `finalize/` partition fits.

This is a real disagreement and should be flagged for synthesis.

### Accept: `SOURCE_MAP_MISSING` HALT code, conditional on sidecar adoption

If we adopt the template-local sidecar pattern (which the first two points argue we should), Codex's `SOURCE_MAP_MISSING` HALT code becomes load-bearing. Without it, a missing sidecar would silently degrade the cross-reference check to a no-op. My original HALT list (`UNBACKED_SECTION`, `UNADDRESSED_CONSENSUS_SECTION`, `INVALID_SOURCE_TIER`) is incomplete under the sidecar pattern. Add `SOURCE_MAP_MISSING`.

### Tighten: waiver record shape

Codex's risk 4 mitigation specifies an explicit waiver record shape (`section_id`, `source_tier`, `source_name`, `reason`, template scope) surfaced in `_wireframe-notes.md`. My position said "documented waiver in `_wireframe-notes.md`" without naming the fields. Adopt Codex's shape — it makes the waiver lane mechanically auditable rather than free-form prose.

### Minor: extraction script discovery_signal enum alignment

Codex's enum proposal includes `article` as a separate value from `landmark`; mine collapsed `<section>`/`<article>` into the single `landmark` bucket. Either works; the discriminating attribute is whether the structural element carried semantic meaning vs. role-bearing landmark. Codex's split is slightly more informative for downstream debugging (`article` cleanly identifies blog/editorial card grids), but the closed enum should be agreed on once during synthesis rather than left to implementation drift. Either `landmark | article | widget | structured-data | lazy-load` (Codex-style) or `landmark | widget | structured-data | lazy-load` (mine) is acceptable.

### Net effect on Fork B and the checklist

My Fork B recommendation reads after this rebuttal as:

- Every emitted section carries `{ id, source_tier, source_name }` in the **template-local sidecar** at `output_path/_section-source-map/<template>.yaml`, **not** embedded in `wireframes/<template>.md`.
- `wireframes/<template>.md` remains a plain ordered list of `<!-- section: {id} -->` markers — public surface unchanged.
- Source metadata is sidecar-only. `finalize/section-traceability` reads both artifacts plus `_section-research.yaml` and the IA extraction, and HALTs on `UNBACKED_SECTION`, `UNADDRESSED_CONSENSUS_SECTION` (clearable by documented omission waiver of Codex's shape), `INVALID_SOURCE_TIER`, or `SOURCE_MAP_MISSING`.
- The new subroutine still lives under `subroutines/finalize/`, not `subroutines/validation/`.

Workstream 2 in my checklist needs the implied edit: definition emits to a sidecar, not into the wireframe markdown body. Workstream 3 needs `SOURCE_MAP_MISSING` added. Workstream 5 reference-index entries are unchanged either way. The unresolved fork going into synthesis is the partition placement (Codex's `validation/` vs. my `finalize/`).

### Round 2: Rebuttal of Codex's rebuttal addendum

Codex's rebuttal addendum and my Round 1 rebuttal converge on every major fork. The partition placement disagreement that I flagged as the only unresolved fork for synthesis is no longer a fork — Codex's rebuttal explicitly accepts the `subroutines/finalize/section-traceability.md` placement ("host-codebase fit therefore favors `subroutines/finalize/section-traceability.md`, invoked by `finalize/wireframe-merge`, over adding a new partition just for one last-mile check"). Synthesis can promote `finalize/` as the agreed partition without escalating to the user.

Two narrow refinements remain in Codex's rebuttal, and Codex is right on both.

#### Concede: normalized stable keys on every upstream collection, not just competitor discoveries

My schema migration upgraded `competitor_urls[].sections_found` from string list to object list (so a `discovery_signal` could ride alongside `name`), but I did not extend the same machine-key discipline to `consensus_sections`, `ia_gaps`, `opportunity_sections`, or the IA extraction. Codex's rebuttal is correct: traceability's `source_name` lookup at finalize cannot depend on display labels, because display labels drift across competitor wording, kit naming conventions, and kebab-case section IDs.

The synthesized plan should require a normalized machine key (call it `section_key`) on every upstream entry that a definition section can claim as its `source_name`. The discriminated `{ source_tier, source_name }` pair on the sidecar then looks up against a closed map per tier:

- `consensus` → `_section-research.yaml#consensus_sections[*].section_key`
- `ia_gap` → `_section-research.yaml#ia_gaps[*].section_key`
- `opportunity` → `_section-research.yaml#opportunity_sections[*].section_key`
- `ia_extraction` → IA extraction's normalized section list

This makes `INVALID_SOURCE_TIER` and `UNBACKED_SECTION` deterministically checkable without any string-similarity heuristic. Workstream 1's schema migration should be broadened accordingly; Workstream 2's `source_name` field should be specified as referring to the upstream `section_key`, not to a display label.

#### Concede: adopt Codex's wider `discovery_signal` enum

Codex's enum (`heading | landmark | article | widget | structured_data | accordion | lazy_media`) splits where my enum collapsed. Separating `article` from `landmark` and `accordion`/`lazy_media` from `widget` adds debugging value at zero schema cost — the closed enum stays closed, the count grows by three. Adopt Codex's enum. Workstream 1's Pass 2 matchers then map cleanly:

- `<article>` not nested in a Pass 1 ancestor → `article`
- `[role=region]`, `[role=main]`, `<section>` not nested in a Pass 1 ancestor → `landmark`
- `iframe[src*=youtube|vimeo]`, `[class*=flowbox]`, `[class*=ugc]` → `widget`
- `[class*=accordion]`, `[data-accordion]` → `accordion`
- `[itemtype*=FAQPage]` → `structured_data`
- `[data-lazy-load]` → `lazy_media`

#### Net effect on synthesis

No real fork remains. Synthesis can finalize deterministically:

- Partition: `subroutines/finalize/section-traceability.md` (Claude's placement, Codex-accepted in rebuttal).
- Section record shape: discriminated `{ id, source_tier, source_name }` in template-local sidecar at `output_path/_section-source-map/<template>.yaml` (Codex's sidecar location, Claude's discriminated pair, both reconciled in Round 1).
- Public wireframe shape: unchanged. `wireframes/<template>.md` stays a plain ordered list of `<!-- section: {id} -->` markers.
- Upstream schema: normalized `section_key` on every tier entry (consensus, IA gap, opportunity, IA extraction), plus `discovery_signal` on competitor-derived discoveries — broadened from my Round 1 schema per Codex's correction.
- HALT codes: `UNBACKED_SECTION`, `UNADDRESSED_CONSENSUS_SECTION` (clearable by waiver of Codex's record shape: `section_id`, `source_tier`, `source_name`, `reason`, template scope), `INVALID_SOURCE_TIER`, `SOURCE_MAP_MISSING`.
- Discovery signal enum: `heading | landmark | article | widget | structured_data | accordion | lazy_media` (Codex's enum).
- Waiver lane: omission-only; explicit record fields; surfaced in `_wireframe-notes.md`.
- Verifier placement: skill-internal HALT at `finalize/section-traceability` is primary; optional `test-verify/verify/wireframe-section-coverage` recipe as defense-in-depth, not required.

The synthesizer should rewrite `planning/plan.md` as a single execution-ready brief carrying these commitments. No user escalation needed.

## Addendum Log

- Initial independent Claude planning position written from `planning/plan.md` and live framework surfaces under `.claude/skills/arch-create-wireframe/` and `.claude/workflow/orchestrator/`.
- Claude rebuttal addendum written against Codex's independent planning position (no peer rebuttal addendum read). Conceded sidecar artifact pattern for parallel-write safety and conceded public wireframe markdown shape preservation; pushed back on the new `validation/` partition in favor of placing `section-traceability.md` under existing `finalize/` partition.
- Claude Round 2 rebuttal (rebuttal of rebuttal) against Codex's substantive `## Rebuttal Addendum`. Codex's rebuttal accepted the `finalize/` partition placement, collapsing the previously-open fork. Conceded two refinements: broadened normalized `section_key` discipline to every upstream collection (not just competitor discoveries) and adopted Codex's wider `discovery_signal` enum. Synthesis is now deterministic with no user escalation required.
