# .claude/workflow area

## Commands

- `bun run contracts:verify` checks workflow contracts.
- `bun run docs:classify-merge` and `bun run docs:check-merge-recipe-coverage` self-test the merge docs scripts.
- `bun run hooks:git-drain` drains the git executor queue.
- `bun run issues:pull-init-payload` pulls `issues/.scripts/` from the upstream payload.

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
- Merge-time docs review is triggered by `.claude/workflow/scripts/classify-merge-for-docs-review.ts` from the diff and commit message.
- Fixtures under `.claude/workflow/fixtures/tamdoma-merge-issue/` are transcripts consumed by the recipe coverage check.

## See also

- `.claude/workflow/spec.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/hooks/AREA.md`
