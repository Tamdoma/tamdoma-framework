# Design: template-write-procedure

## Binding decisions, verbatim

### How do workspace activation and project init write runtime state without being blocked by the spec-path hook?
Operator 2026-09-13: "4a". Reorder admin-activate-workspace so the root sentinel is set before workspace runtime state is created, and rewrite admin-project-init to Read each template and Write the same bytes. A hook test runs the ordered sequence and passes. Foreclosed: widening validate-spec-path or adding a template copy lane.

Excluded: activation ordering, owned by leaf `activate-before-scaffold`. Every other hooks-reports-import decision is excluded.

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
Owned surfaces: `admin-project-init/SKILL.md`.

No hook change and no copy lane. Byte identity is proven by the comparison step in the skill and by `cmp` in the leaf's verification.

Verification: `bun run skills:scan`, the `cmp` check.

Exclusions: no change to `classify-spec-bash-mutation.ts`.

Dependencies: none.
