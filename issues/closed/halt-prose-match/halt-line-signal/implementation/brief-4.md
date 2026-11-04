# Brief 4 — trial-ledger admittedOutcome on the matcher

Worktree: `/home/ivan/.akrogon/worktrees/framework/halt-line-signal-u4`

## 1. Goal

Convert `admittedOutcome` in `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` to `matchHaltSignal` for its HALT and `status: failed` branches while keeping its own whole-line `status: partial` / `result: FAILED|PARTIAL` branch. Plan decision D6. Prerequisite landed: `halt-signal.ts` from U1 (already cherry-picked onto your HEAD).

## 2. Acceptance criteria

1. `logFailed` becomes `matchHaltSignal(log) !== null || /^(?:status:\s*partial|result:\s*(?:FAILED|PARTIAL))\s*$/im.test(log)` — the `status: failed` alternative moves into the matcher; `status: partial` and `result: FAILED|PARTIAL` stay in the local regex.
2. No `HALT`- or `status:`-failed regex remains in the file; import `matchHaltSignal` from `../../../hooks/infrastructure/halt-signal` (same depth as the existing `../../../hooks/infrastructure/hash-canonical` import).
3. Every test in `.claude/hooks/tests/satellite-trial-ledger.test.ts` passes, including 'admittedOutcome signals: halt lines fail; halt prose does not' (`no-halt-prose`/`midline-halt` → `ok`, `halt-line`/`status-partial`/`result-failed`/`result-partial`/`status-failed` → `failed`).
4. The scan case for `satellite-trial-ledger.ts` inside `halt-signal.test.ts` passes (exactly one `status:`/`result:` literal remains, containing `partial`, `FAILED`, `PARTIAL`); other files' scan cases may stay red.

## 3. Read-first list

- `.claude/hooks/infrastructure/halt-signal.ts` — the matcher (already on your HEAD).
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` `admittedOutcome` (~line 160-190) and imports at top.
- `.claude/hooks/tests/satellite-trial-ledger.test.ts` — the new `admittedOutcome signals` test.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `satellite-trial-ledger.ts`: import + the one `logFailed` line. The `loader` stop match stays guarded by `logFailed` unchanged.
- Nothing else.

## 5. Do-not, reasons and exceptions

- Do not edit test files, `halt-signal.ts`, or any other module — other units own them; red tests return a mismatch with evidence.
- Do not drop the `status: partial` / `result: FAILED|PARTIAL` branch — the brief keeps it as a local whole-line pattern (criterion 3).
- Do not touch `check-context-acceptance.ts` or `run-internal-gate-function-proof.ts` — out of scope by design.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` (fresh worktree).
2. Edit `satellite-trial-ledger.ts` (import + one line).
3. Run the file's tests.
4. Commit (`fix(halt-line-signal): trial-ledger halt branch uses the one matcher`); return commit id.

Size: 1 file, under ~8 turns.

## 7. Commands

- `akrogon run-check --name trial-ledger-u4 -- bun test --isolate ./.claude/hooks/tests/satellite-trial-ledger.test.ts`
- `akrogon run-check --name halt-signal-u4 -- bun test --isolate ./.claude/hooks/tests/halt-signal.test.ts` — cite each printed `check <label>: <exit> <path>` line; scan cases for other files may stay red and are not yours.

## 8. Done-when, evidence and report

All of section 2 green with cited check lines; only `satellite-trial-ledger.ts` changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
