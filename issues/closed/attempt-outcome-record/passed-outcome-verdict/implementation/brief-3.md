# Sub-brief 3: stillWaiting reads the shared verdict

## 1. Goal

Implement plan decision **D3**: `stillWaiting` in `recheck-completion.ts` no longer lists a
finished sibling record whose stored `failure_evidence` is clear under the shared
`attemptEvidenceClear` verdict.

## 2. Numbered acceptance criteria

1. `.claude/hooks/scripts/recheck-completion.ts` imports
   `attemptEvidenceClear` and `readResidueFreshness` from
   `../infrastructure/residue-triage`.
2. Inside `stillWaiting`, `const fresh = readResidueFreshness();` is read once before the
   `skill_dispatches` loop; the loop's wait condition becomes
   `record.completed_at === undefined || (record.failure_evidence !== undefined && !attemptEvidenceClear(state, { key, log_path: record.log_path, opened_at: record.opened_at, failure_evidence: record.failure_evidence, completion_outcome: record.completion_outcome }, fresh))`.
3. `exceptKey` exclusion, the `effort_failures`/`deferred_progressions` loops, sorting and
   everything else in `stillWaiting` are unchanged.
4. `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'passed-outcome'`
   passes both cases (the `sibling recheck` case is red before your change — that is the bug
   you fix).
5. `bun test --timeout=30000 ./.claude/hooks/tests/residue-verdicts.test.ts -t 'passed-outcome'`
   passes all five cases.

## 3. Read-first list

- `<worktree>/.claude/hooks/scripts/recheck-completion.ts` — `stillWaiting` (:787),
  `reportVerified` (:922), the imports block.
- `<worktree>/.claude/hooks/infrastructure/residue-triage.ts` — `attemptEvidenceClear` (:675),
  `AttemptView` (:649), `readResidueFreshness` (:95) as they exist on your HEAD.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Two hunks in one file:

- imports: `import { attemptEvidenceClear, readResidueFreshness } from '../infrastructure/residue-triage';`
  placed with the other infrastructure imports.
- `stillWaiting`: hoist the freshness read and replace the wait condition per AC2.

Interfaces:
`attemptEvidenceClear(state: HookStateData, attempt: AttemptView, fresh?: DispositionFreshness): boolean`;
`AttemptView` needs `key, log_path, opened_at?, failure_evidence?, completion_outcome?` —
`SkillDispatch.log_path: string` fits `log_path: string | null`. The view passed here carries
no `completed_at` (locked design: the function gains no `completed_at` test).

Owned paths: `.claude/hooks/scripts/recheck-completion.ts` only.
Prerequisites: wave 1 (the verdict helper this change delegates to).
Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not read freshness inside the loop or per-record: the design fixes it read once before
  the loop so the verdict matches advance-phase's single read. Exception: none.
- Do not include `completed_at` in the view or add a `completed_at` test in the verdict:
  locked design forbids it. Exception: none.
- Do not change `exceptKey`, `matchFor`, phase filtering, the pushed `dispatch ${key}`
  string shape, `reportVerified`, or `replayKind`/`isKilledRecord`: report shape and
  classifiers are out of scope. Exception: none.
- Do not edit any test: a planned test that is wrong or stays red after your correct change
  returns a mismatch, never a test edit. Exception: none.
- Do not touch any other file: your unit owns only `recheck-completion.ts`. Exception: a
  revised brief from A authorizing it.

Restated: import two names, hoist one freshness read, change one condition; no other edits
anywhere; a conflicting requirement returns a mismatch to A.

## 6. Ordered steps

1. Read `stillWaiting`, `attemptEvidenceClear` and `readResidueFreshness`. (AC1–AC3)
2. Add the import, hoist `const fresh = readResidueFreshness();` before the loop, replace
   the wait condition. (AC1–AC3)
3. Run the replay filter — expect 2 pass. (AC4)
4. Run the residue-verdicts filter — expect 5 pass. (AC5)
5. Commit only `recheck-completion.ts` on the detached HEAD.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Worktree has no `node_modules`; run `bun install --frozen-lockfile --backend=copyfile` first.

- `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'passed-outcome'`
- `bun test --timeout=30000 ./.claude/hooks/tests/residue-verdicts.test.ts -t 'passed-outcome'`

Run both through `akrogon run-check --name <label> -- <cmd>` and cite the printed
`check <label>: <exit> <path>` line; `akrogon log <path>` reads it back.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold and the commit exists on your detached HEAD. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
