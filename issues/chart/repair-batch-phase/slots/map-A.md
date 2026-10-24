# Opening map: repair-batch-phase (slot A)

Written before reading any peer map. Evidence tier better-than-training (inspected code), read 2026-10-21.

## Cause

Confirmed. `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts:56` admits a blueprint handoff only when some phase has `name === handoff.phase && skill === skillName`. The repair handoff names `phase: content-verify` (skill `write-satellite-content`, `repairs_with: write-satellite-batch`, `.claude/workspaces/seo/blueprints/satellite-network-v2.md:44-48`) and is dispatched as `write-satellite-batch` (slot identity resolved at `phase-sequence.ts:74`), so it is refused. `.claude/hooks/validation/validate-handoff-schema.ts` (`skillMatches` filter) already admits `candidate.repairs_with === h.skill`, so two guards disagree on the same handoff.

The rule has existed since 854b5bb52 (2026-07-17); `repairs_with` arrived later (8803fbefb, 2026-09-13) and only the schema check learned it. The website blueprints' `repairs_with: dev-extract-batch` gates hit the same refusal.

## The class

"Which skill may act in this phase" is decided independently at these sites, each `name + skill` only:

1. `phase-sequence.ts:56` `skillPhaseDeclarationError` (the observed block)
2. `.claude/hooks/validation/validate-phase-sequence.ts` `resolveNamedPhase` (`phase-skill-mismatch`, next refusal after 1 is fixed)
3. `.claude/hooks/infrastructure/handoff-route.ts` (filter at ~77, returns `not-found`)
4. `.claude/hooks/infrastructure/handoff-resolver.ts` `resolveExplicitPhaseIdentity` (throws identity contradiction)
5. `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` (priority 1 misses; priority 3 then matches the unique skill to `content-writing`, the wrong phase)
6. `.claude/hooks/posttool/posttool-core.ts` `getMatchedPhaseIndex` (returns -1, so a repair completion gets no progression record; `repairs_with` phases return `status: 'repairs'` and do not advance anyway, posttool-core.ts ~440)

Only `validate-handoff-schema.ts` admits `repairs_with`.

## F1 Fix shape

- **Pick: one shared predicate** in `.claude/hooks/infrastructure/phase-actor.ts` (owner of `ParsedPhase.repairs_with`), e.g. `phaseAdmitsSkill(phase, skill): boolean` = `phase.skill === skill || phase.repairs_with === skill`, and every site above that resolves "is this handoff's phase for this skill" calls it, including validate-handoff-schema. Removes the class: a later phase field cannot be learned by one guard and missed by five. Cost: touches ~6 files, each a one-expression swap; site 5 and 6 need judgment (below).
- Rejected: patch sites 1 and 2 only. Unblocks the reported refusal but leaves 3 and 4, which may throw on the same dispatch further along (unverified which run on Skill pretool), and leaves the disagreement pattern in place.
- Rejected: have batch-lane write `phase: content-writing` (the batch skill's own phase). Lies about which phase the work belongs to; acceptance would then be recorded against a closed parallel phase and `advance-phase.ts --gate-handoff` closes content-verify, not content-writing.

## F2 Which sites change, and what each must do for a repair dispatch

Needs a per-site trace on the dispatch path for a `meta-batch-slot-N` Skill call carrying a `phase: content-verify`, `skill: write-satellite-batch` handoff:
- 1, 2, 3, 4: admit (same answer as schema validation).
- 5 checkpoint-gate: with the predicate in priority 1, it resolves content-verify; checkpoint gating should judge the gate phase position, which is correct.
- 6 posttool: admit, so the completion is attributed to content-verify; the existing `repairs_with` branch then returns `status: 'repairs'` with no advance. Must confirm no deliverable verification for write-satellite-content's verify route is run against the batch skill output (posttool `skipsDeliverableVerification`).

Pick: change all sites that resolve a named phase for a skill; leave skill-only resolution (no phase in handoff) untouched, because a repair handoff always names its phase.

## Pitfalls

- R1 A repair batch dispatched with the gate's phase but a *non*-repairs_with skill must still be refused. Removed by a done-criterion: a third skill on content-verify stays blocked.
- R2 The phase-sequence ordering check (`validatePhaseSequence`) might then refuse a repair because content-verify is the current phase and repairs run inside it. Expected to pass (current phase), but the proof must run the full pretool chain, not only `skillPhaseDeclarationError`.
- R3 Slot identity: the check runs on the resolved worker identity (`resolveDispatchIdentity`). A test that calls the rule with the worker name directly skips the slot path that failed in the field. Removed by a criterion through the slot dispatch identity.
- R4 Proof sufficiency: the field failure needs a Claude Code session; a smaller real-boundary test (hook entry invoked with the recorded Skill tool input and the real blueprint) proves the guard without a live model run. No live run needed.

## Questions not in the intake

- Q: Does anything downstream (gate rerun, `advance-phase.ts --gate-handoff`) need the repair completion recorded under content-verify? advance-phase.ts:805 only requires `--gate-handoff`; it reads the gate's receipt, not the repair batch's. So attribution in posttool matters for logs/cohort only.
- Q: Are dev-extract-batch / dev-build-astro direct-repair lanes (website blueprints) in scope? Same predicate fixes them for free; the leaf need not prove them separately.

## Split

One leaf, one outcome: the shared predicate plus its callers. Debate no.
