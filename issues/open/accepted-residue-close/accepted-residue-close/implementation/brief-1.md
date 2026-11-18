# Worker brief — U1: the LOG_RESIDUE excuse

Worktree: /home/ivan/.akrogon/worktrees/framework/accepted-residue-close-u1
Creation commit: 24fd010d7c (leaf branch head; you are detached here, commit on top of it)

## 1. Goal

Implement plan decision D1 for leaf `accepted-residue-close` (seed #680): in
`.claude/hooks/posttool/skill-completion.ts`, excuse a `LOG_RESIDUE` log failure only when
every coverage obligation of that attempt's log is recorded as a live `leftover` problem
attributed to this attempt with a `residueDisposition` of `{status:'accepted', current:true}`.
When excused, the residue evidence must not skip the verification gates, must not be stamped
as failure evidence, must let shared completion run, and must not return `blocked` — so a
`recheck-completion.ts --step <phase>` replay runs the skipped gates, promotes the shared
output, commits the step and advances the walk.

## 2. Acceptance criteria

- C1: an ordinary phase with shared outputs whose PARTIAL log lists residue, all accepted
  and current for that attempt, closes through recheck: gates run, shared output promotes,
  step commits, walk advances, PARTIAL log bytes unchanged.
- C2: the same recheck still blocks when any obligation is unaccepted, when the acceptance
  is stale (`entered_at` no longer current), when the log result is FAILED, or when a
  required artifact is missing.
- C3: a gate that fails during that recheck still blocks the close even though the residue
  is accepted.

The planned tests already exist in the worktree (committed red at planning); you write and
edit no test. A test that stays red once your code is correct is a mismatch: return it to A.

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts` lines ~300-460 — the `logFailure` read,
  `recordLeftoverProblems`, `gateSkipReason`, `failureEvidence`, `gateExcused`,
  `recordDispatchSkillFailure`, the `processVerifiedSkillCompletion` call and the result
  classification chain. This is the only file you edit.
- `.claude/hooks/infrastructure/residue-triage.ts` — `residueDisposition`,
  `readTriageProblems`, `readResidueFreshness` (all already imported into
  skill-completion.ts); `TriageProblem` fields `kind`, `location`, `obligation`, `dispatch`,
  `problem_id`.
- `.claude/hooks/tests/promotion-recheck.test.ts` — the fixture and the six residue tests at
  the file's end; read them to see the exact observable contract.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading.

## 4. Change list and needed interfaces

One file: `.claude/hooks/posttool/skill-completion.ts`.

Shape (follow it unless a mismatch forces otherwise):

- Declare `let residueExcused = false;` next to `let logFailure` / `let doneUnits`, before
  the `if (logPath !== null)` block.
- Inside that block's `try`, after the `recordLeftoverProblems(...)` call (so the attempt's
  leftover problems exist under today's ids), and while `facts` is still in scope: when
  `logFailure?.code === 'LOG_RESIDUE'` and `facts.coverage.kind === 'residue'` and
  `facts.coverage.obligations.length > 0`, set `residueExcused` to whether every obligation
  maps to at least one live triage problem with `kind === 'leftover'`,
  `problem.obligation === obligation`,
  `normalizeRepoRelative(problem.location) === normalizeRepoRelative(logPath)`,
  `(problem.dispatch ?? null) === (dispatch?.window_key ?? null)`, and
  `residueDisposition(readHookState(true), problem.problem_id, readResidueFreshness())`
  returning `status === 'accepted' && current`. Read `readTriageProblems()`,
  `readHookState(true)` and `readResidueFreshness()` once outside the loop.
- `gateSkipReason`: replace `logFailureEvidence !== null ? logFailureEvidence` with
  `logFailureEvidence !== null && !residueExcused ? logFailureEvidence` (a real HALT signal
  still produces a reason; an excused residue lets `consumeVerificationGates` consume the
  runs recheck executed before its lock).
- `failureEvidence`: `?? logFailureEvidence` becomes `?? (residueExcused ? null : logFailureEvidence)`
  so `recordDispatchSkillFailure` stamps nothing and `recordUnattributedFailureProblem`
  records no hard-break for the excused residue.
- Result classification: the `logFailure !== null` arm becomes
  `logFailure !== null && !(logFailure.code === 'LOG_RESIDUE' && residueExcused)`.
- Do NOT touch `gateExcused`: it already excuses only produced checker findings that are
  accepted-current, which is exactly why a freshly failing gate (unaccepted finding) still
  blocks — criterion 3 rides this.
- `LOG_RESULT_FAILED` and `LOG_FACTS_UNRESOLVED` are never excused: `residueExcused` is only
  computed when the code is `LOG_RESIDUE`, and the classification bypass is scoped to that
  code.

With `residueExcused` true and clean gates, `failureEvidence === null` makes
`processVerifiedSkillCompletion` run: deliverable verification (a missing `tokens.yaml`
fails there as `VERIFICATION_FAILED` naming the path — criterion 2d), shared promotion,
step commit, progression. A `FAILED` log is `LOG_RESULT_FAILED` — outside the excuse.

Owned paths: `.claude/hooks/posttool/skill-completion.ts`, plus the already-committed
`.claude/hooks/tests/promotion-recheck.test.ts` which you must NOT modify.
Shared test resource: none. Lands after: nothing (wave 1).

## 5. Do-not, reasons and exceptions

- Do not edit any test file — the planned tests are A's; a wrong or red test is a mismatch
  returned to A, never a worker fix. Exception: none.
- Do not edit `posttool-core.ts`, `residue-triage.ts`, `verification-gates.ts`,
  `step-commit.ts` or `recheck-completion.ts` — the plan reuses them unchanged; a needed
  change there is a mismatch, not worker scope. Exception: none.
- Do not add a `good enough` style shortcut, a try/catch around the disposition read, or a
  null-check duplicating what `residueDisposition` already guarantees — repo error-handling
  rules apply. Exception: none.
- Never run any `git stash` subcommand: every worktree shares one stash and a pop can lift
  a sibling worker's edit; use a second worktree of the base to check base behavior.
  Replacement for setting work aside: commit it as a WIP commit and, before returning,
  `git reset --soft 24fd010d7c` and make the unit's one returned commit.
- Do not broaden the excuse beyond `LOG_RESIDUE`, and do not let the excuse make
  `GATE_FAILED`, `VERIFICATION_FAILED`, `PROGRESSION_BLOCKED`, `HALT`/`STATUS_FAILED`,
  `SKILL_FAILURE` or `CONTEXT_DELIVERY_FAILED` unreachable — each keeps its return.
  Exception: none.

Restated: edit only `skill-completion.ts` product code; tests, sibling units' files and
scope are A's; mismatches come back, never fixes.

## 6. Ordered steps

1. Read `skill-completion.ts` ~lines 250-470 and the six residue tests in
   `promotion-recheck.test.ts`.
2. Make the D1 edit per section 4.
3. Run the targeted test (section 7). The pre-existing residue tests should flip green;
   the six new ones must all pass.
4. Commit exactly one commit on top of 24fd010d7c, message along
   `fix: #680 excuse accepted-current LOG_RESIDUE at shared completion`.

Advisory size: 1 file, ~25 lines, under 15 turns.

## 7. Commands

Targeted tests (run in your worktree; dependencies are already installed):

- `bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts`

Keep output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed
`check <label>: <exit> <path>` line. Run your targeted command that way.

## 8. Done-when, evidence and report

Commit hash returned; the targeted test green (36 tests, 0 fail); no other file changed.
Report below, fill in all four lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
