# Design: sanctioned-register

## Binding decisions, verbatim

### register
Operator 2026-09-12: "3a". One shared per-workspace register modeled on impeccable-exceptions, hand-written at operator direction, read by every verify gate, downgrade to WARN citing the entry, never suppress. Schema under `_shared`. Foreclosed: per-gate waiver files.

### group
Operator 2026-09-12: "7a". Six issues by file family, leaves parallel inside each, hook leaves blocked-by the hook-test-consolidation leaf owning their tests. Foreclosed: one big leaf per skill.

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
Owned: the schema, resolver, the three consuming gates, the orchestrator doc. Exclusions: migrating existing per-skill waivers.
