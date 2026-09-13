# Implementation brief: activate-before-scaffold

## 1. Goal

Reorder `admin-activate-workspace` so the root sentinel (`workspace: <name>` in `/.spec/orchestrator/state.md`) is written before any `/.spec/workspaces/<name>/` write, and add a hook test proving the ordered sequence passes `decideSpecPath` while the old order is blocked. Plan decisions D1-D6.

## 2. Acceptance criteria

1. In `.claude/skills/admin-activate-workspace/SKILL.md`, the step that sets `workspace: <name>` precedes the step that creates `/.spec/workspaces/<name>/` files.
2. A hook test replays the ordered write sequence (sentinel write, then `orchestrator/state.md`, `orchestrator/handoffs/`, `deliverables/`, `logs/` under the workspace) through `decideSpecPath` with no active workspace and with a different active workspace, and every write is allowed.
3. The same test replays the old order and asserts the first runtime write is blocked.
4. `bun run hooks:selftest` exits 0 and `bun run skills:scan` exits 0.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/workspace-bootstrap-writes/activate-before-scaffold/plan.md` (decisions D1-D6, replay constants)
- `.claude/skills/admin-activate-workspace/SKILL.md` (owned surface, Process steps 1-7)
- `.claude/hooks/tests/validate-spec-path.test.ts` (pattern to copy: `createTempProjectRoot`, `require` after env binding, `project.cleanup()`)
- `.claude/hooks/tests/harness/temp-project-root.ts`
- `.claude/hooks/validation/validate-spec-path.ts` (`decideSpecPath` signature: `(normalized: string, workspace: string | null) => { allowed, message }`)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

Two files, both in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/activate-before-scaffold`:

1. `.claude/skills/admin-activate-workspace/SKILL.md` — move the sentinel step (current step 6: "Set `workspace: <name>` in `/.spec/orchestrator/state.md`.") to immediately after step 2, before the runtime-state step; renumber the Process list; add one clause to the moved step: the sentinel must precede any `/.spec/workspaces/<name>/` write because the spec-path hook admits workspace runtime paths only for the active workspace. No other edits.
2. `.claude/hooks/tests/activate-before-scaffold.test.ts` — new file. Import `decideSpecPath` via `require` inside `beforeAll` after `createTempProjectRoot('activate-before-scaffold-')`. No fixture files needed; `loadKnownAgents` falls back to the built-in category list.

Replay constants (verified against live `decideSpecPath`):
- Sentinel: `.spec/orchestrator/state.md` — allowed under any workspace value.
- Workspace writes (workspace `'website'`): `.spec/workspaces/website/orchestrator/state.md`, `.spec/workspaces/website/orchestrator/handoffs/seed.json`, `.spec/workspaces/website/deliverables/administration/.gitkeep`, `.spec/workspaces/website/logs/administration/.gitkeep`.
- `handoffs/.gitkeep` and bare `deliverables/.gitkeep`/`logs/.gitkeep` are BLOCKED as malformed — do not use them.

Four tests:
- Ordered, fresh project: `decideSpecPath('.spec/orchestrator/state.md', null)` allowed; then each workspace write with `'website'` allowed.
- Ordered, switching: sentinel with `'seo'` allowed; then each workspace write with `'website'` allowed.
- Old order, fresh: `decideSpecPath('.spec/workspaces/website/orchestrator/state.md', null)` blocked.
- Old order, `'seo'` active: same path with `'seo'` blocked (cross-workspace).

## 5. Do-not, reasons and exceptions

- Do not edit `validate-spec-path.ts` or any hook code — design forecloses widening the hook; the skill follows the hook.
- Do not edit `admin-project-init` — owned by sibling leaf `template-write-procedure`.
- Do not create fixture files or directories in the test — `decideSpecPath` is pure; fixtures add nothing.
- Do not write anything under `issues/` in the worktree — issue artifacts live only in the registered checkout.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: hook widening and project-init are foreclosed by the locked design; purity keeps the test minimal; `issues/` writes break the implement→check gate. Exception: only a revised brief from B authorizes deviation.

## 6. Ordered steps

1. Write the test file first (criterion 2, 3). Run `bun test --isolate ./.claude/hooks/tests/activate-before-scaffold.test.ts` — expect green (the test pins hook behavior, which is already correct; it is not a fail-first bug test).
2. Edit `SKILL.md` Process order (criterion 1).
3. Re-run the test file and `bun run skills:scan`.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Changed-test command (run as work lands):

```
AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394 bun run hooks:parity && bun run contracts:verify
```

Plus the targeted check for the new file:

```
bun test --isolate ./.claude/hooks/tests/activate-before-scaffold.test.ts
```

## 8. Done-when, evidence and report

All four acceptance criteria hold; the new test file passes; changed-test command exits 0. Report pastes command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
