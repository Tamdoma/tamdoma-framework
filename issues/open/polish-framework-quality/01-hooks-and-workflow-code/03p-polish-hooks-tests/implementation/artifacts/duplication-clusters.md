# Duplication-cluster table (live counts, non-binding) - 2026-07-02

Counted over `.claude/hooks/tests/*.ts` (86 top-level files, 1902 assertion call sites).

| Cluster | Live count | Notes |
|---|---|---|
| Local `function test(` mini-harness wrapper | 71 files | target of `harness/test-harness.ts` |
| Exact plain footer `process.exit(failed > 0 ? 1 : 0)` | 31 files | footer family A |
| Summary-block footers (conditional `process.exit(1)` / explicit `exit(0)`) | remainder of wrapper files | footer families B/C, mapped per file |
| `totalFailed` aggregation | 2 files (`test-enforcement-parity.ts`, `test-hook-syntax.ts`) | footer family D, parity lane last-touch |
| Local `assertEqual` definitions | 47 (all signature variants) | dominant: `(actual: unknown, expected: unknown, msg/message: string)` x36 |
| Local `assert` definitions | 31 | dominant: `(condition: boolean, message: string)` x21 |
| Local `assertTrue` definitions | 20 | |
| Local `assertContains` definitions | 21 (string-haystack and string[]-haystack variants) | variants stay separate helpers |
| Local `assertFalse` / `assertNull` / `assertNotNull` / `assertNotContains` / `assertDeepEqual` | 27 combined | |
| Domain-shaped asserts (`assertHasBlock`, `assertNoBlocks`, `assertNotice`, ...) | ~20 | file-local semantics, mostly left in place |
| Backup/restore state copies (`.backup` / `.test-backup` suffix logic) | 9 files | target of `harness/state-fixtures.ts` |
| `CLAUDE_PROJECT_DIR` temp scaffolds | 14 files | target of `harness/state-fixtures.ts` |
| `mkdtemp` temp-dir setup | 21 files | |
| `resetWorkspaceCache` re-export/import copies | 21 files | |
| `setupFixture` 4-file-cluster helpers | 6 files | |
| `testPromises` concurrent collectors | 4 files (`test-contracts-verify.ts`, `test-merge-docs-scripts.ts`, `test-scan-section-shape-alignment.ts`, `test-scan-skill-shape.ts`) | collector semantics preserved or deferred |
| `require.cache` manipulation | 6 files | import mechanics frozen |
| Module-scope `process.chdir` | 2 files (`test-parallel-with-phase-flow.ts`, `test-phase-decomposition-rules.ts`) | last-touch |
