# Design: test-runner-and-prune

## Binding decisions, verbatim

# Keep the shared harness and && chain, or move to bun:test?

Operator 2026-09-12: "which one is better long-term? if B, let's go with B. I want to make it simpler, faster, more elegant". Recorded as B, with the amendments B checked:
- Hook tests use `bun:test` (`test`, `expect`, `beforeEach`, `afterEach`). `harness/test-harness.ts` and `harness/asserts.ts` are deleted.
- Files are named `<source-module>.test.ts`. `hooks:selftest` becomes `bun test --isolate .claude/hooks/tests`. The `&&` chain, `test-hooks-selftest-sandbox-wiring.ts` and the selftest assertions in `test-verify-script-graph.ts` are removed. `hooks:parity` runs its one file through `bun test`.
- Root `bunfig.toml` sets `[test] preload` to the spec sandbox preload. `--isolate` gives each file its own global and sandbox root, so cross-file leaks cannot exist. `resetHookState()` (state-leak-reset decision) covers intra-file cases and calls `invalidateCache()` and `resetState()` from hook-state-core.
- Conversion is a per-file audit for call-site ordering (B1), removes every `process.exit` (B3), sets explicit timeouts on spawn-heavy files (B4), and the 4 `process.chdir` files use spawn cwd options instead.
- The 10 existing bun:test suites run once after bunfig lands.
Foreclosed: keeping the harness and chain.

# Which orphan and failing files are deleted, folded, or wired?

Operator 2026-09-12: `3a`. Audit each of the 15 files. Delete dead ones (test-clause-splitting, test-checkpoint-gate-integration, the 2 buildAgentCommitMessage cases in test-git-messages). Fold unique cases into owner files. Fix and wire the sole-coverage files (lock-ownership, parallel-tracker, gates, checkpoint-gate). Delete the dead `hooks:test-git` script and run its tests with the rest. Foreclosed: wholesale deletion of all 15.

# How is hook state reset between cases?

Operator 2026-09-12: `4a`. A `resetHookState()` helper exported from the harness, called explicitly by files that need a clean slate. Reason: automatic per-case reset breaks the two files that share state across cases on purpose. Foreclosed: automatic reset before every case. Note: under the bun:test runner (runner-contract decision) the helper may be invoked from a preload-level hook; see that decision for the final form.

# How is the work split and ordered?

Operator 2026-09-12: `5a`. One issue, four leaves: prune-and-wire first, then handoff-schema, browser and satellite consolidation in parallel behind it. Every leaf blocked by handoff-contract-slim merging. Docs rule lands in `.claude/hooks/AREA.md` inside the prune leaf. Foreclosed: one serial leaf.

# What does "one test file per source module" mean?

Operator 2026-09-12: `1a`. One test file per hook source file, named after it. Reason: the owner is findable by name and the "one contract change touches 20 files" pain disappears. Foreclosed: per-area buckets.

Module-granularity applies to naming only in this leaf; folding files by module is excluded here and owned by the four sibling leaves.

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

## Current interpretation

Carry the creation-locked block above verbatim into each leaf design, together with this interpretation. Its chunk terminology refers to the leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Owned surfaces: `bunfig.toml` (root, new), `package.json` scripts `hooks:selftest`, `hooks:parity`, `hooks:verify:core`, `hooks:test-git` (removed), `.claude/hooks/tests/**` (rename, convert, prune, harness), `.claude/hooks/checksums.json`, `.claude/hooks/AREA.md`.
Interfaces: `bunfig.toml` `[test] preload = [".claude/hooks/tests/harness/spec-sandbox-preload.ts"]`; `hooks:selftest = "bun test --isolate .claude/hooks/tests"`; `hooks:parity = "bun test --isolate .claude/hooks/tests/enforcement-parity.test.ts"`; `harness/index.ts` exports `resetHookState(): void`.
Exclusions: no change under `.claude/hooks/{validation,infrastructure,pretool,posttool,subagentstart,userprompt}` except none; fixing a test to match current exports is in scope, changing an export is not. No per-module folding.
Dependencies: `handoff-contract-slim` merged (its worktree edits 32 paths under tests/).
Conversion notes from the runner decision: audit each file for call-site ordering before swapping imports (harness `test()` ran immediately, bun collects first); set explicit `{ timeout }` on spawn-heavy files; replace `process.chdir` with spawn `cwd` options; `test-checkpoint-gate-integration.ts` is deleted, not converted.
