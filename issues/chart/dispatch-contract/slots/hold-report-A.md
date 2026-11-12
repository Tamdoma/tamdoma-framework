# Fork notes, hold-report, slot A

Written 2026-11-12 before reading B, C, D for this fork.

1. Pick: a, at the producer. `commitStepOutputs` (`.claude/hooks/infrastructure/step-commit.ts`) is the one place every commit route passes (completion `skill-completion.ts`, checkpoint `hook-state-checkpoint.ts`, phase advance `advance-phase.ts`). It records each hold and each unproven root it meets, every reason, into one durable list in hook state (`/.spec/orchestrator/.hook-state.json`, a top-level field, not on dispatch records): path or root, reason, commit key, blueprint step, first held time; one entry per path, replaced on a later hold. It removes the entry of a path it commits. Readers derive the open report by dropping entries whose path is now tracked and clean or absent (one `git status` read), so a file the operator commits by hand leaves the report with no extra step. advance-phase prints the open report on stdout after every advance and checkpoint resolve prints it too (both outputs reach the orchestrator, which relays them); `admin-project-status` prints it on demand. Cost: one hook-state field and one reader helper; the stderr-only print goes.
2. Rejected:
   - b, commit shared files once the overlap ends: contradicts the operator's 2026-10-12 decision (1a overlap holds, 2a never commit unproven files); changing it is the operator's. Recorded only.
   - c, phase close refuses while holds exist: a change to what blocks (N4) and against 2a ("phase progression is unchanged").
   - Report on the dispatch record: deleted at phase advance (the #580 mechanism).
   - Report in a `.spec` markdown log per phase: a second record of the same fact; hook state already outlives sessions and records.
3. Evidence:
   - better-than-training, `step-commit.ts` `printHolds` and `commitStepOutputs`, read 2026-11-12: holds go to stderr only; `StepCommitResult.holds` is returned but all three callers ignore it (`skill-completion.ts` commit call, `advance-phase.ts` `advanced` case, `hook-state-checkpoint.ts` resolve).
   - better-than-training, hold reasons at HEAD: `step-baseline.ts` `applyOverlap` and `commitSourcesFor` (baseline-missing, freeze failed, outputs never frozen), `step-commit.ts` claim, predecessor, retry and drift reasons.
   - better-than-training, `hook-state-core.ts`: hook state lives at `/.spec/orchestrator/.hook-state.json`, outside dispatch records.
   - operator 2026-10-12, `issues/chart/phase-lifecycle/forks/step-commit-ownership.md` Taken 1a, 2a.
4. Pitfalls:
   - The report grows forever with files nobody will commit. Removed by deriving the open set from live git status at read time; an entry for a file now clean or absent drops out.
   - The orchestrator ignores the stdout line. Removed by the orchestrator docs naming the relay where advance-phase output is read today, checked by a test of the printed report, not its wording.
   - Checkpoint commits only the latest completed record, so earlier records' files could be neither committed nor held. Needs checking (B's map finding); if true, those files are unproven and must be reported too.
   - Hook state writes race with the lease. Removed by writing inside the existing state mutation the commit callers already hold, or the plan names the lock.
5. Question the fork does not ask: should a step commit that holds a file the domain purchase lane wrote be told apart in the report? (No: the report lists path and reason; domain-lane owns its single-writer files.)
