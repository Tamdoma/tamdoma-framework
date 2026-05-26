# Position

The planning synthesis locked in every structural decision: `finalize/` partition for the new gate, template-local sidecar at `output_path/_section-source-map/<template>.yaml`, discriminated `{ id, source_tier, source_name }` records, closed `discovery_signal` enum, normalized `section_key` discipline on every upstream tier, omission-only waiver lane, and the four HALT codes (`UNBACKED_SECTION`, `UNADDRESSED_CONSENSUS_SECTION`, `INVALID_SOURCE_TIER`, `SOURCE_MAP_MISSING`). Implementation should not re-litigate any of those; the remaining work is sequencing, concrete edit anchors per file, and one wording reconciliation the planning brief invites.

The reconciliation: the planning checklist says "Wire `finalize/section-traceability` as a blocking sub-step inside `subroutines/finalize/wireframe-merge.md` before final write." That wording is incompatible with the framework's leaf-executor rule: subroutines must not dispatch to a sibling subroutine (`.claude/workflow/skill-shape-contract.md`). The correct execution shape is that the **SKILL.md whole-skill route** (documented in `kit/process-wireframing.md`) orders `finalize/section-traceability` immediately before `finalize/wireframe-merge`, with both running as leaf executors against the on-disk artifacts the batch agents already wrote. `wireframe-merge` does not invoke `section-traceability` — they are sibling subroutines orchestrated by the SKILL.md, which is the only authority that holds dispatch order under the contract (`.claude/workflow/skill-shape-contract.md`, sections `#skill-md-as-local-entrypoint` and `#omitted-target-local-planning`). This preserves the planning intent (traceability HALTs before any final-write side effect) while honoring the contract.

The second execution truth: the public `wireframes/<template>.md` files are already on disk by the time finalize runs. The live `batch/template-build-batch.md` allowlist explicitly lists "Write per-template wireframe file" as a batch-agent responsibility, and `finalize/wireframe-merge.md` only writes `_wireframe-notes.md`. So `finalize/section-traceability` reads four artifacts already on disk: the public wireframe markdown (batch-written), the template-local sidecar (batch-written under this issue), `_section-research.yaml` (research-written), and the IA extraction. It writes nothing to the public surface — it either passes silently or HALTs. The `_wireframe-notes.md` waiver entries are written by `wireframe-merge` after traceability clears, surfacing the omission waivers that cleared `UNADDRESSED_CONSENSUS_SECTION`.

The third execution truth: the `_section-research.yaml` schema migration must land coherently in one diff. Every consumer — `research/page-section-intelligence` (writer), `definition/section-skeleton` (reader), `batch/template-build-batch` (passes-through), `finalize/wireframe-merge` (reader), the new `finalize/section-traceability` (reader) — must read and write the same shape. A staged migration where the writer emits new shape and an old reader breaks would regress the skill mid-flight. Stage-1 of execution lands the schema changes in all readers and writers together.

# Recommended Direction

## Stage 1: Schema commitments (one coherent diff)

The schema migration is the foundation; every other surface depends on it. Stage 1 lands these edits together in one commit so no reader sees an in-between shape (`.claude/docs/naming-convention.md` governs the kebab-case `section_key` shape; `.claude/workflow/skill-shape-contract.md` governs subroutine front-matter shape).

### Edit anchor: `subroutines/research/page-section-intelligence.md`

- **Replace** the "Extraction Script" subsection (between "Extract section structure per URL" and "Aggregate into frequency matrix", currently lines 73–96 of the live file) with the two-pass routine. Pass 1 retains the existing `h1,h2,h3` discovery and emits `discovery_signal: heading`. Pass 2 runs structural gap-fill against the closed allowlist already enumerated in the planning checklist (`<article>` not nested in Pass 1 ancestor → `article`; `<section>` / `[role=region]` / `[role=main]` not nested in Pass 1 ancestor → `landmark`; `iframe[src*=youtube|vimeo]`, `[class*=flowbox]`, `[class*=ugc]` → `widget`; `[class*=accordion]`, `[data-accordion]` → `accordion`; `[itemtype*=FAQPage]` → `structured_data`; `[data-lazy-load]`, `[loading=lazy][src*=video]` → `lazy_media`). Visibility filter (`display:none`, `visibility:hidden`, zero-area) and nested-ancestor de-duplication baked into the script; per-page cap of 30 sections combined. Sanitization boundary preserved — only the new `discovery_signal` enum joins the returned object shape.
- **Update** the Output YAML schema block (currently lines 174–210) to reflect the migrated `competitor_urls[].sections_found` shape (object list with `name` + `discovery_signal`) and the new `section_key` field on every entry in `consensus_sections`, `ia_gaps`, `opportunity_sections`. The IA extraction's section list also gains a normalized `section_key` field (this is `extraction/ia-deliverable` writing into IA-extraction output; the schema lives there, see below).
- **Update** the Validation checklist (currently lines 213–225) with three new invariants: Pass 2 executed, `discovery_signal` present on every section, `section_key` present on every upstream tier entry.

### Edit anchor: `subroutines/extraction/ia-deliverable.md`

- **Update** its output schema so the per-template-type section list carries a normalized `section_key` field that downstream `source_tier: ia_extraction` lookups can target. This is the only surface that has not been explicitly scoped in the planning brief but is required by the synthesized decision's `ia_extraction` tier — without a `section_key` on IA-extracted sections, the gate cannot resolve `source_tier: ia_extraction` lookups. Trim is small (kebab-case key added per section) but it must land in Stage 1.

### Edit anchor: `subroutines/definition/section-skeleton.md`

- **Tighten** the Research Tier Application table (currently lines 47–54). Add a "Source binding" column requiring every emitted section in the resulting list to carry `source_tier` (from the closed set `consensus | ia_gap | opportunity | ia_extraction`) and `source_name` referencing the upstream `section_key`.
- **Rewrite** the Opportunity tier paragraph: "Opportunity sections must originate in `_section-research.yaml`'s `opportunity_sections` list. Sections invented from domain reasoning at definition time without a corresponding research entry are not permitted."
- **Add** a new "## Source Traceability Contract" section after "## Process" specifying that the subroutine emits, in addition to the ordered section list, a per-section record `{ id, source_tier, source_name }` that the batch dispatcher persists to the template-local sidecar at `output_path/_section-source-map/<template>.yaml`. The subroutine itself does not write to disk — it returns the record list to its batch caller, preserving the leaf-executor shape.
- **Update** the Validation checklist (currently lines 62–67) with three new invariants: every emitted section has `source_tier` and `source_name`; no emitted section declares a `source_tier` outside the closed set; consensus sections from research are present or carry a documented omission waiver in `_wireframe-notes.md`.

## Stage 2: Persistence and new gate

### Edit anchor: `subroutines/batch/template-build-batch.md`

- **Add** one row to the Scope Restriction matrix (currently the `## Scope Restriction` table): "Write template-local sidecar at `output_path/_section-source-map/<template>.yaml`" → Yes (template-local output, parallel-safe per the parallel notes in SKILL.md frontmatter at lines 95–98).
- **Update** Process Step 3's inner loop (currently lines 95–111) so the per-template-type sequence becomes `definition/section-skeleton → patterns/section-referencing → write per-template wireframe file → write sidecar`. The sidecar write is the last side effect of each iteration.
- **Add** one invariant to the Validation Checklist (currently lines 122–128): "Template-local sidecar exists at `output_path/_section-source-map/<template>.yaml` for every processed template type."

### New file: `subroutines/finalize/section-traceability.md`

Standard subroutine shape per `.claude/workflow/skill-shape-contract.md` (`#subroutine-as-execution-procedure`).

```yaml
---
name: finalize/section-traceability
parent_skill: arch-create-wireframe
version: "1.0.0"
description: |
  Cross-reference gate that verifies every public wireframe section
  traces to a named entry in _section-research.yaml or the IA
  extraction, and that every consensus research section is present
  in the merged wireframe or carries a documented omission waiver.
inputs:
  required:
    - key: output_path
      type: path
      description: "Wireframe deliverables directory"
    - key: section_research_path
      type: path
      description: "Path to _section-research.yaml"
    - key: manifest_path
      type: path
      description: "Status tracking manifest — used to resolve template list"
    - key: ia_extraction_path
      type: path
      description: "Path to IA extraction artifact"
outputs:
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---
```

Process (five ordered steps):

1. Resolve the template list from the manifest; for each template, confirm the sidecar file exists at `output_path/_section-source-map/<template>.yaml`. Missing sidecar → `HALT: SOURCE_MAP_MISSING`.
2. For each public section ID parsed from `output_path/wireframes/<template>.md`, confirm a matching record exists in the sidecar with the same `id`. Public-only ID → `HALT: UNBACKED_SECTION` (sidecar drift).
3. For each sidecar record, validate `source_tier` is in the closed set `consensus | ia_gap | opportunity | ia_extraction`. Otherwise → `HALT: INVALID_SOURCE_TIER`.
4. For each sidecar record, look up `source_name` against the tier-appropriate upstream collection (`consensus_sections[*].section_key`, `ia_gaps[*].section_key`, `opportunity_sections[*].section_key` for the three research tiers; the normalized section list in `ia_extraction_path` for `ia_extraction`). Missing lookup → `HALT: UNBACKED_SECTION`.
5. For each consensus section in `_section-research.yaml` not present in the merged wireframe, scan a possibly-existing pre-write `_wireframe-notes.md` waiver pool for a matching record (`section_id`, `source_tier: consensus`, `source_name`, `reason`, template scope). Missing waiver → `HALT: UNADDRESSED_CONSENSUS_SECTION`. The waiver pool is the same record shape `wireframe-merge` will persist into the final `_wireframe-notes.md`; the gate consumes a staging file the batch lane writes when it observes a deliberate omission, or an empty pool when no omissions occurred.

The validation checklist for the new subroutine names each HALT code and asserts the cross-reference logic against on-disk artifacts only — no live re-extraction, no schema parsing beyond YAML, no dispatch to a sibling subroutine (`.claude/workflow/skill-shape-contract.md`, `#subroutine-as-execution-procedure`).

## Stage 3: Integration into the whole-skill route

### Edit anchor: `SKILL.md`

- **Add** a row to the short Subroutines table (lines 124–131) immediately above the `finalize/wireframe-merge` row: `finalize/section-traceability | Cross-reference gate verifying every emitted section traces to research or IA extraction; HALTs on unbacked or unaddressed sections`.
- **Add** the same subroutine to the detailed Subroutines catalog (lines 148–156) preserving alphabetical order by id.
- The "Supported partitions" line at line 135 stays unchanged: `extraction`, `research`, `definition`, `patterns`, `prep`, `batch`, `finalize` — no new partition.

### Edit anchor: `kit/process-wireframing.md`

The kit doc governs the whole-skill default route (per SKILL.md Step 3). Add an explicit step between "Write wireframe files" and "Create `_wireframe-notes.md`": "Run cross-reference traceability gate (`finalize/section-traceability`). On HALT, the run aborts before any further finalize writes." This is the only place where the dispatch order is recorded for the whole-skill route; under the leaf-executor rule (`.claude/workflow/skill-shape-contract.md`, `#subroutine-as-execution-procedure`), the SKILL.md is the only authority that holds this order.

### Edit anchor: `kit/contracts.md`

- **Document** the sidecar contract: location pattern `output_path/_section-source-map/<template>.yaml`; record shape `{ id, source_tier, source_name }`; closed `source_tier` enum; `source_name` references the upstream `section_key`.
- **Document** the preserved public contract: `wireframes/<template>.md` remains a numbered list of `<!-- section: {id} -->` markers with no embedded metadata. The hook validator's `## Sections` parser (`.claude/docs/validation.md`) continues to read each numbered item as a kebab-case section ID.
- **Document** the waiver contract: `_wireframe-notes.md` may carry omission-only waivers of shape `{ section_id, source_tier: consensus, source_name, reason, template }`. Waivers cannot add unbacked sections.

### Edit anchor: `subroutines/finalize/wireframe-merge.md`

- **Add** one sentence to Purpose: "Runs after `finalize/section-traceability` in the SKILL.md whole-skill route; this subroutine assumes the cross-reference gate has already passed."
- No procedural change inside `wireframe-merge`. It does not dispatch traceability and does not re-check what traceability already cleared. Its Process steps 1–4 stay as-is.

## Stage 4: Acceptance fixtures

### New tree: `.claude/skills/arch-create-wireframe/test/section-traceability/`

Skill-local fixtures land under the skill, not under `issues/` (per the planning brief's explicit non-goal citing `.claude/docs/framework-overview.md`). One fixture per HALT code plus one passing fixture:

- `fixture-unbacked-section/` — sidecar carries a record with `source_name` that does not resolve in any upstream collection; expected HALT: `UNBACKED_SECTION`.
- `fixture-unaddressed-consensus/` — `_section-research.yaml` carries a consensus section that does not appear in either the sidecar or the `_wireframe-notes.md` waiver pool; expected HALT: `UNADDRESSED_CONSENSUS_SECTION`.
- `fixture-unaddressed-consensus-waived/` — same as above plus a valid omission waiver in the staging waiver pool; expected: PASS (waiver clears the HALT).
- `fixture-invalid-source-tier/` — sidecar carries `source_tier: domain` (not in closed set); expected HALT: `INVALID_SOURCE_TIER`.
- `fixture-source-map-missing/` — manifest names two templates; only one sidecar exists; expected HALT: `SOURCE_MAP_MISSING`.
- `fixture-pass/` — fully aligned: 13 emitted sections, all traced, no consensus omissions; expected: PASS.
- `fixture-seed-failure-recreated/` — recreates the seed failure scenario (4 widget-derived sections newly discovered by Pass 2, 8 unbacked definition additions, 1 consensus omission with valid waiver); expected: combined `UNBACKED_SECTION` HALT before the run completes; with the 8 unbacked additions removed and the waiver in place, the run passes.

Fixture runner: a skill-local script at `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` that drives each fixture through the new subroutine and asserts the expected HALT (or PASS). Wire into `framework:verify` via the existing `bun run skills:scan` lane or a new `bun run test:section-traceability` script — match whichever pattern other skills use (the `dev-build-astro` and `test-content-quality` skills both ship `scripts/verify-*-fixtures.{js,ts}` runners under their own folders, so the pattern is established).

## Stage 5: Documentation and optional follow-up

### Edit anchor: `.claude/docs/reference-index.md`

- **Update** the row for `.claude/skills/arch-create-wireframe/` Related Docs to add `subroutines/finalize/section-traceability.md` and the new sidecar contract reference.
- **Add** new rows: `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md` (Skills section), and if the optional recipe lands, `.claude/skills/test-verify/subroutines/verify/wireframe-section-coverage.md`.

### Optional: `.claude/skills/test-verify/subroutines/verify/wireframe-section-coverage.md`

If the implementer chooses to land the defense-in-depth recipe in the same diff, it follows the existing test-verify recipe pattern (e.g., `subroutines/verify/image-coverage.md` dispatches a shared library) and wraps the same cross-reference logic as a post-skill verifier blueprints may insert. Fixtures sit under `.claude/skills/test-verify/test/wireframe-section-coverage/`. Not required by acceptance — defer if execution scope is tight.

# Risks

1. **Leaf-executor wording drift in the planning checklist.** The planning brief's Workstream-4 wording ("Wire `finalize/section-traceability` as a blocking sub-step inside `subroutines/finalize/wireframe-merge.md`") risks an implementer literally adding a dispatch from `wireframe-merge` to `section-traceability`, which would violate `.claude/workflow/skill-shape-contract.md`'s `#subroutine-as-execution-procedure` rule. Mitigation: the implementer reads this position alongside the planning brief and treats the SKILL.md whole-skill route (documented in `kit/process-wireframing.md`) as the only authority for dispatch order. `wireframe-merge` Purpose gets a one-sentence note about ordering but does not dispatch.

2. **Schema migration coherence.** Five files read or write `_section-research.yaml` (research as writer; definition, batch, finalize, the new gate as readers). A staged migration where the writer emits the new shape and any reader still parses the old shape would silently produce wrong results. Mitigation: land all schema-touching edits in Stage 1 as one coherent diff; do not split across commits.

3. **`extraction/ia-deliverable` was not enumerated in the planning surface set.** The planning Implementation Scope (lines 23–37 of `implementation/plan.md`) lists the four subroutines being edited but does not name `extraction/ia-deliverable.md`. The synthesized `ia_extraction` tier in the closed `source_tier` set requires that subroutine's output to carry a normalized `section_key`. Without that edit, the gate cannot resolve `source_tier: ia_extraction` lookups and would fail every fixture that uses that tier. Mitigation: append `extraction/ia-deliverable.md` to the Implementation Scope as an addendum, or accept that `source_tier: ia_extraction` lookups gracefully match against IA section names that already are kebab-case (live IA artifacts use kebab-case section IDs, see SKILL.md line 116 referencing `_shared/constants/section-markers.json`). Pre-execution audit needed.

4. **Sidecar parallel-write timing vs. traceability read timing.** Batch agents write sidecars in parallel; the new gate reads them after `finalize/wireframe-merge` completion. The manifest's `complete` status on every template is the synchronization barrier — no template's sidecar is read until its manifest entry is `complete`. Mitigation: traceability Step 1 reads the manifest first and only enumerates templates with `complete` status, identical to `wireframe-merge` Step 1.

5. **Hook validator regression risk.** The hook validator parses `## Sections` in `wireframes/<template>.md` as numbered kebab-case section IDs (`.claude/docs/validation.md`). Any accidental change to the public markdown shape — e.g., an implementer adding YAML frontmatter to embed `source_tier` — breaks this contract immediately. Mitigation: `kit/contracts.md` explicitly forbids embedding traceability metadata in the public markdown; Stage 4 fixture `fixture-pass/` includes a hook-validator parse assertion as a guard against regression.

6. **`_wireframe-notes.md` waiver staging surface.** The traceability gate runs before `wireframe-merge` writes `_wireframe-notes.md`, so the gate cannot read the final `_wireframe-notes.md` to clear `UNADDRESSED_CONSENSUS_SECTION`. The gate needs a staging waiver pool — typically a batch-written file like `output_path/_wireframe-notes-staging.yaml` carrying the omission waivers that `wireframe-merge` then promotes into the final markdown. Mitigation: the batch dispatcher writes staging waivers when it observes a deliberate omission during definition; `wireframe-merge` Step 3 absorbs them into `_wireframe-notes.md` after traceability passes. The staging file is template-local-write (one per template, parallel-safe) or appended-only by batch agents to a single file (single-writer per agent, but agents process disjoint templates so no collision). Pre-execution decision: which staging-file shape lands.

7. **`framework:verify` and skill-shape scanner coverage.** Adding a new subroutine triggers `.claude/hooks/scripts/scan-skill-shape.ts` checks: catalog presence, ID surjection, line-budget. The new `finalize/section-traceability.md` must be registered in both SKILL.md tables and respect the line-budget signal. Mitigation: Stage 3 catalog edits land before Stage 5 doc updates so `bun run skills:scan` passes once Stage 3 commits.

# Simpler Alternative

The leanest path that still satisfies acceptance:

- Skip Workstream 5 (optional `test-verify` recipe) entirely; the skill-internal HALT alone blocks the seed failure mode.
- Skip the `extraction/ia-deliverable.md` schema-key migration if a pre-execution audit confirms IA sections already use kebab-case keys that resolve cleanly. The closed `source_tier: ia_extraction` lookup then uses the IA section ID directly as the `section_key`.
- Land the staging waiver pool as a single appended `_wireframe-notes-staging.yaml` file that `wireframe-merge` reads and consumes (write-once-by-finalize, batch agents append via the same exclusive-write discipline batches already use for the manifest).

This keeps the diff to: 4 subroutine edits + 1 new subroutine + 2 kit docs + SKILL.md + reference-index + 7 fixture folders + 1 verifier script. No new partition. No new skill. No new shared library. No new test-verify recipe.

A more aggressive simplification — folding the cross-reference logic directly into `finalize/wireframe-merge.md` as a new Step 1.5 — would avoid the new subroutine file entirely. Reject: it contradicts the planning brief's explicit deliverable ("New: `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md`") and concentrates four HALT codes into a subroutine whose current responsibilities are merge-time consistency and notes-file writing. The planning decision is the right separation.

# Checklist

## Stage 1: Schema commitments

- [ ] Rewrite `subroutines/research/page-section-intelligence.md` Extraction Script (lines 73–96) with the two-pass routine and closed `discovery_signal` enum.
- [ ] Update the Output YAML schema (lines 174–210): `sections_found` as object list; `section_key` on `consensus_sections`, `ia_gaps`, `opportunity_sections`.
- [ ] Update the Validation checklist (lines 213–225) with the three new invariants.
- [ ] Audit `subroutines/extraction/ia-deliverable.md`: confirm whether IA-extracted section IDs already work as `section_key` lookups; if not, add a normalized `section_key` field to that subroutine's output schema.
- [ ] Tighten `subroutines/definition/section-skeleton.md` Research Tier Application table; rewrite Opportunity tier paragraph; add Source Traceability Contract section; update Validation checklist.

## Stage 2: Persistence and new gate

- [ ] Update `subroutines/batch/template-build-batch.md` Scope Restriction matrix to allow the sidecar write; extend Process Step 3 inner loop with the sidecar write; add the sidecar-existence invariant to the Validation Checklist.
- [ ] Decide and implement the staging waiver pool shape (per-template file vs. single appended file) before fixtures are authored.
- [ ] Create `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md` with the front-matter and five-step Process documented above.

## Stage 3: Integration into the whole-skill route

- [ ] Add the new subroutine row to both `SKILL.md` Subroutines tables (short and detailed).
- [ ] Update `kit/process-wireframing.md` to order `finalize/section-traceability` immediately before `finalize/wireframe-merge` in the whole-skill default route.
- [ ] Add the sidecar, public-shape, and waiver contracts to `kit/contracts.md`.
- [ ] Add the one-sentence Purpose note to `subroutines/finalize/wireframe-merge.md` (no procedural change).

## Stage 4: Acceptance fixtures

- [ ] Create `.claude/skills/arch-create-wireframe/test/section-traceability/` with seven fixtures (one per HALT code + pass + waived consensus + recreated seed failure).
- [ ] Create `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` matching the pattern of peer skills' fixture runners.
- [ ] Wire the verifier into `framework:verify` via the existing scan/test lane.

## Stage 5: Documentation and reference-index

- [ ] Update `.claude/docs/reference-index.md` row for `.claude/skills/arch-create-wireframe/`.
- [ ] Add a new reference-index row for `subroutines/finalize/section-traceability.md`.
- [ ] If the optional `test-verify` recipe lands, add its reference-index row plus fixture row.

## Regression and verification

- [ ] `bun run framework:verify` passes after every stage.
- [ ] `bun run skills:scan` passes (skill-shape scanner accepts the new subroutine catalog entry).
- [ ] Reference-index drift audit (`.claude/workflow/scripts/audit-reference-index-drift.ts`) passes.
- [ ] Hook validator continues to parse `wireframes/<template>.md` `## Sections` as a numbered kebab-case ID list (no public-shape regression).
- [ ] Parallel execution shape unchanged: `parallelizable: true`, `parallel_dimension: templates`, `parallel_max: 5` (SKILL.md lines 92–98).
- [ ] Degraded-mode fallback semantics unchanged in `research/page-section-intelligence.md` (lines 162–170).
- [ ] No new subroutine partition introduced (the new subroutine sits under existing `finalize/`).

## Rebuttal Addendum

Codex's independent position and mine converge on every structural decision: skill-internal HALT, sibling subroutine under existing `finalize/`, frozen public `wireframes/<template>.md` shape, closed `discovery_signal` enum, closed `source_tier` enum, normalized `section_key` discipline, identical five-step HALT order. The optional `test-verify` recipe is deferred in both Simpler Alternatives. Codex's source-map drift risk and "executable fixture coverage with a runner script" land squarely with my Stage 4 fixture matrix and `scripts/verify-section-traceability-fixtures.ts` recommendation. We agree on the destination.

We disagree on one execution shape and on two scope items Codex's position elides.

**Disagreement 1 — Codex's "`wireframe-merge` calls `section-traceability`" wording reintroduces the leaf-executor rule violation.** Codex's Position writes: "`wireframe-merge` should assemble the waiver block as candidate notes content, pass that candidate waiver data into `section-traceability`, and write `_wireframe-notes.md` only after the gate passes." Recommended Direction Step 3: "update `finalize/wireframe-merge.md` to call it after batch completion and before final notes/return." Checklist: "Update `finalize/wireframe-merge.md` to assemble candidate waiver data, run the traceability gate, then write final notes and complete." This is `wireframe-merge` dispatching a sibling subroutine and passing arguments into it — exactly the shape `.claude/workflow/skill-shape-contract.md` `#subroutine-as-execution-procedure` forbids. The contract pins dispatch order to the SKILL.md whole-skill route only; siblings cannot orchestrate siblings. Codex's instinct to keep the gate pre-completion is correct, but the mechanism must place the ordering in `kit/process-wireframing.md` (which the SKILL.md whole-skill route follows), not inside `wireframe-merge`'s Process. `wireframe-merge` runs second, after the gate clears, and writes `_wireframe-notes.md` from a staging surface batch agents already populated — without a dispatch from `wireframe-merge` to `section-traceability`.

**Disagreement 2 — waiver origination cannot live inside `wireframe-merge`.** Codex's mechanism has `wireframe-merge` "assembling" candidate waivers and passing them into the gate. The data has to come from somewhere upstream: a deliberate omission is a definition-time decision (the definition lane evaluated a consensus section and chose not to include it for this template). `wireframe-merge` runs after batch completes; it has no signal that an omission was deliberate versus accidental unless that signal was already persisted upstream. The cleaner shape: the batch agent writes a per-template staging waiver record (e.g., `output_path/_wireframe-notes-staging.yaml` or a per-template file) when the definition lane records a deliberate consensus omission. `section-traceability` reads that staging surface as one of its leaf-executor inputs and clears `UNADDRESSED_CONSENSUS_SECTION` against it. `wireframe-merge` then promotes the staging waivers into the final `_wireframe-notes.md` after the gate passes. This puts the origination at the decision point (definition / batch lane) instead of synthesizing it at finalize time from incomplete signals.

**Scope item 1 — Codex's checklist references "normalized `section_key` production for research tiers and IA extraction" but does not name `extraction/ia-deliverable.md`.** The `ia_extraction` tier in the closed `source_tier` set cannot resolve `source_name` lookups unless `extraction/ia-deliverable.md`'s output schema carries a normalized `section_key`. The planning brief's Implementation Scope (`implementation/plan.md` lines 23–37) does not enumerate this file. Without explicit acknowledgement, an implementer following Codex's order ("Update the contracts first") may update the four named contracts and miss the IA-extraction schema migration. Either name the file in the implementation surface set, or audit `extraction/ia-deliverable.md`'s live output to confirm IA section IDs are already kebab-case keys that the `ia_extraction` lookup can match against without a schema change. I flagged this in my Risk #3; Codex's checklist leaves it implicit.

**Scope item 2 — Codex's batch validation hardening is right but understated.** Codex's Risk #2: "the batch checklist should verify both files for the same template before marking the manifest entry complete." Agreed and stronger than my Stage 2 invariant. I would tighten the batch Validation Checklist further: for each processed template, every section ID in `wireframes/<template>.md`'s `## Sections` list must appear as an `id` in `_section-source-map/<template>.yaml`, and the sidecar must contain no records whose `id` does not appear in the public markdown. Both directions, before the manifest entry flips to `complete`. This catches batch-side drift at the source instead of relying solely on the finalize HALT.

**Order convergence.** Codex's 5-step implementation order ("contracts first, then batch, then new gate + wireframe-merge edit, then SKILL.md + reference-index, then fixtures") and my 5-stage order align on every step except where the gate is wired. With Disagreement 1 reconciled, the merged order is: Stage 1 contracts (Codex's step 1 plus the `extraction/ia-deliverable` audit), Stage 2 batch sidecar + staging waiver + new `finalize/section-traceability` (Codex's steps 2–3 minus the `wireframe-merge` dispatch), Stage 3 SKILL.md + `kit/process-wireframing.md` route ordering + one-sentence `wireframe-merge` Purpose note (Codex's step 4 plus the route doc), Stage 4 fixtures and runner (Codex's step 5), Stage 5 reference-index drift repair.

**Inert-fixture risk.** Codex's Risk #1 is correctly named. My Stage 4 ships `scripts/verify-section-traceability-fixtures.ts` modeled on the live patterns in `.claude/skills/dev-build-astro/scripts/verify-*-fixtures.{js,ts}` and `.claude/skills/test-content-quality/scripts/verify-*-fixtures.{js,ts}` and wires it into `bun run framework:verify`. We converge on this.

**Net.** Adopt Codex's batch validation tightening (Risk #2) and Codex's pre-completion staging intent. Reject Codex's `wireframe-merge`-dispatches-`section-traceability` mechanism in favor of SKILL.md whole-skill route ordering plus a batch-written staging waiver pool. Add `extraction/ia-deliverable.md` to the Implementation Scope or pre-audit it before Stage 1. Land the merged execution plan as a single coherent diff with the schema-touching edits in Stage 1.

## Addendum Log

- Initial independent Claude implementation position written from `implementation/plan.md` and the inherited synthesized `planning/plan.md`, grounded in the live `arch-create-wireframe` skill surfaces (`SKILL.md`, `subroutines/research/page-section-intelligence.md`, `subroutines/definition/section-skeleton.md`, `subroutines/batch/template-build-batch.md`, `subroutines/finalize/wireframe-merge.md`) and the framework's `.claude/workflow/skill-shape-contract.md`. Did not read `codex.md` (peer file). Flagged one wording reconciliation (the planning brief's "blocking sub-step inside wireframe-merge" wording is incompatible with the leaf-executor rule; the dispatch order is the SKILL.md whole-skill route's responsibility) and one scope gap (`extraction/ia-deliverable.md` may need a `section_key` migration to support the `ia_extraction` tier).
- Claude rebuttal addendum written against Codex's independent implementation position only (did not read Codex's rebuttal addendum — still placeholder). Flagged one structural disagreement (Codex's `wireframe-merge`-dispatches-`section-traceability` mechanism reintroduces the leaf-executor rule violation; reconciled by SKILL.md whole-skill route ordering plus a batch-written staging waiver pool), one waiver-origination disagreement (waiver records must originate at the definition/batch lane, not be synthesized at finalize time), and two scope items Codex elided (`extraction/ia-deliverable.md` schema migration; batch-level bidirectional sidecar-public validation before manifest completion). Convergence on closed enums, frozen public shape, HALT order, executable fixture runner, and dropping the optional `test-verify` recipe.
