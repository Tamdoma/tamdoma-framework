---
name: targeted/apply-site-annotations
parent_skill: dev-build-astro
version: "1.0.0"
description: Apply a built-site Lens annotation snapshot and produce closure proof after verification.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Existing Astro project root."
    - key: project_name
      type: string
      description: "Project identifier."
    - key: annotations_path
      type: path
      description: "Durable byte-identical Lens annotation snapshot."
outputs:
  - key: applied_annotations_path
    type: path
    description: "Producer-owned applied-annotations-v1 manifest."
  - key: affected_files
    type: array
    description: "Exact modified paths relative to output_path for review_deploy."
---

# Subroutine: targeted/apply-site-annotations

## Purpose

Turn one built-site Lens snapshot into bounded Astro source changes and round-scoped closure proof. This leaf owns the Astro project as `base_file`/`page_scope` authority and never edits served output or injects Lens scripts.

## Process

### Step 1: Normalize Once

Read `annotations_path` once, require an object with an `annotations` array, and normalize that in-memory snapshot once for the whole run. Do not re-pull Lens and do not re-read a mutable `.latest` artifact. For every annotation, compute the shared canonical fingerprint with `.claude/skills/_shared/libraries/annotation-fingerprint/index.ts` over `{comment, targetType, target}`.

### Step 2: Map Route And Source Owner

Map each annotation target to one rendered route and the smallest authoritative source owner under `output_path`: route data, Astro component/page, or Svelte island. Record the route as `page_scope`, the project-relative owner as `base_file`, and all changed project-relative files in `touched_files`. Ambiguous ownership is `needs_operator`; never guess across routes or edit `dist/`.

### Step 3: Apply And Classify

Apply bounded source edits while preserving component-first architecture and data separation. Record exactly one established disposition per annotation: `applied_design`, `applied_content`, `needs_operator`, `out_of_scope`, or `already_applied`. Only the first two authorize Lens closure. Keep `affected_files` as the sorted unique union of files actually modified by this round.

### Step 4: Verify Before Proof

Run the project's declared Astro production build and the focused regression gates implicated by `affected_files`. Confirm the built routes corresponding to every applied entry contain the intended change and that source/dist contain no Lens widget injection. Any build or regression failure halts without appending proof.

### Step 5: Atomic Manifest Append Last

Only after Step 4 succeeds, atomically append one round to the existing `applied-annotations-v1` manifest (or create it when absent) beside the site's durable review artifacts. Each entry carries the annotation id, shared fingerprint, disposition, `base_file`, `page_scope`, and `touched_files`. Write via temp file plus rename. Report that path as `applied_annotations_path` and the exact sorted project-relative `affected_files` for `review_deploy`. Never stage, commit, push, or resolve Lens here; those operations belong to the deploy and connector skills.

## Return

```text
DONE
Log: [handoff.outputs.log_path]
```
