# Design: locked-state-mutations

## Binding decisions, verbatim

### state-write-boundary
Operator 2026-09-14: "1a". Every writeHookState caller moves to the locked mutation, including gates, checkpoint and git-executor. A lost-update test uses competing mutation families and asserts retained fields. P9 is designed against the same observation, deletion and counter contract: expiry prune kept, matchDeclaredOutputWindow stays exported, no deletion of a key renewed after observation. withState deleted. Foreclosed: the three-file migration that leaves the race open.

### grouping
Operator 2026-09-14: "7a". One epic muse-audit-fixes with five issues: hook-state-integrity, hook-resolution-reuse, hook-validation-surface, verify-toolchain, integration-slug-escape. Parallel leaves inside each, no blocked-by. Foreclosed: ten issues.

### debate
Operator 2026-09-14: "8a". debate: 'no' on every leaf. Foreclosed: debate on the B1 leaf only.

Excluded here: forks phase-cache-freshness (P2 dropped), changed-file-query (P8 dropped) and stdin-readers (S16 dropped) authorize no work in any leaf.
Excluded here: spec-root-scope belongs to another leaf of this epic and this leaf does not touch its surface.
Excluded here: verify-coverage belongs to another leaf of this epic and this leaf does not touch its surface.

### Standing design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any leaf touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first leaf needing it. Non-browser flows use a real request or invocation. The blocking `checks` commands judge the exit code and the implementation report records the artifact path as evidence.
- Leaf work is agent-owned. A step physically requiring the operator is a human-only prerequisite completed before the leaf opens. Credential access alone never qualifies. An unforeseen physical blocker ends the attempt and informs the operator.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: no leaf in this epic touches a user-visible flow; verification is the module test named in the brief plus the blocking checks. Leaf work is agent-owned with no human-only prerequisite. Every hook leaf regenerates `.claude/hooks/checksums.json` as its last write (45 baseline CRLF mismatches exist; generate from committed bytes, never hand-edit). Leaf branches carry code only, never paths under `issues/`.

## Leaf architecture

Owned: `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state-gates.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/git-signals.ts`, `.claude/workflow/scripts/git-executor.ts`, `.claude/hooks/tests/hook-state.test.ts`, `.claude/hooks/tests/pending-log-read.test.ts`, `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts` only if needed to preserve the recorded count decisions. Interface: `mutateHookStateStrict(fn)` unchanged; callers return `fn`'s value as before. Known differences accepted by the binding decision: lock failure throws the strict mutator's plain Error, and no-op callbacks still persist.

Exclusions: Do not change pending-log policy (closed hook-ergonomics/pending-log-semantics): killed workers clear, live forks stay exempt, partial reads do not clear. Do not nest a mutation inside another mutation on the same lock; checkpoint transitions that emit git signals must run the signal write after the checkpoint mutation returns. S4, S9, S10, C3 belong to state-core-trims; S18, S19 to gate-surface-prune. rule-path-helper edits pending-log-read.ts for its message literal only; coordinate on rebase. Sibling leaves edit hook-state-core.ts too; rebase and regenerate checksums.

Tests: hook-state.test.ts, declared-output-window.test.ts, pending-log-read.test.ts, git-signals.test.ts, git-executor.test.ts, verification-gates.test.ts, posttool-skill.test.ts.
