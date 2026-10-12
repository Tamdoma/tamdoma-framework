# Implementation report: spec-restore

Base: `83e0a1a21c774425d61b92464c2feeb393702383` (AKROGON_BASE)
Head: `2738f1fe4ac7ebc9ae92cbc7eb70c587dce3364f` (branch spec-restore)

## Changed files and reasons

- `.claude/hooks/infrastructure/paths.ts` — `setTestSpecRoot` returns `() => void` restore that re-assigns the captured previous `TAMDOMA_TEST_SPEC_ROOT` or deletes it when absent, then resets the workspace cache; `resetTestSpecRoot` deleted (plan D1, D2).
- 11 former `resetTestSpecRoot` callers migrated to the captured restore in the same commit per plan D3/D4:
  - `.claude/hooks/tests/context-paging-walk.test.ts` — `restoreSpecRoot ??=` at both set sites; `afterAll` calls it.
  - `.claude/hooks/tests/deliverable-verification.test.ts` — same; `origSpecRoot` const removed.
  - `.claude/hooks/tests/frontmatter-fence-closure.test.ts` — restore captured before `try`, called in `finally`.
  - `.claude/hooks/tests/session-lease-held.test.ts` — restore per `beforeEach`; `PRELOAD_SPEC_ROOT` removed.
  - `.claude/hooks/tests/slot-render-fit.test.ts` — restore captured in `beforeAll` (dynamically copied module); reset binding removed.
  - `.claude/hooks/tests/spec-sandbox-paths.test.ts` — setter test uses the returned restore; `delete` added before the set so its absent-case assertions stay true; self-match guard literal concatenated.
  - `.claude/hooks/tests/validation-profile.test.ts` — `envWithLogDispatch` captures restore, calls it in `finally`; `previousSpecRoot` removed.
  - `.claude/workspaces/seo/satellite-network/test/v2-{bindings,close-order,parallel,resume}.test.ts` — restore captured in `beforeAll`, called in `afterAll`; `previousSpecRoot` removed from v2-resume.
- `.claude/hooks/tests/paths.test.ts` — local `setTestSpecRoot` annotation updated to `() => void` return (D5).

## Commits

- `a5e672a20` test(spec-restore): pin restore-return contract and no-reset export (planning, intended reds)
- `616ae24b3` fix(spec-restore): setTestSpecRoot returns restore; resetTestSpecRoot removed (worker U1, cherry-picked; one commit, 13 files, 12 `Test-Change:` trailers)
- `2738f1fe4` test(spec-restore): build absence-guard literal without self-matching (lesson 2026-09-27)

## Criterion proof

1. **No exported remover, no `resetTestSpecRoot` caller outside issues/.** `grep -rn "resetTestSpecRoot" --include="*.ts" .claude/` → 0 hits (all extensions). Test `paths exports no API that removes the spec override` green. The only `delete` of the var in framework code is the restore's `previous === undefined` branch (required by criterion 2); pre-existing inline save/delete/restore in test files and proof scripts is design-excluded and unchanged.
2. **Restore returns previous value (set and absent cases).** `bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts` → 10 pass, 0 fail — both restore cases green.
3. **Fresh checkout ends without `.spec`.** `git clone file:///home/ivan/Work/infra/tamdoma/framework /tmp/spec-restore-fresh`, checkout `2738f1fe4`, `bun install --frozen-lockfile`, `bun run hooks:selftest` → 3547 pass, `bun run test:satellite-network` → 74 pass, `test ! -e .spec` → pass. (~4.3 min selftest + ~0.5 min v2.)

## Commands run

| Command | Result |
|---|---|
| `bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts` | 10 pass, 0 fail |
| `bun run hooks:selftest` (lane, via `selftest` check) | 3547 pass, 0 fail, 243s |
| `bun run test:satellite-network` (fresh clone) | 74 pass, 0 fail, 27s |
| check `parity` | 23 pass, 0 fail |
| check `contracts` | `contracts: ok` (pre-existing warnings only) |
| check `test` | parity 23 pass + contracts ok |
| check `test_changed` | parity 23 pass + contracts ok |
| check `selftest` | 3547 pass, 0 fail |
| check `cheap` | exit 0 (info-level lint warnings only) |
| `bun run hooks:typecheck` (worker) | clean |

## Deviations from plan

- Worker additionally deleted `process.env[TEST_SPEC_ROOT_ENV]` inside the pre-existing `setter normalizes…` test before its set call, so that test's kept absent-case assertions remain true after `resetTestSpecRoot`'s removal. Judged a correct minimal migration (matches plan D4's "keep assertions").
- A self-match fix: the export-absence guard literal was concatenated so the criterion-1 grep does not self-hit (committed `2738f1fe4` with `Test-Change:` trailer).
- Criterion-3 proof additionally ran `bun run test:satellite-network` in the fresh clone beyond the brief's `hooks:selftest`, covering the 4 v2 callers.

## Known limitations

- None. No env vars, grants or operator actions were required.

## Unverified criteria

- None.
