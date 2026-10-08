---
name: targeted/apply-change
type: shared
version: "1.0.0"
description: |
  Shared focused-change skeleton for parent skills that need to apply one bounded edit to an existing artifact without running the full skill pipeline.
---

# Shared Subroutine: targeted/apply-change

## Purpose

Apply one focused change to an existing artifact owned by the parent skill.

A focused change has one objective, one artifact class, and a bounded affected-file set. If the objective requires re-planning the deliverable, changing upstream assumptions, or rebuilding the whole artifact family, halt instead of expanding this skeleton.

## Process

### Step 1: Load Parent Context

Load the parent skill's declared libraries, kit references, and required principle file before inspecting the target artifact.

### Step 2: Read the Objective

Read `handoff.objective` as the authoritative change request. If it is missing or too broad to map to one bounded edit, return `HALT: AMBIGUOUS_OBJECTIVE`.

### Step 3: Inspect the Existing Artifact

Read the parent-declared target artifact input, then inspect only the files needed to understand the current structure, naming, and output conventions. Inspect the declared reference input only when the objective's change depends on it.

If the target artifact cannot be found, return `HALT: MISSING_ARTIFACT`.

### Step 4: Apply One Bounded Edit

Make the smallest change that satisfies `handoff.objective`, preserving the parent skill's artifact contract, formatting conventions, and handoff notes.

### Step 5: Collect Affected Files

Collect every modified artifact path as `affected_files`. If the modified path list cannot be determined, return `HALT: AFFECTED_FILES_UNAVAILABLE`.

### Step 6: Write the Standard Log

Write the execution log to `handoff.outputs.log_path` with these sections:

- `## Summary`
- `## Deliverables`
- `## Decisions`
- `## Affected Files`
- `## Handoff Notes`

The `## Affected Files` section contains one path per line and no prose.

### Step 7: Post-Edit Obligations

After a successful edit the caller discharges these obligations before the change is accepted (the selection writer is fork-refused, so the orchestrator runs it):

- If the edited artifact is a recorded selection's artifact, refresh `selected_artifact_hash` by running `bun .claude/workflow/scripts/select-mockup.ts select <artifact-path> --words "<verbatim edit note>"`.
- Rerun `test-verify/verify/mockup-content-coverage` on touched artifacts.
- Rerun the rendered-variant review unless the refine-round exemption applies (`check-refine-freshness.ts` reports `review: 'none (refine round)'` for `final.html`).

## Outputs

Return `affected_files` plus any parent-declared artifact outputs.

## HALT Codes

- `HALT: MISSING_ARTIFACT`
- `HALT: AMBIGUOUS_OBJECTIVE`
- `HALT: AFFECTED_FILES_UNAVAILABLE`
