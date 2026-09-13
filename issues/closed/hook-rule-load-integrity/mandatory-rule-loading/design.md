# Design: mandatory-rule-loading

## Binding decisions, verbatim

### What happens when an enforcement rule fails to load or an unexpected rule file appears?
Operator 2026-09-13: "3 - pick whatever fixes it automatically, without involving the operator? What happens when it stops, does the entire phase stop? Who continues it?". Chosen: fail closed (A). A load failure, a missing registered rule, or an unexpected file makes `loadRules` throw; the existing pretool catch turns that into a block whose message names the file and the error. The refusal returns to the calling agent as a tool error, the phase is not stopped, and the agent repairs the rule and retries without the operator. `engine.test.ts` gains negative cases so a break cannot pass verify. Foreclosed: catch-and-continue.

Excluded: every other hooks-reports-import decision.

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
Owned surfaces: `engine.ts` `loadRules`, `engine.test.ts`.

`loadRules` takes the rules directory as an optional parameter defaulting to the shipped one so tests can point it at a temporary directory; no other signature change. The missing-directory early return becomes a throw too, since an engine with zero rules is the same failure.

Verification: `bun run hooks:selftest`.

Exclusions: no restoration of removed rules; no new verify script; no change to rule contents.

Dependencies: none.
