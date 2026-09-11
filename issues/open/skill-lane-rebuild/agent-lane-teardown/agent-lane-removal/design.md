# Design: agent-lane-removal

## Binding decisions, verbatim
### What is deleted with the Agent lane, and how does the test suite survive it?
Operator 2026-09-12: "36a | 37a | 38a". Delete the full list (both Agent hooks, library-injection, spawn-gate and ledger, subagentstart hook and settings entry, sidecar publication, parallel_phase_tracker, skill-invocation-non-canonical, SPAWN_LANE_UNAVAILABLE, probe protocol) and rewrite the F4 docs; the 22 affected test files are rewritten or deleted in the same leaves. The `$(...)` Bash crash fix stays with hooks-reports-import. Every leaf leaves selftest, parity and contracts green.

### Does the Skill lane get admission control, and does the Agent tool survive for non-skill work?
Operator 2026-09-12: "17 - eli | 18a". Delete pretool-agent.ts and posttool-agent.ts; the Agent tool becomes a plain harness tool with no framework rules. Q17 (admission ledger on the Skill lane) open pending explanation.

Operator 2026-09-12: "17a". No admission ledger on the Skill lane. The handoff validator plus pretool-skill is the gate. Lost with it: the PROCEED confirmation on large spawns and duplicate-handoff blocking. Foreclosed: porting spawn-gate to Skill.

### What is in the epic, and which of the seven leftover reports join the intake?
Operator 2026-09-12: "1a - but the bug must become their own chart later, so remember that. In fact, you can create the territory immediately, and we chart it later | 2a". Epic holds lane and dispatch work only (F5-F20, A1-A46). Per-phase defects from the dr-maintenance run (F13, F21-F40, A47-A107) get their own chart territory now at issues/chart/dr-maintenance-run-defects/, charted later. All seven leftover reports join this intake and close with the epic. Foreclosed: pulling the client-run defects into this epic; keeping dispatch-lane-mismatch separate.
Operator, same message: "Make sure we're doing the fixes across all website blueprints." Every blueprint-level change in this epic applies to all website blueprints (local-business-website, national-brand-website, ecommerce-website), not only the one the reference run used.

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

### Current interpretation

Carry the creation-locked block above verbatim into each leaf design, together with this interpretation. Its chunk terminology refers to the leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Owned surfaces: the deletion list, settings.json hook registrations, hook-state-tracking.ts, the 22 tests, Agent-only docs, `.claude/agents/`.
Dependencies: blueprint-phase-split (the last consumer of batch-route evidence and the mandate rules) and orchestrator-docs-skill-lane (the doc list to delete and the rewritten docs that must not link to deleted files).

Exclusions: Any new behaviour. This leaf only removes.
