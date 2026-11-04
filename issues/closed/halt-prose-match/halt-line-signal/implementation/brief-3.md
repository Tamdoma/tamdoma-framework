# Brief 3 — batch-lane repair gate-log rule on the matcher

Worktree: `/home/ivan/.akrogon/worktrees/framework/halt-line-signal-u3`

## 1. Goal

Convert the `repair` route's gate-log rule in `.claude/skills/_shared/scripts/batch-lane.ts` to `matchHaltSignal`. Plan decision D5. Prerequisite landed: `halt-signal.ts` from U1 (already cherry-picked onto your HEAD).

## 2. Acceptance criteria

1. The `if (/HALT:/i.test(gateLog) || /status:\s*failed/i.test(gateLog))` block becomes `if (matchHaltSignal(gateLog) !== null) fail('GATE_LOG_HALTED:' + logField);`, still before `parseLogFacts(gateLog, null)` — a halted log with unparseable facts is refused GATE_LOG_HALTED, never an uncaught `UnresolvedLogFacts`.
2. No `HALT`- or `status:`-failed regex remains in `batch-lane.ts`; import `matchHaltSignal` from `../../../hooks/infrastructure/halt-signal` (same depth as the existing `../../../hooks/infrastructure/frontmatter-utils` import).
3. Every test in `.claude/hooks/tests/gate-repairs-adapter.test.ts` passes, including 'repair proceeds past the gate-log rule for a DONE, complete log whose only halt text is prose' (red on base) and the kept 'repair refuses when the gate log is halted' / 'status: failed' cases (green on base).
4. The scan case for `batch-lane.ts` inside `halt-signal.test.ts` passes; the other files' scan cases may stay red.

## 3. Read-first list

- `.claude/hooks/infrastructure/halt-signal.ts` — the matcher (already on your HEAD).
- `.claude/skills/_shared/scripts/batch-lane.ts` lines ~455-470 (the gate-log rule) and the import block at top.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — the two new cases near 'repair refuses when the gate log is halted'.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `batch-lane.ts`: import + the one `if` replacement. Keep the preceding comment's meaning but update wording that describes the old regexes (e.g. "HALT/failed regexes run first" → the matcher runs first).
- Nothing else: `parseLogFacts` call, receipt checks, envelope parsing untouched.

## 5. Do-not, reasons and exceptions

- Do not edit test files, `halt-signal.ts`, or any other module — other units own them; red tests return a mismatch with evidence.
- Do not reorder the `fail` vs `parseLogFacts` sequence; criterion 3 names it.
- Do not broaden the rule (no extra pattern, no try/catch around `parseLogFacts`).
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` (fresh worktree).
2. Edit `batch-lane.ts` (import + one `if`).
3. Run the file's tests.
4. Commit `batch-lane.ts` (`fix(halt-line-signal): batch-lane gate-log rule uses the one matcher`); return commit id.

Size: 1 file, under ~8 turns.

## 7. Commands

- `akrogon run-check --name repair-gate-log-u3 -- bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts`
- `akrogon run-check --name halt-signal-u3 -- bun test --isolate ./.claude/hooks/tests/halt-signal.test.ts` — cite each printed `check <label>: <exit> <path>` line; scan cases for other files may stay red and are not yours.

## 8. Done-when, evidence and report

All of section 2 green with cited check lines; only `batch-lane.ts` changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
