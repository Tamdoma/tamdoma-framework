# Position

The implementation should start by treating `planning/plan.md` as the current contract and `implementation/plan.md` as a stale scaffold that must be rewritten during implementation synthesis before execution. The control-root lifecycle phase is already `I-draft`, so implementation planning may proceed, but the execution brief still says planning has not begun and cannot be used as an execution-grade contract yet.

The safest implementation shape is baseline-first and batch-constrained: generate live inventories before editing, add focused shared modules under `.claude/hooks/tests/harness/`, convert callers in small mechanical groups, and re-run the assertion inventory plus gates after each group. This matches the planning decision while respecting the existing test-suite wiring: `hooks:selftest` is a long explicit `package.json` command, `hooks:parity` runs `test-enforcement-parity.ts`, and `hooks:test-git` is separate, so runnable scope must come from scripts rather than prose counts. `package.json`

The current live inventory confirms the planning synthesis is directionally right but reinforces that static counts are not contractual: `.claude/hooks/tests/` has 125 files, 87 recursive `.ts` files, 86 direct `.ts` files, 68 `hooks:selftest` entries, one parity runner, and four git-test entries. The existing shared helper home contains only `fixtures/` and `run-hook.ts`, so new shared modules should be narrow siblings in `.claude/hooks/tests/harness/` rather than a new `helpers/` tree. `.claude/hooks/tests/`, `.claude/hooks/tests/harness/run-hook.ts`

The highest-risk invariant is assertion preservation, not code motion. Quality Standards Part III freezes test assertions and machine-parsed strings, so expected values, matched hook-output substrings, fixture expectations, halt codes, schema keys, and path literals used by tests must stay byte-identical even when helper calls move. `.claude/docs/quality-standards.md`

The implementation should deliberately leave parity machinery last. `harness/run-hook.ts` owns subprocess execution, output matching, and state-subset matching for the parity test, while `test-enforcement-parity.ts` imports its `matchExpected` path. The plan should not mix parity-runner cleanup with ordinary test-file polish unless a specific extraction is needed and covered by a before/after parity note. `.claude/hooks/tests/harness/run-hook.ts`

# Recommended Direction

Use five ordered implementation lanes.

1. Baseline and artifact lane. Generate a package-script runnable inventory, support-file inventory, duplication-cluster report, and assertion/expected-value inventory before touching tests. The inventory generator should be a local implementation artifact or committed issue artifact, not a new runtime dependency of the hook tests. The assertion inventory must capture enough stable structure to prove "same assertion and same expected value" after refactors.

2. Helper-module lane. Add exactly three focused modules under `.claude/hooks/tests/harness/`: `asserts.ts`, `test-harness.ts`, and `state-fixtures.ts`. Keep APIs strict and boring: named exports, explicit return types, no flag parameters, no generic catch-all fixture builder, and no normalization of assertion values. This fits the TypeScript quality bar on strict typing, named exports, small functions, and no behavior-changing abstractions. `.claude/docs/quality-standards.md`

3. Conversion lane. Convert files in batches of roughly 10 to 15 direct test files. Start with assertion helpers, then the mini-harness, then backup/restore and workspace-cache helpers, then the four-file clusters such as `testPromises` and `setupFixture`. Leave risk files and parity files last.

4. Risk-file lane. Touch files with `process.chdir`, `require.cache` deletion, live `.spec` state writes, synthetic workspace creation, and parity output matching only after the low-risk batches prove the harness shape. The current scan found live examples of each risk class, including `process.chdir`, `require.cache`, and `resetWorkspaceCache` patterns in the tests. `.claude/hooks/tests/`

5. Verification lane. After every batch, regenerate the assertion inventory and require an empty expected-value diff. Run the smallest meaningful gate for the batch, then the full planned gates at the end: `bun run hooks:selftest`, `bun run hooks:parity`, `bun run hooks:typecheck`, and `bun run framework:verify`. `package.json`

For stdout, keep the planning decision exactly: perform the repo-wide negative grep before adopting shared `test()` output. If a consumer exists, preserve per-file stdout. If no consumer exists, use one uniform output format and record the unification as an explicit parity note. Do not add a mode flag to `test()` just to preserve visual style variants.

# Risks

- The current implementation brief is stale. If synthesis does not rewrite `implementation/plan.md` from the synthesized planning decision, implementers could execute the scaffold instead of the real contract.
- Assertion-inventory extraction is easy to under-specify. It must capture nested assertion calls, expected literals, object/array expected values, and matcher strings that define hook-output contracts.
- Replacing local `test()` wrappers can change stdout, exit timing, async handling, or process exit behavior if the shared harness is too clever. Keep it synchronous unless a converted file already uses async and has a proven matching shape.
- State fixture extraction can hide cleanup hazards. Existing live-tree tests mutate `.spec`, synthetic workspace folders, and require caches; extracting helpers must preserve cleanup order and cache reset timing.
- `run-hook.ts` already has broad cleanup behavior and catch blocks. This leaf should not try to "fix" those semantics while polishing test structure; record any behavior-quality concern as a deferred finding unless it blocks this leaf.
- Renaming files is optional churn. If a rename is accepted, the `package.json` script entry must change in the same batch and the runnable inventory diff must prove the same script coverage.

# Simpler Alternative

Stop after the first two useful milestones: add `harness/asserts.ts` and `harness/test-harness.ts`, convert only low-risk files that use the duplicated assertion helpers and mini-harness, and leave state-fixture extraction plus risky outliers as deferred findings. This would still reduce the dominant duplication while keeping the risk surface small. It is weaker than the full plan because `backupFile`/`restoreFile`, `resetWorkspaceCache`, and temp-state scaffolds would remain duplicated.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer says implementation planning has not begun.
- [ ] Generate live inventories from `package.json` and `.claude/hooks/tests/`: runnable scripts, support files, duplication clusters, and assertion/expected-value baseline.
- [ ] Run baseline gates before edits: `bun run hooks:selftest`, `bun run hooks:parity`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- [ ] Perform and record the stdout-consumer grep before adding the shared mini-harness.
- [ ] Add `harness/asserts.ts` with only assertion helpers that preserve message and expected-value text.
- [ ] Add `harness/test-harness.ts` with a single synchronous default path unless an existing async pattern is separately modeled without a mode flag.
- [ ] Add `harness/state-fixtures.ts` only after lower-risk helper batches pass.
- [ ] Convert direct test files in small batches and regenerate the assertion inventory after each batch.
- [ ] Touch `harness/run-hook.ts`, `test-enforcement-parity.ts`, `process.chdir` tests, `require.cache` tests, and live-tree state writers last.
- [ ] Keep fixture corpora and `harness/fixtures/` byte-untouched.
- [ ] Record a parity note for every changed test file and a deferred finding for every behavior-quality concern intentionally left out of scope.
- [ ] Finish with the full gate set and an empty assertion/expected-value diff.

## Rebuttal Addendum

Claude's independent implementation position usefully tightens the execution plan in four places, and synthesis should adopt those constraints.

First, I agree that the shared mini-harness cannot pretend all local wrappers have one footer shape. The live scan shows several exit families: plain `process.exit(failed > 0 ? 1 : 0)`, explicit `process.exit(1)` on failure after summary output, parity-style `totalFailed`, and `[PASS]`/`[FAIL]` variants. The implementation plan should therefore require footer-family batching and per-file exit-equivalence notes, not just "convert 10-15 files" as a generic operation. `.claude/hooks/tests/`, `package.json`

Second, I agree the `test-harness.ts` API should accept async bodies from the start. Existing files already use `() => void | Promise<void>` plus `testPromises`/`Promise.all(...)`, so a sync-only helper would create churn and could accidentally serialize a file whose current test registration is concurrent. The refined requirement should be async-capable without a mode flag: ordinary files use `test()` plus `finish()`, while existing collector-style files either keep their current collector semantics or convert only through an explicitly equivalent helper. `.claude/hooks/tests/test-contracts-verify.ts`, `.claude/hooks/tests/test-scan-section-shape-alignment.ts`, `.claude/hooks/tests/test-scan-skill-shape.ts`

Third, I strongly agree with Claude's call-time path-resolution rule. `run-hook.ts` captures `STATE_PATH` and `REPO_ROOT` from `process.cwd()` at module load, and that is acceptable for the parity lane it already owns, but new `state-fixtures.ts` helpers should not copy that pattern because risk files mutate CWD or depend on import timing. New state helpers should take paths and suffixes as parameters and resolve CWD-dependent paths at call time. `.claude/hooks/tests/harness/run-hook.ts`, `.claude/hooks/tests/test-phase-decomposition-rules.ts`

Fourth, I agree that `require.cache` and module-load mechanics are frozen risk surfaces. The files that delete `require.cache` should be last-touch candidates, and conversion should stop at deferred findings if importing shared helpers would change the module graph being tested. `.claude/hooks/tests/test-checkpoint-gate.ts`, `.claude/hooks/tests/test-phase-advancement.ts`, `.claude/hooks/tests/test-checkpoint-gate-integration.ts`

The point I would narrow is artifact placement. Claude proposes `harness/assertion-inventory.ts`, but the planning decision explicitly limited new harness modules to three focused runtime/helper modules under the existing `harness/` home. The assertion inventory is a parity instrument and implementation artifact, not part of the runtime harness API. Synthesis should keep the three harness modules as `asserts.ts`, `test-harness.ts`, and `state-fixtures.ts`; if the inventory generator must be committed for durability, place it as an issue implementation artifact or another clearly support-only test artifact, not as a fourth harness module that dilutes the "exactly three focused modules" decision. `issues/open/polish-framework-quality/01-hooks-and-workflow-code/03p-polish-hooks-tests/planning/plan.md`, `.claude/hooks/tests/harness/run-hook.ts`

I also agree with Claude that the stale implementation scaffold is not executable. The synthesis pass needs to rewrite `implementation/plan.md` around these refinements before any implementer starts code edits; otherwise the current file still says implementation planning has not begun while the real contract lives in the synthesized planning brief. `issues/open/polish-framework-quality/01-hooks-and-workflow-code/03p-polish-hooks-tests/implementation/plan.md`, `issues/open/polish-framework-quality/01-hooks-and-workflow-code/03p-polish-hooks-tests/planning/plan.md`

## Addendum Log

- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding, and live hook-test surfaces without reading the peer implementation consultant file (2026-07-02).
- Codex implementation rebuttal addendum written against Claude's independent implementation position only; Claude's rebuttal addendum was not read (2026-07-02).
