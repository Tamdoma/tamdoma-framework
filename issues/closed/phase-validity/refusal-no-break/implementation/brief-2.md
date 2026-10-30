# Brief U2: residue-triage readers ignore stored contract-input breaks

## 1. Goal

Plan decisions D3, D4, D6, D7 of `refusal-no-break`: stored `contract-input` hard-break facts block nothing in the readers that judge hard-breaks (`problemBlocking`, `attemptEvidenceClear`), matched by the fact's structured `boundary`; a problem whose fact is missing keeps today's blocking. Plus the one human-doc line.

## 2. Numbered acceptance criteria

1. `problemBlocking(state, problem, fresh?)` returns `false` for a `kind==='hard-break'` problem whose stored fact has `boundary === 'contract-input'`. A `retired_at` problem still short-circuits first; a problem with no stored fact keeps its current path (blocking) unchanged.
2. `attemptEvidenceClear`'s `carriesBreak` check treats a hard-break problem whose fact is `contract-input` as not a carried break; every other boundary keeps current behavior (fact missing or `fact.recorded_at >= attempt.opened_at` carries). Non-break evidence rules unchanged: an attempt whose only attributed residue is a contract-input problem is still not clear.
3. The planned tests run green: `bun test --isolate ./.claude/hooks/tests/residue-verdicts.test.ts -t refusal-no-break` (3 tests) and `bun test --isolate ./.claude/hooks/tests/residue-verdicts.test.ts` (whole file — criterion-4 sibling tests must stay green).
4. `.claude/workflow/orchestrator/residue-triage.md` "Hard breaks are reported, never offered" paragraph no longer lists contract/input as a recorded break and states a refused dispatch leaves its block-ledger line only (one sentence, doc's existing style). Stored `contract-input` facts may exist in old state files; they are inert — the doc need not dwell.

## 3. Read-first list

- `.claude/hooks/infrastructure/residue-triage.ts` — `problemBlocking` (tail of file), `attemptEvidenceClear` (`carriesBreak` block), `recordHardBreak`, `hardBreakReplaced`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HardBreakBoundary`, `HardBreakFact` (read only).
- `.claude/hooks/tests/residue-verdicts.test.ts` — the `describe('refusal-no-break (criterion 4)')` block your edit must satisfy.
- `.claude/workflow/orchestrator/residue-triage.md` — the doc paragraph.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/infrastructure/residue-triage.ts`, `.claude/workflow/orchestrator/residue-triage.md`.

- In `problemBlocking`, inside the existing `if (problem.kind === 'hard-break')` branch: `const fact = state.hard_breaks?.[problem.evidence_revision]; if (fact?.boundary === 'contract-input') return false;` — placed before the existing `hardBreakReplaced` call, matching on the structured boundary only.
- In `attemptEvidenceClear`'s `carriesBreak` `.some(...)`: skip the problem when `fact?.boundary === 'contract-input'` (return `false` from the callback for it).
- No edits to `hardBreakReplaced`, `residueDisposition`, `recordHardBreak` or any type.

Chunks that must land first: none (wave 1). Shared test resources: none. Consumed outputs: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file: a red planned test after correct product code is a mismatch returned with evidence.
- Do NOT delete or migrate stored `contract-input` facts — they stay in state, inert (retention belongs to another leaf).
- Do NOT touch `advance-phase.ts`, `handoff-schema.ts` or `hook-state-core.ts` — sibling units / off-limits.
- Do NOT match on message text, problem location or handoff existence — the fact's structured `boundary` only.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons restated: minimal diff on the exact reader branches, no test edits, boundary-field matching only; exceptions only via a revised brief.

## 6. Ordered steps

1. Read the listed sections of `residue-triage.ts`.
2. Make the two reader edits per section 4 (criteria 1, 2).
3. Edit the doc paragraph (criterion 4).
4. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree.
5. Run the section 7 commands; all green (criterion 3).

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u2-verdicts -- bun test --isolate ./.claude/hooks/tests/residue-verdicts.test.ts -t refusal-no-break`
- `akrogon run-check --name u2-verdicts-all -- bun test --isolate ./.claude/hooks/tests/residue-verdicts.test.ts`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Done when the criterion-4 tests and the whole residue-verdicts file pass and typecheck is clean. Commit on the worktree's detached HEAD (`fix(refusal-no-break)` style); no `Test-Change:` trailer (you change no test file).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
