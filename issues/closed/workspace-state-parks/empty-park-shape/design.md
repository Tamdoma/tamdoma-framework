# Design: empty-park-shape

## Binding decisions, verbatim
### How is an empty park represented and validated?
Operator 2026-09-12: "2a". Add `empty` as a third `parked_handoff_role` value under a schema bump; `next_phase_handoff_path` and `next_phase_handoff_digest` required only for `armed_gate` and `reentry_reference`; `next_phase_dispatch_cue` stays required; the parking skill accepts an absent path for `empty` and validates the artifact it writes before `DONE`; the gate lets a valid `empty` park dispatch and stays fail-closed on invalid artifacts; refusals name the park artifact and the shape. Reason: one discriminator matching what shipped, and creation-time failure in front of the operator. Foreclosed: nullable fields without a role value; narrowing the embargo per dispatch.

### One issue or an epic, and what orders the work?
Operator 2026-09-12: "4a". One issue `workspace-state-parks` with three leaves: `resume-gate-skill-lane`, `empty-park-shape`, `resume-state-retention`. All three blocked by hook-test-consolidation `remaining-module-tests`; retention also blocked by empty-park-shape (shared schema bump). Reason: one destination, one schema owner. Foreclosed: epic with two issues.

Excluded from this leaf: the gate-home decision (resume-gate-skill-lane owns the pretool-skill.ts call site) and the retention-shape decision (resume-state-retention owns the archive; this leaf must not add archive fields). The chart decisions are at issues/chart/workspace-state-parks/decisions/.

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
Owned surfaces: `.claude/schemas/resume-state.schema.yaml` (version 1.3.0), `.claude/hooks/validation/freshness-predicates.ts`, `.claude/hooks/validation/validate-yaml-frontmatter.ts` only if conditional requirement needs validator support, `.claude/hooks/validation/validate-orchestrator-work.ts` message wording, `.claude/skills/admin-create-resume-state/SKILL.md` (inputs: `next_phase_handoff_path` becomes required only for non-empty roles; Step 2 and Step 3), `.claude/workflow/orchestrator/compact-boundary-resume.md` steps 2 and 4, and the owner test files for those modules as named by remaining-module-tests. Literal interface: `ResumeStateFrontmatter.parked_handoff_role?: 'armed_gate' | 'reentry_reference' | 'empty'`; `next_phase_handoff_path` and `next_phase_handoff_digest` typed optional and asserted present by the predicate chain when the role is not `empty`. `evaluateResumeReadiness` runs artifact, version, prepared_at and last_green_verdicts predicates for every role, and the four parked-handoff predicates only for non-empty roles. Exclusions: no archive fields, no change to the pretool hooks, no narrowing of the embargo. Dependency: remaining-module-tests, because it owns the test file layout this leaf edits.
