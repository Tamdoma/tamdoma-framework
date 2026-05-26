# Implementation Brief

## Inherited Intent Snapshot

**Requested change:** Inherits from `planning/plan.md`. Tighten the `arch-create-wireframe` skill's research extraction, definition traceability, and finalize-time verification surfaces so wireframe section lists are source-bound and structurally complete.

**Execution outcome sought:** Edits to the live subroutine files (`research/page-section-intelligence.md`, `definition/section-skeleton.md`, `batch/template-build-batch.md`, `finalize/wireframe-merge.md`), a new `finalize/section-traceability.md` subroutine under the existing `finalize/` partition, template-local sidecar persistence at `output_path/_section-source-map/<template>.yaml`, optional `test-verify` recipe, fixture coverage, and `.claude/docs/reference-index.md` drift repair, all delivered against the synthesized planning decision.

**Why this implementation matters now:** The wireframe is declared the single structural authority for content writing, design, and development. Every downstream phase (`write-content`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `dev-build-astro`) inherits its defects. The implementation should be merge-ready before any consumer wireframe build is attempted again.

**Constraints and exclusions:**

- No new subroutine partitions outside the existing set (`extraction`, `research`, `definition`, `patterns`, `prep`, `batch`, `finalize`). The new traceability subroutine lives under the existing `finalize/` partition; no `validation/` partition is introduced.
- The public `wireframes/<template>.md` shape stays unchanged (plain numbered list of `<!-- section: {id} -->` markers); traceability metadata is sidecar-only.
- No changes to parallel-execution shape.
- No changes to `browser-core` or degraded-mode semantics.
- No retroactive remediation of prior wireframes.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Prefer one validation subroutine plus targeted edits to existing subroutines over a parallel verification framework.

**Execution trigger:** Planning synthesis is approved, the issue advances to `I-ready-wireframe-source-traceability`, and an implementer launches `tamdoma-implement-issue` against this brief.

## Implementation Scope

Finalized by implementation synthesis. Surface set:

- Edit: `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md` (two-pass extraction, closed `discovery_signal` enum, `_section-research.yaml` schema with normalized `section_key` on every tier).
- Edit: `.claude/skills/arch-create-wireframe/subroutines/extraction/ia-deliverable.md` (normalized `section_key` on the per-template-type section list so `source_tier: ia_extraction` lookups resolve).
- Edit: `.claude/skills/arch-create-wireframe/subroutines/definition/section-skeleton.md` (require `{ source_tier, source_name }` per emitted section; close the Opportunity tier to research-only; add Source Traceability Contract section).
- Edit: `.claude/skills/arch-create-wireframe/subroutines/batch/template-build-batch.md` (write template-local sidecar at `output_path/_section-source-map/<template>.yaml` with embedded `omission_waivers` collection; bidirectional sidecar/public-markdown validation before manifest completion).
- Edit: `.claude/skills/arch-create-wireframe/subroutines/finalize/wireframe-merge.md` (one Purpose-note sentence about ordering; one new Process step that reads validated `omission_waivers` from each template's sidecar and renders them into `_wireframe-notes.md`; no sibling-subroutine dispatch).
- Edit: `.claude/skills/arch-create-wireframe/SKILL.md` (subroutine table row for the new `finalize/section-traceability` subroutine in both the short and detailed catalogs; supported partitions unchanged).
- Edit: `.claude/skills/arch-create-wireframe/kit/process-wireframing.md` (whole-skill route orders `finalize/section-traceability` immediately before `finalize/wireframe-merge`).
- Edit: `.claude/skills/arch-create-wireframe/kit/contracts.md` (document sidecar contract including the embedded `omission_waivers` location; preserve public wireframe markdown contract; document waiver record shape).
- New: `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md` (cross-reference gate with HALT codes `UNBACKED_SECTION`, `UNADDRESSED_CONSENSUS_SECTION`, `INVALID_SOURCE_TIER`, `SOURCE_MAP_MISSING`).
- Edit: `.claude/docs/reference-index.md` (row for `arch-create-wireframe/` plus a new row for `finalize/section-traceability.md`).
- New: skill-local fixtures under `.claude/skills/arch-create-wireframe/test/section-traceability/` covering each HALT code firing and clearing.
- New: `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` runner, exposed as `bun run test:section-traceability` and wired into `bun run framework:verify`.
- Deferred: optional `.claude/skills/test-verify/subroutines/verify/wireframe-section-coverage.md` recipe (not required by acceptance; the skill-internal HALT alone blocks the seed failure mode).

## Non-Goals

- Same as planning brief.

## Deliverables

- Same as planning brief.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

1. **Leaf-executor wording drift.** The planning brief's Workstream-4 wording ("Wire `finalize/section-traceability` as a blocking sub-step inside `subroutines/finalize/wireframe-merge.md`") can mislead an implementer into adding a sibling-to-sibling dispatch, which violates `.claude/workflow/skill-shape-contract.md` `#subroutine-as-execution-procedure`. Mitigation: the ordered execution structure below makes the SKILL.md whole-skill route (via `kit/process-wireframing.md`) the only authority for dispatch order; `wireframe-merge` gets a Purpose-note sentence and a waiver-rendering Process step but no dispatch.
2. **Schema migration coherence.** Five files read or write `_section-research.yaml` (research as writer; definition, batch, the new gate as readers; IA extraction now also gains `section_key`). A staged migration where the writer emits the new shape and any reader still parses the old shape would silently produce wrong results. Mitigation: every schema-touching edit lands in Stage 1 as one coherent diff.
3. **Sidecar parallel-write timing vs. traceability read timing.** Batch agents write sidecars in parallel; the new gate reads them after all batch agents finish. The manifest's `complete` status on every template is the synchronization barrier. Mitigation: traceability Step 1 reads the manifest first and only enumerates templates with `complete` status, identical to `wireframe-merge` Step 1.
4. **Hook validator regression.** The hook validator parses `## Sections` in `wireframes/<template>.md` as numbered kebab-case section IDs (`.claude/docs/validation.md`). Any accidental change to the public markdown shape — e.g., embedding YAML or `source_tier` annotations — breaks this contract. Mitigation: `kit/contracts.md` explicitly forbids embedding traceability metadata in the public markdown; Stage 4 fixture `fixture-pass/` includes a hook-validator parse assertion.
5. **Inert-fixture risk.** A folder of fixture YAML files does not prove the HALT matrix without a runner. Mitigation: Stage 4 ships `scripts/verify-section-traceability-fixtures.ts` modeled on the live patterns in `.claude/skills/dev-build-astro/scripts/verify-*-fixtures.{js,ts}` and `.claude/skills/test-content-quality/scripts/verify-*-fixtures.{js,ts}`. Wired into `framework:verify` via a dedicated `bun run test:section-traceability` script — not via `bun run skills:scan`, which is shape-only and does not execute fixtures.
6. **Source-map drift.** A batch agent could write a public wireframe and sidecar through separate instructions without verifying they match. Mitigation: the batch Validation Checklist requires bidirectional ID validation — every public section ID in `wireframes/<template>.md` `## Sections` appears as an `id` in the sidecar, and the sidecar contains no `id` absent from the public markdown — before the manifest entry flips to `complete`. The finalize HALT remains as a backstop.
7. **Pass 2 extraction noise on heavy modern pages.** Even with closed allowlists, structural gap-fill on heavy SPAs can surface low-value containers. Mitigation: closed allowlist (no generic `[class*=section]` matchers), visibility filter (`display:none`, `visibility:hidden`, zero-area), nested-ancestor de-duplication, per-page cap of 30. The 15s extraction budget is preserved; the existing degraded-mode fallback applies when a page exceeds it.
8. **Skill-shape scanner coverage.** Adding a new subroutine triggers `.claude/hooks/scripts/scan-skill-shape.ts` checks (catalog presence, ID surjection, line-budget). Mitigation: Stage 3 SKILL.md catalog edits land before Stage 5 doc updates so `bun run skills:scan` passes once Stage 3 commits.

## Ordered Execution Structure

Five stages, each landing as one commit unless otherwise noted. Stage 1 is the foundation; downstream stages must not begin before Stage 1's schema migration is fully committed.

### Stage 1: Schema commitments (one coherent diff)

All schema-touching edits land in one commit so no consumer reads an in-between shape.

- [x] Rewrite `subroutines/research/page-section-intelligence.md` Extraction Script (currently lines 73–96) with the two-pass routine:
  - Pass 1: existing `h1,h2,h3` discovery; each section emits `discovery_signal: heading`.
  - Pass 2: structural gap-fill against the closed allowlist — `<article>` not nested in a Pass 1 ancestor → `article`; `<section>` / `[role=region]` / `[role=main]` not nested in a Pass 1 ancestor → `landmark`; `iframe[src*=youtube|vimeo]`, `[class*=flowbox]`, `[class*=ugc]` → `widget`; `[class*=accordion]`, `[data-accordion]` → `accordion`; `[itemtype*=FAQPage]` → `structured_data`; `[data-lazy-load]`, `[loading=lazy][src*=video]` → `lazy_media`.
  - Visibility filter (`display:none`, `visibility:hidden`, zero-area), nested-ancestor de-duplication, per-page cap of 30 sections combined.
  - Sanitization boundary preserved — only the closed `discovery_signal` enum joins the returned object shape.
- [x] Update the Output YAML schema in the same file (currently lines 174–210): `competitor_urls[].sections_found` becomes an object list with `name` + `discovery_signal`; `consensus_sections[*]`, `ia_gaps[*]`, `opportunity_sections[*]` each gain a normalized kebab-case `section_key` field.
- [x] Update the Validation checklist (currently lines 213–225) with three new invariants: Pass 2 executed; `discovery_signal` present on every section; `section_key` present on every upstream tier entry.
- [x] Edit `subroutines/extraction/ia-deliverable.md` so the per-template-type section list carries a normalized `section_key` field — without this, `source_tier: ia_extraction` lookups cannot resolve. Trim is small (kebab-case key per section).
- [x] Edit `subroutines/definition/section-skeleton.md`:
  - Tighten the Research Tier Application table (currently lines 47–54) with a Source binding column requiring `source_tier` (from the closed set `consensus | ia_gap | opportunity | ia_extraction`) and `source_name` referencing the upstream `section_key`.
  - Rewrite the Opportunity tier paragraph: "Opportunity sections must originate in `_section-research.yaml`'s `opportunity_sections` list. Sections invented from domain reasoning at definition time without a corresponding research entry are not permitted."
  - Add a new "## Source Traceability Contract" section after "## Process" specifying that the subroutine returns, in addition to the ordered section list, a per-section record `{ id, source_tier, source_name }` for the batch caller to persist; the subroutine itself does not write to disk.
  - Update the Validation checklist (currently lines 62–67): every emitted section has `source_tier` and `source_name`; no emitted section declares a `source_tier` outside the closed set; consensus sections from research are present or carry a documented omission waiver.

### Stage 2: Persistence and new gate

- [x] Edit `subroutines/batch/template-build-batch.md`:
  - Add one row to the Scope Restriction matrix: "Write template-local sidecar at `output_path/_section-source-map/<template>.yaml`" → Yes (template-local output, parallel-safe).
  - Update Process Step 3 inner loop (currently lines 95–111) so the per-template sequence becomes `definition/section-skeleton → patterns/section-referencing → write per-template wireframe file → write sidecar`. The sidecar carries the discriminated `{ id, source_tier, source_name }` records plus an embedded `omission_waivers` collection populated when the definition lane records a deliberate consensus omission.
  - Extend the Validation Checklist (currently lines 122–128) with the bidirectional invariant: every public section ID in `wireframes/<template>.md`'s `## Sections` list maps to an `id` in `_section-source-map/<template>.yaml`, and the sidecar contains no records whose `id` does not appear in the public markdown — both directions verified before the manifest entry flips to `complete`.
- [x] Create `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md` with the standard subroutine front-matter per `.claude/workflow/skill-shape-contract.md` `#subroutine-as-execution-procedure`. Process (five ordered steps):
  1. Resolve the template list from the manifest; for each template, confirm the sidecar file exists. Missing sidecar → `HALT: SOURCE_MAP_MISSING`.
  2. For each public section ID parsed from `output_path/wireframes/<template>.md`, confirm a matching record exists in the sidecar with the same `id`. Public-only ID → `HALT: UNBACKED_SECTION` (sidecar drift).
  3. For each sidecar record, validate `source_tier` is in the closed set. Otherwise → `HALT: INVALID_SOURCE_TIER`.
  4. For each sidecar record, look up `source_name` against the tier-appropriate upstream collection. Missing lookup → `HALT: UNBACKED_SECTION`.
  5. For each consensus section in `_section-research.yaml` not represented by a public section's sidecar record with `source_tier: consensus` and matching `source_name`, scan the embedded `omission_waivers` collection inside the same template's sidecar for a matching record (`section_id`, `source_tier: consensus`, `source_name`, `reason`, template scope). Missing waiver → `HALT: UNADDRESSED_CONSENSUS_SECTION`.
  - The validation checklist names each HALT code and asserts the cross-reference logic against on-disk artifacts only — no live re-extraction, no sibling-subroutine dispatch.

### Stage 3: Integration into the whole-skill route

- [x] Edit `SKILL.md`:
  - Add a row to the short Subroutines table immediately above the `finalize/wireframe-merge` row: `finalize/section-traceability | Cross-reference gate verifying every emitted section traces to research or IA extraction; HALTs on unbacked or unaddressed sections`.
  - Add the same subroutine to the detailed Subroutines catalog preserving alphabetical order by id.
  - Supported partitions line unchanged: `extraction`, `research`, `definition`, `patterns`, `prep`, `batch`, `finalize`.
- [x] Edit `kit/process-wireframing.md`: add an explicit step between "Write wireframe files" and "Create `_wireframe-notes.md`": "Run cross-reference traceability gate (`finalize/section-traceability`). On HALT, the run aborts before any further finalize writes." This is the only place where dispatch order is recorded for the whole-skill route.
- [x] Edit `kit/contracts.md`:
  - Document the sidecar contract: location pattern `output_path/_section-source-map/<template>.yaml`; record shape `{ id, source_tier, source_name }`; closed `source_tier` enum; `source_name` references the upstream `section_key`; embedded `omission_waivers` collection of shape `{ section_id, source_tier: consensus, source_name, reason, template }`.
  - Document the preserved public contract: `wireframes/<template>.md` remains a numbered list of `<!-- section: {id} -->` markers with no embedded metadata.
  - Document the waiver contract: waivers are omission-only; waivers cannot add unbacked sections; the validated waivers are promoted from each template's sidecar into `_wireframe-notes.md` by `wireframe-merge` after the gate clears.
- [x] Edit `subroutines/finalize/wireframe-merge.md`:
  - Add one sentence to Purpose: "Runs after `finalize/section-traceability` in the SKILL.md whole-skill route; this subroutine assumes the cross-reference gate has already passed."
  - Add one Process step that reads the validated `omission_waivers` collection from each template's `_section-source-map/<template>.yaml` and renders the waiver records into the merged `_wireframe-notes.md` so the durable notes artifact records the evidence that cleared `UNADDRESSED_CONSENSUS_SECTION`.
  - `wireframe-merge` does not dispatch `section-traceability`; sibling dispatch is the route's responsibility.

### Stage 4: Acceptance fixtures

- [x] Create `.claude/skills/arch-create-wireframe/test/section-traceability/` with seven fixtures:
  - `fixture-unbacked-section/` — sidecar carries a record with `source_name` that does not resolve in any upstream collection; expected `HALT: UNBACKED_SECTION`.
  - `fixture-unaddressed-consensus/` — consensus section absent from sidecar and absent from `omission_waivers`; expected `HALT: UNADDRESSED_CONSENSUS_SECTION`.
  - `fixture-unaddressed-consensus-waived/` — same as above plus a valid omission waiver in the sidecar's `omission_waivers`; expected PASS.
  - `fixture-invalid-source-tier/` — sidecar carries `source_tier: domain`; expected `HALT: INVALID_SOURCE_TIER`.
  - `fixture-source-map-missing/` — manifest names two templates; only one sidecar exists; expected `HALT: SOURCE_MAP_MISSING`.
  - `fixture-pass/` — fully aligned; expected PASS; includes a hook-validator parse assertion on `wireframes/<template>.md`.
  - `fixture-seed-failure-recreated/` — recreates the seed failure (4 widget-derived sections newly discovered by Pass 2, 8 unbacked definition additions, 1 consensus omission with valid waiver); expected combined `HALT: UNBACKED_SECTION`; with the 8 unbacked additions removed and the waiver in place, the run passes.
- [x] Create `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` matching the live `verify-*-fixtures.{js,ts}` pattern shipped by peer skills.
- [x] Add `bun run test:section-traceability` to `package.json` and include it in the `framework:verify` lane. Do not wire through `bun run skills:scan` — that lane verifies catalog shape, not fixture behavior.

### Stage 5: Documentation and reference-index

- [x] Update `.claude/docs/reference-index.md`:
  - Update the row for `.claude/skills/arch-create-wireframe/` Related Docs to add `subroutines/finalize/section-traceability.md` and the new sidecar contract.
  - Add a new row for `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md`.
- [x] Final `bun run framework:verify` passes in the QA-reviewed worktree state. Stage-by-stage pass history is not independently reconstructable from the final worktree.
- [x] Reference-index drift audit (`.claude/workflow/scripts/audit-reference-index-drift.ts`) passes after Stage 5.

## Review Addendum

- Last review date: 2026-05-26
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: D-merge-wireframe-source-traceability
- Summary: Contract review found no required fixes. The C-fix repairs, framework-language anchors, reference-index rows, and verification lanes are merge-ready.

### Fix Checklist

- [x] No required fixes from this review.
  - [x] Confirmed `template_type` drives research, IA, and waiver scope while `wireframe_stem` drives public markdown and sidecar paths.
  - [x] Confirmed `finalize/section-traceability.md`, `kit/contracts.md`, and the fixture runner agree on bidirectional sidecar/public matching and omission-waiver matching.
  - [x] Confirmed `.claude/docs/reference-index.md` has rows for the added gate, runner, and fixtures.
  - [x] Confirmed exactly one live prefixed issue root for this slug in the active worktree and the main checkout: `D-merge-wireframe-source-traceability`.

### Residual Notes

- `agentic-vs-deterministic-duality.md` sits untracked at the worktree root and is unrelated to this issue's scope.
- The fixture suite does not have a dedicated sidecar-only extra-ID fixture; the reverse check is implemented and documented, but currently covered indirectly through the shared `UNBACKED_SECTION` lane.
- Verification confirmed: `bun run test:section-traceability` 9/9 PASS, `bun run skills:scan` 60 compliant / 0 failures / 0 shape findings, `bun run docs:audit-drift --self-test` ok, `git --no-pager diff --check` ok with only LF-to-CRLF warnings, and `bun run framework:verify` exits 0 with pre-existing unrelated `test-audit-backlink-portfolio` warnings.

## Regression Checklist

- [x] Existing arch-create-wireframe parallel execution shape unchanged.
- [x] Existing degraded-mode fallback semantics unchanged.
- [x] Existing `_section-research.yaml` consumers continue to parse the new schema (`competitor_urls[].sections_found` migrates from string list to object list with `name` + `discovery_signal`; every tier collection gains a `section_key` field).
- [x] No new subroutine partitions outside the listed set; the new traceability subroutine lives under existing `finalize/`.
- [x] Public `wireframes/<wireframe_stem>.md` shape unchanged; hook validator continues to parse it as a numbered kebab-case section ID list.

## Rollout Notes

Single-merge change. No staged rollout needed.

## Done Means

- All five stages land on a single merge-ready branch.
- Schema-touching edits (Stage 1) land in one coherent commit so no consumer reads an in-between shape.
- `subroutines/finalize/section-traceability.md` exists under the existing `finalize/` partition and is registered in both SKILL.md catalogs; supported partitions list unchanged.
- `wireframe-merge` does not dispatch a sibling subroutine; the SKILL.md whole-skill route (via `kit/process-wireframing.md`) is the only authority that orders the gate before the merge.
- Template-local sidecars at `output_path/_section-source-map/<wireframe_stem>.yaml` carry the discriminated records plus an embedded `omission_waivers` collection.
- The traceability fixture set exercises every HALT code (firing and clearing), the recreated seed failure scenario, the template type/file-stem bridge, and separated waiver `section_id`/`source_name` values.
- `bun run test:section-traceability` and `bun run framework:verify` pass.
- Reference-index drift audit passes.
- Hook validator continues to parse `wireframes/<wireframe_stem>.md` `## Sections` as a numbered kebab-case section ID list.

## Framework Anchors

### Skills

- `.claude/skills/arch-create-wireframe/SKILL.md`
- `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`
- `.claude/skills/arch-create-wireframe/subroutines/definition/section-skeleton.md`
- `.claude/skills/arch-create-wireframe/subroutines/patterns/section-referencing.md`
- `.claude/skills/test-verify/`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-arch.md`

### Root Artifacts

- `CLAUDE.md`

## Doc/Code Tensions

1. **Template type keys vs. wireframe file stems.** Resolved in the C-fix repair: the manifest, gate doc, contracts, process docs, batch/prep docs, merge docs, runner, and fixtures now carry `template_type` for research/IA lookups and `wireframe_stem` for public markdown plus sidecar paths. Fixture coverage includes `SERVICE-LOCATION` -> `service-location`.

2. **Finalize gate docs vs. executable verifier directionality.** Resolved in the C-fix repair: `finalize/section-traceability.md` Step 2 now documents public-to-sidecar and sidecar-to-public matching, with the reverse check described as a finalize backstop for batch-side source-map drift.

3. **Omission waiver identity rule.** Resolved in the C-fix repair: the verifier matches waivers by `{ template, source_tier: consensus, source_name }` plus non-empty `section_id` and `reason`; `finalize/section-traceability.md` and `kit/contracts.md` state that `section_id` does not need to equal `source_name`.

## Addendum Log

- Implementation skeleton created during issue import. To be filled during implementation phase.
- Planning synthesis approved; inherited intent and implementation scope aligned with the synthesized planning decision (finalize/ partition for the new traceability subroutine, template-local sidecar pattern, normalized `section_key` discipline, closed `discovery_signal` enum). Issue advanced from `P-synth` to `I-draft`.
- Implementation synthesis: merged Claude's and Codex's independent positions and rebuttal addendums into one execution-ready brief. Three forks resolved deterministically against Codex's rebuttal refinements: `wireframe-merge` gets a waiver-rendering Process step (not Purpose-note only); the omission-waiver staging pool lives as an embedded `omission_waivers` collection inside the same template's sidecar (not a single appended file); the fixture runner is wired via a dedicated `bun run test:section-traceability` script in `framework:verify` (not via `skills:scan`). Both consultants converged on the leaf-executor correction (gate ordering in SKILL.md whole-skill route via `kit/process-wireframing.md`, never inside `wireframe-merge`), on enumerating `extraction/ia-deliverable.md` as a Stage 1 edit, on bidirectional batch sidecar/public-markdown validation before manifest completion, and on dropping the optional `test-verify` recipe. No user escalation required. Issue stays at `I-synth` pending user approval; advances to `I-ready` on approval.
- QA reviewer pass: found and repaired one traceability-runner edge case where consensus coverage was inferred from public section ID equality instead of the sidecar's `source_tier: consensus` plus `source_name` binding. Added fixture coverage for public `id` and upstream `section_key` separation, reran `bun run test:section-traceability`, and reran `bun run framework:verify` successfully. The full verification lane still emits the pre-existing unrelated `test-audit-backlink-portfolio` contract warnings and exits 0.
- Contract review pass (check-issue, 2026-05-26): implementation surface is materially complete and the fixture runner passes all eight scenarios. `bun run test:section-traceability` (8/8 PASS), `bun run skills:scan` (compliant=60, failures=0, shape_findings=0), and `bun run docs:audit-drift --self-test` (ok) on the current worktree state. Two doc/code drifts surfaced between `subroutines/finalize/section-traceability.md` and `scripts/verify-section-traceability-fixtures.ts`: the verifier checks bidirectional sidecar/public-markdown alignment at finalize but the gate doc documents only one direction; the verifier requires `waiver.section_id === waiver.source_name` but neither the gate doc nor `kit/contracts.md` states the equality. Both are documentation-tightening tasks recorded in the active `## Review Addendum`. Issue advanced from `C-ready` to `C-fix`; rename synced to the main checkout copy.
- 2026-05-26 review refresh: Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex. Added the template type vs. wireframe file-stem mismatch to the active review checklist and recorded all three doc/code tensions durably. Current targeted verification still passes (`bun run test:section-traceability`, `bun run skills:scan`, `bun run docs:audit-drift`, `git --no-pager diff --check`), but the issue remains `C-fix` until the identity bridge and verifier/doc mismatches are repaired.
- 2026-05-26 QA reviewer pass: Checked by agent: Codex. Checker LLM: GPT-5 Codex. No substantive findings. Verified the C-fix repairs against the active `## Review Addendum`: template identity bridging now carries `template_type` plus `wireframe_stem`; the finalize gate documentation and runner both enforce bidirectional public/sidecar matching; waiver matching allows distinct non-empty `section_id` and consensus `source_name`. Marked the active Review Addendum checklist complete. Verification: `bun run test:section-traceability` (9/9 PASS), `bun run skills:scan` (compliant=60, failures=0, shape_findings=0), `bun run docs:audit-drift` (self-test ok), `git --no-pager diff --check` (only LF-to-CRLF warnings), and `bun run framework:verify` (exit 0 with pre-existing unrelated `test-audit-backlink-portfolio` warnings).
- Contract re-check pass (check-issue, 2026-05-26): Checked by agent: Claude. Checker LLM: claude-opus-4-7[1m]. Addendum authored by: Claude. Re-check against the prior C-fix Fix Checklist confirms all repairs landed. Verifier `verify-section-traceability-fixtures.ts:130-138` no longer requires `waiver.section_id === waiver.source_name`; gate doc `subroutines/finalize/section-traceability.md` Step 2 documents the bidirectional check as a finalize backstop; gate doc Step 5 and `kit/contracts.md` Omission Waiver Contract both state `section_id` does not need to equal `source_name`; `## Doc/Code Tensions` records all three resolved tensions. Verification: `bun run test:section-traceability` (9/9 PASS), `bun run skills:scan` (compliant=60, failures=0, shape_findings=0, regressions=0, orphans=0), `bun run docs:audit-drift --self-test` (ok). Duplicate-State Guard satisfied: exactly one prefixed root for the slug in both worktree and main checkout pre-rename. Issue advanced from `C-fix` to `D-merge`; rename synced to the main checkout copy. Untracked `agentic-vs-deterministic-duality.md` at the worktree root remains a merge-time scoping decision for `tamdoma-merge-issue`.
- 2026-05-26 contract review pass: Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex. No required fixes found. Confirmed the C-fix repairs against the implementation contract, framework anchors, live `arch-create-wireframe` surfaces, and reference-index rows. Verification: `bun run test:section-traceability` (9/9 PASS), `bun run skills:scan` (compliant=60, failures=0, shape_findings=0), `bun run docs:audit-drift` (self-test ok), `git --no-pager diff --check` (only LF-to-CRLF warnings), and `bun run framework:verify` (exit 0 with pre-existing unrelated `test-audit-backlink-portfolio` warnings). Duplicate-state guard satisfied: exactly one prefixed root for the slug in both the active worktree and main checkout, both named `D-merge-wireframe-source-traceability`.
