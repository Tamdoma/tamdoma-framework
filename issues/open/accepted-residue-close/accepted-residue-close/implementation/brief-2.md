# Worker brief — U2: recheck_command in the acceptance CLI

Worktree: /home/ivan/.akrogon/worktrees/framework/accepted-residue-close-u2
Creation commit: 24fd010d7c (leaf branch head; you are detached here, commit on top of it)

## 1. Goal

Implement plan decision D2 for leaf `accepted-residue-close` (seed #680):
`.claude/workflow/scripts/record-residue-acceptance.ts` gains a `recheck_command` key in its
one JSON stdout object, printing the exact `recheck-completion.ts` command the operator runs
to close the step whose residue was just accepted.

## 2. Acceptance criteria

- After `--report/--answers` records acceptances, stdout stays exactly one JSON document and
  carries `recheck_command`.
- When every `recorded` problem resolves to one live `skill_dispatches` record, the value is
  `bun .claude/hooks/scripts/recheck-completion.ts --step <step> --session <session_id>
  --window <window_key> --opened_at <opened_at>` with the record's own fields.
- When the recorded problems share one non-`direct-mode` phase but resolve to no live
  dispatch (or to several), the value is the same command with only `--step <phase>`.
- When `recorded` is empty or the recorded problems' phases disagree, `null`.

## 3. Read-first list

- `.claude/workflow/scripts/record-residue-acceptance.ts` (167 lines, the whole file) — the
  only file you edit. The stdout write is the last statement of `main()`.
- `.claude/workflow/scripts/check-residue-acceptance.test.ts` — the two appended
  `recheck_command` tests; read them for the exact contract (fixture seeds
  `skill_dispatches['h-residue.json']` and a problem with `dispatch: 'h-residue.json'`,
  `phase: 'build'`; the dispatch record's `handoff_path` points nowhere).
- `.claude/hooks/scripts/recheck-completion.ts` — `resolveSelector`/`stepOf` (the command
  you print is replayed through these; `--step` must name the phase or, for direct-mode,
  the skill).
- `.claude/hooks/infrastructure/residue-triage.ts` — `TriageProblem.dispatch` field.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading.

## 4. Change list and needed interfaces

One file: `.claude/workflow/scripts/record-residue-acceptance.ts`. Also update the header
comment (line ~13) so the documented stdout shape names `recheck_command` beside
`{recorded[], routed[], open[], refused[]}`.

Deriving the command after `mutateHookStateStrict` returns:

- `recorded` is a `string[]` of problem_ids. Look each up once in a single
  `readHookState()` read as `state.triage_problems?.[problemId]`.
- Live dispatch resolution: collect each recorded problem's `dispatch` field; keep only
  entries where `state.skill_dispatches?.[key]` exists. If every recorded problem has a
  `dispatch` and they all name the same live record `rec`, use the selector form with
  `rec.session_id`, `rec.window_key` (the `skill_dispatches` key), `rec.opened_at`.
- Step name: the recorded problems' shared `phase`; when that phase is `direct-mode`, use
  `rec.skill` (a direct dispatch is addressed by skill name, matching `stepOf` in
  recheck-completion.ts). For the selector form with a non-direct phase, `<step>` is that
  phase.
- Fallback `--step <phase>` form: recorded problems' phases are all equal and not
  `direct-mode`, but no single live record applies.
- `null`: `recorded.length === 0`, or phases differ across recorded problems.
- Stdout stays `JSON.stringify({recorded, routed, open, refused, recheck_command}, null, 2)` —
  one document, key added last; do not reorder the existing keys' semantics.

Owned paths: `.claude/workflow/scripts/record-residue-acceptance.ts`, plus the
already-committed `check-residue-acceptance.test.ts` which you must NOT modify.
Shared test resource: none. Lands after: nothing (wave 1).

## 5. Do-not, reasons and exceptions

- Do not edit any test file — planned tests are A's; a wrong or red test is a mismatch
  returned to A. Exception: none.
- Do not add flags, a second stdout write, or change the accept/refuse logic — only the
  added output field and its derivation. Exception: none.
- Do not import from `recheck-completion.ts` (it is a CLI script, not a library); inline the
  small derivation and comment the step-name rule. Exception: none.
- Never run `git stash`: shared stash across worktrees; use a second worktree for base
  checks. Replacement for set-aside work: WIP commit, then `git reset --soft 24fd010d7c`
  and one returned commit.
- Do not print the command for unaccepted (`open`/`routed`/`refused`) problems — only
  `recorded` entries drive the field. Exception: none.

Restated: one product file, one added output field; tests and scope are A's.

## 6. Ordered steps

1. Read the script end to end and the two `recheck_command` tests.
2. Add the field per section 4 (compute it after the `mutateHookStateStrict` block; one
   `readHookState()` call suffices — reuse the state shape already imported).
3. Run the targeted test (section 7). All 11 tests pass, including the two new ones.
4. One commit on top of 24fd010d7c, message along
   `feat: #680 record-residue-acceptance prints the attempt's recheck command`.

Advisory size: 1 file, ~30 lines, under 12 turns.

## 7. Commands

Targeted tests (run in your worktree; dependencies are already installed):

- `bun test --isolate ./.claude/workflow/scripts/check-residue-acceptance.test.ts`

Keep output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed
`check <label>: <exit> <path>` line. Run your targeted command that way.

## 8. Done-when, evidence and report

Commit hash returned; targeted test green (11 tests, 0 fail); no other file changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
