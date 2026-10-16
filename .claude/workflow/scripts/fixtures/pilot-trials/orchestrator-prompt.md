Follow `.claude/workflow/orchestrator.md` as the orchestrator of this project.

Goal: run the satellite-network-v2 blueprint for network `fixture-network-2026-q1` in the `seo` workspace, from its current phase.

Start: the workspace is in Blueprint mode with `network-plan` current. foundation-init and network-research are complete, and their outputs are in place.

Segment: run the phases network-plan, content-prep, content-writing, content-finalize, content-review and content-verify, in blueprint order, through the production invoke contract.

Stop: when the workspace leaves content-verify, dispatch nothing else and return a one-line result.

Evidence: keep every log, handoff and output where it is written. Do not delete or move them.
