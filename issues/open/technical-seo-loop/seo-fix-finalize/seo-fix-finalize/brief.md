# Brief: seo-fix-finalize

## What

Rewrite the `consumption-finalize` phase intent in `.claude/workspaces/website/blueprints/technical-seo-fix.md` so the step reports the consumption outcome to the operator at its checkpoint, naming where each part already lives (applied files in the apply log, PASS in the verify log, deferred items in `execution-plan.md`, the consumer folder `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/`), and asks for no write to `logs/` or a "workspace run state".

## Why

The intent asks a `skill: manual` step to write a log. The write guard (`validate-orchestrator-work.ts`, logs branch) admits only registered skill names, so every run is refused and the agent invents a file elsewhere (#926).

## Done-criteria

1. The `consumption-finalize` intent asks the main session to write nothing under `logs/` and no "workspace run state"; it tells the step to report the outcome at the checkpoint from the apply log, the verify log and `execution-plan.md`. Proof: an assertion beside the existing `consumption-finalize` checks in `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` that the section holds neither `run state` nor a `Record ... logs` instruction, failing on today's text and passing after; the read of the apply and verification logs stays (B).
