# Design: nested-substitution-scan

## Binding decisions, verbatim

### Is the Bash scanner fix limited to the crash, or does the nested-interpreter spec-write policy change too?
Operator 2026-09-13: "1a". Repair the crash only: the scanner tracks substitution nesting and the regression test carries a spec-folder path plus a separator inside the substitution. The nested-interpreter, schema-bound copy and non-reconstructable content blocks stay as they are. Foreclosed: relaxing the one-liner rule.

Excluded: every other hooks-reports-import decision; they belong to their own issues.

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
Owned surfaces: the separator splitter shared by `browser-policy.ts` and `classify-spec-bash-mutation.ts`, `classify-spec-bash-mutation.ts` offset reconstruction (`shellSeparators`, `hasOpaqueInterpreter`), and the spec-bash tests.

The fix is in the splitter: substitution depth is tracked so a separator inside `$(...)` does not split the command. Fragments handed to the classifier are therefore complete and the offset match cannot be null. The classifier keeps its policy decisions unchanged.

Verification: the hook run in the done-criteria, `bun run hooks:selftest`.

Exclusions: no change to which spec writes are allowed; no change to browser policy classification.

Dependencies: none.
