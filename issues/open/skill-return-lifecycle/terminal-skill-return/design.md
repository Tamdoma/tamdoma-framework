# Design: terminal-skill-return

## Binding decisions, verbatim

### Does the Skill lane keep an async launch branch, or is every Skill return terminal?
Operator 2026-09-13: "2a". Remove the async receipt branch from posttool-skill.ts and its fixture; every Skill return is terminal: window closes, gates, progression and halt handling run. The 60-minute TTL stays as backstop. Docs check recorded above supports it. Foreclosed: building a completion path for an async Skill receipt.

Excluded: rule-load integrity, bootstrap writes, browser setup, bash scanner; owned by their own issues.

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
Owned surfaces: `.claude/hooks/posttool/posttool-skill.ts` (async branch and helper), `.claude/hooks/tests/declared-output-window.test.ts` (one fixture replaced).

The 60-minute TTL in `hook-state-tracking.ts:19` is untouched; it remains the backstop for a single Skill call longer than an hour. `reconcilePendingLogReads` is untouched; pending entries are still set by `setPendingLogRead` on terminal returns where the log exists.

Verification: `bun run hooks:selftest`.

Exclusions: no change to pretool-skill window opening, no change to pending-log semantics on terminal returns.

Dependencies: none.
