# Plumbing rules

## Question

- Q1 (#450 #451): where does a drafted handoff get its project and workspace values?
- Q2 (#454): what does forms-provision write on a site with no forms?
- Q3 (#457): how do context pages stop failing when a page body starts with `\n`?
- Q4 (#459): which blueprint compares use the shared identity rule?
- Q5 (#466): when does a harness-ended background child count as terminal?
- Q6 (#467): how do slot claims stop outliving their batch?
- Q7: leaf split.

### Carries

No locks. Destination framework, lifecycle route (autopilot). Maps: slots/map-A.md, map-B.md, map-C.md, merged slots/map-merged.md, rebuttals slots/map-rebuttal-B.md, map-rebuttal-C.md.

## Findings

All seven defects exist on HEAD 7ed70ac92 (A,B,C), tier better-than-training (HEAD code and scratch runs, 2026-10-28).

- #450: handoff-resolver.ts interpolatePattern `project = input.project || input.scope || input.blueprint || 'project'`; resolveDraftIdentity fills scope from the phase; existing inputs.project_name feeds only the binding conflict check; national-brand-website has no project_binding. Scratch draft with existing project_name klobuk returned RESOLVED with `analytics-config/page-assembly-prep/...` (B,C).
- #451: createDraftHandoff never writes inputs.workspace; validate-handoff-schema.ts validateSubroutineOutputParity and deliverable-verification.ts collectRouteObligations substitute from h.inputs only via subroutine-registry substituteTemplateSegments. Three dev-build-astro subroutines declare `[workspace]` outputs and a required workspace input (C).
- #454: forms-provision.md declares form-keys.yaml unconditionally, body says write nothing on no forms; collectRouteObligations has no conditional form; #338 fix da6d0be8b relocated a declaration, no schema change. Same skill precedent: finalize/forms-declaration.md always writes `forms: []`. compute-batch-assignments reads the map by content (B,C).
- #457: context-pages.ts pageBodies cuts after the last `\n` within PAGE_USABLE and never hard-cuts a line (line-over-page fit refusal); context-delivery.ts joinBodies slices one byte each side of a body. Repro: host-strip simulation fails `joined-body mismatch`, untrimmed passes, tampered control fails (B,C). Host trim rule is intake-tier: leading `\n` dropped, leading spaces kept.
- #459: advance-phase.ts blueprintPhaseRecords strict compare; recordSuperseded / recordSupersededByRerun strict handoff-vs-handoff; residue-triage.ts replacement check strict handoff-vs-handoff. #357 fix 1dea471a0 did not touch progression. sameBlueprintIdentity in blueprint-resolution.ts resolves both forms to files (A,B,C).
- #466: reported string is the retained-child branch of hook-state-tracking.ts evaluateAgentStopBefore; recheck-completion.ts proveAbsentChildTerminal runs only for absent ledger entries; effort-evidence.ts inspectWorkerTranscript accepts handback or end_turn only. No raw child transcript on this machine (A searched the three agent ids) (A,B,C).
- #467: pretool-skill.ts claims before enforcement with tool_use_id; skill-completion.ts finalizeDispatch then releaseSlotDispatch are the last steps; pruneSlotDispatches is TTL-only (1 h); releaseSlotDispatch deletes by session:slot with no identity check; reconcileDeniedDispatchesInState needs a dispatch record so a claim-only orphan is unreachable. Prior denied-dispatch scan fix d9c0af17d present. Timeout cause unmeasured (A,B,C).

Remaining disagreements: B on Q3 (start frame; a line filling the budget before a blank line is now refused), Q5 (wants a real raw record; broad stop-reason set), Q6 (generic tool_result not proof of ended worker). C against each B alternative (rebuttal R1-R3) and asks non-null stop_reason.

## Taken

A's picks under autopilot, 2026-10-28 (not operator words):

- Q1 1a: project only from real sources (explicit `--project`, blueprint project binding, existing inputs.project_name); none → `[project]` stays unreplaced and the existing unresolved check refuses; scope and blueprint name are never a project. The resolver writes the supplied workspace into inputs; an existing different inputs.workspace is an error; nothing is written when no workspace was supplied. Keep binding precedence and STRATEGY_PATH_KEYS on the same source list. Reason: one producer carries true values to every reader. Rejected 1b, checkers guessing workspace: a second authority. Pitfall removed by done-criteria: explicit, existing, bound and missing project cases.
- Q2 2a: forms-provision always writes form-keys.yaml, an empty form-keys-v1 map (`forms: []`) on the no-forms branch, zero network; a no-forms rerun replaces a stale map; all no-forms statements in the subroutine agree. Reason: removes the conditional case; same-skill precedent. Rejected: dropping the declaration (loses form-bearing check), conditional outputs_written schema (new surface for one file).
- Q3 3a: pageBodies cuts only at a newline not followed by another newline, so no body after page 1 starts with `\n`; when no such cut fits, the existing line-over-page fit refusal applies; checker stays byte-exact, fingerprint format unchanged. Reason: removes the byte the host drops at its source, no format change. Cost accepted: a line within the length of its following newline run of the page budget is refused at fit time before dispatch. Rejected 3b start frame (B): format change on writer and decoder for trimming not observed. B dissent stands.
- Q4 4a: sameBlueprintIdentity in advance-phase blueprintPhaseRecords, recordSuperseded, recordSupersededByRerun and residue-triage's replacement compare. Rejected 4b: bare/qualified reruns would still not supersede. A different blueprint still never matches.
- Q5 5a: in recovery replay (recheck-completion), a child whose ledger cannot prove terminal, retained or absent, is judged from its transcript; besides today's handback and end_turn endings, a final attributed assistant entry with no tool_use, stamped before the worker stop, with a non-null stop_reason other than end_turn, tool_use or pause_turn is failed-terminal and owes no handback; end_turn keeps the existing offered-child handback rule; live SubagentStop unchanged. Reason: the reported case is retained-branch and stop_sequence; structural exclusion covers any harness kill. Rejected 5b (wait for a real record): none exists and producing one is not agent-controllable. B dissent stands (broad stop-reason set).
- Q6 6a: posttool releases a slot skill's claim first; on collision, a claim whose tool_use_id already has a tool_result in the session transcript is free and is replaced; release deletes only the claim whose tool_use_id matches; a claim without tool_use_id or without a tool_result stays held. Reason: a tool_result is the same event that fires posttool, so nothing is freed earlier than the normal path; covers finished and pretool-blocked calls. Rejected 6b (one mutation, profiling first): still skipped by an earlier posttool failure. Timeout and hook-state growth stay unmeasured and out of scope. B dissent stands (result shape as proof).
- Q7: six parallel leaves, no blocked-by: draft-handoff-identity (#450 #451), forms-empty-map (#454), context-page-cut (#457), blueprint-identity-progression (#459), ended-child-terminal (#466), slot-claim-liveness (#467). B agreed to combining #450/#451.

Correction 2026-10-28 (A's pick under autopilot, after leaf review slots/leaf-review-B.md, leaf-review-C.md and final checks slots/final-check-B.md, final-check-C.md): the leaf contracts carry the reviewers' corrections. Q1: the resolver itself reports a left `[project]` unresolved (no existing check covers it); a bound project's conflict rules stay as on HEAD; without `--workspace` an existing inputs.workspace is preserved. Q2: the Formspark build-wiring proof's no-form cases expect the empty map. Q3: page-limit flips to context-over-limit are an accepted cost; a build starting with `\n` is out of scope. Q4: string guards at each call site; residue replacement keeps both-absent equality (B), not tightened (C). Q5: hook-state-core RecoveredChildProof gains a failed-terminal value; no text requirement on the ended entry; a later recorded start invalidates an earlier ending. Q6: release in posttool-skill main before receipt binding and deferral; collision scan reads the current hook input transcript only (C), not a caller transcript persisted on the claim (B); replacement re-verifies the claim's tool_use_id inside the lock.
