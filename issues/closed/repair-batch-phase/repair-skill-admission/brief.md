# Brief: repair-skill-admission

## What

Give "which skill may act in a named blueprint phase" one definition: the phase's `skill` or its `repairs_with`. Every check that matches a named phase against a skill at dispatch, draft or route time uses it, and a phase's `route` stays its own skill's, so a `batch-lane.ts repair` handoff for a `repairs_with` gate, dispatched through a `meta-batch-slot-<n>`, is admitted to the gate phase. Posttool progression keeps attributing only the phase's own skill, so a repair completion still changes no phase or checkpoint state, and the gate still closes only through its own rerun and `advance-phase.ts --gate-handoff`.

## Why

The phase-sequence rule admits only `phase.skill` (`skillPhaseDeclarationError`, then `resolveNamedPhase`), while the handoff-schema check already admits `repairs_with`. Every repair batch for a `repairs_with` gate is refused with `Unknown phase "<gate>" for skill <batch-skill>`, so a gate with findings cannot close through the documented Repair Lane (Tamdoma/tamdoma-framework#317).

## Done-criteria

1. A Skill dispatch through a `meta-batch-slot-<n>` of a handoff written by `batch-lane.ts repair` for `content-verify` (blueprint `satellite-network-v2`, `repairs_with: write-satellite-batch`) passes the phase-sequence rule while `content-verify` is the current phase; before the change it is refused with `Unknown phase "content-verify" for skill write-satellite-batch`. (A,B,C)
2. The same handoff naming `write-satellite-content` stays admitted; naming a skill that is neither the phase's skill nor its `repairs_with` is refused at the hook entry and in handoff-schema validation, each refusal naming both admitted skills; an unknown phase is still refused. (A,B,C)
3. A handoff that names no phase resolves a batch skill only to the phase whose own `skill` it is, as today. (A)
4. A blueprint whose `repairs_with` is written in mixed case admits the lowercase skill name. (A,C)
5. Drafting a blueprint handoff with phase `content-verify` and skill `write-satellite-batch` no longer throws the phase identity contradiction and carries no `route` unless one was supplied, while drafting for `write-satellite-content` still inherits the phase route; the handoff route lookup resolves `content-verify` for the repair handoff. (A,B,C)
6. With a checkpoint pending, a repair handoff naming a gate phase in a later slot than the checkpoint is refused by the checkpoint gate even when the batch skill's own phase lies at or before the checkpoint, and a repair handoff naming the checkpoint's own gate phase (`site-client-review`, `repairs_with: dev-assemble-batch`, blueprint `local-business-website`) is admitted. (A,B,C)
7. A repair dispatch without an explicit `route` resolves no route from the gate phase: its subroutine entries and its completion's dispatch route are the same as before the change; with an explicit `route` that route is used. (A,C)
8. A completed repair dispatch leaves phase index, phase snapshot and checkpoint state unchanged, including for `site-client-review`. (A,C)
9. After a repair completes, `advance-phase.ts --from content-verify --gate-handoff <path>` advances when given a later gate rerun whose envelope holds no repairs, and is refused when given the original gate run whose envelope holds repairs. (A,B,C)
