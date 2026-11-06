# Sub-brief 2: unitsProvenComplete reads the shared verdict

## 1. Goal

Implement plan decision **D2**: `unitsProvenComplete`'s own-record check excuses a record
whose evidence is clear under `recordExcusedByAcceptance` before requiring a superseding
rerun.

## 2. Numbered acceptance criteria

1. In `.claude/workflow/scripts/advance-phase.ts`, the second line of `unitsProvenComplete`
   reads verbatim:
   `if (entry.record.failure_evidence !== undefined && !recordExcusedByAcceptance(state, entry.record, entry.key, fresh) && !recordSupersededByRerun(entry, records, state, fresh)) return false;`
   (one line, same `fresh` object).
2. Nothing else in `unitsProvenComplete`, `recordExcusedByAcceptance`,
   `recordSupersededByRerun`, `dispatchClear`, `supersededWindows` or `triageRefusals`
   changes.
3. `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'passed-outcome'`
   passes all six cases (the two `advanced` cases are red before your change — that is the
   bug you fix; they also need the wave-1 verdict helper, already on your HEAD).
4. `bun test --timeout=30000 ./.claude/hooks/tests/residue-verdicts.test.ts -t 'passed-outcome'`
   passes all five cases.

## 3. Read-first list

- `<worktree>/.claude/workflow/scripts/advance-phase.ts` — `recordExcusedByAcceptance` (:225),
  `recordSupersededByRerun` (:258), `dispatchClear` (:398), `unitsProvenComplete` (:402),
  `supersededWindows` (:621), `triageRefusals` (:726), `checkManifestRule` (:463).
- `<worktree>/.claude/hooks/infrastructure/residue-triage.ts` — `attemptEvidenceClear` as it
  exists on your HEAD (wave-1 change may already be present; read what is there).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One line in one file:

- `.claude/workflow/scripts/advance-phase.ts` — inside `unitsProvenComplete`, replace
  `if (entry.record.failure_evidence !== undefined && !recordSupersededByRerun(entry, records, state, fresh)) return false;`
  with the three-way line from AC1.

Interfaces: `recordExcusedByAcceptance(state: HookStateData, record: SkillDispatch, key: string,
fresh: { phaseEnteredAt: number }): boolean` — module-local, already declared above
`unitsProvenComplete`; pass `state, entry.record, entry.key, fresh` unchanged.

Owned paths: `.claude/workflow/scripts/advance-phase.ts` only.
Prerequisites: wave 1 (the `attemptEvidenceClear` passed verdict is the verdict this line
delegates to; `recordExcusedByAcceptance` already calls it on your HEAD).
Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not reorder or split the condition; the three arms stay in one `if` in the order
  written: the design fixes this line verbatim and ordering documents precedence.
  Exception: none.
- Do not touch `supersededWindows`, `triageRefusals`, `isStaleLeftover` or
  `recordSupersededByRerun`: design 3a changes only the own-record check. Exception: none.
- Do not add comment, export, type or refactor: the locked design is one line; anything more
  is scope. Exception: a revised brief from A.
- Do not edit any test: a planned test that is wrong or stays red after your correct change
  returns a mismatch, never a test edit. Exception: none.
- Do not touch any other file: your unit owns only `advance-phase.ts`. Exception: a revised
  brief from A authorizing it.

Restated: one verbatim line inside `unitsProvenComplete`, nothing else in the file, no test
edits, no other files; a conflicting requirement returns a mismatch to A.

## 6. Ordered steps

1. Read `unitsProvenComplete`, `recordExcusedByAcceptance` and `recordSupersededByRerun`.
   (AC1)
2. Apply the one-line replacement. (AC1, AC2)
3. Run the decisions filter — expect 6 pass. (AC3)
4. Run the residue-verdicts filter — expect 5 pass. (AC4)
5. Commit only `advance-phase.ts` on the detached HEAD.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Worktree has no `node_modules`; run `bun install --frozen-lockfile --backend=copyfile` first.

- `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'passed-outcome'`
- `bun test --timeout=30000 ./.claude/hooks/tests/residue-verdicts.test.ts -t 'passed-outcome'`

Run both through `akrogon run-check --name <label> -- <cmd>` and cite the printed
`check <label>: <exit> <path>` line; `akrogon log <path>` reads it back.

## 8. Done-when, evidence and report

Done when AC1–AC4 hold and the commit exists on your detached HEAD. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
