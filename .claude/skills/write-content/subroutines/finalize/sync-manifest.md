---
name: finalize/sync-manifest
parent_skill: write-content
version: "1.0.0"
description: |
  Sync manifest unit statuses from the recorded unit outcomes after batched
  unit execution. A unit is complete only when `unit-outcomes.json` holds a
  current `complete` disposition, pending otherwise. `complete` records the
  evaluator's verdict, never acceptance; the gate verdict decides acceptance.
inputs:
  required:
    - key: manifest_path
      type: path
      description: "Path to manifest.yaml tracking unit completion status"
---

# Subroutine: finalize/sync-manifest

## Purpose

Reconcile `manifest.yaml` unit statuses against the recorded unit outcomes in `unit-outcomes.json` beside the manifest. Runs after all unit batches complete so the manifest reflects evaluated outcomes, not in-flight claims or file presence alone. `complete` means the shared evaluator certified the unit's worker result and artifact revision. It never means accepted; acceptance is the gate phase's verdict alone.

## When to Use

Invoke during the finalize phase of write-content, after all parallel unit writers finish.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | string | Yes | Path to `manifest.yaml` |

## Process

Run the shared sync script:

```bash
bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>
```

The script reads `unit-outcomes.json` beside the manifest and sets each unit's `status:` to `complete` when its recorded disposition is current-complete and `pending` otherwise, refreshes `updated:`, and prints per-status counts. `complete` is the evaluator's coverage signal (a `done` unit result whose outputs pass domain validation at the recorded revision), not acceptance; the gate's verdict is the acceptance signal.

## Output

Report the script's per-unit status counts to the orchestrator:

```
MANIFEST SYNCED
================
Path: [manifest_path]
- complete: [N]
- pending: [N]
```

Any unit still `pending` after sync means its output file is missing on disk; report those unit_ids explicitly. The counts report generated coverage only — acceptance comes from the gate phase's verdict, not from file presence.

## Validation

- [ ] Script exited 0
- [ ] Per-status counts reported
- [ ] Pending unit_ids listed when any remain
