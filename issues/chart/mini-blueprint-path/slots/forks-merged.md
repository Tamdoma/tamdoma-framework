# Merged map and fork notes, mini-blueprint-path (A, B, C), 2026-11-22

Sources: slots/map-A.md, map-B.md, map-C.md. Tags name the seats that wrote the line. Framework main 79ddb36cf2.

## Facts all seats agree on

- #816 unchanged on main (A,B,C). `handoff-route.ts` `resolveHandoffPhaseDetailed` returns `unavailable` for `mode !== 'blueprint'`; `gate-repairs.ts` `runDir` exits 1; the test-verify "Repairs epilogue" writes nothing (A,B,C). Buffalo: 13 of 13 walk gate runs refused, not one (B).
- A direct handoff lacks: `mode: blueprint`, `blueprint`, `phase` (and `scope`), the phase's `repairs_with`, a `ROUTE_KINDS` key (keyed by blueprint phase name), and `batch-lane.ts repair`'s blueprint identity (`batch-size-fit.ts` `batchHandoffJson` hardcodes `mode: 'blueprint'`) (A,B,C).
- Buffalo state was `mode: blueprint`, `local-business-website`, `site-client-review`, index 55. Across the six blueprint files each (skill, route) of a gate maps to exactly one phase and one `repairs_with` (B; C low confidence on satellite uniqueness).
- The walk already mixes modes: 178 `ext-mb-r*` batch handoffs are `mode: blueprint`, `phase: development-data-extraction`, dispatched during `site-client-review` with no state drift (A,B). Out-of-slot blueprint completion is `refused`, emitted as INFO `stale-phase-completion`, no state write (A,B,C). The planner's "Design Request Walk" already orders blueprint-mode handoffs with a real blueprint name, proven by `check-variant-count-proofs.ts` case 3 (A,B,C).
- #820 unchanged (A,B,C). The token lives only in `admin-design-mini-blueprint/SKILL.md` and `kit/quickref.md` (A,B,C). `validate-handoff-schema.ts` `manifestInputsToValidate` skips an optional input unless it is integer, boolean or has `path_class`, `minimum`, `nonempty` or `max_items_from`; `write-review-copy` `unit_ids` is optional `type: array`, so neither `validateNoFillInputValue` nor `validateArrayInput` ran; a string for an array was admitted (B,C). `handoff-resolver.ts` `draft` does not validate input values (B,C).
- Of the plan's placeholders, the ones with a rule in "Verify-Phase Handoffs" (handoff paths, deliverable paths) were filled; `unit_ids`, free text with no rule, leaked into 3 handoffs (A,B). Count 10 vs 11 unsettled (B).
- No paid re-record and no live walk needed for any mechanical criterion (A,B,C). No recording replays planner output (B,C).

## F1 #816: how a walk gate reaches the repair pipeline

- O1 blueprint identity (A,B): a walk phase whose (skill, route) matches exactly one phase of the state's effective blueprint carries that phase's `mode: blueprint`, `blueprint`, `phase`, `scope`; others stay direct. Reuses running code end to end (`run-dir`, `emit`, `batch-lane.ts repair`, `phaseAdmitsSkill` strictness from #779). Cost: a current-slot match would advance real state or open its checkpoint (`checkedProgression`); a later-phase match is BLOCKed by `validateSlotPosition`; no help when no blueprint state exists (C). Lock 4 holds (A,B,C).
- O2 `runDir` accepts a direct handoff naming a phase (A as b, B): a third identity shape every consumer must rule on; M5, M6 still fail; changes the epilogue text, a model-facing input, which forces a paid re-record of finished-site-review recordings (B).
- O3/1B one (skill, route) repair table, direct accepted everywhere (C; B as O3): `run-dir` resolves from (skill, route), `emit` uses a canonical route key and `blueprint: "direct"` or the workspace blueprint, `batch-lane.ts repair` emits `mode: direct` repair handoffs. Works with no blueprint state (C). Cost: repair batch handoffs skip `phase-sequence` and `phaseAdmitsSkill` (C relies on `context-build.ts` `REPAIR_OWNERS`); wide change to `ROUTE_KINDS`, `batch-size-fit.ts`, blueprint schema, `advance-phase.ts`, `checkpoint-gate.ts` (B).
- O4 report only, convert by rule (A,B,C reject): the step that lost finding classes; against the lock.
- O5 transient blueprint run through `blueprint-call.md` (B): makes checkpoints and resume real; breaks the lock 4 sentence; largest.

## F2 who sets the identity (only under O1)

- F2a `handoff-resolver.ts` `draft` derives it from (skill, route) against the effective blueprint: unique match or none, one right answer (B). The runbook says every walk handoff is drafted through `draft` (B).
- F2b the planner names the blueprint phase in a plan key (A): a model picks a value a script can compute (B).
- F2c runbook prose tells the orchestrator (B): the hand step that failed.
- Slot rule (B PF1, PF2; C pitfall 1): a match on the current slot or a later phase is refused by `draft`, naming the phase; falling back to direct there would lose repairs silently again (B).
- No-state walks keep the planner naming the blueprint (Design Request Walk); state wins when present (B PF7).
- `runDir` on a direct handoff: keep today's loud exit 1 (A) vs print `NOT_REPAIRS_GATE` since a direct gate has no declared repair owner (B PF9).

## F3 #820: run-time inputs and where an unresolved one stops

- Delete the `<filled-by-orchestrator>` convention (A,B,C), and also the `"<operator direction>"`-style value placeholders in "Design Request Walk" (B F4; C removes `<operator...>` via its pattern). Run-time inputs are omitted from the plan and filled by the runbook's existing rule; required ones already surface as MISSING in `draft` (C).
- Refusal home:
  - O3a validate every provided declared input against its manifest type in `manifestInputsToValidate` (B,C): the Buffalo case is refused as "expected array, got string" with no token pattern; one definition already imported by `enforcement/rules/handoff-schema.ts` and `hooks/scripts/validate-handoff.ts` (B).
  - Shared unresolved-placeholder module imported by `draft` and the validator, merging `NO_FILL_VALUE_PATTERNS` and `STRATEGY_PLACEHOLDER_RE`, matching `<filled-by-orchestrator...>` and `<operator...>` in `inputs` and `outputs` only (C). A token pattern on top of a deleted convention (A's reading).
  - A new hook rule (B rejects, 4a) or each skill's Step 0 (A,B,C reject: prose copies, wasted paid spawn).
  - Typed plan references filled by a runner (A as option, B O2, C 2B): adds grammar and needs producers to record changed units; C says it breaks lock 4.
- A string-typed input holding a stray token still passes under O3a alone (B PF6).

## Points outside the seeds

- F5 (B): the runbook claims a `checkpoint_gate`, Recent-Actions rows and crash resume that direct handoffs never produce (`evaluateSkillCompletion` returns `progression: null`; Buffalo state has no rows). B proposes deleting the false claims and a handoff-id rule for resume.
- Stale `outputs.deliverable_path` examples in `kit/quickref.md`, already refused by `validate-handoff-schema.ts` `handoff-deliverable-path-removed` (C).
- `checkpoint-gate.ts` and `user-phase-gate.ts` inspect state on direct spawns (C): hook-guards' territory.

## Pitfalls and what removes each

- Current-slot or later-phase match (B,C): `draft` refusal naming the phase (B).
- Record rules for non-batch blueprint handoffs (`hook-state-tracking.ts`, `hook-state-checkpoint.ts`) (B low confidence): run the gate twice in sequence in the proof (B).
- Round bound: under O1 walk gates reach `emit`; repair-round-bound (failed) reads earlier envelopes of the same gate, including the original build's runs; its criterion 3 ends a chain at a run that did not stage the unit (B). Under 1B, `blueprint` key must be deterministic (C).
- O3a refuses handoffs that pass today (B,C): run the validator over committed fixtures and a copy of Buffalo's 285 handoffs before landing (B), full `hooks:verify` (C).
- A `<` pattern refusing valid text (A,B,C): O3a has no pattern; any pattern skips `objective` and `operator_prompt` (B,C).
- Fixtures copied from Buffalo carry client review text in `objective`: cut it (B).

## Split

- #816 leaf and #820 leaf, independent (A,B,C). B adds an optional runbook-truth leaf (F5). File collision, not dependency, with repair-round-bound (`gate-repairs.ts`, `mini-blueprint-plan.md`) and review-findings-by-cause (`emit`) (B,C).

## Where slots differ

1. F1: O1 (A,B) vs one direct-accepting route table (C).
2. Who sets identity: `draft` derives (B) vs planner key (A, first draft).
3. `runDir` on direct: loud exit 1 (A) vs `NOT_REPAIRS_GATE` (B).
4. #820 refusal: type validation only (B) vs a shared placeholder module at draft and validator plus type validation (C).
5. F5 runbook truth: in scope as a leaf (B) vs not raised (A,C).
