# Review A: selftest-green-and-blocking

Base: 1041e492db3b95d29946aa0674f2809d9f2160a3
Reviewed head: a12ecf265 fix(hooks-selftest-green): align fixtures so hooks:selftest exits 0
Debate: no — no positions/rebuttal artifacts expected or present.

## Diff scope

Three files, 4 insertions, 1 deletion:

- `.claude/workspaces/website/blueprints/local-business-website.md`: `actor: system` → `actor: user` on `info-gathering` only (D1). `subroutines: [batch/batch-writer]` on `content-writing-execution` unchanged. No other byte changed.
- `.claude/hooks/tests/test-parallel-execution-mandate.ts`: batch-route skip on the dispatch assertion only, with the required one-line reason comment (D2). `affectedPhases` name assertion unchanged; `content-writing-execution` still in `WEBSITE_UNIT_EXECUTION_PHASE_NAMES`; advertising `mockups` subroutine assertion still runs (mockups has no `batch/` entries, so the skip does not reach it).
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts`: one added binding `'dev-build-astro/phases/font-setup.inputs.required.project_path'` in sorted position between `environment-check` and `plugin-dependency-setup` entries (D3).

D4 verified in the registered checkout: `issues/config.yaml` has `selftest: bun run hooks:selftest` under `checks`, `advisory` key removed, `test`/`test_changed` byte-identical. Edited there per the brief's B-ownership; leaf branch correctly carries no `issues/` path.

D5 holds: no hook source in the diff.

No AREA.md files in the diff; area check not applicable.

## Verification evidence

Run from worktree root against head a12ecf265:

- `test-phase-actor.ts`: 19 passed, 0 failed
- `test-user-phase-gate.ts`: 15 passed, 0 failed
- `test-parallel-execution-mandate.ts`: 16 passed, 0 failed
- `test-input-manifest-vocabulary.ts`: 21 passed, 0 failed
- `AKROGON_BASE=1041e492db3b95d29946aa0674f2809d9f2160a3 bun run hooks:parity && bun run contracts:verify`: exit 0 (34 parity tests pass; contracts ok, pre-existing warnings only)
- `bun run hooks:selftest`: exit 0, 86 test files, zero failures (rerun because the blueprint is a shared fixture consumed by ~25 test files)

## Acceptance criteria

1. `actor: user` on `info-gathering`, `batch/batch-writer` stays — holds.
2. Phase-actor and user-phase-gate pass, assertions unchanged — holds.
3. Batch-route skip on dispatch assertion only, reason comment present, all other phases still dispatched — holds.
4. Reviewed list has the font-setup binding and no other delta — holds.
5. `hooks:selftest` exit 0; parity and contracts exit 0 — holds.
6. `issues/config.yaml` selftest under checks, no advisory, test/test_changed identical — holds in registered checkout.

## Findings

None. No Fix, no Nits.

## Verdict

ready

## Merge evidence

Rebased onto `origin/main` at `d9116efc8` (new commits since base; clean rebase, no conflicts). Post-rebase head: `c7959ead0`. Refreshed `AKROGON_BASE=d9116efc8f2dc75cb71a3548e7c003942f24685f`.

Post-rebase checks, all exit 0:

- `bun run hooks:parity`: 34 passed, 0 failed
- `bun run contracts:verify`: ok, pre-existing warnings only
- `bun run hooks:selftest`: exit 0, 86 test files, zero failures

No advisory checks configured.
