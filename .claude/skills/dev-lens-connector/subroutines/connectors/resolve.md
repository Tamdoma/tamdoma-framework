---
name: connectors/resolve
parent_skill: dev-lens-connector
version: "1.0.0"
description: |
  Consume the refine round's _applied-annotations.json manifest, collect one
  explicit operator confirmation covering the enumerated id set, dispatch N
  single-id guarded resolves, and record per-id outcomes with a
  continue-then-HALT partial-failure contract.
inputs:
  required:
    - key: deliverable_dir
      type: path
      description: "Review deliverable folder owning mockup or built-site state."
    - key: applied_annotations_path
      type: path
      description: "Producer-owned applied-annotations manifest; read-only input."
    - key: annotations_path
      type: path
      description: "Durable `round-NNN/annotations.json` copy-out the producer consumed; the fingerprint is recomputed from it."
  optional:
    - key: resolve_confirmed
      type: boolean
      description: "Explicit operator confirmation covering the enumerated id set."
    - key: confirmed_ids
      type: array
      description: "The id set the operator confirmed; must equal the enumerated set when present."
    - key: served_url
      type: string
      description: "Built-site review only: the served page URL to report literal presence against. Report-only; never blocks."
    - key: content_dir
      type: path
      description: "Mockup review only: the writer folder refine received as `content_path`; required when an `applied_content` entry pairs `final.html` with a writer file."
outputs:
  - key: resolve_state
    type: path
    description: "`_lens-review/round-NNN/resolve.json` with per-id outcomes."
---

# Subroutine: connectors/resolve

## Purpose

Close the loop in Lens: resolve the annotations a refine round actually applied. The runner refuses `resolve` without exactly one `--id` and `--agent-acknowledged-write true` per dispatch, so batch resolution is by construction a skill-side loop — one operator confirmation covering the enumerated id set, then N single-id dispatches with per-id outcome recording. Never "optimize" this into a direct batch PATCH. This is a leaf-static executable subroutine.

## Process

### Step 1: Manifest Consumption (Read-Only, BLOCKING)

Read `applied_annotations_path`. Absent or unreadable → `HALT: MISSING_APPLIED_ANNOTATIONS` naming the session's producer: design-create-mockup `phases/whole-skill-mockup-refine` for mockup review or dev-build-astro `targeted/apply-site-annotations` for built-site review. Consume the manifest without mutation. Enumerate the resolvable id set from the latest round block's entries with disposition `applied_design` or `applied_content`. Entries with `needs_operator`, `out_of_scope`, or `already_applied` are never resolved by this subroutine.

### Step 2: Single Batch Confirmation (BLOCKING)

Without `handoff.inputs.resolve_confirmed: true`, report the enumerated id set (id, disposition, comment excerpt) and `HALT: RESOLVE_CONFIRMATION_REQUIRED` — the operator reviews the enumeration and re-invokes with `resolve_confirmed: true`. When `confirmed_ids` is present it must equal the enumerated set exactly; any difference (the manifest changed between enumeration and confirmation) is `HALT: RESOLVE_CONFIRMATION_REQUIRED` reporting both sets. One confirmation covers the whole batch; there is no per-id confirmation.

### Step 3: N Single-Id Guarded Dispatches (Continue-Then-HALT)

For each confirmed id, in manifest order:

```bash
bun run integration lens resolve --id <id> --applied-annotations "<applied_annotations_path>" --deliverable-dir "<deliverable_dir>" --annotations-snapshot "<annotations_path>" --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"
```

For a built-site review, append `--served-url "<served_url>"` when the handoff supplies it. The runner then reports which asserted literals it found on the fetched served page, in the resolve payload under `servedSurface`. That report never blocks: an unreachable host, a non-2xx response, and a failing literal are all recorded and the resolve outcome is unchanged.

For a mockup review, append `--content-dir "<content_dir>"` when the handoff sets it.

`annotations_path` is the durable `<subject-review-dir>/round-NNN/annotations.json` copy-out that `connectors/pull` writes. Never pass `.temp/integrations/lens/<project-id>/annotations.latest.json`: the runner overwrites it on every run, so round N-1's snapshot is already destroyed by the time this subroutine reads it.

Record the per-id outcome (`resolved` with the runner-returned `proofReference`, or the failure's `LensHttpError` status/code/message) and CONTINUE through failures — a mid-batch failure (expired token, transient 5xx) must not leave the remainder undispatched and Lens half-resolved silently.

The runner returns a typed halt code when evidence is missing or fails validation. Use the code and its detail to choose the remedy.

- `LENS_CLOSURE_EVIDENCE_MISSING` — the entry carries no `edit_evidence`. Re-run the producing subroutine (design-create-mockup `phases/whole-skill-mockup-refine` or dev-build-astro `targeted/apply-site-annotations`) so the round emits it. Hand-editing the manifest is never the remedy.
- `LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT` — an asserted-present literal is missing from the named files under a required root. For mockup content, it must occur in at least one file under each root. Check the paths in the error detail and re-apply the edit on the affected surface before re-running the producer round.
- `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT` — an asserted-absent literal still occurs in a named file. The replaced original survives on at least one surface; finish the replacement, then re-run the producer round.
- `LENS_CLOSURE_EVIDENCE_UNREADABLE` — a named evidence file is missing or is not valid UTF-8. Correct `deliverable_dir`, `content_dir`, or the evidence paths, then re-run the producer round.
- `LENS_CLOSURE_PROOF_INVALID` naming `replacements` for a retired single-pair mockup manifest — report [Pre-upgrade mockup recovery](#pre-upgrade-mockup-recovery). Leave the mockup, manifest and writer files in place.
- `LENS_CLOSURE_PROOF_REQUIRED` naming `--content-dir` — an `applied_content` entry pairs the rendered mockup with a writer file and the handoff carries no `content_dir`. Set `inputs.content_dir` to the folder refine received as `content_path` and re-dispatch. Never move the writer file into the deliverable or edit the manifest.

Idempotent re-run: proof validation is mandatory on every attempt. A 2xx replay is success. Every non-2xx replay remains a typed failure unless one exact already-resolved response code is live-verified and added with a fixture; never classify by message substring or broad 4xx status.

### Pre-upgrade mockup recovery

Appending a round leaves the rejected round in the manifest. Restart from round 1 in a separate copy of the workspace.

1. Locate the original chosen variant with its accepted review and assets, the matching pre-refine writer files and manifest, and the saved annotation snapshots for every round through the one being recovered. The current writer page may already contain the replacements, and a new pull can omit closed annotations. If any required input is missing or its version cannot be matched, keep the active artifacts in place and stop.
2. Start the copy with those inputs and no `final.html` or `_applied-annotations.json` beside the variant. Replay the saved snapshots in round order using refine and writer sync for each round. Use the original variant for round 1 and the rebuilt `final.html` for subsequent rounds.
3. Check coverage and closure evidence on both rebuilt surfaces. Compare the result with the active files to confirm all intended edits, including later writer changes, are preserved. If the checks or comparison fail, keep the active artifacts in place and report the mismatch. Once verified, hand the rebuilt artifacts and the corresponding saved snapshot back to the normal review flow. Never hand-edit the manifest.

### Step 4: Per-Id Outcomes Write

Through the review-state variant's round-artifact writer, write `round-NNN/resolve.json` — the facts this subroutine owns: the confirmed id set, per-id outcomes including each successful runner-returned `proofReference`, and the counts. Reference `applied_annotations_path`; never duplicate the manifest's dispositions outside those proof references. Atomic write; no secret values.

### Step 5: Terminal HALT On Partial Failure

After the full batch: when every id resolved, report the counts and finish. When any id failed, `HALT: LENS_RUNNER_COMMAND_FAILED` naming the failed ids explicitly. A retry revalidates proof for every id and every non-2xx remains a typed failure unless one exact already-resolved response code is live-verified and added with a fixture.

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
