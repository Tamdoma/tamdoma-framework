# Design: worker-identity-replace

## Binding decisions, verbatim

### Progression (issues/chart/progression-evidence/forks/progression.md, `## Taken`; A's autopilot picks, not operator words)

**Q3 (A's pick, B's F2 dissent stands).** Worker identity is the `skill` field of the fact's handoff and the candidate's handoff, the same files already read for phase, blueprint and units; `factDispatchSkill` is deleted; `recordSuperseded` in advance-phase.ts compares handoff skill the same way, as `recordSupersededByRerun` already does. Candidate eligibility in both readers: a record with `completion_outcome: 'blocked'` and no failure evidence is never clean; otherwise `attemptEvidenceClear` decides, so a blocked residue run whose attributed problems are all accepted and current still replaces (B final check). Same-window candidates follow the same eligibility. Kept: later open and completion than the break, same blueprint and phase, candidate covers every origin unit, missing handoff or skill keeps a cross-window break live. Rejected: raw launcher equality (the bug), no skill match (unrelated work clears breaks), re-dispatch through the old slot or accepting the break (log collision; hard breaks are never acceptable), full WorkIdentity equality (handoff paths differ for the newer round). Standing dissent (B): bind the origin to the preserved attempt's `work_identity` and compare walk bindings; A declined because the reported failure is the launcher name, scope already comes from the handoff file, and a clean same-worker run in a later walk replacing an older walk's break is the wanted result.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1, Q2, Q4, Q5 (owned by pruned-child-terminal, verify-fail-blocks, unrun-checkpoint-skip, analytics-record-update). B's standing dissent (origin binding to a preserved attempt's `work_identity`) is not adopted.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: proof is the hooks and workflow suites' own tests over in-memory or sandboxed hook state with hand-written dispatch records, attempt records and handoff files, calling `advance-phase.ts` and `hardBreakReplaced` the way `.claude/hooks/tests/residue-verdicts.test.ts` and the advance-phase tests do. Each negative in criteria 1-3 is a consequential negative written at charting. The criterion-1 test fails before the change. A deliberate break (comparing `record.skill` again) must turn criterion 1 red. Existing test "a completed attempt with accepted residue replaces the break" keeps guarding the accepted-residue path. No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/hooks/infrastructure/residue-triage.ts` (`hardBreakReplaced`, deletion of `factDispatchSkill`), `.claude/workflow/scripts/advance-phase.ts` (`recordSuperseded`), their tests.

- Worker identity: the `skill` field of the parsed handoff, the same files `hardBreakReplaced` already parses for phase, blueprint and units; a missing handoff or empty skill keeps a cross-window break live and supersedes nothing. No import of `hook-state-tracking.ts` into residue-triage (cycle).
- Eligibility: `completion_outcome === 'blocked'` with no `failure_evidence` is not clean; otherwise `attemptEvidenceClear` decides. Open for the plan: whether `AttemptView` and the `collect` record view need `completion_outcome` threaded from `skill_dispatches` and `attempt_records`, and whether `recordSupersededByRerun` (unchanged identity rule) reads the same eligibility.
- Consumers relying on the changed predicate: `problemBlocking` (close and report readers), `advance-phase.ts` triage blocking (`triageRefusals`, `dispatchBreakBlocking`). They read the predicate only and stay unchanged.
- Unchanged: `attemptEvidenceClear`, residue acceptance, the same-window identity rule (a same-window candidate shares the fact's handoff file).
