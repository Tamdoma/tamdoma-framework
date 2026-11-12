# Blind notes: hold-report Q1, slot C

Evidence detail: slots/work-C-hold-report.md.

## 1. Pick: a, one durable hold record in hook state, written at commit time

`commitStepOutputs` in step-commit.ts is the sole funnel: three call sites, all ignoring `result.holds` while printHolds writes stderr only. The same place that prints writes one durable entry per held file (path, reason, record key, frozen hash) into a new top-level hook-state key, deduped by path and hash across replays. Written at every commit attempt, not at phase close, because auto-advance can delete records with no phase-close commit and checkpoint sources only the latest completed record, so close-time collection misses holds either way. Readers print outstanding entries without refusing: advance-phase stdout at phase close, and admin-project-status after a restart, which already reports blockers. An entry leaves the report when a read-time git check shows the file committed and clean, or gone. No ack write.

Reason: this is the one named record signpost 7a asks for, placed where every hold already passes. Hook state survives both threats in the question: deleteBlueprintPhaseRecords and the pruners touch only named keys, and the state file survives restart. It changes nothing about what holds or what commits, so the 2026-10-12 operator decision is untouched.

Cost: one state key with strict-mutation discipline (the write must go through mutateHookStateStrict and be registered in preserveStrictOwnedState, or a stale snapshot write clobbers it), two reader print sites, and the completion notice should stop saying only "passed" while files are held. Held files still need a hand commit; the report makes that an informed operator action instead of a silent loss.

## 2. Rejected

- b, release on overlap end. Committing held files is the operator's call under the 2026-10-12 decision, so an autopilot pick cannot take it. It is also not buildable cheaply: nothing fires when the last overlapping record completes, there is no root-to-records index, a frozen hash proves content and not authorship or step attribution, and test C4 pins the opposite behavior. My map pick was b; the carries move it to the needs sheet as a named operator decision with #580 as its evidence, not into this leaf.
- c, phase close refuses while holds exist. A new block (signpost 4a, N4), and it deadlocks: baseline-missing, outputs never frozen, freeze failed, claimed by multiple attempts, predecessor has no terminal snapshot and page not clean at predecessor admission have no operator remedy. A refusal with no exit is worse than the silent loss it replaces.

## 3. Evidence

- practitioner, .claude/hooks/infrastructure/step-commit.ts commitStepOutputs and printHolds, read 2026-11-12: sole funnel, stderr only, commit key marked only on a zero-hold commit, so replays re-attempt and re-print under different keys. Some computed holds (git failure, unchanged file under an unproven root) never print at all today.
- practitioner, .claude/hooks/infrastructure/hook-state-checkpoint.ts latestCompletedPhaseRecord and .claude/workflow/scripts/advance-phase.ts phase-advance commit, read 2026-11-12: checkpoint sources the latest completed record only; advance sources all. Earlier records' holds are dropped from checkpoint replay, which is why the report must be written at each record's own commit.
- practitioner, .claude/hooks/infrastructure/hook-state-core.ts and hook-state-tracking.ts, read 2026-11-12: state file at .spec/orchestrator/.hook-state.json, gitignored, survives restart; deletion and pruning iterate named keys only; strict-owned keys need preserveStrictOwnedState registration.
- practitioner, skill-completion.ts completion notice and hook-state-checkpoint.ts approve output, read 2026-11-12: a skill reports passed while files are held, and checkpoint approval prints fixed text with no holds. stderr is the only place holds appear today.
- practitioner, admin-project-status skill, read 2026-11-12: reads project state and already prints a Blockers section; no SessionStart hook exists, so it is the restart-time reader.
- practitioner, .claude/hooks/infrastructure/step-baseline.ts git status and hash helpers, and advance-phase.ts recordExcusedByAcceptance with residue_acceptances, read 2026-11-12: read-time git classification already exists for dropping resolved entries, and an acceptance record is the precedent if an ack is ever needed.
- operator, issues/chart/phase-lifecycle/forks/step-commit-ownership.md Taken 1a and 2a (2026-10-12) and intake #580, read 2026-11-12: holds print and skip, never commit unproven files, and the expected behavior is committed by phase end or the operator told.

## 4. Pitfalls

- P1 The report write loses to a concurrent stale state snapshot. Removed inside the option: strict mutation plus preserveStrictOwnedState registration, with a done-criterion test racing a snapshot write against a hold write.
- P2 Replays flood the report with the same file under three commit keys. Removed inside the option: dedupe on path and frozen hash, updating reason and last-seen.
- P3 A later dispatch legitimately commits a held file and the entry cries wolf forever. Removed inside the option: readers drop entries the git check shows resolved, at read time.
- P4 The report misses reasons that never print today, so "every hold reason" is claimed but false. Removed by a done-criterion: one fixture per reason class, including the unproven sources and git failure, each landing in the record.
- P5 Report written only at phase close misses auto-advanced phases whose records are already deleted. Removed inside the option: write at commit time in the funnel.
- P6 Inline handoff records now stay open through their run (inline-completion f, K9), widening overlap windows. No extra part: the funnel records the hold whatever stamped the root.

## 5. Question the fork does not ask

Should the report separate holds the operator can remedy (overlap: review and commit by hand, ideally with the exact paths ready to add) from holds with no remedy (baseline missing, freeze failed), where the only honest operator action is to know the file is unproven? One undifferentiated list sends the operator chasing entries nobody can fix, and the remedy split also decides whether an entry should ever need an acceptance to leave the report.
