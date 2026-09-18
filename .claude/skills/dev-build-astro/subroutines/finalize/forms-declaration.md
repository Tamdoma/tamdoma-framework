---
name: finalize/forms-declaration
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Single-writer merge of collected form declarations into forms.yaml. Runs
  after page-assembly-finalize collects form entries and writes the shared
  forms declaration file exactly once.
inputs:
  required:
    - key: workspace
      type: string
      description: "Workspace name resolving [workspace] in the forms.yaml path"
    - key: form_entries_log
      type: path
      description: "Path to the page-assembly-finalize execution log containing the form_entries block"
outputs_written:
  - path: "/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml"
    description: "Per-project form declaration file merged from collected form entries"
outputs:
  - key: log_path
    type: path
    description: "Path to the finalize summary log"
---

# Forms Declaration

## Purpose

Merges collected form declarations into the shared `forms.yaml` in a single-writer context. This subroutine owns the forms declaration file and runs once after form entries have been collected.

## When to Use

Invoke after `finalize/page-assembly-finalize` has collected `forms-config-v1` entries from the page batches and emitted them in its execution log. The log at `form_entries_log` carries the collected entries for this run.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `workspace` | string | Yes | Workspace name resolving [workspace] in the forms.yaml path |
| `form_entries_log` | path | Yes | Path to the page-assembly-finalize execution log containing the form_entries block |

## Process

### Step 1: Read Collected Form Entries

1. Read `form_entries` from the log at `form_entries_log`.
2. When the `form_entries` block is absent or empty, write nothing and skip to Return. Do not create `forms.yaml`.
3. Log: `Form entries collected: [N] entries` or `No form entries collected: forms.yaml left untouched`.

### Step 2: Merge Into forms.yaml

Per `.claude/skills/_shared/schemas/forms-config.md`:

1. Read the existing `forms.yaml` when present; otherwise start a new `$schema: forms-config-v1` document.
2. Merge each collected entry, keyed by (`action`, `source`): replace an existing entry with the same key, append otherwise. Never drop entries for pages outside this run's batches.
3. Update `generated` and write the file once.

This finalize pass is the single writer of `forms.yaml`; page batches only hand entries here via the collector.

### Step 3: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Output

After finalize completes, `forms.yaml` declares every provider-backed form merged from the collected entries (when any), with prior entries from other runs preserved.

## Validation Checklist

- [ ] Collected entries were read from `form_entries` in the log at `form_entries_log`.
- [ ] Absent or empty `form_entries` wrote nothing and did not create `forms.yaml`.
- [ ] Existing `forms.yaml` was read when present; otherwise a new `$schema: forms-config-v1` document was started.
- [ ] Entries merged keyed by (`action`, `source`): replaced on match, appended otherwise.
- [ ] No entries for pages outside this run were dropped.
- [ ] `generated` was updated and the file was written once.
- [ ] Finalization ran once in a single-writer context.
- [ ] Log written, return is `DONE\nLog: [path]`
