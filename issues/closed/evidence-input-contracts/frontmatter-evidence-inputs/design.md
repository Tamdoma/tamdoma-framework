# Design: frontmatter-evidence-inputs

## Binding decisions, verbatim

### Evidence files that a check needs but nobody makes sure exist
Operator 2026-09-13: "4a". Every check declares its evidence files in YAML frontmatter, reviewed per subroutine by an agent, with the scanner confirming only that declared keys resolve; narrow the deliverable_dir existence exemption to the declared destination itself plus exact earlier in-route producers, matching the doc. A missing required input stops dispatch at validation naming the file. Foreclosed: a degraded verdict state; a producer-registry check that treats operator-supplied inputs as errors; prose inference in the scanner.

Excluded: the existence exemption, owned by leaf `forward-path-exemption`. Excluded: every other handoff-contract-gaps decision; each belongs to its own issue.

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
Owned surfaces: subroutine frontmatter across skills, `scan-skill-shape.ts` (one mechanical rule) and `scan-skill-shape.test.ts`, `validate-handoff-schema.test.ts` cases for the effective manifest, `skill-dependencies.yaml` regeneration (B).

No change to the effective-manifest resolver; it already merges frontmatter inputs. Operator-supplied evidence stays legitimate: a declared input with no producer is not a scanner failure.

Verification: validation tests with the proper-noun route, `bun run skills:scan`.

Exclusions: no degraded verdict; no producer-registry satisfiability error; no catalog-table parsing.

Dependencies: none.

Slot exchange 2026-09-13: A drafted, B reviewed as implementer (slots/leaf-review-B.md), A merged. Changed lines are tagged (B) where B's finding drove them.
