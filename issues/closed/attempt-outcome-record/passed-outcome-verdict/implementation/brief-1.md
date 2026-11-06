# Sub-brief 1: passed-outcome verdict at the hub

## 1. Goal

Implement plan decision **D1**: in `attemptEvidenceClear`, a finished attempt with stored
`failure_evidence` and no live attributed non-break problem is clear exactly when its
`completion_outcome === 'passed'`. Today that branch always returns `false`.

## 2. Numbered acceptance criteria

1. In `.claude/hooks/infrastructure/residue-triage.ts`, the `evidence.length === 0` branch of
   `attemptEvidenceClear` returns `attempt.completion_outcome === 'passed'`, with a comment
   noting the outcome decides and stored evidence text is never deleted or matched.
2. Every other rule in `attemptEvidenceClear` is byte-identical: the
   blocked-without-evidence early return, the `carriesBreak` guard, and the
   `evidence.every(accepted && current)` tail.
3. `bun test --timeout=30000 ./.claude/hooks/tests/residue-verdicts.test.ts -t 'passed-outcome'`
   passes all five cases (the suite is red on the first case before your change — that is the
   bug you fix).
4. `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'passed-outcome'`
   shows the two `advanced` cases still red (they need sibling changes another worker lands);
   the four refused cases pass.

## 3. Read-first list

- `<worktree>/.claude/hooks/infrastructure/residue-triage.ts` — `attemptEvidenceClear`
  (around line 675), `attributedProblems`, `AttemptView`, `candidateClear`.
- Pattern to copy: surrounding one-line guards and their comments in the same function.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One file, one branch, one comment:

- `.claude/hooks/infrastructure/residue-triage.ts` — replace
  `if (evidence.length === 0) return false;` inside `attemptEvidenceClear` with a short
  comment plus `return attempt.completion_outcome === 'passed';`.

Interfaces: none added. `AttemptView.completion_outcome?: 'passed' | 'blocked'` already
exists. No `completed_at` test is added — callers pass views without it (locked design).

Owned paths: `.claude/hooks/infrastructure/residue-triage.ts` only.
Prerequisites: none (wave 1). Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not touch `carriesBreak`, `attributedProblems`, the blocked-without-evidence rule, the
  accepted-current `every`, or `candidateClear`/`hardBreakReplaced`: the design narrows the
  pass to attempts carrying no live non-break problem; widening skips a break or an
  unaccepted finding. Exception: none.
- Do not delete, rewrite or match on `failure_evidence` text: the stored evidence is kept
  verbatim forever; the verdict reads the stamp. Exception: none.
- Do not add a `completed_at` check to `attemptEvidenceClear`: locked design forbids it —
  `dispatchClear` and `recordExcusedByAcceptance` pass views without `completed_at`.
  Exception: none.
- Do not edit any test: a planned test that is wrong or stays red after your correct change
  returns a mismatch, never a test edit. Exception: none.
- Do not touch any other file: your unit owns only `residue-triage.ts`. Exception: a revised
  brief from A authorizing it.

Restated: keep every existing guard byte-identical, never handle evidence text, add no
completed_at condition, edit no test and no other file; a conflicting requirement returns a
mismatch to A.

## 6. Ordered steps

1. Read `attemptEvidenceClear` and `attributedProblems` fully. (AC1)
2. Replace the `evidence.length === 0` return and add the comment. (AC1, AC2)
3. Run `bun test --timeout=30000 ./.claude/hooks/tests/residue-verdicts.test.ts -t 'passed-outcome'`
   — expect 5 pass. (AC3)
4. Run the decisions filter — expect the two `advanced` cases red, the rest pass. (AC4)
5. Commit only `residue-triage.ts` on the detached HEAD.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Worktree has no `node_modules`; run `bun install --frozen-lockfile --backend=copyfile` first.

- `bun test --timeout=30000 ./.claude/hooks/tests/residue-verdicts.test.ts -t 'passed-outcome'`
- `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'passed-outcome'`

Run both through `akrogon run-check --name <label> -- <cmd>` and cite the printed
`check <label>: <exit> <path>` line; `akrogon log <path>` reads it back.

## 8. Done-when, evidence and report

Done when AC1–AC4 hold and the commit exists on your detached HEAD. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
