# Brief: slot-claim-liveness

## What

A batch slot claim never outlives its Skill call: posttool releases a slot skill's claim before its other completion steps; a new claim that collides with an existing claim whose `tool_use_id` already has a `tool_result` in the session transcript replaces it; and a release deletes only the claim whose `tool_use_id` matches the call releasing it. A claim with no `tool_use_id`, or whose call has no `tool_result`, stays held until today's TTL.

## Why

Tamdoma/tamdoma-framework#467: in a long session, finished `meta-batch-slot` batches kept their slots claimed and a pretool timeout left a claim with no worker; the 5-slot pool fell to zero and repair rounds stalled up to an hour. Release ran last in posttool and was skipped when anything before it failed or timed out, and the occupied check trusted the claim until the 1 h TTL.

## Done-criteria

1. A slot claim whose Skill call has a `tool_result` in the session transcript (success or error, including a pretool block) does not block a new dispatch on that slot. Shown red on the base (`occupied`).
2. A claim whose call has no `tool_result` yet still blocks a new dispatch on that slot.
3. A PostToolUse run for an attributed slot call releases that call's claim before receipt binding, inline deferral or completion processing, including when those later steps fail or return without completing the dispatch. (A,B,C)
4. A release for an older call does not remove a newer claim on the same slot.
5. When a claim is replaced between collision inspection and the claim mutation, evidence collected for the older call cannot remove the newer claim. (A,B,C)
