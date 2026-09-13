# Design: unit-specs-lane

## Binding decisions, verbatim

### Where do the wireframe skill's manifest, batch-assignments and IA-sections files live?
Operator 2026-09-13: "2a". Move the skill's declared patterns and prose under unit-specs/, hook unchanged, plus a test that every skill's unit_execution patterns pass the path lanes. Foreclosed: a new project-level metadata lane in the validator.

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
Owned surfaces: `arch-create-wireframe`, `test-audit-technical-seo` and `test-audit-deliverable` SKILL.md frontmatter and prose, their subroutines and readers named in the inventory, one new hook test.

The skills follow the hook; the lane is unchanged (binding decision). The test carries a placeholder map as a constant and treats `spec_path_pattern` as a directory root (B).

Verification: the test, reader resolution output, `bun run hooks:selftest`.

Exclusions: no project-level metadata lane; no hook edit.

Dependencies: none.

Slot exchange 2026-09-13: A drafted, B reviewed as implementer (slots/leaf-review-B.md), A merged. Changed lines are tagged (B) where B's finding drove them.
