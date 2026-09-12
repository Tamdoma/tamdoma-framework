# Design: resume-gate-skill-lane

## Binding decisions, verbatim
### Where does the resume freshness gate live after the Agent lane is deleted?
Operator 2026-09-12: "1a". This chart owns a leaf that adds the `validateResumeDispatch` call and the `admin-create-resume-state` exemption to `pretool-skill.ts`. Reason: the gate must survive the Agent-lane deletion and the runbook already claims it. Foreclosed: letting the gate lapse to a prompt-time warning.

### One issue or an epic, and what orders the work?
Operator 2026-09-12: "4a". One issue `workspace-state-parks` with three leaves: `resume-gate-skill-lane`, `empty-park-shape`, `resume-state-retention`. All three blocked by hook-test-consolidation `remaining-module-tests`; retention also blocked by empty-park-shape (shared schema bump). Reason: one destination, one schema owner. Foreclosed: epic with two issues.

Excluded from this leaf: the empty-park-shape and retention-shape decisions. This leaf changes no schema, predicate or skill; it only adds the call site. The chart decisions are at issues/chart/workspace-state-parks/decisions/.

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
Owned surfaces: `.claude/hooks/pretool/pretool-skill.ts` and its owner test file. Interface: after the handoff is normalized (pretool-skill.ts:47 area) and before enforcement runs, call `validateResumeDispatch(invocation.handoffPath, skillName)`; on `allowed: false` print `result.message` (or the same default block string pretool-agent.ts uses) to stderr and `exitBlock()`. The skill name is the `toolInput.skill` value already read at pretool-skill.ts:38. Exclusions: no change to `validateResumeDispatch`, the predicates, the schema, the skill or the runbook; no deletion of the Agent-lane call site (agent-lane-removal owns that). Dependency: remaining-module-tests, because it decides the owner test file name and runner for pretool-skill.ts.
