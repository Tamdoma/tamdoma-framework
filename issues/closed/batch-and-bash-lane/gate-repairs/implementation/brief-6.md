# Brief 6: three-signal wording in orchestrator docs

## 1. Goal

Rewrite the completion wording in the two orchestrator/finalize docs to the three signals (plan D9 invocation form, D13): file presence is coverage, the worker log is outcome, the gate is acceptance.

## 2. Numbered acceptance criteria

1. `.claude/workflow/orchestrator/parallel.md` states the three signals in the Repair Lane, Batch Scripts, round-dispatch re-dispatch step, and finalize bullet (brief line citations resolved by content, since batch-lane-module shifted lines).
2. The repair invocation in `parallel.md` shows the 9-arg form with `<gate-handoff>` and says repair refuses stale, logless, and halted runs.
3. `write-content/subroutines/finalize/sync-manifest.md` Purpose, Process, and Output define `complete` as generated coverage only, never acceptance, and point at the gate verdict for acceptance.
4. No sentence in either file reads an existing file as accepted or tells the orchestrator to skip a failed worker's partial output forever.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/orchestrator/parallel.md` (Batch Model triangle, Batch Scripts, Round Dispatch Protocol step 7 area, Repair Lane, Completion Checkpoint)
- `.claude/skills/write-content/subroutines/finalize/sync-manifest.md` (full, 60 lines)
- `.claude/skills/_shared/scripts/batch-lane.ts` repair usage (brief-2 output; exact 9-arg form)
- Pattern to copy: the batch-lane-module `complete`-as-coverage sentence style already in these files.

## 4. Change list and needed interfaces

- Edit only the two doc files. Wording constraints: keep every command form exact (copy the live 9-arg usage string); keep the `sync` one-argument description; the re-dispatch step must say pending units re-dispatch while failed units go through the gate's repairs file, never "never re-run completed units" alone.
- New Repair Lane content: gate writes `repairs.json` at its terminal verdict (`repairs: []` only on acceptance, no file on HALT); orchestrator passes that run's gate handoff path to repair; refusal codes named (`GATE_HANDOFF_ID_MISMATCH`, `GATE_LOG_MISSING`, `GATE_LOG_HALTED`).

## 5. Do-not, reasons and exceptions

- Do not change commands, code, or any other doc; reason: wording-only unit. Exception: none.
- Do not add a second terminal-state engine or status value; reason: locked exclusion, reuse stays. Exception: none.
- Do not leave a stale "existing file means complete/accepted" sentence anywhere in these files; reason: that is the bug's doc half. Exception: none, grep to prove it.
- Restated: two files, wording only, no new machinery, no stale acceptance sentence survives; conflicts return as mismatches.

## 6. Ordered steps

1. Read the §3 files; grep both for `complete`, `accept`, `skip`, `never re-run` to inventory every sentence to fix.
2. Rewrite the `parallel.md` passages for criteria 1-2.
3. Rewrite the `sync-manifest.md` passages for criterion 3.
4. Re-grep for criterion 4 and run the §7 command.

Advisory size: 2 files, about 8 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with before/after quotes per passage and the proving greps pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
