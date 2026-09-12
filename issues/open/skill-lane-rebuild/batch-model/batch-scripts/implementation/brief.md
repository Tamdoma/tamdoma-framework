# Implementation brief: batch-scripts

## 1. Goal

Deliver the four shared batch scripts under `.claude/skills/_shared/scripts/` plus the probe skill fixture, per `../plan.md` decisions D1–D13. Two delegated units: brief-1 (handoff + sync scripts, tests, write-content cleanup), brief-2 (fork-concurrency probe).

## 2. Acceptance criteria

From `../brief.md` done-criteria, verbatim:

1. `make-batch-handoffs.sh <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` writes one valid handoff JSON per batch in the handoff-contract-slim shape, units carrying unit_id, unit_type, path and any per-unit keys the manifest holds. Objective text is passed through the environment, not `awk -v`. Verified with `validate-handoff.ts` on a fixture manifest.
2. `make-repair-handoffs.sh <repairs-yaml-or-json> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` writes handoffs whose units carry `repair: {kind, items}` and no spec path. A batch handoff may mix full and repair units.
3. `sync-manifest.sh <manifest>` derives the output dir from the manifest's own directory (or a `output_dir` key inside it), marks a unit complete when its file exists, pending otherwise, never in_progress. A fixture test asserts a wrong extra argument is rejected.
4. `probe-fork-concurrency.sh` dispatches N trivial forked probe skills in one message, records start and end timestamps per fork, and reports the observed concurrency. It also dispatches two dispatcher forks that each fork two workers and reports whether more than 2 ran at once. The result line format is `fork-concurrency <date> <claude-code-version> flat=<n> nested=<n>`, appended to `learnings/LESSONS.md` by the operator. The first run's result is recorded in this leaf's log.
5. write-content/scripts/sync-manifest.sh is removed and write-content references the shared script.
6. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.

## 3. Read-first

- `../plan.md` (binding decisions D1–D13, exact handoff JSON shape)
- `../design.md`, `../brief.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/hooks/validation/validate-handoff-schema.ts` (envelope rules)
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` (batch_id / batch_assignments_path)
- `.claude/hooks/tests/test-inject-context.ts` + `.claude/hooks/tests/harness/test-harness.ts` (test pattern)
- D&R reference scripts: `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.claude/skills/write-content/scripts/{make-batch-handoffs.sh,make-repair-handoffs.sh,sync-manifest.sh}`
- `ponytail.md` in this skill folder

## 4. Units

- brief-1: `make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `sync-manifest.sh`, `test-batch-scripts.ts`, package.json `hooks:selftest` append, write-content reference updates + old script deletion.
- brief-2: `test-fork-probe` skill fixture, `probe-fork-concurrency.sh`, `test-fork-probe.ts`, package.json append.

## 5. Do-not

- Do not touch batch skill folders, `validate-parallel-execution.ts`, blueprints, or orchestrator docs — sibling leaves own them.
- Do not put units in `inputs.units` (D1) or emit `subroutines`/`libraries`/`outputs.ownership`/`outputs.deliverable_path` (validator rejects them).
- Do not attempt a live Skill dispatch for the probe — `skill-invocation-non-canonical` blocks it in this worktree (plan Limitation).
- Do not commit anything under `issues/` on the leaf branch.

## 6. Commands

Workers run: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` plus their own new test file directly (`bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/<file>`).

B runs `bun run hooks:selftest` after the last worker.

## 7. Done-when

All six done-criteria verified with pasted command output; code committed on the `batch-scripts` branch; leaf log records the probe first-run outcome (or its documented blocker).
