# Brief U3: advance-phase triageRefusals skips contract-input breaks

## 1. Goal

Plan decision D2 of `refusal-no-break`: `advance-phase.ts` `triageRefusals` skips a hard-break problem whose stored fact has `boundary === 'contract-input'`, beside the existing `effort` skip.

## 2. Numbered acceptance criteria

1. In `triageRefusals`' `if (problem.kind === 'hard-break')` branch (~line 749), `fact?.boundary === 'contract-input'` is skipped exactly like `fact?.boundary === 'effort'` — one `continue` condition covers both (or a second `continue` line, whichever is the smaller diff). Match on the structured `boundary` field only.
2. A problem with no stored fact keeps its current path (blocking) unchanged; `hardBreakReplaced` and the `superseded` check still run for `execution`/`context-delivery` facts.
3. The planned tests run green: `bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts -t refusal-no-break` (2 tests — the contract-input advance and the context-delivery refusal) and the whole `phase-advance-decisions.test.ts` file (all pre-existing tests stay green).
4. Nothing else in `triageRefusals` or `decide` changes.

## 3. Read-first list

- `.claude/workflow/scripts/advance-phase.ts` — `triageRefusals` hard-break branch (~lines 745-758); `dispatchBreakBlocking` (~line 375, already `execution | context-delivery` only — read it, leave it).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HardBreakBoundary` (read only).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — the two `refusal-no-break:` tests at the file tail your edit must satisfy.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/workflow/scripts/advance-phase.ts` only.

- The skip is a one-condition change: `if (fact?.boundary === 'effort' || fact?.boundary === 'contract-input') continue;` — or keep two `continue` lines if that reads cleaner against the existing comment style. Update the adjacent comment only if it now misstates behavior.

Chunks that must land first: none (wave 1). Shared test resources: none. Consumed outputs: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file: a red planned test after correct product code is a mismatch returned with evidence.
- Do NOT touch `residue-triage.ts` (sibling unit owns it), `handoff-schema.ts`, or `dispatchBreakBlocking`.
- Do NOT skip on missing `fact` or on `problem` fields — the fact's structured boundary only.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons restated: one-condition diff on the exact skip site, no test edits, boundary-field matching only; exceptions only via a revised brief.

## 6. Ordered steps

1. Read `triageRefusals` and `dispatchBreakBlocking`.
2. Make the skip edit (criterion 1, 2, 4).
3. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree.
4. Run the section 7 commands; all green (criterion 3).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u3-decide -- bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts -t refusal-no-break`
- `akrogon run-check --name u3-decide-all -- bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Done when both refusal-no-break tests and the whole phase-advance-decisions file pass and typecheck is clean. Commit on the worktree's detached HEAD (`fix(refusal-no-break)` style); no `Test-Change:` trailer (you change no test file).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
