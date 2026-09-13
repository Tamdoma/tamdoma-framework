# Plan: activate-before-scaffold

Debate off (`debate: 'no'`); synthesized directly from brief and locked design.

## Decisions

- D1: In `.claude/skills/admin-activate-workspace/SKILL.md` Process, move the sentinel step (current step 6, "Set `workspace: <name>` in `/.spec/orchestrator/state.md`") to immediately after step 2, before the runtime-state step. New order: validate/resolve → placement metadata → sentinel → runtime state under `/.spec/workspaces/<name>/` → named artifact root → global rule → return. Mechanism: `decideSpecPath` builds workspace patterns only for the active workspace, and `workspaceNamespaceViolation` blocks `.spec/workspaces/<name>/` writes when the sentinel is unset or names another workspace; `ensureSpecExists` seeds workspace dirs only when `isWorkspaceScoped()`.
- D2: Add one clause to the moved sentinel step stating the constraint ("before any `/.spec/workspaces/<name>/` write; the spec-path hook admits workspace runtime paths only for the active workspace"). No other prose implies the old order; Ownership, When To Use, and Acceptance Criteria are order-neutral. Checklist items stay valid.
- D3: New test file `.claude/hooks/tests/activate-before-scaffold.test.ts`, modeled on `validate-spec-path.test.ts`: `createTempProjectRoot` in `beforeAll`, `require('../validation/validate-spec-path')` after env binding, `project.cleanup()` in `afterAll`. No fixture files needed: `decideSpecPath` is pure, and `loadKnownAgents` falls back to the built-in category list when the temp root lacks `orchestrator.md`.
- D4: Replay constants. Sentinel write = `.spec/orchestrator/state.md` (root lane, allowed under any workspace state). Workspace writes = `orchestrator/state.md`, `orchestrator/handoffs/<name>.json` (the only hooked write shape under `handoffs/`), `deliverables/administration/.gitkeep`, `logs/administration/.gitkeep` (bare-dir `.gitkeep` is blocked as malformed; category-scoped is the legal placeholder; `administration` matches the owning skill's `admin` prefix). Verified against live `decideSpecPath`.
- D5: Four tests. (a) Ordered sequence, fresh project: sentinel with workspace `null`, then all workspace writes with `'website'` — every call allowed. (b) Ordered sequence, switching: sentinel with `'seo'` allowed, then workspace writes with `'website'` allowed. (c) Old order, fresh project: first workspace write with `null` blocked. (d) Old order, `'seo'` active: first workspace write with `'seo'` blocked as cross-workspace. (c)+(d) satisfy done-criterion 3 and prove the test exercises the hook.
- D6: Workspace name `website`, previously-active `seo` — consistent with existing fixtures.

## Open limitation

- L1: Directory creation (`mkdir`/`ensureDirExists`) is not hook-mediated — `classify-spec-bash-mutation` only covers `tee`, `cp`, `mv`, and redirections — so the test represents each scaffolded directory by the first file-write shape the hook admits for it. The ordering guarantee holds because every hooked workspace write requires the sentinel.

## Read-first

- `issues/open/workspace-bootstrap-writes/activate-before-scaffold/brief.md`
- `issues/open/workspace-bootstrap-writes/activate-before-scaffold/design.md`
- `.claude/skills/admin-activate-workspace/SKILL.md` (owned surface, Process steps 1-7)
- `.claude/hooks/validation/validate-spec-path.ts` (`decideSpecPath`, `workspaceNamespaceViolation`, `buildValidSpecPatterns`)
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` (workspace seeding gated on `isWorkspaceScoped()`)
- `.claude/hooks/tests/validate-spec-path.test.ts` (harness pattern to mirror)
- `.claude/hooks/tests/harness/temp-project-root.ts` (`createTempProjectRoot`)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`MUTATION_COMMANDS` — why mkdir is unhooked)

## Interfaces

None new. Test uses `decideSpecPath` from `../validation/validate-spec-path` and `createTempProjectRoot` from `./harness/temp-project-root`.

## Checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/skills/admin-activate-workspace/SKILL.md` | Move sentinel step before runtime-state step; renumber Process list | Done-criterion 1 |
| 2 | `.claude/skills/admin-activate-workspace/SKILL.md` | One-clause hook-constraint reason on the sentinel step; confirm no prose implies old order | Done-criterion 1 |
| 3 | `.claude/hooks/tests/activate-before-scaffold.test.ts` | Ordered-sequence tests: fresh project and switching from another workspace, all writes allowed | Done-criterion 2 |
| 4 | `.claude/hooks/tests/activate-before-scaffold.test.ts` | Old-order tests: first workspace write blocked with no active workspace and with a different active workspace | Done-criterion 3 |
| 5 | — | `bun test --isolate ./.claude/hooks/tests/activate-before-scaffold.test.ts` exits 0 | Done-criteria 2, 3 |
| 6 | — | `bun run hooks:selftest` exits 0 | Done-criterion 4 |
| 7 | — | `bun run skills:scan` exits 0 | Done-criterion 4 |

## Acceptance criteria

1. In `admin-activate-workspace/SKILL.md`, the step that sets `workspace: <name>` precedes the step that creates `/.spec/workspaces/<name>/` files.
2. The hook test replays the ordered sequence (sentinel write, then `orchestrator/state.md`, `orchestrator/handoffs/`, `deliverables/`, `logs/` under the workspace) through `decideSpecPath` with no active workspace and with a different active workspace, and every write is allowed.
3. The same test replays the old order and asserts the first runtime write is blocked.
4. `bun run hooks:selftest` exits 0 and `bun run skills:scan` exits 0.

## Verification

- `bun test --isolate ./.claude/hooks/tests/activate-before-scaffold.test.ts` — exit 0 (note the `./` prefix; bare path is a name filter that runs zero tests green).
- `bun run hooks:selftest` — exit 0.
- `bun run skills:scan` — exit 0.

## Dependencies

None. Sibling leaf `template-write-procedure` owns `admin-project-init`; excluded here.
