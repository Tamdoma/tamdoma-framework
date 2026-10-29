# Territory map, slot A: pipeline-plumbing

HEAD 7ed70ac92, 2026-10-28. Tier: better-than-training (code on HEAD) unless marked intake. Facts gathered by A's read-only scouts plus A's own reads of recheck-completion.ts, hook-state-tracking.ts (claimSlotDispatch, releaseSlotDispatch, evaluateAgentStopBefore), residue-triage.ts.

## Per issue

- #450 still on HEAD: handoff-resolver.ts interpolatePattern `project = input.project || input.scope || input.blueprint || 'project'`; resolveDraftIdentity fills scope from the phase; project_name from an existing handoff only feeds the binding conflict check. Pick: project from real sources only (explicit, binding, existing project_name); none → token stays and the existing unresolved check refuses. Never scope or blueprint name.
- #451 still on HEAD: validator (validate-handoff-schema.ts validateSubroutineOutputParity) and completion (deliverable-verification.ts collectRouteObligations) both substitute from h.inputs only; createDraftHandoff never writes inputs.workspace. Pick: resolver writes the supplied workspace into inputs, refusing a conflicting existing value; no 'global' default written.
- #450 and #451 are one producer (createDraftHandoff) failing to carry true identity values. Pick one leaf for both: same function, same red test seam, saves a lifecycle run.
- #454 still on HEAD: forms-provision declares form-keys.yaml unconditionally, body says write nothing on no forms. Pick: always write an empty form-keys-v1 map (`forms: []`) on the no-forms branch, zero network. Precedent in the same skill: finalize/forms-declaration "always written, forms: [] on an explicit empty block". No conditional-output schema.
- #457 still on HEAD: pageBodies cut can leave a body starting with `\n`; joinBodies slices one byte each side. Pick: fix the cutter so no body after page 1 starts with `\n` (cut at the last newline not followed by another newline; fail with the existing over-page refusal if none). Checker stays exact, fingerprint format unchanged, recorded fixtures stay valid.
- #459 still on HEAD: advance-phase.ts blueprintPhaseRecords strict compare at 148; recordSuperseded/recordSupersededByRerun strict handoff-vs-handoff at 233/244/257/268; residue-triage.ts:675 strict handoff-vs-handoff in the replacement check. Pick: sameBlueprintIdentity at all of them (same identity rule, the #357 commit 1dea471a0 missed progression).
- #466 still on HEAD: the reported string `background child <id> not yet terminal` is the retained-child branch of evaluateAgentStopBefore (child has a ledger entry, latest event not a terminal stop); the transcript judge proveAbsentChildTerminal runs only for absent entries and accepts only handback or end_turn. Pick: (1) the transcript judge also runs for a retained child whose ledger cannot prove terminal; (2) accept an ended shape: last attributed assistant entry with a stop_reason other than tool_use / pause_turn, no tool_use, stamped before the worker stop, judged failed-terminal; (3) an offered child in that ended shape owes no handback. Live SubagentStop still never reads child transcripts. No raw child transcript is on this machine (searched by the three agent ids), so proof uses a hand-written fixture of the reported shape.
- #467 still on HEAD: claim written in pretool before enforcement; release is the last posttool step; occupied check trusts the claim until the 1 h TTL; releaseSlotDispatch deletes by session:slot with no identity check. Pick: (1) on collision, a claim whose tool_use_id already has a tool_result in the session transcript is free (covers both the finished batch and the pretool-blocked orphan, since a blocked call gets an error tool_result); (2) posttool releases the slot first; (3) release checks the claim's tool_use_id. Timeout cause and hook-state growth stay unmeasured and out of this chart.

## System view

Two producers of one value (#450 #451 #459), writer and checker rule drift (#454 #457), state that outlives its producer (#467), a sensor that cannot tell ended from running (#466). Each gap sits between two separately tested units.

## Leaves

1. draft-handoff-identity (#450 #451)
2. forms-provision-empty-map (#454)
3. context-page-cut (#457)
4. blueprint-identity-progression (#459)
5. ended-child-terminal (#466)
6. slot-claim-liveness (#467)

No dependency edges; file overlap (hook-state-tracking.ts in 5 and 6) is not a dependency.
