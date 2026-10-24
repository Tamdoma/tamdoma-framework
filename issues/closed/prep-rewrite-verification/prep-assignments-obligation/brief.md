# Brief: prep-assignments-obligation

## What

The write-content prep route stops requiring `_batch-assignments.candidate.yaml` at completion and requires the published `_batch-assignments.yaml` instead. `prep/extract-unit-specs` drops the candidate from its `outputs_written`, and `prep/init-manifest`, the step that publishes the file, declares `[spec_path]/_batch-assignments.yaml` in its `outputs_written`. A prep run in rewrite mode (`inputs.rewrite_unit_ids`) and a full prep run that published its assignments both pass deliverable verification.

## Why

`collectRouteObligations` in `.claude/hooks/infrastructure/deliverable-verification.ts` turns every `outputs_written` entry of the prep route into an existence obligation. The candidate is a staging file: init-manifest renames it to `_batch-assignments.yaml` on a passing fit, removes it on refusal, and rewrite mode never writes it. So every correct prep run, rewrite or full, ends `VERIFICATION_FAILED` on the missing candidate (#338).

## Done-criteria

1. Deliverable verification of a write-content prep-route handoff carrying `rewrite_unit_ids`, over a spec directory that holds the published `_batch-assignments.yaml` and no `_batch-assignments.candidate.yaml`, passes with no failed obligation naming the candidate. On the base this case fails naming the candidate.
2. Deliverable verification of a write-content prep-route handoff without `rewrite_unit_ids`, over a spec directory that holds the published `_batch-assignments.yaml` and no candidate, passes.
3. Deliverable verification of a write-content prep-route handoff over a spec directory holding only `_batch-assignments.candidate.yaml` (no published file) fails, naming `_batch-assignments.yaml` as the missing obligation.
