# Rebuttal, fork hold-report, slot D

Read 2026-11-12 at HEAD d8314d882d. Evidence is tier better-than-training (code read today). Paths are under `.claude/`.

## Options
None.

## Evidence
None.

## Pitfalls and points where slots differ
- R1 Entry key: I keep path. The fact reported is "this path is uncommitted", and git answers it per path. A hash in the key (C) makes a new entry each time the content changes, and a commit-attempt key (B) makes one per replay. Both then need a dedupe step that the path key does not.
- R2 Exit for a missing file: I change my position and move toward B. Dropping a missing entry silently hides the exact loss #580 names (a reset or cleanup removes an untracked billable record). B's "stays until an explicit disposition" needs a new command, and it would nag forever on a normal case: `hooks/infrastructure/step-commit.ts` already has the hold reason "content drift (file deleted)" for a file a later step removed.
  - Middle with no command: a missing entry is printed once more, marked missing, at the next report, then dropped. That costs one flag on the entry.
- R3 Exit test: I accept B's point. An empty `git status` does not prove a commit. The baseline uses `git status --porcelain -uall` (`hooks/infrastructure/step-baseline.ts`, the status helper), which prints nothing for an ignored or never-existing path. The exit test must be: tracked in HEAD and clean.
- R4 Ignored files: I keep "drop". A held file is never ignored when it is held, because the baseline and freeze see only what `git status` lists. It becomes ignored only by a later `.gitignore` edit, which is the operator's own disposition. Low stakes either way.
- R5 Crash gap (B F8): the gap is real. `workflow/scripts/advance-phase.ts` deletes the records inside the state mutation (`deleteBlueprintPhaseRecords`) and calls `commitStepOutputs` after it, in `main`. `hooks/infrastructure/hook-state-checkpoint.ts` does the same in checkpoint resolve. I disagree with a pending entry that is "resolved after the commit". No resolve step is needed. The sweeping mutation already computes `commitFiles` and `commitUnproven`. It can write those paths into the hold map in the same mutation. Derived liveness then drops each one that the commit lands, and a crash leaves them reported. It reuses the same write helper and the same exit rule.
- R6 A related loss the merged notes do not name: both callers wrap the commit in `try` and print a thrown error to stderr only (`hook-state-checkpoint.ts`, "step commit warning"). A throw inside `commitStepOutputs` before its hold write would lose the report. R5's write-before-commit covers it. Otherwise the writer must run before any git call.
- R7 `clean:state`: I withdraw print-before-reset and accept B's limit. The script deletes the file directly in `package.json` and does not call `resetState`, so printing first would mean rewriting that script.

## Open questions
None.
