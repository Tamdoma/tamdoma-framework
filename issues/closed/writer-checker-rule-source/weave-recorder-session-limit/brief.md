# Brief: weave-recorder-session-limit

## What

The fixture recorder `.claude/workflow/scripts/record-fixture-weave.ts` takes a required session limit for one invocation. Every model session the invocation would launch counts against it, whatever its kind: a create batch, a repair batch or a copy judgment. The check runs before the launch. The launch that would pass the limit does not happen, and the run stops the way the recorder's existing session guard stops: exit 1, the scratch consumer cleaned up, nothing under the fixture network changed.

The recorder's two existing ceilings (22 batch sessions, 2 copy judgments) stay as they are above the new limit. The grant literal the recorder accepts is renewed to name the operator's approval of 2026-11-11, and the fixture README states the new argument and literal.

This leaf launches no paid session and adds nothing else to the recorder. It adds no way to plant a page defect.

## Why

Two leaves of this issue, `finding-remedy-records` and `satellite-writer-contract`, each run one paid recorder invocation that the operator approved for at most 3 and at most 4 sessions. Today one invocation can run 24 sessions: create and every repair draw on one pool of 22, the verify loop can start repair waves again and again, and no argument lowers that (chart writer-checker-rule-source, forks/paid-proof.md Findings). A session bound written only in a grant would be a hope, not a limit. The operator's answer makes this leaf the condition for both paid runs: no paid run starts before the limit exists.

The fixture README says the recorded grants are consumed and that the command's grant literal must match the renewed approval. So the literal changes here, once, for both paid leaves.

## Done-criteria

1. An invocation with no session limit, with a limit that is not a whole number of at least 1, or with a limit above the recorder's own ceiling of 24 stops as a usage error before any session is launched and before any file changes.
2. Known-good: an invocation whose work needs no more sessions than its limit completes and writes the same recording it writes today.
3. Deliberate break: an invocation whose work needs one session more than its limit launches exactly as many sessions as the limit allows, never the next one, and exits 1 with a session-guard message that names the limit. The scratch consumer is cleaned up and no file under the fixture network differs from before the run. This holds when the session over the limit is a create batch, a repair batch and a copy judgment.
4. The recorder refuses the old grant literal and accepts the literal that names the 2026-11-11 approval. The fixture README's command inventory shows the limit argument and that literal.
5. The recorder's existing guards still stop a run at 22 batch sessions and at 2 copy judgments when the limit is set higher than those.
