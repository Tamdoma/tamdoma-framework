# Design: slot-claim-liveness

## Binding decisions, verbatim

### plumbing-rules (issues/chart/pipeline-plumbing/forks/plumbing-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28 (not operator words):

- Q6 (#467): how do slot claims stop outliving their batch?
- Q6 6a: posttool releases a slot skill's claim first; on collision, a claim whose tool_use_id already has a tool_result in the session transcript is free and is replaced; release deletes only the claim whose tool_use_id matches; a claim without tool_use_id or without a tool_result stays held. Reason: a tool_result is the same event that fires posttool, so nothing is freed earlier than the normal path; covers finished and pretool-blocked calls. Rejected 6b (one mutation, profiling first): still skipped by an earlier posttool failure. Timeout and hook-state growth stay unmeasured and out of scope. B dissent stands (result shape as proof).

- Q7: six parallel leaves, no blocked-by: draft-handoff-identity (#450 #451), forms-empty-map (#454), context-page-cut (#457), blueprint-identity-progression (#459), ended-child-terminal (#466), slot-claim-liveness (#467). B agreed to combining #450/#451.

Ownership here: Q6. Excluded: every other Taken item, owned by its own leaf in issue pipeline-plumbing.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 red on the base through the existing slot-dispatch tests and hook subprocess fixtures with a seeded session transcript; no new runner.
- Timeout cause and hook-state growth are unmeasured; this leaf makes no performance change and claims none.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/hook-state-tracking.ts` (claimSlotDispatch, releaseSlotDispatch, pruneSlotDispatches), `.claude/hooks/pretool/pretool-skill.ts` (claim call and its release paths), `.claude/hooks/posttool/posttool-skill.ts` (`main` releases an attributed slot call before receipt binding, inline deferral, unknown-skill exit or completion processing, using the hook's session, invoked slot and tool-use id) (A,B,C), `.claude/hooks/posttool/skill-completion.ts` (remove or identity-check its later release), and their tests.

State relied on: the claim records `tool_use_id` from the pretool input (present on HEAD); PostToolUse fires on the same tool completion that writes the `tool_result`; a PreToolUse block writes an error `tool_result` for the call. The collision scan reads the current hook input's `transcript_path`, so reclaim covers claims whose call result is in the same transcript; a claim whose `tool_result` is in another transcript stays held, and widening that (caller fields on the claim record) is out of scope. Any `tool_result` for the claim's `tool_use_id` counts, success or error: test the id's presence in the scan result, not a truthy denial kind (`denialKindsForTranscript` maps a success to null). A missing or unparseable transcript resolves nothing and the claim stays held. (A,C; B proposed persisting the caller transcript on the claim, not taken: simpler, same-session scope stated) The replace mutation re-verifies inside the strict lock that the claim it removes still carries the `tool_use_id` the scan proved ended; if the slot now holds a different claim, the new claim is refused as occupied. (A,B,C) Open for the plan: reuse the existing streamed transcript reader used by reconcileDeniedDispatchesInState instead of a second scan; the transcript read happens only on collision and never inside the strict hook-state lock; `finalizeDispatch` still runs after release and keeps its current outcome semantics; `releaseAttemptSlotClaim` already checks tool_use_id and is reused where it fits.

Exclusions: no TTL or hook timeout change; no hook-state pruning or storage redesign; no change to evaluateAgentStopBefore (ended-child-terminal). B's dissent (generic tool_result as proof) stays recorded in the fork.
