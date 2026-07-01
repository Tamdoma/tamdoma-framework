# Parity notes - polish-hooks-tests

One line per changed file. Footer families: **A** = exact `process.exit(failed > 0 ? 1 : 0)` (with or without a Results line) → replaced by `finish()`, byte-equivalent exit contract; **B** = summary block + conditionally equivalent exit (`if (failed > 0) process.exit(1)` with implicit/explicit exit 0 otherwise) → replaced by `finish()`, exit-equivalent (failed>0 → 1, else 0); **wrapper** = local `test()` kept as a thin setup wrapper delegating to the shared harness; **asserts-only** = only byte-equivalent local assert helper definitions swapped for `harness/asserts` imports, structure untouched.

Global note (stdout gate): no consumer of test stdout exists (see `artifacts/baseline-gates.md`), so per-file output labels (`✓` escapes, literal ✓/✗, `[PASS]`/`[FAIL]`, `PASS`/`FAIL`, ANSI colors, per-suite summary blocks) were unified onto the shared harness output (`  ✓ name` / `  ✗ name` / `    Error: msg`, `\nResults: N passed, M failed`). Exit-code semantics are preserved per file; every converted file's exit code and pass/fail counts were verified identical to a pre-edit per-file run matrix.

## Infrastructure (new files)

- `harness/test-harness.ts` - shared `test()` (immediate execution, async-capable union signature) + `finish()` owning the exit contract.
- `harness/asserts.ts` - shared assert helpers; each reproduces its adopters' existing throw-message format byte-for-byte.
- `harness/state-fixtures.ts` - parameterized `backupFile`/`restoreFile` + call-time `resetWorkspaceCache` re-export; no module-scope cwd/env capture.
- `scan-assertion-inventory.ts` - support-only parity instrument (scan-* convention, not package-script chained).
- `.claude/docs/reference-index.md` - four rows added for the new files.

## Converted files (family; notes)

- `browser-default-chain.test.ts` - B.
- `default-browser-policy.test.ts` - B.
- `test-analytics-config-contracts.ts` - asserts-only (`assert`, `if (condition) return; throw` variant — behaviorally identical); bespoke runner untouched.
- `test-batch-prep-enforcement.ts` - B; `restoreState()`/`cleanupTestSkill()` preserved before `finish()`; `assertIncludes` kept local; composite backup/restore kept local (variant behavior).
- `test-blueprint-call-refs.ts` - B; JSON.stringify-comparison `assertEqual` kept local.
- `test-blueprint-extension-points.ts` - B; JSON.stringify `assertEqual` kept local.
- `test-blueprint-pack-refs.ts` - B; `backupFile`/`restoreFile` adopted from state-fixtures.
- `test-browser-core-install.ts` - B.
- `test-browser-override-schema.ts` - B.
- `test-browser-pack-schema.ts` - B.
- `test-browser-packs-phase-field.ts` - B; JSON.stringify `assertEqual` kept local; `backupFile`/`restoreFile` adopted from state-fixtures.
- `test-browser-recipe-schema.ts` - B.
- `test-browser-run-manifest-schema.ts` - B.
- `test-checkpoint-gate.ts` - asserts-only (assertEqual/assertTrue/assertNotNull); require-cache surgery, wrapper, and footer untouched; `!== null`-only `assertNull` kept local.
- `test-checkpoint-gate-integration.ts` - asserts-only (assertEqual/assertNotNull/assertNull); require-cache mechanics untouched; local `assertContains` kept.
- `test-content-path-matching.ts` - B; PASS/FAIL labels unified; try/finally cleanup preserved.
- `test-context-embed-top-level-subroutine.ts` - A; `process.on('exit', cleanup)` untouched; domain asserts kept local.
- `test-contracts-verify.ts` - asserts-only (`assert`); `testPromises` collector semantics kept frozen (microtask-ordering risk per plan).
- `test-deliverable-verification-lifecycle.ts` - B; cleanup preserved before `finish()` (summary formerly printed before cleanup — stdout-order change only, authorized); divergent `assertTrue` kept local.
- `test-engine-v2-smoke.ts` - B.
- `test-extension-selection-flow.ts` - B; local assertContains/assertNotContains kept (distinct messages).
- `test-extension-verify-gates.ts` - B; cleanupPaths loop preserved before `finish()`.
- `test-gates-integration.ts` - B; ANSI colors removed with summary (stdout unification); all three assert helpers kept local (distinct message formats).
- `test-handoff-extraction.ts` - A.
- `test-handoff-resolver.ts` - A; `cleanup()` preserved; local assertContains + bespoke assertField kept.
- `test-handoff-schema-blueprint-variant.ts` - A; dead (uncalled) local assertEqual/assertTrue deleted; array-haystack assertContains/assertNotContains kept local.
- `test-handoff-schema-delta.ts` - A; array-haystack assertContains kept local. Support file: fails 29/20 at baseline and identically after conversion (pre-existing).
- `test-handoff-schema-ownership.ts` - A; module-scope setup/cleanup preserved; local assertContains kept.
- `test-handoff-schema-subroutine-contracts.ts` - A; `cleanupTestDir()` preserved; pre-test FATAL exit path untouched; array-variant contains helpers kept local.
- `test-handoff-schema-verified-inputs.ts` - A; array-variant contains helpers kept local.
- `test-handoff-schema-when-mode.ts` - A; array assertContains + bespoke assertNoOneOfErrors kept local.
- `test-hash-canonical.ts` - A; TestCase[] for-loop runner now routes through shared `test()` (adds one `test(` call site — the only `testCallCount` delta in the inventory diff; executed test count verified unchanged); divergent assertEqual/assertNotEqual kept local.
- `test-hook-runtime-overhead.ts` - B; wrapper (resetState + invalidateCache + mkdir); trailing cleanup preserved.
- `test-library-injection.ts` - A; domain + divergent helpers kept local; pre-existing stale-snapshot failure untouched (identical before/after).
- `test-library-injection-regressions.ts` - A; divergent assertContains + domain helpers kept local.
- `test-lock-ownership.ts` - A; ANSI colors removed; NOTE: its one async test was previously counted as passed without being awaited — it is now properly awaited (still passes; counts identical; stricter semantics noted, not a frozen-surface change since the assertion set is unchanged).
- `test-manifest-enforcement-batch.ts` - B; `process.on('exit', restoreRootState)` untouched; dead local assertEqual deleted; domain helpers kept local.
- `test-merge-docs-scripts.ts` - asserts-only (`assert`); collector semantics frozen.
- `test-migrate-mode-source.ts` - B; wrapper (resetRepo); try/finally env-restore preserved.
- `test-mode-drift-pretool.ts` - B; wrapper (resetRepo); tempRoot rmSync finally preserved.
- `test-normalize-agent-canonicalization.ts` - A; try/finally cleanupHandoff preserved.
- `test-override-ref-integrity.ts` - asserts-only (`assert`); wrapper-less top-level assert file, structure unchanged.
- `test-page-assembly-fidelity-carrier.ts` - A; divergent contains helpers kept local.
- `test-paragraph-rhythm.ts` - B; write-only results array removed with summary.
- `test-parallel-execution-mandate.ts` - B; domain helpers kept local (imported assertEqual satisfies kept assertNoticeMeta).
- `test-parallel-with-phase-flow.ts` - asserts-only (assertEqual); module-scope `process.chdir` + require-cache mechanics + wrapper untouched.
- `test-path-security-golden.ts` - A.
- `test-pbn-approve-trust-boundary.ts` - A (wrapper); async thin wrapper preserves per-test restore/writeFixture/writeStateMd ordering, setup failures still counted as test failures; final `restore()` preserved before `finish()`.
- `test-pbn-resume-force-reset.ts` - asserts-only (`assert`); wrapper-less structure unchanged.
- `test-phase-actor.ts` - B; write-only results array removed; `restoreState()` preserved; backupFile/restoreFile/resetWorkspaceCache adopted from state-fixtures.
- `test-phase-advancement.ts` - asserts-only (assertEqual/assertNotNull); require-cache mechanics untouched; `!== null`-only assertNull kept local.
- `test-phase-decomposition-rules.ts` - asserts-only (assertEqual/assertNotNull); module-scope `process.chdir` untouched; divergent assertTrue kept local.
- `test-producer-consumer-bindings.ts` - A; composite backupState/restoreState kept local (variant fall-through behavior).
- `test-recipe-pack-id-collision.ts` - asserts-only (`assert`); wrapper-less structure unchanged.
- `test-resume-state-contract.ts` - A; wrapper (resetFixture); env restore + rmSync preserved; undefined-coercing assertContains kept local.
- `test-rule-pipeline-order.ts` - A; local promise-detecting `test()` was semantically identical to the shared harness (immediate execution, settle-time logging) and was replaced outright; `main().catch` runner-crash exit path untouched; live-tree skill-dir creation untouched.
- `test-satellite-network-orchestrator-wrapper.ts` - asserts-only (`assert`); wrapper-less structure unchanged.
- `test-scan-section-shape-alignment.ts` - asserts-only (`assert`); collector semantics frozen.
- `test-scan-skill-shape.ts` - asserts-only (`assert`); collector semantics frozen.
- `test-secret-env-redactor.ts` - B.
- `test-secret-field-registry.ts` - B.
- `test-shared-deliverables.ts` - B; try/finally env-restore + tempRoot cleanup preserved.
- `test-shared-promotion-automation.ts` - B; try/finally cleanup preserved.
- `test-skill-invocation-guard.ts` - A; domain helpers kept local.
- `test-spawn-gate-rule.ts` - A; wrapper with try/finally replicating original `finally { clearSpawnOverride(); resetState(); }`; domain helpers kept local.
- `test-task-lane-scope-tripwires.ts` - A.
- `test-user-phase-gate.ts` - B; write-only results array removed; `restoreState()` preserved; backupFile/restoreFile/resetWorkspaceCache adopted from state-fixtures.
- `test-validate-handoff-schema-invariants.ts` - A; state-restore block preserved before `finish()`; domain helpers kept local.
- `test-validate-mode-source.ts` - B; wrapper (resetRepo).
- `test-verification-gates.ts` - B; wrapper (resetState); trailing resetState preserved; four divergent-format helpers kept local.
- `test-workspace-pathing-migration.ts` - B; try/finally cleanup preserved.
- `test-workspace-paths.ts` - B; try/finally cleanup preserved; module-scope CLAUDE_PROJECT_DIR scaffold untouched.
- `test-workspace-state-scoping.ts` - B; wrapper (resetRepo); quoted-interpolation assertContains kept local.

## Unconverted files (justification)

- `test-git-ops.ts`, `test-git-messages.ts`, `test-git-signal-queue.ts`, `test-git-executor.ts` - structural outliers: results-collector runner inside `if (require.main === module)` with an exported `runTests()` API; conversion would reshape an exported surface, left as-is.
- `test-hook-syntax.ts` - `totalFailed` aggregation footer (family D) + require-cache manipulation; deferred.
- `test-enforcement-parity.ts` + `harness/run-hook.ts` - parity lane, untouched per plan (`matchExpected` frozen).
- `test-parallel-tracker.ts` - non-throwing counting `assert(condition, label)` (different assertion model) + require-cache; deferred.
- `test-clause-splitting.ts` - results-pushing non-throwing assert; pre-existing exit 1 at baseline; deferred.
- `test-phase-precondition.ts`, `test-workflow-forbidden-phrases.ts` - TestCase-array driven (no local mini-harness or assert helpers); nothing to convert.
- `_concurrent-writer-helper.ts`, `scan-context-loading.ts`, `scan-mojibake.ts` - support scripts, not tests; untouched.

## Verification summary

- Assertion inventory: 1902 assertion call sites, byte-identical to the pre-edit baseline across every batch and at close-out (sole inventory delta: `test-hash-canonical.ts` `testCallCount` 0→1, a diagnostic counter reflecting its runner-loop conversion; executed test count unchanged).
- Per-file run matrix: every converted file's exit code and pass/fail counts identical to the pre-edit baseline (including three pre-existing failures: `test-library-injection.ts`, `test-handoff-schema-delta.ts` 29/20, `test-clause-splitting.ts`).
- Gates: `hooks:typecheck` 0, `hooks:parity` 0 (32/0), `hooks:test-git` 0; `hooks:selftest` and `framework:verify` fail only through the single pre-existing `test-library-injection.ts` stale-snapshot failure documented in `artifacts/baseline-gates.md` (identical failure set before and after).

## Deferred findings

1. Pre-existing `test-library-injection.ts` failure: the live CSP library content gained `https://www.googletagmanager.com` in `style-src` (improve-integrations merge) while the test's frozen expected snapshot did not; owning leaf should refresh the snapshot.
2. `test-clause-splitting.ts` exits 1 at baseline (pre-existing); its non-throwing results-pushing assert model also diverges from the suite.
3. `harness/run-hook.ts` cleanup/catch semantics (silent catch in `clearTestState`, module-scope `STATE_PATH` from cwd) left untouched per plan; candidates for a future leaf.
4. Live-tree crash residue risk: state-writing tests (`.spec/orchestrator/.hook-state.json` writers, `test-rule-pipeline-order.ts` skill-dir creation) restore state only on clean completion; a crash mid-run leaves residue.
5. Naming outliers stay as flagged optional renames (declined by default, operator sign-off required, each needs its paired `package.json` chain edit): `browser-default-chain.test.ts` / `default-browser-policy.test.ts` (`.test.ts` suffix vs `test-*.ts` convention; the former is not package-script chained — both appear in `hooks:selftest`), and the `scan-*.ts` naming inconsistency.
6. `test-lock-ownership.ts` previously counted its async test as passed without awaiting it; the shared harness now awaits it properly (it passes). If that test ever regresses, the file will now correctly fail where it previously would not have.
7. stdout unification note: per-suite summary blocks and colored output were dropped in favor of the uniform harness output, per the negative stdout-consumer grep recorded in `artifacts/baseline-gates.md`.
