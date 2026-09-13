# Design: objective-coverage-line

## Binding decisions, verbatim

### When a route already fixes the work list, what is the objective allowed to mean?
Operator 2026-09-13: "3a". Coverage reporting: with route entries the objective is scoping context; the skill ends log and summary with a coverage line naming objective obligations its route did not execute, outcome marked incomplete when any remain; reconciliation stays with the dispatching layer. Foreclosed: stripping the objective by authoring rule alone; any validator heuristic on objective length; weakening exact route execution.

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
Owned surfaces: the two contract documents, `validate-log-route.ts` and its test, the four template and procedure files, `validate-phase-sequence.ts` DONE-evidence check, `posttool-skill.ts` completion gate, and hook test fixtures producing logs (B).

The Coverage line is written by the worker, the only party able to compare objective and route semantically. The validator checks presence and shape, matching how the Route line is enforced. Subroutines do not inspect the route to change behavior (`skill-shape-contract.md:61-62`); SKILL.md writes the line at the end of the run. Residue makes the run PARTIAL, and PARTIAL-with-residue is excluded from DONE evidence in the two consumers named above (B).

Verification: log-route test, integration test, `bun run hooks:selftest`.

Exclusions: no validator heuristic on objective length; no change to route resolution; the `test-verify/SKILL.md:120` stale branch belongs to strip-removed-field (B).

Dependencies: none.

Slot exchange 2026-09-13: A drafted, B reviewed as implementer (slots/leaf-review-B.md), A merged. Changed lines are tagged (B) where B's finding drove them.
