# Brief 1 — halt-signal matcher module

Worktree: `/home/ivan/.akrogon/worktrees/framework/halt-line-signal-u1`

## 1. Goal

Create `.claude/hooks/infrastructure/halt-signal.ts`, the one exported halt/failed line matcher every reader converts to in later units. Plan decisions D1 (module home), D2 (contract).

## 2. Acceptance criteria

1. `import { matchHaltSignal } from '../infrastructure/halt-signal'` resolves from `.claude/hooks/tests/halt-signal.test.ts` (equivalent depth from `.claude/hooks/posttool/`).
2. `matchHaltSignal(text)` returns `{ kind: 'halt'; line }` for the first line starting with `HALT:` (uppercase, column 0), `{ kind: 'failed'; line }` for the first line that trimmed matches `/^status:\s*failed$/i`, `null` otherwise; `.line` is the raw untrimmed line; earliest line in text order wins across kinds.
3. No match: `halt:` lowercase at line start, `HALT:` mid-line or indented, `HALT` without colon, `status: failed` inside a longer line. `status: FAILED` / `status:  failed` / `  Status: Failed  ` do match.
4. Every test in `.claude/hooks/tests/halt-signal.test.ts` passes, including its source scans of the five consumer files (those scans are red on base and stay red until later units; this unit turns green only the matcher unit cases — see Done-when).

## 3. Read-first list

- `.claude/hooks/tests/halt-signal.test.ts` — the pinned contract.
- `.claude/hooks/infrastructure/log-facts.ts` — neighboring module style (header comment, exports).
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — small utility-module shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New file `.claude/hooks/infrastructure/halt-signal.ts` — the only file this unit owns.
- `export function matchHaltSignal(text: string): { kind: 'halt' | 'failed'; line: string } | null`. One pass over `text.split('\n')`; first line that `startsWith('HALT:')` or whose `trim()` matches `/^status:\s*failed$/i` returns `{ kind, line }`. No other helpers, no regex anchoring HALT mid-line, no case folding on the halt side.
- Short module header comment in the style of neighboring infrastructure files (what it decides, what the line means). Nothing else.
- Depends on nothing; every later unit depends on it.

## 5. Do-not, reasons and exceptions

- Do not edit any other file, test included: the pinned test file is the contract; a red or wrong expectation returns a mismatch with evidence, never a test edit.
- Do not trim or modify the returned line: consumers compare and interpolate the raw line.
- Do not add exports, helpers or options beyond `matchHaltSignal` — one matcher is the whole unit.
- Return a mismatch with evidence instead of changing scope or the signature; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` (fresh worktree).
2. Read `halt-signal.test.ts`; write `halt-signal.ts`.
3. Run the unit's test command; matcher cases green.
4. Commit only `halt-signal.ts` (`fix(halt-line-signal): one anchored halt/failed line matcher`); return commit id.

Size: 1 file, under ~8 turns.

## 7. Commands

- `akrogon run-check --name halt-signal-u1 -- bun test --isolate ./.claude/hooks/tests/halt-signal.test.ts` — cite the printed `check halt-signal-u1: <exit> <path>` line. The five source-scan tests inside the file stay red on base (they assert absent local patterns in the other files); only the matcher unit cases must pass. Report which cases failed and why.

## 8. Done-when, evidence and report

Matcher unit cases in `halt-signal.test.ts` pass (lines through `'a halt wins over an earlier status: failed line...'`); scan failures are recorded verbatim in the report, not fixed. No other file changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
