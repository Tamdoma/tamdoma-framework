# Brief: activate-before-scaffold

## What
Reorder `.claude/skills/admin-activate-workspace/SKILL.md` Process so `workspace: <name>` is written to `/.spec/orchestrator/state.md` before any write under `/.spec/workspaces/<name>/` (today step 6 comes after step 3). Update the checklist and any prose that implies the old order. Add a test in `.claude/hooks/tests/` that replays the ordered write sequence against `validate-spec-path` on a fresh project (no active workspace) and on a project with a different active workspace, and asserts every write is allowed. Outcome: following the skill literally on a fresh project succeeds.

## Why
`validate-spec-path.ts:75` admits workspace runtime paths only once the sentinel names that workspace. Reproduced with a pure call: the runtime state path is blocked with no active workspace and allowed with the workspace set. The skill's written order fails on first activation and the worker had to reorder on its own.

## Operator inputs
None.

## Done-criteria
1. In `admin-activate-workspace/SKILL.md`, the step that sets `workspace: <name>` precedes the step that creates `/.spec/workspaces/<name>/` files.
2. A hook test replays the ordered sequence (sentinel write, then `orchestrator/state.md`, `orchestrator/handoffs/`, `deliverables/`, `logs/` under the workspace) through `decideSpecPath` with no active workspace and with a different active workspace, and every write is allowed.
3. The same test replays the old order and asserts the first runtime write is blocked, proving the test exercises the hook.
4. `bun run hooks:selftest` exits 0 and `bun run skills:scan` exits 0.
