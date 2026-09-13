# Design: plural-residue-guard

## Binding decisions, verbatim

### Skills still talk about a field that no longer exists. What do we do with that text?
Operator 2026-09-13: "1a". Strip the stale text and `inputs.subroutines` declarations from every skill, add a blocking plural-residue rule to skills:scan, and make the validator reject `inputs.subroutines` naming the route contract. Foreclosed: strip-only without a guard; restoring any handoff-level subroutine field (epic decision).

Excluded: the text strip and validator error, owned by leaf `strip-removed-field`. Excluded: every other handoff-contract-gaps decision; each belongs to its own issue.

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
Owned surfaces: `scan-skill-shape.ts` (finding kind, status table, residue file walk, frontmatter check), `scan-skill-shape.test.ts`.

The prose detector reuses `makeFinding` and the markdown walk of the singular rule; the frontmatter detector reads the parsed `inputs` object. The residue walk is a separate file enumeration so `_template` and `_shared` are covered for residue only (B). Status defaults to blocking per `skill-shape-contract.md:189`.

Verification: `bun run skills:scan`, scanner test.

Exclusions: no tracker exemption rows; no other rule applied to `_template` or `_shared`.

Dependencies: strip-removed-field, otherwise the guard fails on the untouched skills and template.

Slot exchange 2026-09-13: A drafted, B reviewed as implementer (slots/leaf-review-B.md), A merged. Changed lines are tagged (B) where B's finding drove them.
