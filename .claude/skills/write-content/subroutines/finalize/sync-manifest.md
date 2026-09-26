---
name: finalize/sync-manifest
parent_skill: write-content
version: "1.0.0"
description: |
  Sync manifest unit statuses from files on disk after batched unit execution.
  Marks each unit complete when its output file exists, pending otherwise.
  `complete` records file coverage only, never acceptance; the gate verdict
  decides acceptance.
inputs:
  required:
    - key: manifest_path
      type: path
      description: "Path to manifest.yaml tracking unit completion status"
---

# Subroutine: finalize/sync-manifest

## Purpose

Reconcile `manifest.yaml` unit statuses against the files actually written to disk. Runs after all unit batches complete so the manifest reflects real output, not in-flight claims. `complete` means generated coverage: the file exists on disk. It never means accepted; acceptance is the gate phase's verdict alone.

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

The script resolves the output directory from the manifest's `output_dir:` key (falling back to the manifest directory), sets each unit's `status:` to `complete` when its `<output_dir>/<path>` file exists and `pending` otherwise, refreshes `updated:`, and prints per-status counts. `complete` is a coverage signal (the file exists), not acceptance; the gate's verdict is the acceptance signal.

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
