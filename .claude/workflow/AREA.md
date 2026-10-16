# .claude/workflow area

## Commands

- `bun run contracts:verify` checks workflow contracts.
- `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --kind measured|probe --revision <R>` runs one pilot trial: an orchestrator session over network-plan to content-verify from `scripts/fixtures/pilot-trials/snapshot/`, closed by `scripts/trial-segment-guard.ts`, writing `run-ledger.jsonl` and `trial-receipt.json`.

## Key files

- `.claude/workflow/orchestrator.md` is the orchestrator contract read on session start.
- `.claude/workflow/orchestrator/handoff-schema.md` defines handoff fields.
- `.claude/workflow/orchestrator/startup.md` and `.claude/workflow/orchestrator/state-and-modes.md` define resume and mode state.
- `.claude/workflow/state-machine.json` is the lifecycle state machine.
- `.claude/workflow/skill-dependencies.yaml` is generated, never hand-edited.
- `.claude/workflow/scripts/contracts-verify.ts` backs `contracts:verify`.
- `.claude/workflow/templates/workspace-state-template.md` seeds workspace state.

## Non-obvious patterns

- Runtime state lives under `.spec/workspaces/<workspace>/`, which the framework repo never tracks.
- Orchestrator modules under `.claude/workflow/orchestrator/` are read on demand by phase, not all at startup.

## See also

- `.claude/workflow/spec.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/hooks/AREA.md`
