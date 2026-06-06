# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the angle checkpoint phase between prompt intake and research build.

Execution outcome sought: Harvest ChatGPT's first ideation response, present a scored angle menu, record the operator's approved angle and constraints, and emit the four `pr-research-build` handoff inputs.

Why this implementation matters now: `06s-pr-research-build`'s `PCC-DLPR-003` handoff depends on this phase's four outputs.

Constraints and exclusions: Do not generate angles in the framework. Do not run the research. Do not write final copy. Do not bypass browser-core. Do not edit the master prompt body or its Phase 7 virality weights.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves the angle-menu, scoring, and handoff contract.

## Implementation Scope

- Harvest the first ideation response via browser-core.
- Score and present the angle menu using the PR angle library selection slice.
- Record the operator selection, constraints, and approval.
- Emit `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`.

## Done Means

- The four handoff inputs exist and are listed in `verified_inputs`.
- The operator selection and approval are recorded.
- No angles are generated and no final copy is produced in this phase.

## Framework Anchors

### Skills

- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during this materialization pass.

### Root Artifacts

- None.

## Doc/Code Tensions

None observed during this materialization pass.

## Addendum Log

- 2026-06-06: Implementation skeleton created during leaf materialization. Planning is not approved yet.
