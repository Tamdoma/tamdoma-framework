# Planning Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/05s-pr-angle-checkpoint/`

## User Intent Snapshot

Requested change: Plan the angle checkpoint phase that runs between prompt intake (`04s-pr-prompt-intake`) and research build (`06s-pr-research-build`): consume ChatGPT's first ideation response, present the generated angles to the operator as a reviewable scored menu, and capture the operator's approved angle plus constraints.

Outcome sought: A reviewable, scored angle menu and a recorded operator decision that produces the four inputs `06s-pr-research-build` requires (`angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`).

Why this matters now: The series flow `04 -> 05 -> 06 -> 07` (`SERIES.md`) and `06s`'s `PCC-DLPR-003` handoff already depend on this phase's outputs, but the leaf was never materialized into the phase table or `state.yaml`. It is also the designed measurement surface for the anti-index variety gate that intake-04 steers toward.

Constraints and exclusions: Do not generate the angles here (ChatGPT does, via the intake-submitted master prompt Phases 5-8). Do not run the research (that is `06s`). Run the operator checkpoint through `browser-core` against `chatgpt.com`. The framework authors no copy.

Decision trigger: The plan is ready when implementation can harvest the ideation response, present a scored angle menu, record the operator's selection and approval, and emit the four handoff inputs.

## Scope

- Harvest ChatGPT's first ideation response (master-prompt Phases 5-8: Campaign Format Menu, ≥30-concept cross-pollination, virality score, selection output) into reviewable angle options.
- Present the angle options to the operator as a scored menu and capture the approved angle plus operator constraints.
- Apply the operator-supplied PR angle library as the scoring/selection method (scoring matrix, ≥80 gate, kill rules, angle-menu format) — see Doc/Code Tensions.
- Measure the anti-index variety signal that intake-04 steers toward (whether the variable block left concepts index-titled by default) and record it as the dormant-overlay trigger evidence for 04.
- Emit the four artifacts the `pr-research-build` handoff requires: `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`.

## Non-Goals

- Do not generate the angles in the framework; ChatGPT generates them.
- Do not perform the research, source mining, or calculations (that is `06s`).
- Do not write press release, article, or pitch copy.
- Do not edit the master prompt body or its Phase 7 virality weights.

## Deliverables

- The scored angle-options artifact (`angle_options_path`).
- The selected-angle artifact with operator constraints (`selected_angle_path`).
- The operator checkpoint approval log (`checkpoint_approval_log_path`).
- The harvested ideation evidence under the browser run (`ideation_evidence_path`).

## Inputs Reviewed

- `issues/pr-blueprint-phasing/SERIES.md` (flow `04 -> 05 -> 06 -> 07`; angle checkpoint consumes the first ChatGPT response, research build consumes the selected angle).
- `04s-pr-prompt-intake/planning/plan.md` (intake produces the filled prompt + run-folder ideation evidence consumed here; this leaf is the anti-index overlay's measurement surface).
- `06s-pr-research-build/planning/plan.md` (inbound four-input handoff `PCC-DLPR-003`).
- The operator-supplied PR angle library docs (currently in the `06s` issue folder): `digital-pr-angle-library.md`, `digital-pr-proof-ledger.md`, `pr-angle-agent-checklist.md`.
- `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`.

## Findings

- This phase is a consume-score-and-record checkpoint, not a generator: ChatGPT already produces the angle set in its first response (the intake-submitted master prompt Phases 5-8).
- Its outputs are a hard upstream dependency of `06s` (four `verified_inputs`); the leaf was missing from the materialized phase table even though the flow requires it.
- It is the natural home for the *selection/scoring* portion of the PR angle library: the scoring matrix, the ≥80 approval gate, the kill rules, and the operator angle-menu format.
- It is the designed measurement surface for intake-04's anti-index variety gate and the dormant-overlay trigger.

## Detailed Checklist

### Inbound
- [ ] Consume intake-04's filled prompt and run-folder ideation evidence.
- [ ] Harvest ChatGPT's first ideation response (Phases 5-8 output) via `browser-core` read-only monitor-and-harvest.

### Angle menu + scoring (library selection slice)
- [ ] Normalize the harvested angles into a reviewable options set.
- [ ] Score each angle against the PR angle library scoring matrix and apply the ≥80 approval gate and kill rules.
- [ ] Present the angles to the operator in the library's angle-menu format.
- [ ] Capture the operator's selected angle and constraints.

### Anti-index variety gate (for 04)
- [ ] Record whether the variable-block steering left concepts index-titled by default, as the dormant-overlay trigger evidence for `04s-pr-prompt-intake`.

### Outbound handoff
- [ ] Emit `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`, each present on disk and listed in `verified_inputs`, matching `PCC-DLPR-003`.

### Browser-core
- [ ] Read-only monitor-and-harvest ops only; author no op that cancels a running response and no credential / login-automation op.

## Acceptance Criteria

- The four `pr-research-build` inputs are emitted and listed in `verified_inputs`.
- The angle menu is scored with the library's matrix and ≥80 gate; the operator's selection and approval are recorded.
- The anti-index variety signal is recorded as overlay-trigger evidence for 04.
- No angles are generated in the framework and no final copy is produced here.

## Done Means

- Planning defines the harvest, the scored angle menu, the operator checkpoint, the four-input outbound handoff, and the anti-index measurement.
- Both consultants have written independent planning positions and rebuttal addendums.

## Framework Anchors

### Skills

- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during this materialization pass.

### Root Artifacts

- `issues/pr-blueprint-phasing/SERIES.md`
- `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/06s-pr-research-build/digital-pr-angle-library.md`
- `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/06s-pr-research-build/digital-pr-proof-ledger.md`
- `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/06s-pr-research-build/pr-angle-agent-checklist.md`

## Doc/Code Tensions

- Cross-phase library input (forward note, recorded 2026-06-06): this phase owns the *selection/scoring* slice of the operator-supplied PR angle library — the scoring matrix, the ≥80 approval gate, the kill rules, and the operator angle-menu format — used to score and gate the harvested angle options at the checkpoint. The docs currently live in the `06s-pr-research-build/` issue folder (`digital-pr-angle-library.md`, `digital-pr-proof-ledger.md`, `pr-angle-agent-checklist.md`); per the merged `03p-pr-skill-contracts` zero-writers contract no PR-domain skill exists or will be created, so their durable home is `_shared/libraries/digital-pr-angles/`, force-loaded onto this phase's `browser-core` handoff (the same pattern the contract uses for `_shared/libraries/humanizer-validator`). Because `force_load` injects into the `browser-core` worker fork (not ChatGPT), the worker composes the menu/scoring slice into the operator-facing checkpoint and any re-steer prompt — the framework authors no copy. The independent planning positions for this phase must account for this selection/scoring slice. The slice files are not yet built; this is a forward note only. The pure angle-*generation* formulas (journalist triggers, F01-F25, ≥30-concept cross-pollination) sit upstream in the intake-submitted master prompt (`04s-pr-prompt-intake`), not here.
- This leaf was designed in `SERIES.md` (`04 -> 05 -> 06 -> 07`) and is a hard dependency of `06s` (`PCC-DLPR-003`) but was absent from the materialized phase table and `state.yaml`. Materialized 2026-06-06 to close that gap; see Addendum Log.

## Addendum Log

- 2026-06-06: Materialized the missing `05s-pr-angle-checkpoint` leaf. The series flow and `06s`'s four-input handoff already depended on it, but it was never added to the phase table or `state.yaml`. Created the leaf scaffold, added the `SERIES.md` row, and seeded this brief with the angle-checkpoint contract and the selection/scoring PR-library slice (scoring matrix, ≥80 gate, kill rules, angle-menu format) as a forward note for the independent planning positions. No `_shared/` slice files built; no handoff edits; consultant positions left pending. Leaf created at `P-draft`.
