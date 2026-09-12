---
name: admin-create-resume-state
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Creates or replaces the Workspace Resume State artifact before an operator-initiated compaction boundary. It records the parked next-phase handoff path and digest, carries forward already-verified green verdicts and operator authorizations, and parks workspace runtime state in awaiting_operator_resume without dispatching work.
model: claude-opus-4-8
effort: medium
tools: Read, Write, Glob, Grep
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Glob, Grep]
user-invocable: true
inputs:
  required:
    - key: workspace
      type: string
      description: "Active workspace name"
    - key: parked_handoff_role
      type: string
      description: "Park shape: armed_gate, reentry_reference, or empty"
  variants:
    - when:
        parked_handoff_role: [armed_gate, reentry_reference]
      required:
        - key: next_phase_handoff_path
          type: path
          description: "Parked handoff JSON for the next operator-authorized phase dispatch"
produces:
  - key: resume_state_path
    output_path_pattern: "/.spec/workspaces/[workspace]/orchestrator/resume-state.md"
    format: markdown
    description: "Workspace Resume State artifact required before compaction"
  - key: workspace_state_path
    output_path_pattern: "/.spec/workspaces/[workspace]/orchestrator/state.md"
    format: markdown
    description: "Workspace runtime state parked at awaiting_operator_resume"
kit:
  quickref: kit/quickref.md
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-create-resume-state "$ARGUMENTS"`


# admin-create-resume-state

## Purpose

Create the one-shot Workspace Resume State artifact at `/.spec/workspaces/<workspace>/orchestrator/resume-state.md` before the operator compacts context.

The skill does not dispatch the next phase. It records enough evidence for the next session to read the parked handoff, confirm it is unchanged and still safe, then ask the operator for explicit dispatch authorization through the normal chat path.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`.
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`.
3. Validate `$schema` is `handoff-v1`.
4. Extract `handoff.inputs.workspace`, `handoff.inputs.next_phase_handoff_path`, `handoff.inputs.parked_handoff_role`, and `handoff.outputs.log_path`.
5. If the handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`.

### Step 1: Resolve Workspace State

1. Read `/.spec/orchestrator/state.md` and confirm `workspace:` matches `handoff.inputs.workspace`.
2. Read `/.spec/workspaces/<workspace>/orchestrator/state.md`.
3. If the workspace runtime state is missing: `HALT: MISSING_WORKSPACE`.
4. If an existing `resume-state.md` is present, validate it against `.claude/schemas/resume-state.schema.yaml`.
5. If the existing artifact is malformed: `HALT: INVALID_PRIOR_ARTIFACT`.
6. If the existing artifact is newer than the workspace state and references a different next handoff: `HALT: STALE_PRIOR_ARTIFACT`.

### Step 2: Validate Parked Handoff

1. Resolve `handoff.inputs.next_phase_handoff_path`.
2. If it is missing or empty and `parked_handoff_role` is `armed_gate` or `reentry_reference`: `HALT: MISSING_NEXT_HANDOFF_CANDIDATE`.
3. For `empty`, require `next_phase_handoff_path` to be absent; a supplied path is contradictory and must `HALT: INVALID_HANDOFF`.
4. For `armed_gate` or `reentry_reference`, read the parked handoff JSON.
5. For `armed_gate` or `reentry_reference`, validate that the parked handoff parses as a JSON object and declares `$schema: "handoff-v1"`. Apply `handoff.inputs.parked_handoff_role` without inferring it.
6. For `armed_gate`, require `user_confirmation.proceed: false`.
7. For `reentry_reference`, require the parked handoff ID to have a finalized `authorized_handoffs` record. Omitted `user_confirmation` is valid, but an explicit `user_confirmation.proceed: false` is contradictory and must `HALT: INVALID_HANDOFF`.
8. If the role is not `armed_gate`, `reentry_reference`, or `empty`, or its role-specific condition fails: `HALT: INVALID_HANDOFF`.

This step records a pointer to the parked handoff and does not dispatch it. It must not assert, infer, or rewrite routing mode, target lists, or phase identity.

### Step 3: Write Resume State

Replace `/.spec/workspaces/<workspace>/orchestrator/resume-state.md` with YAML frontmatter shaped by `.claude/schemas/resume-state.schema.yaml`.

Required frontmatter fields:

- `_schema_version: "1.3.0"`
- `parked_handoff_role` from the required input
- `prepared_at`
- `session_id_at_prep` when available, otherwise `null`
- `source_state_evidence`
- `last_green_verdicts`
- `next_phase_handoff_path` and `next_phase_handoff_digest` for `armed_gate` and `reentry_reference`; omit both for `empty`
- `next_phase_dispatch_cue`
- `open_items_register`
- `operator_authorizations_carried_forward`
- `mini_blueprints_completed`
- `decisions_register`, classifying every carried decision with `decision`, `authority` (`operator`, `framework`, or `judgment`), and authority-appropriate `evidence` (`operator` = quote, `framework` = document path, `judgment` = inference basis). Set `touches_boundary` explicitly when known; absent or unclear means `true`.

Do not launder carried decisions by recording them only in `open_items_register` descriptions, `next_phase_dispatch_cue`, or body prose. Every carried decision must appear in `decisions_register`.

The body must briefly name the parked phase, the dispatch cue, and any open items. Do not embed the parked handoff JSON.

After writing, validate the artifact against `.claude/schemas/resume-state.schema.yaml`; on failure `HALT: INVALID_ARTIFACT` before returning `DONE`.

### Step 4: Park Workspace State

Update `/.spec/workspaces/<workspace>/orchestrator/state.md` in the same write pass:

- `workflow_state: awaiting_operator_resume`
- `resume_state_path: .spec/workspaces/<workspace>/orchestrator/resume-state.md`
- `last_updated: <current ISO8601 timestamp>`

Keep `mode: blueprint`. Do not write `awaiting_operator_resume` into `mode`.

### Step 5: Emit Log

Write one log to `handoff.outputs.log_path` with:

- `## Summary`
- `## Resume State`
- `## Parked Handoff`
- `## Verification Notes`

Under `## Verification Notes`, report classification counts for `operator`, `framework`, and `judgment` decisions.

Return `DONE` with `Log: <path>`.

## Halt Codes

| Code | Meaning |
|---|---|
| `MISSING_INPUT` | `$ARGUMENTS` did not name a handoff path. |
| `INVALID_HANDOFF` | The invoke handoff or parked next-phase handoff is malformed or unsafe. |
| `MISSING_WORKSPACE` | The active workspace runtime state cannot be read. |
| `MISSING_NEXT_HANDOFF_CANDIDATE` | No next-phase handoff candidate was supplied. |
| `STALE_PRIOR_ARTIFACT` | Existing resume-state evidence conflicts with the requested handoff. |
| `INVALID_PRIOR_ARTIFACT` | Existing resume-state artifact fails schema validation. |
| `INVALID_ARTIFACT` | The written resume-state artifact fails schema validation. |

## Output Convention

The deliverable is the replaced `resume-state.md` artifact plus the workspace state update. The execution log is separate and lives at `handoff.outputs.log_path`.
