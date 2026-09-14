# Chart: muse-audit-fixes

## Destination
The 2026-09-13 muse audit is drained: every finding is a leaf, or dropped with a recorded reason, so the audit never needs re-reading. Verified by the hook selftest, parity and contracts checks staying green with checksums regenerated.

## Forks taken
- [state-write-boundary](forks/state-write-boundary.md): all writeHookState callers move to the locked mutation; P9 shares the contract; withState deleted.
- [phase-cache-freshness](forks/phase-cache-freshness.md): P2 dropped, freshness kept.
- [spec-root-scope](forks/spec-root-scope.md): B2 routes only the .spec branch through the shared resolver.
- [changed-file-query](forks/changed-file-query.md): P8 dropped.
- [verify-coverage](forks/verify-coverage.md): C1 parallelizes existing checks only.
- [stdin-readers](forks/stdin-readers.md): S16 dropped.
- [grouping](forks/grouping.md): one epic, five issues, parallel leaves, no blocked-by.
- [debate](forks/debate.md): no.

## Forks open
None.

## Fog
None.

## Off route
- S23: paths.ts normalizeRepoRelative and repo-paths differ on `./`, quotes, whitespace and root-equal input; hook-state keys are compared through it.
- C4: the two existsSync calls test different paths; resolve-first breaks absolute file_path input.
- P7: every hook is a one-shot bun process so a module cache saves nothing; caching a success array hides directory changes and collides with closed hook-rule-load-integrity.
- S21: eager imports move load cost onto the non-framework exitAllow fast path and move error boundaries.
- C2: codex probe shows a double-BOM input returning `body` today and residue under the proposed formula.
- P2, P8, S16: dropped by operator (Q2, Q4, Q6).

## Territory map
slots/map-A-bugs-perf.md, slots/map-A-simplicity.md, slots/map-B.md, slots/map-merged.md, slots/map-rebuttal-B.md (2026-09-14). Locks: closed hook-rule-load-integrity, hook-test-consolidation, hooks-selftest-green, hook-ergonomics/pending-log-semantics; handed-off chart hooks-reports-import; open evidence-input-contracts (pretool mkdir owner unchanged).

Handed off 2026-09-14
