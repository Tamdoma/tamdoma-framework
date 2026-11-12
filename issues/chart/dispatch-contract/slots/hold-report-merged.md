# Merged notes: hold-report

Merged by A, 2026-11-12, from hold-report-A.md, -B.md, -C.md, -D.md. Tags name the slots that wrote the line.

## Options

- a (A,B,C,D): one durable hold record in hook state (`.spec/orchestrator/.hook-state.json`), a new top-level field, not on dispatch records, no TTL or phase sweep (A,B,C,D). One writer: `commitStepOutputs`, the funnel all three commit routes pass, writing the full `StepCommitResult.holds` plus unproven roots, so every reason is covered without a reason list (A,B,C,D). Written at every commit attempt, not at phase close, so checkpoint's latest-record-only sourcing and auto-advance lose nothing (B,C,D). Readers derive the live list from git at read time (A,B,C,D) and print it without refusing: advance-phase stdout (A,B,C,D), the completion notice and the checkpoint result (B,C,D; today a skill reports "passed" while files are held, C), `admin-project-status` after restart (A,B,C,D; it reads no hook state today, B,D). Nothing prints when the live list is empty (D). Cost: one strict-owned field (written through `mutateHookStateStrict`, registered in `preserveStrictOwnedState`, or a stale snapshot write erases it, B,C), one reader helper, the print sites.
- b, release on overlap end (rejected A,B,C,D; C and D changed their map picks): contradicts the operator's 2026-10-12 decision; nothing fires when the last overlap ends; a frozen hash proves content, not authorship; test C4 pins the opposite (C). Operator question, recorded only.
- c, phase close refuses (rejected A,B,C,D): a new block (N4), against 2a; deadlocks on reasons with no remedy (baseline-missing, freeze failed, claimed by multiple attempts) (C).
- Rejected stores: dispatch record (deleted at advance), phase log (written by the skill, not the commit code; mutates verified evidence), a `.spec` markdown report (a second record unless `clean:state` survival is required, B), git status alone (cannot tell a held output from the operator's own dirt, D) (A,B,C,D).

## Evidence

- better-than-training, `step-commit.ts` `printHolds` (stderr only) and `commitStepOutputs` (returns holds; commit key marked only on a zero-hold commit) (A,B,C,D). Some computed holds never print today: git failure, unchanged file under an unproven root (C).
- better-than-training, the three callers ignore `result.holds` (A,B,C,D).
- better-than-training, `hook-state-checkpoint.ts` `latestCompletedPhaseRecord` sources one record; `advance-phase.ts` loops all (A,B,C,D). Each record's own completion commit runs `commitStepOutputs`, so writing at every commit covers earlier records (C,D).
- better-than-training, record sweeps (`deleteBlueprintPhaseRecords`, the checkpoint sweep) and pruners touch named keys only; `triage_problems`, `hard_breaks`, `residue_acceptances` already outlive records (C,D).
- better-than-training, hook state is local, gitignored, blocklisted from step commits, backed up and atomically replaced; survives restart; `clean:state` / `resetState` deletes it; no production session-reset caller found (B,C,D).
- model-knowledge, stderr of a hook that exits 0 does not reach the agent, so holds printed by the completion and checkpoint hooks reach nobody today (D, unre-read).
- better-than-training, `admin-project-status` reads `config.md` and `state.md`, prints Blockers; no SessionStart hook exists (B,C,D).
- operator, 2026-10-12 Taken 1a, 2a (A,B,C,D).

## Pitfalls and what removes them

- Only overlap holds reported (B,C): one fixture per reason class, unproven sources and git failure included, each lands in the record (C P4, B R1).
- Stale snapshot write erases the record (B,C): strict ownership, and a test racing a snapshot write against a hold write (C P1).
- Replays flood the report (C,D): one entry per path, latest reason kept (A,D); C keys path plus frozen hash; B keys by commit attempt and dedupes on render.
- Entries nag forever (A,C,D): derived liveness. When an entry leaves differs: tracked and clean (A,B,C,D); gone from disk (A,C,D; B: a missing formerly untracked file stays reported until an explicit disposition); ignored (D drops; B keeps, ignored is not committed). B: empty `git status` alone does not prove tracked; require tracked in HEAD and clean in index and worktree.
- Crash between the record sweep and the step commit at advance or checkpoint loses the last commit inputs and their report (B F8): B wants a pending entry written inside the sweeping mutation, resolved after the commit.
- Checkpoint phase with two completed records, the earlier unfrozen (D P2): covered by write-at-each-commit; done-criterion shows both records' holds after the sweep.
- `clean:state` wipes the record (B,D): B names it as a limit; D has reset print the live list first.
- The orchestrator ignores the line (A): docs name the relay where advance-phase output is read; a test of the printed report by function.
- K9 inline overlap widening (B,C,D): reported by the same record, no extra part.

## Open questions

- Should the report split holds the operator can remedy from holds with none (C)?
- Were the ten Soris dispatches open together, or did earlier records never complete (D Q-a)? Unknowable here.
- Should the blueprint's final done line carry the live hold count (D Q-b)?

## Points where slots differ

- Entry key: path (A,D), path plus hash (C), commit attempt (B).
- Exit for missing and ignored files (see Pitfalls).
- Crash gap: pending entry before the sweep (B) vs not raised (A,C,D).
- `clean:state`: limit (B) vs print-before-reset (D).
