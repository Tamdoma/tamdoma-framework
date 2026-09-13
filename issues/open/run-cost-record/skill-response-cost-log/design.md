# Design: skill-response-cost-log

## Binding decisions, verbatim

### Knowing what a run costs
Operator 2026-09-13: "5a". Measurement first: the post-hook logs the raw tool_response keys for real skill dispatches; if usage fields exist, append one line per dispatch (skill, workspace, tokens, duration, outcome) to a workspace log; if nothing usable exists, report that and stop. Delete collect-analytics.sh either way. Foreclosed: wiring or porting the transcript collector; OpenTelemetry integration.

Excluded: every other handoff-contract-gaps decision; each belongs to its own issue.

### Standing creation-locked design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any chunk touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first chunk needing it. Non-browser flows use a real request or invocation. The gate judges the exit code and the completion half records the artifact path as evidence.
- Chunk ownership defaults to agent-owned. Only a step physically requiring the operator makes its chunk operator-owned, which parks at dispatch before any seat spawns. Credential access alone never qualifies.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: the chunk terminology above refers to this leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Owned surfaces: `posttool-skill.ts` (capture path, cost line), one hook test, the collector file and its mentions.

Identity is `tool_use_id` plus handoff id, since a handoff can be dispatched more than once (B). Token counts, cache counts and duration are recorded as separate fields under their observed paths, never summed into a cost figure. The workspace is derived from the declared log path, not the active sentinel; root-scoped dispatches go to the orchestrator file (B).

Verification: captured JSON in the report, hook test.

Exclusions: no OpenTelemetry, no transcript parsing, no logger type changes.

Dependencies: none.

Slot exchange 2026-09-13: A drafted, B reviewed as implementer (slots/leaf-review-B.md), A merged. Changed lines are tagged (B) where B's finding drove them.
