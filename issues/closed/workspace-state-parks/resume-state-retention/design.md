# Design: resume-state-retention

## Binding decisions, verbatim
### How is the resume-state artifact kept bounded across parks?
Operator 2026-09-12: "3a". Archival sidecar `resume-state-archive.md` next to the live artifact, digest pinned in the live artifact, entries retire on supersession or closure, never by age or park count; live artifact keeps open items, unsuperseded verdicts and authorizations, and boundary-touching decisions; migration from 1.2.0 artifacts; predicates never read the archive. Reason: nothing still active is ever archived. Foreclosed: retire after N parks; delta chain; register scoping alone.

### One issue or an epic, and what orders the work?
Operator 2026-09-12: "4a". One issue `workspace-state-parks` with three leaves: `resume-gate-skill-lane`, `empty-park-shape`, `resume-state-retention`. All three blocked by hook-test-consolidation `remaining-module-tests`; retention also blocked by empty-park-shape (shared schema bump). Reason: one destination, one schema owner. Foreclosed: epic with two issues.

Excluded from this leaf: the gate-home decision (resume-gate-skill-lane) and the empty-park-shape decision, which lands first and owns the 1.3.0 version bump and the `empty` role; this leaf adds the `archive` object to the already-bumped 1.3.0 schema and must not re-bump. The chart decisions are at issues/chart/workspace-state-parks/decisions/.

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
Owned surfaces: `.claude/schemas/resume-state.schema.yaml` (`archive` object), `.claude/hooks/validation/freshness-predicates.ts` (`predicateArchiveDigest`, added to `evaluateResumeReadiness` for every role), `.claude/skills/admin-create-resume-state/SKILL.md` Step 3 retirement rule and Step 1 migration note, `.claude/workflow/orchestrator/compact-boundary-resume.md` resume step 5 wording that re-grounding reads the live artifact only, and the owner test files. Literal interface: `archive?: { path: string; digest: string }` on `ResumeStateFrontmatter`; archive file is markdown with a YAML frontmatter holding the four registers under the same item shapes as the live schema. Retirement rule: a verdict is superseded when a later verdict for the same phase exists; an authorization when a later authorization with the same text exists; an open item when its category moved to closed in the park input; a decision when `touches_boundary` is false. Exclusions: no change to the pretool hooks, no delta chain, no per-N pruning. Dependencies: empty-park-shape (schema 1.3.0 and role branch), remaining-module-tests (test layout).
