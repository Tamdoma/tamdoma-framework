# Brief-2: regression tests + checksums

## 1. Goal

Add the lost-update and renewal regression tests and the baseline-decision cases (plan D6–D8), then regenerate checksums as the last write.

## 2. Acceptance criteria

1. New test in `.claude/hooks/tests/hook-state.test.ts` runs two spawned children executing competing mutation families concurrently and asserts both `pending_log_reads` and `pending_halt` survive. It must fail on pre-change code — verify by checking the mechanism: pre-change, both children read state before the parent's lock barrier drops, and the second `writeHookState` drops `pending_log_reads` via `preserveStrictOwnedState`.
2. New tests assert a renewed pending-log entry survives a stale deletion observation, and a genuinely dead entry is still deleted (control).
3. New cases in `.claude/hooks/tests/pending-log-read.test.ts` reproduce these recorded baseline decisions exactly (seed = `tool_calls_since` before the rule's increment; the rule increments once, so observed `calls_since` = seed+1):

| entry kind | seed | decision | calls_since | kept |
|---|---|---|---|---|
| reported | 3 | WARN | 4 | 1 |
| reported | 4 | BLOCK | 5 | 1 |
| reported | 5 | BLOCK | 6 | 1 |
| in-flight | 3 | silent | — | 1 |
| in-flight | 4 | silent | — | 1 |
| in-flight | 5 | silent | — | 1 |
| dead | 3 | silent | — | 0 |
| dead | 4 | silent | — | 0 |
| dead | 5 | silent | — | 0 |

Warn lives on `result.warnings` (not `notices`); block on `result.blocks`; meta field is `calls_since`.
4. `bun test ./.claude/hooks/tests/hook-state.test.ts ./.claude/hooks/tests/pending-log-read.test.ts` green; full targeted list from brief-1 still green.
5. `bun .claude/hooks/scripts/generate-checksums.ts` runs as the last write; `git status` shows `.claude/hooks/checksums.json` updated and no other hook file modified after it.

## 3. Read-first list

- `.claude/hooks/tests/hook-state.test.ts` — lock-ownership describe (~:410) has `STATE_PATH`/`LOCK_PATH`/`cleanLock` and the existing spawned-writer test (~:501) to copy; pending-log-reconcile describe (~:1279) has `openWindow`/`writeLog` helpers.
- `.claude/hooks/tests/_concurrent-writer-helper.ts` — helper shape to copy.
- `.claude/hooks/tests/pending-log-read.test.ts` — `seedPending`, `seedWindow`, `writeLog`, `invocation`, `runRule` helpers already exist; reuse them.
- `.claude/hooks/tests/harness/temp-project-root.ts`, `harness/index.ts` — `TAMDOMA_TEST_SPEC_ROOT`, `resetHookState`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — new `commitPendingLogReadDeletions` export (from brief-1).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New file `.claude/hooks/tests/_locked-mutation-helper.ts`: reads `process.argv[2]`; `pending` → `setPendingLogRead('.spec/testing/logs/concurrent/pending.md')`; `halt` → `setPendingHalt({skill:'test-verify', missingInputs:['x'], reason:'r'})`. Import from `../infrastructure/hook-state`. Print `ready` on stdout BEFORE calling the mutation (so the parent can hold the lock until both children have started), then print a JSON result after.
- hook-state.test.ts, inside `describe('lock-ownership')`: new test `concurrent locked mutations preserve both fields`:
  1. `cleanLock()`; write baseline `{}` state to `STATE_PATH`.
  2. Parent creates `LOCK_PATH` with a foreign PID (`fs.writeFileSync(LOCK_PATH, '999999', {flag:'wx'})`).
  3. Spawn two `bun` children running the helper with `pending` and `halt`, env `TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec')`, cwd = repo root (copy the `runWriter` pattern from the existing test).
  4. Wait until both children have printed `ready`, then hold ~1.5s so both have executed their pre-mutation read, then `fs.unlinkSync(LOCK_PATH)`.
  5. Await both children; assert final state has `pending_log_reads['.spec/testing/logs/concurrent/pending.md']` AND `pending_halt` set.
  6. Clean up lock in a finally.
- hook-state.test.ts, inside `describe('pending-log-reconcile')`: renewal tests using `commitPendingLogReadDeletions` imported from `../infrastructure/hook-state-tracking`:
  - `renewed pending-log entry survives a stale reconciliation deletion`: `setPendingLogRead(path)`; capture `obs = {key: normalizePath(path), read_id: entry.read_id, set_at: entry.set_at}` from `readHookState(true)`; renew via `setPendingLogRead(path)` again; call `commitPendingLogReadDeletions([obs])`; assert `getAllPendingLogReads()` still has the entry with a different `read_id`.
  - `stale observation still deletes a genuinely dead entry`: same setup without renewal; assert entry deleted.
- pending-log-read.test.ts: add the 9 baseline cases from the table using existing `seedPending`/`seedWindow`/`writeLog`/`runRule`; assert decision (`blocks`/`warnings`/silent), `meta.calls_since` where present, and `getAllPendingLogReads().length` for kept count. Note: existing test asserts `result.notices.length === 0` for in-flight — keep it, and also assert `warnings` where the table says silent.
- Last step: `bun .claude/hooks/scripts/generate-checksums.ts`.

## 5. Do-not, reasons and exceptions

- Do not modify production code — brief-1 owns it; if a test exposes a defect, return a mismatch with the failing output.
- Do not edit existing test cases except where a recorded output requires it — name any such edit in the report.
- Do not hand-edit checksums.json — generate from committed bytes only.
- Do not write anything after generate-checksums.ts — it must be the last write.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B. Restated: production code, existing tests, checksum generation order are fixed; only a revised brief changes them.

## 6. Ordered steps

1. Write `_locked-mutation-helper.ts` and the lost-update test (criterion 1); run it green.
2. Write the renewal + control tests (criterion 2); run green.
3. Write the 9 baseline cases (criterion 3); run green.
4. Run the full targeted list (criterion 4).
5. Run `bun .claude/hooks/scripts/generate-checksums.ts` last (criterion 5).

Advisory: ~3 files, under 20 turns.

## 7. Commands

`AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity && bun run contracts:verify`

Targeted: `bun test ./.claude/hooks/tests/hook-state.test.ts ./.claude/hooks/tests/pending-log-read.test.ts`

## 8. Done-when, evidence and report

All new tests green with pasted output; checksums regenerated last; report names any existing-test edits.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
