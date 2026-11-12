# Blind notes, fork hold-report, Q1, slot D

Read 2026-11-12 at HEAD d8314d882d. Paths are under `.claude/`.

## 1. Pick: a, as one record with one writer and derived liveness
- Where: a `held_outputs` map in hook state (`.spec/orchestrator/.hook-state.json`), keyed by repo-relative path, or by root for an unproven source. Each entry holds the reason, commit key, blueprint, step, skill and time. It is not on a dispatch record, so phase advance does not delete it, and no TTL prunes it.
- Writer: `commitStepOutputs` only. All three commit paths call it and it already holds the full list at the point where it calls `printHolds`. So one write covers every hold reason and every unproven source, with no list of reasons to keep in step.
- When an entry leaves: derived from git, never maintained. One reader drops an entry when the path is clean in git (committed and unchanged), ignored, or gone from disk. A hand commit, a later step commit of the same path and a delete all clear it with no extra command and no change to `commitStepOutputs`' commit logic.
- Who tells the operator: the three callers print the live list on a channel the agent reads. `advance-phase.ts` prints to stdout. The completion and checkpoint paths add it to the completion notice or the checkpoint result. `admin-project-status` lists live entries under Blockers, which covers a session restart.
- Reason: it removes the silent loss (1a) with one record (7a), changes nothing that holds, commits or blocks (4a, the 2026-10-12 decision), and adds one map and one reader.
- Cost: the reader runs one `git status --porcelain` over the recorded paths at phase close and at status. The report lives in a local file, see P1.

## 2. Rejected
- b (release, including my group commit from the map): not in this fork. It changes the 2026-10-12 decision, and the only real case (Soris) cannot be re-read, so the design would rest on no evidence. With the report, a hand commit is the release. Keep it as an operator question after real hold reports exist.
- c (phase close refuses while holds exist): a new block, against 4a. A billable record held by overlap would stop the whole run at phase close.
- A report on the dispatch record, or in a phase log: the record is deleted at advance, and a log is written by the skill, not by the commit code that knows the holds.
- No record, only `git status` at phase close: it cannot tell a held output from the operator's own uncommitted work, so the list would be noise.

## 3. Evidence
All tier better-than-training, read 2026-11-12, unless marked.
- E1 `hooks/infrastructure/step-commit.ts` `printHolds` writes only with `console.error`. `commitStepOutputs` returns `{ outcome: 'held', committed, sha, holds }`, so callers already receive the list.
- E2 Callers of `commitStepOutputs`: `hooks/posttool/skill-completion.ts` `commitVerifiedStepOutputs`, `hooks/infrastructure/hook-state-checkpoint.ts` (checkpoint resolve), `workflow/scripts/advance-phase.ts` main. No other caller.
- E3 Checkpoint sourcing: `hook-state-checkpoint.ts` `latestCompletedPhaseRecord` picks one record. Holds of earlier records of the phase are not replayed or printed there. `advance-phase.ts` loops over every completed record.
- E4 Record deletion: `hook-state-checkpoint.ts` (the sweep that deletes attributed records) and `advance-phase.ts` `deleteBlueprintPhaseRecords`. Other hook-state maps (`triage_problems`, `hard_breaks`, `residue_acceptances` in `hooks/infrastructure/hook-state-core.ts` `HookStateData`) already outlive records. That is the precedent for a map of its own.
- E5 The hook-state file is local. `hooks/infrastructure/step-baseline.ts` blocklists `.hook-state.json` from step commits. It survives a session restart and is lost with the working tree. `hook-state-core.ts` `resetState` deletes it.
- E6 `skills/admin-project-status/SKILL.md` reads `config.md` and `state.md` only, and prints Mode, phase, Progress, Blockers and Next action. It reads no hook state and no git status today.
- E7 Operator decision 2026-10-12 (`issues/chart/phase-lifecycle/forks/step-commit-ownership.md`, Taken, 2a): a hold "prints the reason and paths". Tier operator.
- E8 model-knowledge: stderr of a hook that exits 0 is not given to the agent. If so, holds printed in the completion and checkpoint hooks reach nobody today. Not re-read in host docs.

## 4. Pitfalls
- P1 The report is lost with the working tree (clean checkout, lost machine). So are the held files, because they are untracked, so the report loses nothing the files do not. Removed by an operator step, not code: the phase-close line says "commit these by hand".
- P2 Checkpoint phases source one record (E3). Earlier records' holds were written to the map when their own completion commit ran, so the map covers them. An earlier completed record that never reached a commit (never frozen) is reported only by advance-phase's unproven source, not at checkpoint. Removed by a done-criterion: a checkpoint phase with two completed records, the earlier one unfrozen, shows the earlier record's roots in the report.
- P3 Holds that clear on their own (held at completion, committed at advance) would nag. Removed by derived liveness: the entry is dropped when the path is seen clean.
- P4 `resetState` wipes the map. Removed by a done-criterion: reset prints the live list first.
- P5 A path held twice gets two entries. Removed by keying on the path and keeping the latest reason.
- P6 The count line is ignored if it prints on every close. Removed by a part of the option: nothing prints when the live list is empty.
- P7 K9 (inline handoff records stay open) can raise overlap holds. Removed by the same report. No extra part.

## 5. Questions the fork does not ask
- Q-a Sequential dispatches do not overlap (`hooks/infrastructure/hook-state-tracking.ts` `stampOverlapRoots` skips completed records). Were the ten Soris dispatches open together, or did earlier records never complete? The second is a separate defect, and the report would only expose it.
- Q-b Should the blueprint's final "done" line carry the live hold count? That is the last moment the operator looks.
