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
- `.claude/docs/reference-index.md`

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

### Open design knobs for the consultants / synthesis

1. **Where the page-type constant floor table lives** — skill-local `test-content-quality` kit constant vs shared `.claude/skills/_shared/constants/` (matching `render-ready-prohibitions.json`, which is shared by `write-content` and `test-content-quality`).
2. **How the gate receives `target_word_count`** — new optional `unit_specs_path` handoff input vs another route; mapping deliverable markdown → unit spec; behavior when the spec or target is missing.
3. **Below-target threshold** — flag when actual `< target_word_count` outright, or `< fraction × target_word_count` (e.g., 0.6), to avoid flagging pages that land just under their competitor target.
4. **Advisory surfacing shape** — a new non-blocking `advisory` severity in `report.json`/`report.md` with exit code unchanged.
5. **Prep warning severity split** — `null` recommended field = info ("no data source"); `[]` recommended field = warning ("source returned nothing").

## Detailed Checklist

### Workstream A — `prep/extract-unit-specs` depth-gap logging

- [ ] Add a depth-gap scan step keyed by `unit_type` over the incident-set field list.
- [ ] Distinguish `null` (info) from `[]`/empty (warning) per field.
- [ ] Append a structured DATA GAPS block to the Step 7 return summary (no new artifact, no halt).
- [ ] Document the `null` vs `[]` distinction inline in the spec-template comments (all three scope templates).
- [ ] Confirm no writer-subroutine edits and no value mutation.

### Workstream B — `test-content-quality` advisory depth check

- [ ] Define the page-type constant floor table and decide its home (knob 1).
- [ ] Add an optional unit-specs input to the content-quality handoff and the deliverable→spec mapping (knob 2).
- [ ] Compute effective floor: `target_word_count` (or fraction thereof, knob 3) when present, else page-type constant.
- [ ] Compute per-file word count and emit a non-blocking `advisory` finding when below the effective floor (knob 4).
- [ ] Ensure advisory findings keep exit code 0 and never flip FAIL.
- [ ] Add fixtures: below-constant-floor advisory, below-target-fraction advisory, above-floor pass, missing-spec graceful fallback, intentionally-thin page-type non-flag.

### Verification & regression

- [ ] Existing `test-content-quality` fixtures continue to pass unchanged.
- [ ] `bun run hooks:typecheck` / relevant `framework:verify` lanes pass.
- [ ] `.claude/docs/reference-index.md` rows added/updated for new/changed files.

### Preservation constraints

- [ ] Binary PASS/FAIL/HALT semantics for real violations are unchanged.
- [ ] Manifest schema and `init-manifest` behavior unchanged.
- [ ] Writer unit subroutines unchanged.

## Acceptance Criteria

- [ ] `prep/extract-unit-specs` logs a structured warning when incident-set depth fields for the page type are empty or null.
- [ ] The warning is visible in the prep return summary before batch-writer dispatch.
- [ ] `test-content-quality` includes a page-type-aware word-count floor check (advisory, not blocking) that uses `target_word_count` when present and a page-type constant otherwise.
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

### Documentation

- `.claude/docs/reference-index.md`

### Workflow

- None consulted this pass.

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
