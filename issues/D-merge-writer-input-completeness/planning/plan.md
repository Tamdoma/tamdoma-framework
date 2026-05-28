# Planning Brief — Writer Input Completeness

## User Intent Snapshot

- **Requested change**: Make the `write-content` pipeline surface a signal when content is structurally complete but substantively thin, by (a) enforcing the existing input-completeness logging contract in `prep/extract-unit-specs` and (b) adding an advisory content-depth check to the `test-content-quality` gate.
- **Outcome sought**: An operator can see, before batch execution and again at the quality gate, that depth material was missing or that a page came out under-length — instead of discovering thin pages on the live site months later.
- **Why this matters now**: Four e-commerce category pages shipped to production with 100–200 words of generic copy and literal placeholder text. Every framework gate marked them complete. The blind spot is systemic, not app-local.
- **Constraints and exclusions**: Advisory (warning), never blocking/halt. No changes to `write-content` unit writer subroutines. No manifest schema changes. App-local content remediation is out of scope. Writer-emitted placeholder text ("Product grid displays here") is a separate concern, out of scope.
- **Decision trigger**: Both consultant independent positions plus owned rebuttals exist, and the open design knobs below are resolved, so planning synthesis can produce one execution-ready plan.

## Source

Imported from the portable seed report at `issues/P-draft-writer-input-completeness.md` (left in place as the traceable source artifact).

## Scope

1. `prep/extract-unit-specs` — emit a structured, non-halting warning when **incident-set depth fields** for a page type come back empty (`[]`) or `null`, distinguishing `null` (no data source) from `[]` (source consulted, returned nothing). Surface the warning before batch-writer dispatch. Document the empty-vs-null distinction in the spec-template comments.
2. `test-content-quality` — add a deterministic, **advisory** (non-blocking) content-depth check that flags pages under an effective word-count floor.
3. The floor is **hybrid** (operator decision): use the unit's `target_word_count` when the spec supplies it; fall back to a page-type constant floor when it is `null`. This requires the gate to ingest the unit specs (a new gate input) and to degrade gracefully when a spec is absent.

## Non-Goals

- No blocking/halting behavior for the depth signal — advisory only.
- No edits to `write-content` unit writer subroutines (`subroutines/units/*`).
- No manifest schema changes — `prep/init-manifest` correctly tracks structural completion.
- No mutation of spec field values (e.g., rewriting `[]` to `null`) — warn and document only.
- No detection of writer-emitted placeholder text inside page bodies.
- No app-local content expansion.

## Deliverables

- Updated `prep/extract-unit-specs` subroutine with the depth-gap warning step and a documented empty-vs-null distinction in the spec-template comments.
- New advisory depth check inside `test-content-quality` (runner + report surface) plus its config (page-type constant floor table) and fixtures.
- Updated `.claude/docs/reference-index.md` rows for any added/changed framework files (handled by the implementer per `tamdoma-implement-issue`).

## Inputs Reviewed

- `issues/P-draft-writer-input-completeness.md` (seed report)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/write-content/subroutines/prep/init-manifest.md`
- `.claude/skills/test-content-quality/SKILL.md`
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (live runner — advisory data-shape verification, synthesis pass)
- `.claude/docs/reference-index.md`
- `.claude/docs/validation.md` (synthesis pass)
- `.claude/workflow/skill-shape-contract.md` (synthesis pass)

## Inherited Agreements

None — new issue.

## Observed Symptom (carried from seed)

Four e-commerce category pages contained 100–200 words of generic editorial copy; one section per category was literal placeholder text. The manifest recorded all four as `status: complete`, `test-content-quality` passed them, and no framework surface flagged the gap until a human noticed on the live site two months later. The unit specs had `category_description_points: []` and `content_research: null`, providing no depth material; `prep/extract-unit-specs` logged neither gap.

## Expected Behavior (carried from seed)

The framework should surface a signal when writer-input fields critical to content depth are empty or null. `prep/extract-unit-specs` should log a structured warning when page-type depth fields are empty. `test-content-quality` should flag pages below a page-type word-count floor.

## Violated Framework Intent (verified against live surfaces)

- `prep/extract-unit-specs` documents a CRITICAL contract (lines 564–567): "Every `inputs.*` field must be populated from source data. If data is missing: Log which field is missing, Set field to `null` with a note." There is no enforcement step that confirms the logging happened, and the `[]`-vs-`null` distinction is unaddressed. The spec template even shows `category_description_points: ["[p1]"]` (an array placeholder) and documents `content_research` as "null if not provided," so an empty array slips through as if populated.
- `test-content-quality` validates only style (pass-1 humanizer rules), paragraph structure, render-ready field leaks, and proper-noun source evidence (`run-content-quality.md`). It has no depth check. A grammatically clean 100-word page with sourced proper nouns passes every check.

## Broken Systemic Contract (carried from seed)

The `write-content` pipeline's QA is style-complete but depth-blind. Two contracts are broken: (1) input-completeness logging is documented but unenforced and blind to `[]`; (2) content-depth gating does not exist — the gate checks style and sourcing, never depth.

## Findings (this planning pass)

1. **The logging contract exists but is inert.** No verifier confirms the log fired; `[]` is treated as populated. The lowest-complexity fix is an additive warning step in `extract-unit-specs` that scans incident-set fields and appends a DATA GAPS block to the existing Step 7 return summary.
2. **`target_word_count` already exists per unit** (`[number|null]` in all three spec templates), fed by the optional `word_count_targets` competitor-analysis input. The hybrid floor reuses this primitive instead of inventing a parallel one.
3. **The gate is binary today** — `run-content-quality.md` defines only PASS (exit 0) / FAIL (exit 1, blocking) / HALT (exit 2). There is no advisory tier. An advisory depth finding must ride on PASS (reported, exit code unchanged) so it never blocks downstream phases.
4. **The gate ingests only `deliverable_dir` markdown.** The hybrid floor's calibrated path requires a new gate input (the unit-specs path) and a deliverable→spec mapping by `output_relpath`/`unit_id`, with graceful fallback to the page-type constant when the spec or `target_word_count` is absent.
5. **"Prep execution log" is not a persisted artifact.** `extract-unit-specs` returns a Step 7 summary to the orchestrator; that visible return is the "log" surface, and it already runs before `init-manifest`/batch dispatch, satisfying "before batch-writer dispatch."

## Decision Framing

### Resolved by operator (grill pass, 2026-05-28)

- **Floor source = Hybrid.** Use `target_word_count` when the spec provides it; fall back to a page-type constant floor when `null`. Accepts the new gate input + deliverable→spec mapping cost.
- **Prep warning scope = Incident-set fields.** Warn on the depth fields implicated by this bug class, per page type: `category_description_points`, `product_features`, `product_specifications`, comparison/buying-guide `comparison_criteria`, `solution_fit`, `industry_challenges`, plus `content_research`. Targeted, low false-positive rate.

### Resolved by planning synthesis (2026-05-28)

Both consultants converged; these resolve the prior open knobs.

1. **Floor table home** — skill-local to `test-content-quality`, not `.claude/skills/_shared/constants/`. Only the gate consumes it; `render-ready-prohibitions.json` is shared because two skills (`write-content` and `test-content-quality`) enforce the same field contract, which does not hold here. Format (JSON under `kit/` vs a typed skill-local constant) is the implementer's choice provided it stays fixture-backed and reference-indexed (`.claude/workflow/skill-shape-contract.md`).
2. **Gate spec ingestion** — add an optional `unit_specs_path?: string` to `ContentQualityHandoff.inputs`, matching the existing all-optional inputs shape (`content_root?`, `output_path?`, `proper_noun_evidence_path?`). Map each deliverable `*.md` to its unit spec by `output_relpath`, with the spec keyed by `unit_id`. Optional input plus graceful fallback keeps Direct Mode and every existing handoff and fixture valid (`.claude/workflow/skill-shape-contract.md`).
3. **Below-target threshold** — `ceil(0.6 * target_word_count)` on the calibrated path; the page-type constant on the fallback path. `0.6` is a single named constant. The fraction (not the raw target) avoids advisory noise on pages landing just under a competitor-derived target.
4. **Advisory surfacing shape — a data-shape requirement, not a severity tag.** Depth findings live in a separate `advisories` collection at run level and per-file level, rendered into `report.json`, `report.md` (a new render branch), and the execution log (`advisory_count`). They are never appended to `violations[]`. This is load-bearing: `content-quality-core.ts:68,72` derives `status` from `violations.length` and the CLI exits 0 only for `pass`, so a depth finding placed in `violations[]` would flip the gate to FAIL — the exact regression this issue must avoid (`.claude/docs/validation.md`).
5. **Advisory object fields** — `file`, `rule: 'content-depth'`, `severity: 'advisory'`, `actual_word_count`, `effective_floor`, `floor_source ∈ {target_word_count, page_type_constant}`, `floor_fallback_reason ∈ {n/a, no_unit_specs_path, no_spec_match, null_target_word_count}`, `unit_id`, `unit_type`, `evidence`. `floor_source` records which floor was used; `floor_fallback_reason` records why the calibrated path was unavailable. Two single-fact fields, not one overloaded enum, so a benign degradation (`no_unit_specs_path`, `null_target_word_count`) is distinguishable from genuine mapping drift (`no_spec_match`) (`.claude/workflow/skill-shape-contract.md`).
6. **Logic placement** — a pure `content-depth-core.ts` under `.claude/skills/test-content-quality/scripts/`, composed into the per-file loop in `content-quality-core.ts` alongside `validateRenderReadyFields` / `validateProperNounSources`, mirroring the established `*-core.ts` pattern (`render-ready-core.ts`, `proper-noun-core.ts`). Lowest-net-complexity placement; no new abstraction type.
7. **Prep warning severity split** — `null` field → `info` ("no data source available"); `[]` / empty collection / blank string → `warning` ("source consulted, returned no depth material").
8. **Both surfaces required for done.** Workstream A (prep DATA GAPS) and Workstream B (gate advisory) both ship. Prep-only is recorded as the least-risky emergency de-scope lever, not a complete version of this issue — shipping A alone leaves the original "gate passed a thin page" failure mode intact and contradicts the operator's resolved Hybrid decision.

## Decision

Both consultant positions converged with no unresolved fork. The single round-2 micro-difference — how to encode fallback visibility — was settled by mutual agreement on the two-field shape (`floor_source` + `floor_fallback_reason`; Codex accepted Claude's refinement in its second-round rebuttal). Judged through the six review lenses, the merged path holds up: it adds *visibility* to the framework's layered validation model without introducing a new blocking gate or checkpoint (`.claude/docs/validation.md`); it reuses existing primitives — `target_word_count`, the `*-core.ts` core pattern, and the all-optional handoff-inputs shape — rather than introducing parallel ones (`.claude/workflow/skill-shape-contract.md`); and the advisory-by-data-shape rule closes the one path by which this change could silently regress the gate to FAIL.

**Decision:** implement both workstreams exactly as resolved above — additive, advisory-only, degrade-gracefully, with the separate `advisories` collection as the load-bearing constraint. The plan is execution-ready and awaiting operator approval; no operator decision fork remains.

## Detailed Checklist

### Workstream A — `prep/extract-unit-specs` depth-gap logging

- [ ] Add a depth-gap scan step after unit specs are generated and before the Step 7 return in `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`.
- [ ] Key the scan by `unit_type` over the incident-set field list: `category_description_points`; `product_features` / `product_specifications`; `comparison_criteria`; `solution_fit`; `industry_challenges`; `content_research`.
- [ ] Classify each field: `null` → `info` ("no data source available"); `[]` / empty collection / blank string → `warning` ("source consulted, returned no depth material").
- [ ] Append a structured `DATA GAPS` block to the existing Step 7 return summary. No HALT, no new persisted artifact, no spec-value mutation.
- [ ] Document the `null` vs empty-collection distinction inline next to depth-bearing fields in all three spec-template comment blocks.
- [ ] Confirm no writer-subroutine edits.

### Workstream B — `test-content-quality` advisory depth check

- [ ] Add a pure `content-depth-core.ts` under `.claude/skills/test-content-quality/scripts/`, mirroring `render-ready-core.ts` / `proper-noun-core.ts`: takes resolved specs + floor table + a markdown file, returns that file's `advisories[]`.
- [ ] Compose `content-depth-core.ts` into the per-file loop in `content-quality-core.ts` alongside `validateRenderReadyFields` / `validateProperNounSources`; route its output into a new `advisories` collection, never into `violations[]`.
- [ ] Add the page-type constant floor table as a skill-local resource (JSON under `kit/` or a typed skill-local constant), fixture-backed and reference-indexed. Do not promote to `.claude/skills/_shared/constants/`.
- [ ] Add optional `unit_specs_path?: string` to `ContentQualityHandoff.inputs` and its docs; map each deliverable `*.md` to its unit spec by `output_relpath` (spec keyed by `unit_id`).
- [ ] Effective floor: when a spec maps and supplies `target_word_count`, use `ceil(0.6 * target_word_count)` with `0.6` as a single named constant; otherwise use the page-type constant.
- [ ] Emit the advisory object with fields `file`, `rule: 'content-depth'`, `severity: 'advisory'`, `actual_word_count`, `effective_floor`, `floor_source ∈ {target_word_count, page_type_constant}`, `floor_fallback_reason ∈ {n/a, no_unit_specs_path, no_spec_match, null_target_word_count}`, `unit_id`, `unit_type`, `evidence`.
- [ ] Surface the unmatched `output_relpath` in the report when a markdown file cannot be matched to a spec (`floor_fallback_reason: no_spec_match`).
- [ ] Add `advisories` to the `run` object and each `file_report` (so `report.json` carries it), add a new advisory render branch to `renderMarkdownReport` (currently walks only `violations` / `skipped`), and add `advisory_count` to the log object (currently records only `violation_count`).
- [ ] Keep `status` and CLI exit driven solely by `violations.length`; advisory-only runs must exit 0.

### Verification & regression

- [ ] Existing `test-content-quality` fixtures pass unchanged (proves the advisory lane did not recategorize any blocking failure).
- [ ] New fixtures: below-constant-floor advisory; below-target-fraction advisory; above-floor pass; missing-spec graceful fallback (asserts `floor_fallback_reason` + unmatched `output_relpath` surfaced); intentionally-thin page-type non-flag. Each advisory fixture asserts exit code 0.
- [ ] `bun run hooks:typecheck` and the relevant `framework:verify` lane pass.
- [ ] `.claude/docs/reference-index.md` rows added/updated for `content-depth-core.ts`, the floor-table resource, new fixtures, and the changed skill/subroutine docs.

### Preservation constraints

- [ ] Binary PASS/FAIL/HALT semantics for real violations are unchanged.
- [ ] Manifest schema and `init-manifest` behavior unchanged.
- [ ] Writer unit subroutines unchanged.

## Acceptance Criteria

- [ ] `prep/extract-unit-specs` logs a structured warning when incident-set depth fields for the page type are empty or null.
- [ ] The warning is visible in the prep return summary before batch-writer dispatch.
- [ ] `test-content-quality` includes a page-type-aware word-count floor check (advisory, not blocking) that uses `target_word_count` when present and a page-type constant otherwise.
- [ ] Depth advisories are carried in a separate `advisories` collection (run + per-file), never appended to `violations[]`; advisory-only runs exit 0 and `status` stays driven by `violations.length`.
- [ ] When the calibrated floor is unavailable, the advisory records `floor_fallback_reason` and the report surfaces the unmatched `output_relpath` for `no_spec_match`.
- [ ] Both surfaces (prep DATA GAPS + gate advisory) ship; prep-only is an emergency de-scope contingency, not a complete version of the issue.
- [ ] Existing fixture coverage for `test-content-quality` continues to pass.
- [ ] The empty-vs-null distinction for spec fields is documented in the spec-template comments.

## Done Means

The pipeline emits a pre-batch data-gap signal and a post-write advisory depth signal, both visible to the operator, with no blocking behavior, no writer-subroutine changes, and no manifest schema change; fixtures cover the new advisory paths and all prior fixtures still pass.

## Framework Anchors

### Skills

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/write-content/subroutines/prep/init-manifest.md`
- `.claude/skills/test-content-quality/SKILL.md`
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (live runner; advisory data-shape verified during synthesis)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`

### Principles

- None consulted this pass.

### Root Artifacts

- `issues/P-draft-writer-input-completeness.md` — imported seed report.

## Doc/Code Tensions

1. **Logging contract documented but unenforced and `[]`-blind.** `extract-unit-specs` (lines 564–567) promises to log missing fields and set them to `null` with a note, but no verification step confirms the log fired, and an empty array (`[]`) is treated as populated. The spec template shows `category_description_points: ["[p1]"]` and documents `content_research` as "null if not provided," so empty depth fields pass silently.
2. **"Prep execution log" has no persisted artifact.** The seed and acceptance language assume a "prep log." `extract-unit-specs` only returns a Step 7 summary. Resolution: the visible return summary is the surface, and it runs before batch dispatch.
3. **`test-content-quality` is binary, not advisory.** `run-content-quality.md` defines only PASS/FAIL/HALT; the reference-index describes it as a gate that "blocks downstream phases until violations are resolved." Adding an advisory tier is a new severity concept, and the operator's "passes gate = good content" mental model is unsupported because the gate only checks style/structure/sourcing.

## Addendum Log

- 2026-05-28 — Issue created from seed import. Planning grill pass run before independent positions: operator chose Hybrid floor source and Incident-set warn scope; folded into Scope, Decision Framing, and Acceptance Criteria.
- 2026-05-28 — Planning synthesis. Read `plan.md`, `claude.md`, `codex.md` (both independent positions plus both rebuttals and the operator-requested round-2 deeper-debate passes). No unresolved fork: the one round-2 micro-difference (fallback-visibility encoding) was settled by mutual agreement on the two-field `floor_source` + `floor_fallback_reason` shape. Resolved all five open knobs into Decision Framing, added the `## Decision` section, and rewrote the checklist/acceptance criteria to execution grade. Re-verified the advisory data-shape constraint against live `content-quality-core.ts:68,72,78` and the all-optional `ContentQualityHandoff.inputs`. Issue stays at `P-synth` pending operator approval. Grounding: `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`.
