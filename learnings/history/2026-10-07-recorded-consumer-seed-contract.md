# Case: recorded consumer runs fail on workspace path rules, not the code under test

**Evidence.** `shape-batch-retire` (2026-10-07): the first live `run-shape-inline-trace.ts` recording was refused three times before one ran to completion:

1. `outputs.deliverable_dir` missing — `validate-handoff-schema` requires it for non-`log` output-type skills.
2. Handoff `output_path` pointed into a directory that did not exist — the resolver refuses nonexistent input paths.
3. Writes to `deliverables/trace/components/` were refused because the segment after `deliverables/` must be a known agent name (`design`, `writing`, `development`...), not the workspace slug; deliverables also need the `[category]/[skill]/[project]/` depth, and logs need `logs/[category]/[skill]/[YYYY-MM-DD]-[task].md`.
4. The seeded workspace had `.spec/workspaces/trace/` but no `.spec/orchestrator/state.md` with `workspace:` — `paths.activeWorkspace()` returned null, so every runtime-path write was refused as "no workspace is active".

**Learning.** A consumer-seeding script that shells a real `claude -p` child inherits the same write-guard and handoff-schema rules as production. Seed the minimum viable harness, in this order: root `.spec/orchestrator/state.md` with `workspace: <name>` first; then `deliverable_dir`, existing `output_path`, and paths that satisfy `deliverables/[agent]/[skill-dir]/[project]/` and `logs/[category]/[skill]/[date]-[task].md`. Each layer fails the Skill call before the skill's own logic is reached, so a run that never produced artifacts is a seed-contract bug, not evidence about the code being traced.
