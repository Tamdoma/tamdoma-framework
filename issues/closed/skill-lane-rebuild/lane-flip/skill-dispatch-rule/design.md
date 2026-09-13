# Design: skill-dispatch-rule

## Binding decisions, verbatim
### Does the Skill lane get admission control, and does the Agent tool survive for non-skill work?
Operator 2026-09-12: "17 - eli | 18a". Delete pretool-agent.ts and posttool-agent.ts; the Agent tool becomes a plain harness tool with no framework rules. Q17 (admission ledger on the Skill lane) open pending explanation.

Operator 2026-09-12: "17a". No admission ledger on the Skill lane. The handoff validator plus pretool-skill is the gate. Lost with it: the PROCEED confirmation on large spawns and duplicate-handoff blocking. Foreclosed: porting spawn-gate to Skill.

### In what order does the lane flip happen?
Operator 2026-09-12: "3a | 4a". Staged: injection first while `context: fork` stays inert, then flip, then batch skills, then teardown. Every leaf leaves hooks:selftest, hooks:parity and contracts:verify green (Q38a). Skill-frontmatter leaves ship a script check and one operator smoke dispatch in a fresh session, recorded in the leaf. Foreclosed: atomic cutover; script-only verification.

### Which skills run as forks, which as scripts, and which stay user-only?
Operator 2026-09-12: "5a | 6a | 7a". Drop `disable-model-invocation` from every skill and `_template`, no user-only list. Add a `lane: script` frontmatter field; the orchestrator runs script-lane skills itself with no worker, audited per skill in the injection issue. The 8 non-forked admin skills (factory-update, fetchmerge, select-extensions, pre-update-check, project-init, project-status, schema-sync, select-blueprint) go script lane where they are one script. Foreclosed: user-only exceptions; forking everything; leaving admin skills inline.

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
Owned surfaces: the rule file, engine.ts registration, pretool-skill.ts, tests for both, the SPAWN_LANE_UNAVAILABLE references in docs listed by grep.
Dependencies: handoff-contract-slim (the validator this leaf relies on), skill-frontmatter-sweep (the flag that makes the harness refuse Skill calls must be gone first).
Human step: the smoke dispatch requires a fresh Claude Code session because skill frontmatter is snapshotted at session start. Owner: operator. Recorded in the leaf log.

Exclusions: Deleting Agent hooks (agent-lane-removal). Doc rewrites beyond removing the SPAWN_LANE_UNAVAILABLE mentions (orchestrator-docs-skill-lane).
