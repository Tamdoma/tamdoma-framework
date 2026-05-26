# Planning Brief

Imported seed: `issues/P-draft-wireframe-source-traceability.md`

## User Intent Snapshot

**Requested change:** Tighten the `arch-create-wireframe` skill so the section list produced for a page template faithfully reflects the structural reality of researched competitor pages. Every section that enters the wireframe must trace to research evidence, and every distinct section on the researched competitor page must be discovered.

**Outcome sought:** A research-driven, evidence-backed wireframe pipeline where the research subroutine cannot structurally miss modern non-heading sections (UGC widgets, lazy-loaded video embeds, FAQ accordions, article grids) and the definition subroutine cannot silently fabricate sections from unbounded domain reasoning. A verification surface that catches both unbacked additions and unaddressed research findings before downstream phases consume the wireframe as structural authority.

**Why this matters now:** The `arch-create-wireframe` skill is declared in its own SKILL.md as "the single structural authority for content writing, design, and development." A real ecommerce category wireframe run produced 5 discovered sections vs. 9 real ones (4 missed) plus 8 fabricated additions, and the polluted 13-section wireframe cascaded through three downstream phases (`write-content`, `design-create-mockup`, structural authority) before a manual correction was needed. Every downstream consumer inherits the structural authority's defects.

**Constraints and exclusions:**

- Does not cover consumer-project content rollback or mockup remediation - those are app-local cleanup.
- Does not redesign the research subroutine's browser automation or degraded-mode fallback - only the extraction methodology within the existing browser path.
- Does not add new subroutines outside the existing partition model or change the skill's parallel execution shape - tightens existing subroutine contracts, adds one new subroutine inside the existing `finalize/` partition, and optionally adds one `test-verify` recipe.

**Decision trigger:** Both planning consultants land substantive independent positions and rebuttal addendums, planning synthesis resolves any forks, and the user approves the synthesized planning brief.

## Scope

Tightens three framework-owned surfaces inside `arch-create-wireframe`:

1. **Extraction methodology** in `research/page-section-intelligence` Step 2b - broaden the JS extraction script with a two-pass discovery routine so widget containers, JS-initialized content, video embeds, accordion patterns, and landmark-bounded sections are discoverable beyond the existing `h1,h2,h3` heading sweep.
2. **Traceability enforcement** in `definition/section-skeleton` - every emitted section must cite a discriminated `{ source_tier, source_name }` pair pointing to a normalized `section_key` in `_section-research.yaml` (`consensus`, `ia_gap`, `opportunity`) or in the IA extraction (`ia_extraction`). The internal section records are persisted in a template-local sidecar; the public wireframe markdown stays a plain numbered section list.
3. **Verification gate** between research completion and wireframe finalization - a deterministic cross-reference subroutine at `subroutines/finalize/section-traceability.md`, dispatched as a blocking sub-step inside `finalize/wireframe-merge.md` before final write. The gate cross-references each public wireframe section ID against the template sidecar, then validates the sidecar's tier/key claims against `_section-research.yaml` and the IA extraction.

## Non-Goals

- New partitions outside the existing set (`extraction`, `research`, `definition`, `patterns`, `prep`, `batch`, `finalize`). The new validation subroutine lives under existing `finalize/`, not under a new `validation/` partition.
- Changes to the parallel execution shape (`parallelizable: true`, `parallel_dimension: templates`, `parallel_max: 5`).
- Changes to the browser-core adapter, the degraded-mode fallback semantics, or the `research_status` enum.
- Changes to the public wireframe artifact shape. `wireframes/<template>.md` stays a plain numbered list of `<!-- section: {id} -->` markers. Downstream consumers (`write-content`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `dev-build-astro`) see no schema change.
- Retroactive remediation of already-emitted wireframes from prior runs.

## Deliverables

- Updated `subroutines/research/page-section-intelligence.md` Extraction Script with two-pass discovery and a per-section `discovery_signal` field.
- Updated `_section-research.yaml` schema: `competitor_urls[].sections_found[]` upgraded from string list to object list carrying `name` + `discovery_signal`; every upstream tier entry (`consensus_sections`, `ia_gaps`, `opportunity_sections`) gains a normalized `section_key` field used as the traceability lookup target.
- Updated `subroutines/definition/section-skeleton.md` with a source-traceability constraint, "Opportunity sections must originate in research" rule, and per-emitted-section `{ id, source_tier, source_name }` shape persisted to a template-local sidecar.
- New `subroutines/finalize/section-traceability.md` under the existing `finalize/` partition, dispatched by `finalize/wireframe-merge.md` as a blocking sub-step before final write.
- Updated `subroutines/batch/template-build-batch.md` (or the equivalent batch dispatcher per the live partition) so each batch agent writes one template-local sidecar at `output_path/_section-source-map/<template>.yaml`.
- Updated `subroutines/finalize/wireframe-merge.md` to invoke `finalize/section-traceability` before final write and to surface omission waivers in `_wireframe-notes.md` per the locked waiver record shape.
- Updated SKILL.md subroutine table for the new `finalize/section-traceability.md` row.
- Updated `kit/process-wireframing.md` (referenced from SKILL.md Step 3) to include the traceability step.
- Optional `.claude/skills/test-verify/subroutines/verify/wireframe-section-coverage.md` recipe plus fixtures - blueprint-level defense-in-depth, not required by acceptance.
- Reference-index entries for every added or edited framework file.
- Acceptance fixtures demonstrating the seed failure mode is now blocked at the source.

## Inputs Reviewed

- `issues/P-draft-wireframe-source-traceability.md` (seed report, the source of this planning brief).
- `.claude/skills/arch-create-wireframe/SKILL.md` (live skill surface, parallel shape, subroutine partitions, "single structural authority" declaration).
- `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md` (live extraction script in Step 2b, `_section-research.yaml` output schema).
- `.claude/skills/arch-create-wireframe/subroutines/definition/section-skeleton.md` (live "Research Tier Application" table and validation checklist).
- `.claude/skills/arch-create-wireframe/subroutines/patterns/section-referencing.md` (pattern-selection lane).
- `.claude/skills/arch-create-wireframe/subroutines/finalize/wireframe-merge.md` (live single-writer phase that the new gate dispatches from).
- `.claude/skills/arch-create-wireframe/subroutines/batch/template-build-batch.md` (live parallel batch surface that writes the template-local sidecar).
- `.claude/skills/arch-create-wireframe/kit/contracts.md` and `kit/process-wireframing.md` (live wireframe artifact contract).
- `.claude/workflow/orchestrator/verification.md` (hook-owned deterministic deliverable verification vs. explicit `test-verify` phases; Verifier Allocation Rule).
- `.claude/workflow/skill-shape-contract.md` (partition / subroutine path discipline that constrains where the new file lives).
- `.claude/docs/reference-index.md` (lookup map; row for `.claude/skills/arch-create-wireframe/` cites `creating-components.md` and `naming-convention.md` as related docs).
- `.claude/docs/validation.md` (hook validator parses `## Sections` as numbered kebab-case IDs; reason the public markdown shape must stay unchanged).

## Findings

1. **Extraction script is structurally heading-bound.** `subroutines/research/page-section-intelligence.md` Step 2b uses `document.querySelectorAll('h1,h2,h3')` as the sole section-discovery selector. The aggregation matrix in Step 2c is downstream of this; sections without an `h1|h2|h3` are invisible at every step after. Modern competitor pages routinely implement sections via widget containers (UGC galleries, embedded video), landmark `<section>` elements without a leading heading, lazy-loaded iframes, and accordion patterns whose visible labels are not heading elements. The "structural metadata" claim in the subroutine's Purpose statement is incomplete for the class of pages this skill is asked to research.

2. **Definition step has no source-traceability constraint.** `subroutines/definition/section-skeleton.md` documents a "Research Tier Application" table (Must-have / Recommended / Opportunity / Anti-pattern) that suggests research-bounded selection, but the validation checklist only checks one direction: "consensus sections from research are present (or waived with rationale)." The inverse - that every emitted section traces to a named entry in `_section-research.yaml` or the IA extraction - is not validated. The Opportunity tier is described as "domain-driven" and "optional but encouraged when domain knowledge supports it," with no requirement that the opportunity section already appear in `_section-research.yaml`'s `opportunity_sections` list. This is the gap that allowed 8 fabricated sections to flow through.

3. **No verification gate sits between research and downstream consumption.** The framework's deterministic deliverable verification (`workflow/orchestrator/verification.md`) covers log existence, output paths on disk, canonical deliverable presence, and absence of placeholder text. It does not cross-reference the final wireframe section list against `_section-research.yaml` evidence. The Verifier Allocation Rule says deterministic defects detectable from an upstream artifact must be allocated to the earliest verification phase that holds that artifact - and both artifacts (`_section-research.yaml` + the per-template section list) coexist at `finalize/wireframe-merge`. That phase is the natural place for the gate, and currently has none.

4. **The cascade is real and unbounded.** Once `wireframes/<template>.md` is wrong, `write-content`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, and `dev-build-astro` all consume the polluted structural authority. Every downstream artifact inherits both the fabricated additions and the missed real sections.

5. **Parallel-write safety constrains where traceability metadata lives.** `arch-create-wireframe` parallelizes definition by template (`parallel_dimension: templates`, `parallel_max: 5`) and `finalize/wireframe-merge` is the single-writer phase. Embedding traceability metadata in a shared artifact during the parallel definition lane would race; embedding it in the public `wireframes/<template>.md` would break the hook validator that parses each numbered item as the section ID. The metadata must live in a template-local sidecar that finalize reads as the internal source of truth.

## Decision

The four planning forks resolved deterministically through both Round 1 and Round 2 rebuttals:

- **Fork A (gate placement):** Skill-internal HALT at `subroutines/finalize/section-traceability.md`, dispatched by `finalize/wireframe-merge` before final write. Optional `test-verify/verify/wireframe-section-coverage` recipe is defense-in-depth, not required. The new subroutine lives under the existing `finalize/` partition - no new `validation/` partition is introduced. Both consultants agreed on this in their Round 2 rebuttals.

- **Fork B (section record shape):** Discriminated `{ id, source_tier, source_name }` per emitted section, persisted in a template-local sidecar at `output_path/_section-source-map/<template>.yaml`. `source_tier` is the closed set `consensus | ia_gap | opportunity | ia_extraction`. `source_name` stores the normalized upstream `section_key`, not a display label. The public `wireframes/<template>.md` remains a plain numbered list of `<!-- section: {id} -->` markers - no schema change for downstream consumers, no hook-validator break.

- **Fork C (extraction broadening):** Two-pass extraction. Pass 1 keeps `h1,h2,h3` discovery and emits `discovery_signal: heading`. Pass 2 runs a structural gap-fill over the same DOM with a closed allowlist of matchers. Closed enum: `heading | landmark | article | widget | structured_data | accordion | lazy_media` (snake_case, machine-artifact form). Bounded by visibility filters, nested-ancestor de-duplication, and a per-page cap of 30 sections.

- **Fork D (waiver lane):** Omission-only. A documented waiver in `_wireframe-notes.md` may justify omitting a consensus section. A waiver may not add an unbacked section. The waiver record carries `section_id`, `source_tier`, `source_name`, `reason`, and template scope. `UNBACKED_SECTION` HALT fires unconditionally on emitted sections without an upstream entry; waivers do not register against this HALT.

The synthesized recommendation is to execute Workstreams 1-6 below. No real decision fork remains for the user to resolve; planning is execution-ready.

## Detailed Checklist

### Workstream 1: Extraction Methodology (`subroutines/research/page-section-intelligence.md`)

- [ ] Replace the single-pass heading-only Extraction Script with a two-pass discovery routine.
  - [ ] Pass 1: existing `h1,h2,h3` discovery. Each section emits `discovery_signal: heading`.
  - [ ] Pass 2: structural gap-fill against the closed allowlist:
    - `<article>` elements not nested under a Pass 1 ancestor -> `discovery_signal: article`
    - `<section>` elements not nested under a Pass 1 ancestor, `[role=region]`, `[role=main]` -> `discovery_signal: landmark`
    - `iframe[src*=youtube]`, `iframe[src*=vimeo]`, `[class*=flowbox]`, `[class*=ugc]` -> `discovery_signal: widget`
    - `[class*=accordion]`, `[data-accordion]` -> `discovery_signal: accordion`
    - `[itemtype*=FAQPage]` -> `discovery_signal: structured_data`
    - `[data-lazy-load]`, `[loading=lazy][src*=video]` -> `discovery_signal: lazy_media`
  - [ ] Visibility filter: skip `display:none`, `visibility:hidden`, `width*height === 0`.
  - [ ] Nested-ancestor de-dup: a Pass 2 candidate inside a Pass 1 section is dropped.
  - [ ] Per-page cap of 30 sections combined.
  - [ ] Closed `discovery_signal` enum (snake_case): `heading | landmark | article | widget | structured_data | accordion | lazy_media`.
  - [ ] Sanitization boundary preserved - no raw text/HTML leaves the script; widget-kind enums only.
- [ ] Update the `_section-research.yaml` Output schema in the subroutine doc:
  - [ ] `competitor_urls[].sections_found` migrates from string list to object list: `[ { name, discovery_signal } ]`.
  - [ ] `consensus_sections[*]`, `ia_gaps[*]`, `opportunity_sections[*]` each gain a normalized `section_key` field (kebab-case machine key); display labels and rationale text stay as separate fields where present.
- [ ] Update the subroutine's Validation checklist to include "Pass 2 structural gap-fill executed", "`discovery_signal` present on every section", and "every upstream tier entry has a `section_key`".

### Workstream 2: Traceability Enforcement (`subroutines/definition/section-skeleton.md`)

- [ ] Tighten the "Research Tier Application" table to require that every emitted section carry a `source_tier` (from the closed set `consensus | ia_gap | opportunity | ia_extraction`) and a `source_name` that references the upstream `section_key`.
- [ ] Tighten the Opportunity tier wording: "Opportunity sections must originate in `_section-research.yaml`'s `opportunity_sections` list. Sections invented from domain reasoning at definition time without a corresponding research entry are not permitted."
- [ ] Specify that the discriminated `{ id, source_tier, source_name }` records are written by the batch agent to a template-local sidecar at `output_path/_section-source-map/<template>.yaml`. The public `wireframes/<template>.md` remains a plain numbered list of `<!-- section: {id} -->` markers.
- [ ] Update the Validation checklist:
  - "Every emitted section has `source_tier` and `source_name`."
  - "No emitted section declares a tier outside `consensus | ia_gap | opportunity | ia_extraction`."
  - "Consensus sections from research are present (or carry a documented omission waiver in `_wireframe-notes.md` matching the locked waiver shape)."

### Workstream 3: Batch Sidecar Persistence (`subroutines/batch/template-build-batch.md`)

- [ ] Wire each batch agent (one per template) to write its template-local sidecar at `output_path/_section-source-map/<template>.yaml` carrying the discriminated `{ id, source_tier, source_name }` records produced by `definition/section-skeleton`.
- [ ] Confirm no batch agent writes to a shared artifact - `_section-research.yaml` and `_wireframe-notes.md` remain finalize-owned single-writer outputs.
- [ ] Update the batch dispatcher's Validation checklist to include "sidecar file exists and is well-formed for this template".

### Workstream 4: Finalize-Time Cross-Reference Gate (new `subroutines/finalize/section-traceability.md`)

- [ ] Create `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md` as a sibling of `wireframe-merge.md` under the existing `finalize/` partition.
  - **Inputs:** per-template public wireframe ID list (`wireframes/<template>.md`), the matching template sidecar (`_section-source-map/<template>.yaml`), `_section-research.yaml`, IA extraction, omission waivers from `_wireframe-notes.md`.
  - **Process:**
    1. For each template, confirm the sidecar file exists. Missing sidecar -> `HALT: SOURCE_MAP_MISSING`.
    2. For each public section ID in `wireframes/<template>.md`, confirm a matching sidecar record exists with the same `id`. Public-only section -> `HALT: UNBACKED_SECTION` (sidecar drift).
    3. For each sidecar record, validate `source_tier` is in the closed set. Otherwise -> `HALT: INVALID_SOURCE_TIER`.
    4. For each sidecar record, look up `source_name` in the matching upstream collection (`consensus_sections[*].section_key`, `ia_gaps[*].section_key`, `opportunity_sections[*].section_key`, or IA extraction's normalized section list per the tier). Missing lookup -> `HALT: UNBACKED_SECTION`.
    5. For each consensus section in `_section-research.yaml` not present in the merged wireframe, check `_wireframe-notes.md` for a waiver record matching the locked shape (`section_id`, `source_tier: consensus`, `source_name`, `reason`, template scope). Missing waiver -> `HALT: UNADDRESSED_CONSENSUS_SECTION`.
  - **HALT codes:** `UNBACKED_SECTION`, `UNADDRESSED_CONSENSUS_SECTION` (clearable by omission waiver), `INVALID_SOURCE_TIER`, `SOURCE_MAP_MISSING`.
- [ ] Wire `finalize/section-traceability` into `finalize/wireframe-merge.md` as the final blocking sub-step before the merged write of `wireframes/<template>.md` and `_wireframe-notes.md`.
- [ ] Add the new subroutine row to the SKILL.md subroutine table.

### Workstream 5: Optional `test-verify` Recipe (defense-in-depth, not required)

- [ ] If the implementation phase elects to land it: create `.claude/skills/test-verify/subroutines/verify/wireframe-section-coverage.md` that wraps the same cross-reference logic as a post-skill verification recipe blueprints may insert.
- [ ] If created: add fixtures under `.claude/skills/test-verify/test/wireframe-section-coverage/` covering pass, unbacked-addition fail, unaddressed-consensus fail, and valid-waiver pass.
- [ ] If not landed in this issue: file as a follow-up, do not block acceptance.

### Workstream 6: Documentation and Reference-Index Discipline

- [ ] Update `.claude/docs/reference-index.md` row for `.claude/skills/arch-create-wireframe/` to reflect the new traceability subroutine.
- [ ] Add a reference-index row for `subroutines/finalize/section-traceability.md` (and one for the optional `test-verify` recipe if landed).
- [ ] Update `kit/process-wireframing.md` (referenced from SKILL.md Step 3) so the documented process includes the sidecar write at definition time and the cross-reference check at finalize time.
- [ ] Update `kit/contracts.md` to document the sidecar contract while explicitly preserving the public wireframe markdown contract.

### Workstream 7: Acceptance Fixtures

- [ ] Recreate the seed failure scenario as a skill-local fixture under `.claude/skills/arch-create-wireframe/test/section-traceability/`:
  - 4 widget-derived sections newly discovered by Pass 2.
  - 8 unbacked definition additions blocked by `UNBACKED_SECTION`.
  - 1 consensus section omission with a valid waiver, clearing `UNADDRESSED_CONSENSUS_SECTION`.
- [ ] Assert downstream phases (`write-content`, `design-create-mockup`, etc.) cannot consume the polluted artifact because `finalize/wireframe-merge` halts before write.
- [ ] No fixture lives under `issues/` - framework verification scripts must not source canonical data from issue folders (`.claude/docs/framework-overview.md`).

### Regression and Verification

- [ ] `bun run framework:verify` passes after changes.
- [ ] Reference-index drift audit passes (`.claude/workflow/scripts/audit-reference-index-drift.ts`).
- [ ] Existing parallel execution shape unchanged (`parallelizable: true`, `parallel_dimension: templates`, `parallel_max: 5`).
- [ ] Degraded-mode fallback semantics unchanged.
- [ ] Hook validator continues to parse `wireframes/<template>.md` as a numbered kebab-case section ID list (public surface unchanged).

## Acceptance Criteria

- [ ] Extraction script discovers sections that use widget containers, JS-initialized content, video embeds, FAQ accordions, and other non-heading structural patterns, recording each in the closed `discovery_signal` enum.
- [ ] Every section in a wireframe output traces to a named `section_key` in `_section-research.yaml` (`consensus`, `ia_gap`, `opportunity`) or the IA extraction (`ia_extraction`) via the template-local sidecar, or carries an explicit omission waiver captured in `_wireframe-notes.md`.
- [ ] Sections added from domain reasoning alone with no research artifact entry are blocked at `finalize/wireframe-merge` with `HALT: UNBACKED_SECTION`.
- [ ] A consensus section from `_section-research.yaml` missing from the merged wireframe with no documented omission waiver halts with `HALT: UNADDRESSED_CONSENSUS_SECTION`.
- [ ] A sidecar carrying an invalid `source_tier` halts with `HALT: INVALID_SOURCE_TIER`.
- [ ] A missing template sidecar halts with `HALT: SOURCE_MAP_MISSING`.
- [ ] The fixture mirroring the seed's failure (8 fabricated + 4 missed sections cascading through 3 phases) cannot recur under the corrected pipeline.
- [ ] Reference index reflects every added or edited framework file.
- [ ] `wireframes/<template>.md` public shape is unchanged and downstream consumers (`write-content`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `dev-build-astro`) continue to work without modification.

## Done Means

- Both planning consultants land substantive independent positions and substantive rebuttal addendums (complete - both consultants also landed Round 2 rebuttals).
- Planning synthesis resolves Forks A-D and writes a final `plan.md` the user approves (this document).
- Issue advances to `I-draft-wireframe-source-traceability` once the user approves.

## Framework Anchors

### Skills

- `.claude/skills/arch-create-wireframe/SKILL.md`
- `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`
- `.claude/skills/arch-create-wireframe/subroutines/definition/section-skeleton.md`
- `.claude/skills/arch-create-wireframe/subroutines/batch/template-build-batch.md`
- `.claude/skills/arch-create-wireframe/subroutines/finalize/wireframe-merge.md`
- `.claude/skills/arch-create-wireframe/subroutines/patterns/section-referencing.md`
- `.claude/skills/arch-create-wireframe/kit/process-wireframing.md`
- `.claude/skills/arch-create-wireframe/kit/contracts.md`
- `.claude/skills/test-verify/` (potential recipient of the optional `test-verify` recipe)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/validation.md`
- `.claude/docs/architecture.md`
- `.claude/docs/llm-context.md`

### Workflow

- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-arch.md`

### Root Artifacts

- `CLAUDE.md`

## Doc/Code Tensions

1. **`subroutines/definition/section-skeleton.md` tier table vs. validation checklist.** The Research Tier Application table reads as a constraint ("Must-have", "Recommended", "Opportunity", "Anti-pattern") but the validation checklist only audits one direction (consensus presence). The inverse - that emitted sections trace back - is unenforced. The tier table implies a closed system; the validation permits open-ended addition. Resolution: tighten the validation to audit both directions and to require `source_tier` + `source_name` on every emitted section.

2. **`subroutines/research/page-section-intelligence.md` "structural metadata" purpose vs. extraction selector scope.** The subroutine's Purpose section claims it produces a "research-enriched section inventory" by extracting "structural metadata," but the Step 2b extraction script discovers structure exclusively through `h1,h2,h3`. Sections implemented without headings are structurally invisible. Resolution: broaden Pass 2 structural gap-fill against an explicit allowlist of landmark, widget, structured-data, accordion, and lazy-media signals, with `discovery_signal` recorded per section.

3. **`SKILL.md` "single structural authority" declaration vs. unbounded definition lane.** SKILL.md says the wireframe is "the single structural authority for content writing, design, and development." The current definition lane allows sections to enter the structural authority without a research-evidence link, contradicting the authority claim. Resolution: enforce traceability at finalize so the structural authority is only emitted when source-bound, with the metadata living in a template-local sidecar so the public markdown contract stays intact for the hook validator and downstream consumers.

## Addendum Log

- Imported from `issues/P-draft-wireframe-source-traceability.md`.
- Planning synthesis: merged both consultant independent positions, Round 1 rebuttals, and Round 2 rebuttals into one execution-ready brief. All four planning forks (gate placement, section record shape, extraction broadening, waiver lane) resolved deterministically with no remaining user-facing decision. Public wireframe markdown contract preserved; traceability metadata isolated to template-local sidecars; new subroutine placed under existing `finalize/` partition; closed `discovery_signal` enum and normalized upstream `section_key` discipline locked in.
