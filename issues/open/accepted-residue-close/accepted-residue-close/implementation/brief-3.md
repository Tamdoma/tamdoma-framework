# Worker brief — U3: doc agreement for the accepted-residue close

Worktree: /home/ivan/.akrogon/worktrees/framework/accepted-residue-close-u3
Creation commit: 24fd010d7c (leaf branch head; you are detached here, commit on top of it)

## 1. Goal

Implement plan decision D3 for leaf `accepted-residue-close` (seed #680): three doc surfaces
must name the printed `recheck-completion.ts` command as the close after residue acceptance
and state that a bare `advance-phase.ts --from` runs no route-bound verification gates and
no shared promotion.

## 2. Acceptance criteria

C4: `.claude/workflow/scripts/advance-phase.ts` (its header comment only),
`.claude/workflow/orchestrator/residue-triage.md` and
`.claude/workflow/orchestrator/invoke-contract.md` each name `recheck-completion.ts` as the
close after residue acceptance, and each states that `advance-phase.ts --from` runs no
`route-bound verification gates` and no `shared promotion` — those literal strings; the
committed test `residue-close-docs.test.ts` asserts exactly them (the advance-phase
assertion reads only its `/** ... */` header block).

## 3. Read-first list

- `.claude/workflow/scripts/residue-close-docs.test.ts` — the whole file; it is the contract.
- `.claude/workflow/scripts/advance-phase.ts` — the `/** ... */` header at lines 2-13.
- `.claude/workflow/orchestrator/residue-triage.md` — the "Recording answers" section near
  the end currently claims the script "attempts the allowed transition in one checked
  operation"; that is the sentence that disagrees with code.
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 (~line 127) already describes
  the promotion-failed recheck; Step 7 (~line 170) says "a residue log is not DONE evidence
  ... Reconciliation stays with the dispatching layer" without naming the command.
- `.claude/workflow/scripts/record-residue-acceptance.ts` header — the script prints
  `recheck_command` (the command to name).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading.

## 4. Change list and needed interfaces

Three files, text only:

1. `.claude/workflow/scripts/advance-phase.ts` — extend the `/** ... */` header comment
   (before line 13). One or two lines: a bare `advance-phase.ts --from` runs no route-bound
   verification gates and no shared promotion; after an accepted residue, the close is the
   `recheck_command` printed by record-residue-acceptance — the `recheck-completion.ts`
   replay that runs those gates, promotion and the step commit. No code changes.
2. `.claude/workflow/orchestrator/residue-triage.md` — replace the "writes the acceptance
   and attempts the allowed transition in one checked operation" claim in "Recording
   answers": the script records acceptance and prints `recheck_command`; running that
   printed `recheck-completion.ts` command is the close (it runs the skipped required
   checks against the accepted revision, shared promotion and the step commit). Add that a
   bare `advance-phase.ts --from` runs no route-bound verification gates and no shared
   promotion.
3. `.claude/workflow/orchestrator/invoke-contract.md` — in Step 7's residue paragraph (or
   the adjacent reconciliation text): name the printed `recheck-completion.ts` command as
   the close for an accepted residue, and state a bare `advance-phase.ts --from` runs no
   route-bound verification gates and no shared promotion.

Keep edits minimal and in each file's own voice; every assertion string above must appear
verbatim (`recheck-completion.ts`, `advance-phase.ts --from`, `route-bound verification
gates`, `shared promotion`).

Owned paths: the three files above plus the already-committed
`residue-close-docs.test.ts` which you must NOT modify.
Shared test resource: none. Lands after: nothing (wave 1).

## 5. Do-not, reasons and exceptions

- Do not edit any test file — planned tests are A's; a wrong or red test is a mismatch
  returned to A. Exception: none.
- Do not change any code in `advance-phase.ts` — header comment only; bare `--from`
  behavior stays as is (the close-by-acceptance path goes through recheck). Exception: none.
- Do not rewrite surrounding doc sections or add new sections — the smallest edit that
  names both facts where the disagreement lives. Exception: none.
- Never run `git stash`: shared stash; use a second worktree for base checks. Replacement
  for set-aside work: WIP commit, then `git reset --soft 24fd010d7c` and one returned
  commit.
- Do not invent semantics beyond the brief's facts (the close, what recheck runs, what bare
  `--from` never runs). Exception: none.

Restated: three text surfaces, literal strings, no code; scope questions come back to A.

## 6. Ordered steps

1. Read the doc test and the three surfaces.
2. Edit per section 4.
3. Run the targeted test (section 7); all 6 cases pass.
4. One commit on top of 24fd010d7c, message along
   `docs: #680 name the recheck close after residue acceptance`.

Advisory size: 3 files, ~10 added lines total, under 10 turns.

## 7. Commands

Targeted tests (run in your worktree; dependencies are already installed):

- `bun test --isolate ./.claude/workflow/scripts/residue-close-docs.test.ts`

Keep output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed
`check <label>: <exit> <path>` line. Run your targeted command that way.

## 8. Done-when, evidence and report

Commit hash returned; targeted test green (6 tests, 0 fail); no other file changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
