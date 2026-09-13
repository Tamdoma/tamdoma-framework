# Review B: activate-before-scaffold

Base: 786aead6e0516fe5179605fb257bfde36dfab394
Reviewed head: d7a0e2c0ace7452276d3c8f51c785439a2baddd5

## Findings

None.

## Assessment

- Criterion 1: `admin-activate-workspace/SKILL.md` Process now sets `workspace: <name>` (step 3) before the `/.spec/workspaces/<name>/` runtime-state step (step 4). Verified in the committed diff; renumbering is consistent and the added clause states the hook constraint accurately.
- Criterion 2: `activate-before-scaffold.test.ts` replays sentinel + `orchestrator/state.md`, `orchestrator/handoffs/seed.json`, `deliverables/administration/.gitkeep`, `logs/administration/.gitkeep` through `decideSpecPath` with `null` and `'seo'` active; all allowed. Paths verified against live `decideSpecPath` behavior (bare-dir `.gitkeep` and `handoffs/.gitkeep` are blocked shapes; the chosen shapes are the legal ones).
- Criterion 3: old-order tests assert the first workspace write is blocked with `null` (no active workspace) and `'seo'` (cross-workspace). Both fail if the hook stops enforcing the namespace rule, so the test exercises the hook.
- Criterion 4: `bun run hooks:selftest` 1320 pass / 0 fail; `bun run skills:scan` compliant=79 failures=0 (run during implementation; diff unchanged since).
- Re-verified: `bun test --isolate ./.claude/hooks/tests/activate-before-scaffold.test.ts` → 4 pass, 0 fail.
- No AREA.md files in the diff; no doc/index pointers affected. No mocks of the unit under test; `decideSpecPath` is the real validator.

## Verification evidence

- `git show d7a0e2c0 --stat`: 2 files, 66 insertions, 4 deletions; worktree clean.
- `bun test --isolate ./.claude/hooks/tests/activate-before-scaffold.test.ts`: 4 pass, 0 fail, 12 expect() calls.

## Verdict

ready
