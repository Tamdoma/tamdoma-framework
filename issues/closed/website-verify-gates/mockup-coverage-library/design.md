# Design: mockup-coverage-library

## Binding decisions, verbatim

### coverage
Operator 2026-09-12: "1a". Sentences for the mockup gate, paragraphs for the render census. Foreclosed: paragraph matching in the mockup gate.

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
Owned: the mockup-paragraph-coverage library, its fixtures, the two mockup subroutines named above. Verification: the library test run plus one real run of the mockup gate against a fixture mockup leaving the report artifact. Exclusions: render-coverage (sibling leaf), the shared report-emitter contract (runner-paths leaf owns `log_path` misuse elsewhere).
