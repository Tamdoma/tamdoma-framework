# Plan: phase-close-obligations

Direct synthesis (debate: no). Brief and design agree; no conflict to record.

## Decisions

- D1: Obligation key is (blueprint walk, phase, unit_id). Inventory is the manifest `units[]` for the live request; evidence is the evaluator's `request_id` + `artifact_revision` + `input_revision`. No manifest unit, no obligation.
- D2: A unit closes iff `readOutcomes` shows `disposition complete` + `current true` on the live `request_id`. The missing set is `unfinishedUnits()`. A residue list naming unit 5 never proves units 1-4.
- D3: Delete `manifestMissingUnits` (`advance-phase.ts:210-232`). Keep `manifestUnitOutputPaths` for step-commit evidence only, never for coverage.
- D4: Veto scope is per-unit for HALT and effort (via `SignalOrigin.unit_id`), per-dispatch for context-delivery and Skill failure (blocks every unit in `handoffUnitIds` of that dispatch). Unknown-origin signals block the whole phase.
- D5: A record with `failure_evidence` or without `completed_at` is excused iff every unit in its handoff is complete+current AND its worker termination is confirmed (`termination_records`, via the excluded-worker-stop path; `isNeverForked` records need no termination). Else it blocks and names the unproven unit. Killed + proven + confirmed closes; killed + proven + unconfirmed blocks.
- D6: `checkGateRule` computes over the active set (`readActiveSet` / `readRetiredPathSet`). A failed envelope covering A+B+C refuses until a later gate run scoped to the active set passes with `repairs: []` bound to its own handoff id. Dropping retired repairs without that rerun never passes.
- D7: Attempt records are append-only `HookStateData.attempt_records` keyed by `window_key:opened_at`, written before `pruneSkillDispatches` deletes and before `deleteBlueprintPhaseRecords` deletes. Fields: dispatch id, handoff_path, units, opened/completed, failure_evidence, termination ref. No cost field exists on dispatch records, so nothing cost-specific is invented.
- D8: Replay tests r2/r3/r4 change expectations, each changed assertion citing `close-rule Taken Q1-1a` as the reason.
- D9: Spine stage 8 runs the real close over stage 3+6+7 outputs and deletes the `stage 8 stand-in` block. Admission and reconciliation stay residue-triage owned; this leaf only wires the real close.
- D10: Docs change is `parallel.md` close/coverage/finalize wording only.

## Read-first

- `docs/reference-index.md`, `.claude/workflow/AREA.md`, `.claude/hooks/AREA.md`, `learnings/LESSONS.md`
- `.claude/workflow/scripts/advance-phase.ts` (close rule, gate rule, refusals)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`readOutcomes`, `unfinishedUnits`, `unitStatus`)
- `.claude/hooks/infrastructure/residue-triage.ts` (`residueDisposition`)
- `.claude/skills/_shared/scripts/active-set.ts` (`readActiveSet`, `readRetiredPathSet`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`pruneSkillDispatches`, `terminationBlocking`)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`deleteBlueprintPhaseRecords`)
- `.claude/hooks/tests/phase-advance-replays.test.ts` (r2/r3/r4), `.claude/hooks/tests/unit-outcome-spine.test.ts` (stage 8 stand-in)
- `.claude/workflow/orchestrator/parallel.md` (close/coverage/finalize lines)
- `issues/chart/phase-outcomes/forks/close-rule.md` (Taken Q1-1a)

## Interfaces

- Obligations `{walk: blueprint, phase, unit_id, revision: {request_id, artifact_revision, input_revision}}`
- Evaluator: `readOutcomes(manifestDir)`, `unfinishedUnits(manifestDir, manifest)`, `unitStatus(manifestDir, {unit_id})` from `unit-outcomes.ts`
- Triage: `residueDisposition(state, problemId, {phaseEnteredAt})` from `residue-triage.ts`
- Selection: `readActiveSet({variantsDir})`, `readRetiredPathSet()` from `active-set.ts`
- Termination: `terminationBlocking(state, retired)`, `getTerminationRecord(key)` from `hook-state`
- Registry: `deleteBlueprintPhaseRecords(state, blueprint, phase)`, `pruneSkillDispatches` (add preserve-before-delete)

## Acceptance (before tests)

- AC1 (brief 1): round 1 completes units 1-4 and fails 5, round 2 carries only 5 and closes.
- AC2 (brief 2): killed record + all units proven + termination confirmed closes; same record unconfirmed blocks; any unproven unit blocks naming the unit.
- AC3 (brief 3): residue list naming only unit 5 leaves units 1-4 unproven.
- AC4 (brief 4): HALT/effort for one unit blocks that unit; context-delivery/Skill failure blocks every unit in that dispatch.
- AC5 (brief 5): failed A+B+C gate + selection B refuses until a B-only rerun passes; dropping A/C repairs never passes.
- AC6 (brief 6): attempt records (dispatch id, units, failure) readable after close and after TTL cleanup.
- AC7 (brief 7): checkpoint approval, entry freshness, cohort barrier refuse as before.
- AC8 (brief 8): output file exists + disposition not complete blocks and names the unit.
- AC9 (brief 9): spine stage 8 runs real close on evaluator + triage real outputs; stand-in deleted.

## Units

### Wave 1

- U1 attempt preservation. Owns: `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/tests/close-attempt-records.test.ts` (new). Shared resource: none. Prereq: none. Covers AC6.

### Wave 2

- U2 close rewrite. Owns: `.claude/workflow/scripts/advance-phase.ts`, `.claude/workflow/scripts/lib/close-obligations.ts` (new helper iff the rewrite needs it; else advance-phase only). Shared resource: none. Prereq: U1 (delete path calls the U1 preserve fn). Covers AC1-AC5, AC7-AC8.

### Wave 3 (U3, U4, U5 share: disjoint paths, no shared test resource, all need U2)

- U3 replay + close proofs. Owns: `.claude/hooks/tests/phase-advance-replays.test.ts`, `.claude/hooks/tests/phase-close-obligations.test.ts` (new). Shared resource: none (temp spec sandbox per test). Prereq: U2. Covers AC1-AC8.
- U4 spine stage 8. Owns: `.claude/hooks/tests/unit-outcome-spine.test.ts`, `.claude/hooks/tests/fixtures/outcome-spine/stage-8/` (new). Shared resource: none. Prereq: U2. Covers AC9.
- U5 docs. Owns: `.claude/workflow/orchestrator/parallel.md`. Shared resource: none. Prereq: U2 (wording follows landed behavior). Covers doc side of AC1/AC5/AC8.

## Docs affected

- `.claude/workflow/orchestrator/parallel.md`: rewrite close rule (:108 refuses until every record finished), file-presence-is-coverage lines (:83, :96, :181, :219), and repair-lane close wording to evaluator-disposition + active-scope gate rerun.
- No other agent or human doc states the L02 criterion 9 coverage/supersession/gate-scope rules; `invoke-contract.md:172` (residue log is not DONE evidence) stays true and is untouched.

## Proof map

- AC1: `bun test --isolate ./.claude/hooks/tests/phase-close-obligations.test.ts` (round-2-only-5 closes). Catches full-history supersession. Size: seconds. Rerun when `advance-phase.ts` or evaluator changes.
- AC2: same file (killed proven+confirmed closes; unconfirmed blocks; unproven names unit). Catches dropped live-worker barrier. Size: seconds. Same trigger.
- AC3: same file (residue list proves nothing else). Catches residue-as-proof. Size: seconds. Same trigger.
- AC4: same file (per-unit vs per-dispatch veto scope). Catches whole-phase veto collapse. Size: seconds. Same trigger.
- AC5: same file (failed A+B+C gate, B-only rerun). Catches drop-excluded-repairs pass. Size: seconds. Same trigger.
- AC6: `bun test --isolate ./.claude/hooks/tests/close-attempt-records.test.ts` (records readable after close + TTL prune). Catches cleanup erasing attempts. Size: seconds. Rerun when hook-state files change.
- AC7: `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` (checkpoint/entry/cohort refusals unchanged). Catches barrier regression. Size: seconds. Rerun when `advance-phase.ts` changes.
- AC8: same close test file as AC1 (file-exists-but-unproven blocks, names unit). Catches file-presence rule surviving. Size: seconds. Same trigger.
- AC9: `bun test --isolate ./.claude/hooks/tests/unit-outcome-spine.test.ts` (stage 8 real, stand-in gone). Catches stubbed spine. Size: minutes. Rerun when close or spine fixtures change.
- Full: `bun run hooks:selftest`. Catches cross-file regressions. Size: minutes. Rerun before handoff.

## Credentials

Design names no credential variables. `akrogon status phase-close-obligations` shows no `Missing:` lines. No human-only blocker.

## Implementation notes (2026-10-09)

- D5 refined: a completed record whose failure is a reported verdict (residue,
  failed gate, status failed) is excused by proof alone; confirmed
  termination is additionally required only when the worker's end was never
  cleanly observed (killed run, still-unfinished forked record). Records that
  never forked need no termination. Without this, AC1's ordinary
  residue-then-retry batch could never close (no stop path runs there),
  contradicting brief 1 and #159. Retired-attributed records keep the full
  barrier via `terminationBlocking` in `pendingRefusals`.
- D2 refined: coverage excludes units named in `bindings.evaluator.unit_ids`
  of accepted-current leftover/checker problems for the closing manifest.
  Accepted residue is a terminal outcome for the named obligation
  (accepted-residue Taken Q1-1a); without this, the accepted checker
  complaint in the `accept: failed manifest record` replay could never
  close. Freshness rides on the disposition.
- Seed formats U3/U4 must reuse: `retired_designs` rows as JSON
  (`{"path": ..., "retired_at": "..."}`, the select-mockup writer form;
  unquoted YAML timestamps parse to Date and are dropped by
  `readRetiredSet`); outcome proof via real `evaluateAttempt` on fact
  logs, never hand-written stores.

## Open limitation

No cost field exists on dispatch records, so preserved attempt records carry dispatch id, units, failure and termination only. If a cost field lands later, the preserve function must copy it.
