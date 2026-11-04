# Brief 2 — completion and analysis readers on the matcher

Worktree: `/home/ivan/.akrogon/worktrees/framework/halt-line-signal-u2`

## 1. Goal

Convert the two posttool readers to `matchHaltSignal` from `../infrastructure/halt-signal`. Plan decisions D3 (skill-completion ladder), D4 (analyzeToolOutput). Prerequisite landed: `halt-signal.ts` from U1 (already cherry-picked onto your HEAD).

## 2. Acceptance criteria

1. `.claude/hooks/posttool/skill-completion.ts` holds no `HALT`/`status:`-failed regex; the veto uses `matchHaltSignal(evidence)`; `gateSkipReason`/`failureEvidence` interpolate `signal.line`; the ladder picks `HALT` when `signal.kind === 'halt'`, else `STATUS_FAILED`; the `logPath === null` arm stays after the halt arms.
2. `.claude/hooks/posttool/posttool-core.ts` `analyzeToolOutput` sets `halt` only when `matchHaltSignal(output)` returns `kind === 'halt'` AND `signal.line` matches `/MISSING_INPUT:\s*\[([^\]]+)\]/`; `missingInputs` splits that line's bracketed list; `HALT_MISSING_INPUT_PATTERN` is deleted; exported `{ halt }` shape unchanged.
3. All tests in `.claude/hooks/tests/gate-repair-verdict.test.ts` pass (prose cases now pass; blocking pins stay blocked with the same codes/fields).
4. All tests in `.claude/hooks/tests/hook-runtime-overhead.test.ts` pass.
5. The scan cases for these two files inside `.claude/hooks/tests/halt-signal.test.ts` pass (`signalLiterals` empty); other files' scan cases may still be red — do not touch them.

## 3. Read-first list

- `.claude/hooks/infrastructure/halt-signal.ts` — the matcher (already on your HEAD).
- `.claude/hooks/posttool/skill-completion.ts` lines ~330-410 (veto + ladder) and `recordSkillHalt` ~870.
- `.claude/hooks/posttool/posttool-core.ts` lines ~279-310 (`HALT_MISSING_INPUT_PATTERN`, `analyzeToolOutput`).
- `.claude/hooks/tests/gate-repair-verdict.test.ts` describe 'halt-line-signal' — pinned cases.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `skill-completion.ts`: `const signal = typeof evidence === 'string' ? matchHaltSignal(evidence) : null;` Replace `haltOrFailedMatch[0]` with `signal.line` at `gateSkipReason` (~line 337), `failureEvidence` (~line 341), and the two ladder arms (~line 405-406): `signal !== null && signal.kind === 'halt' ? blockedResult(... 'HALT' ...)` then `signal !== null ? blockedResult(... 'STATUS_FAILED' ...)`. Update the comment mentioning the regex if it states the old pattern. Add the import beside the other infrastructure imports.
- `posttool-core.ts`: delete `HALT_MISSING_INPUT_PATTERN`; in `analyzeToolOutput` compute `const signal = matchHaltSignal(output)`; `halt` non-null only when `signal?.kind === 'halt'` and `signal.line.match(/MISSING_INPUT:\s*\[([^\]]+)\]/)` hits; keep the same `missingInputs` split and `reason: 'missing_input'`. The `missing-halt` WARN heuristic below is out of scope — untouched.
- Both files keep every other behavior byte-identical (notice text, field shapes).

## 5. Do-not, reasons and exceptions

- Do not edit test files or `halt-signal.ts`: red or wrong tests return a mismatch with evidence, never a fix in this worktree.
- Do not reorder the result ladder beyond the two halt arms, and never move `NO_LOG` before them — the no-log halt keeps code HALT (criterion 2).
- Do not touch `batch-lane.ts`, `satellite-trial-ledger.ts`, `run-fixtures.ts` — other units own them; their scan cases stay red here.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` (fresh worktree).
2. Edit `skill-completion.ts`, run gate-repair-verdict tests.
3. Edit `posttool-core.ts`, run hook-runtime-overhead tests.
4. Re-run halt-signal scan cases.
5. Commit both files (`fix(halt-line-signal): completion and tool-output readers use the one matcher`); return commit id.

Size: 2 files, under ~12 turns.

## 7. Commands

- `akrogon run-check --name completion-boundary-u2 -- bun test --isolate ./.claude/hooks/tests/gate-repair-verdict.test.ts`
- `akrogon run-check --name tool-output-u2 -- bun test --isolate ./.claude/hooks/tests/hook-runtime-overhead.test.ts`
- `akrogon run-check --name halt-signal-u2 -- bun test --isolate ./.claude/hooks/tests/halt-signal.test.ts` — cite each printed `check <label>: <exit> <path>` line; scan cases for the other three files may stay red here and are not yours to fix.

## 8. Done-when, evidence and report

All of section 2 green with cited check lines; only the two owned files changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
