# Brief 5 — run-fixtures gate-log assertion on the matcher + AREA.md line

Worktree: `/home/ivan/.akrogon/worktrees/framework/halt-line-signal-u5`

## 1. Goal

Convert the gate-log assertion in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` to `matchHaltSignal`, and add the new module's line to `.claude/hooks/AREA.md`. Plan decisions D7, D8. Prerequisite landed: `halt-signal.ts` from U1 (already cherry-picked onto your HEAD).

## 2. Acceptance criteria

1. The assertion `if (/HALT:|status:\s*failed/i.test(gateLogContent)) fail("/HALT:|status:\\s*failed/i.test(gateLogContent)");` (near line 5077, inside the 'rendered-review gate accepts failing reviews into one repair entry per site' case) becomes `if (matchHaltSignal(gateLogContent) !== null) fail('matchHaltSignal(gateLogContent) !== null');` with `matchHaltSignal` imported from `../../../hooks/infrastructure/halt-signal` (same depth as the existing `../../../hooks/infrastructure/paths` import).
2. `run-fixtures.ts` holds no `HALT`- or `status:`-failed regex; the scan case for it inside `halt-signal.test.ts` passes; other files' scan cases may stay red.
3. `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "accepts failing reviews"` prints `PASS rendered-review gate accepts failing reviews into one repair entry per site` — the converted assertion runs against the real `gate.log.json` and stays green.
4. `.claude/hooks/AREA.md` Key-files section gains exactly one line naming `infrastructure/halt-signal.ts` (what it decides); no other AREA.md text changes; sections stay under 40 lines.

## 3. Read-first list

- `.claude/hooks/infrastructure/halt-signal.ts` — the matcher (already on your HEAD).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` near line 5040-5090 (the gate assertion) and the import block at top (~lines 40-60).
- `.claude/hooks/AREA.md` — the Key-files list style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `run-fixtures.ts`: import + the one assertion (this file is a fixture runner; the assertion inside it is the consumer named by the brief).
- `.claude/hooks/AREA.md`: one line under Key files.
- Nothing else.

## 5. Do-not, reasons and exceptions

- Do not edit `halt-signal.test.ts` or any other test/module — other units own them; red tests return a mismatch with evidence.
- Do not change the fixture case's logic, its `gate.log.json` read, or any other assertion — the conversion is text-only.
- Do not touch `check-context-acceptance.ts`, `run-internal-gate-function-proof.ts`, or the `HALT: BATCH_FIT_REFUSED` include-check at ~line 4727 — out of scope.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` (fresh worktree).
2. Edit `run-fixtures.ts` (import + assertion) and `AREA.md`.
3. Run the `--only` fixture command and the scan case.
4. Commit both files (`fix(halt-line-signal): gate-log assertion and AREA.md use the one matcher`); return commit id.

Size: 2 files, under ~10 turns.

## 7. Commands

- `akrogon run-check --name gate-assertion-u5 -- bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "accepts failing reviews"`
- `akrogon run-check --name halt-signal-u5 -- bun test --isolate ./.claude/hooks/tests/halt-signal.test.ts` — cite each printed `check <label>: <exit> <path>` line; scan cases for other files may stay red and are not yours.

## 8. Done-when, evidence and report

All of section 2 green with cited check lines; only the two owned files changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
