# Design: rule-path-helper

## Binding decisions, verbatim

### spec-root-scope
Operator 2026-09-14: "3a". Only the .spec branch routes through resolveRepoPathField; every other input resolves exactly as today. Foreclosed: wholesale adoption of the shared resolver.

### grouping
Operator 2026-09-14: "7a". One epic muse-audit-fixes with five issues: hook-state-integrity, hook-resolution-reuse, hook-validation-surface, verify-toolchain, integration-slug-escape. Parallel leaves inside each, no blocked-by. Foreclosed: ten issues.

### debate
Operator 2026-09-14: "8a". debate: 'no' on every leaf. Foreclosed: debate on the B1 leaf only.

Excluded here: forks phase-cache-freshness (P2 dropped), changed-file-query (P8 dropped) and stdin-readers (S16 dropped) authorize no work in any leaf.
Excluded here: state-write-boundary belongs to another leaf of this epic and this leaf does not touch its surface.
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

Owned: `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`, `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts`, `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts` (message literal only), new `.claude/hooks/infrastructure/enforcement/rule-path.ts`, new `.claude/hooks/tests/rule-path.test.ts`.

Exclusions: Not the shared resolver from repo-paths for non-.spec inputs. Not deliverable-verification.ts (sibling leaf).

Tests: context-embed.test.ts, manifest-enforcement.test.ts, pending-log-read.test.ts.
