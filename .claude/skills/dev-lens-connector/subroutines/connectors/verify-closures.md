---
name: connectors/verify-closures
parent_skill: dev-lens-connector
version: "1.0.0"
description: |
  Audit resolved Lens annotations against one supplied applied-annotations
  manifest and persist the deterministic two-set report without mutating Lens
  or durable review state.
inputs:
  required:
    - key: deliverable_dir
      type: path
      description: "Mockup or built-site review folder supplying the audit context."
    - key: applied_annotations_path
      type: path
      description: "Applied-annotations manifest whose proof coverage is being audited."
  optional:
    - key: served_url
      type: string
      description: "Built-site review only: the served page URL to report literal presence against. Report-only; never changes a partition."
    - key: content_dir
      type: path
      description: "Mockup review only: the writer folder refine received as `content_path`; required when an `applied_content` entry pairs `final.html` with a writer file."
outputs:
  - key: closure_audit
    type: path
    description: "Integration-owned verify-closures.latest.json audit artifact."
---

# Subroutine: connectors/verify-closures

## Purpose

Read the currently resolved Lens annotations and partition them by proof coverage in the supplied manifest. This is a read-only audit: it needs no operator write confirmation and never changes Lens status or `_lens-review/` state.

## Process

### Step 1: Validate Inputs

Require both `deliverable_dir` and `applied_annotations_path` from the current handoff. The deliverable directory identifies the review context; the manifest is consumed read-only.

### Step 2: Run The Audit

```bash
bun run integration lens verify-closures --applied-annotations "<applied_annotations_path>" --deliverable-dir "<deliverable_dir>"
```

The runner fetches `status=resolved`, sorts by annotation id, and writes `verify-closures.latest.json` under the integration's project-scoped scratch directory. The supplied manifest may come from the mockup refine producer or the built-site Astro producer; both use the same five dispositions and annotation fingerprint contract. It partitions every resolved annotation into exactly one of four sets, each carrying its own fixed `meaning` string:

- `resolvedWithSubstantiatedProof` — evidence supplied and every assertion holds against the named local evidence files.
- `resolvedWithUnsubstantiatedProof` — evidence supplied but an assertion does not hold. This is the finding the audit exists to surface, and each member carries the failing typed code and its detail.
- `resolvedWithUnverifiableProof` — the proving round predates the `edit_evidence` contract, so it cannot be substantiated either way. A legacy round is not a lie and is never reported as clean.
- `resolvedWithoutSuppliedProof` — the supplied manifest does not prove that resolved annotation at all; it is not a finding of malicious or improper resolution.

For a built-site review, append `--served-url "<served_url>"` when the handoff supplies it. The audit then carries a report-only `servedSurface` array listing which asserted literals it found on the fetched page. The audit assigns annotations to partitions using the named local evidence files.

For a mockup review, append `--content-dir "<content_dir>"` when the handoff sets it. For `applied_content`, the audit checks rendered evidence under `--deliverable-dir` and writer evidence under `--content-dir`. Each asserted-present literal must occur in at least one file under each root. The audit halts with `LENS_CLOSURE_PROOF_REQUIRED` naming `--content-dir` when an entry pairs the rendered mockup with a writer file and the flag is missing. Set `inputs.content_dir` to the folder refine received as `content_path` and re-dispatch.

This subroutine is outside the connector write lane by construction: `verify-closures` is not a member of `LENS_WRITE_COMMANDS`, so it needs no `--agent-acknowledged-write` gate. That asymmetry is deliberate — promoting a read-only audit into the write lane would impose an operator write confirmation on a command that changes nothing.

### Final Step: Report

Report the artifact path and all four counts. Do not copy the artifact into the deliverable directory and do not mutate review state.

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
