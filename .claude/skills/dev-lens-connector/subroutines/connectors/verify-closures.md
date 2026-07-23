---
name: connectors/verify-closures
parent_skill: dev-lens-connector
version: "1.0.0"
description: |
  Audit resolved Lens annotations against one supplied applied-annotations
  manifest and persist the deterministic two-set report without mutating Lens
  or durable review state.
handoff_output_mode: log-only
inputs:
  required:
    - key: deliverable_dir
      type: path
      description: "Mockup or built-site review folder supplying the audit context."
    - key: applied_annotations_path
      type: path
      description: "Applied-annotations manifest whose proof coverage is being audited."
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
bun run integration lens verify-closures --applied-annotations "<applied_annotations_path>"
```

The runner fetches `status=resolved`, sorts by annotation id, and writes `verify-closures.latest.json` under the integration's project-scoped scratch directory. The supplied manifest may come from the mockup refine producer or the built-site Astro producer; both use the same five dispositions and annotation fingerprint contract. `resolvedWithProof` carries the matching round-scoped `proofReference`. `resolvedWithoutSuppliedProof` means only that the supplied manifest does not prove that resolved annotation; it is not a finding of malicious or improper resolution.

### Final Step: Report

Report the artifact path and both counts. Do not copy the artifact into the deliverable directory and do not mutate review state.

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
