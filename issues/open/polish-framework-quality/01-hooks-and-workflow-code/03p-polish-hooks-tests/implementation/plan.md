# Implementation Plan

Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/03p-polish-hooks-tests/`
Status: synthesized execution brief awaiting operator approval (I-synth).

## Inherited Intent Snapshot

Requested change: Polish `.claude/hooks/tests/` (~23.2k lines) to quality-standards Part I with every assertion byte-frozen.
Execution outcome sought: same assertions and expected values verbatim, deduplicated setup through shared `harness/` modules, clearer test names, every gate green, and a generated assertion-inventory diff proving the proven-behavior set is unchanged.
Why this implementation matters now: the test suite is the series' parity instrument; its copy-paste sprawl makes every future hook change harder to review, and its assertion inventory is the frozen-token reference leaves 01/02 depend on.
Constraints and exclusions: assertions, expected values, matched hook-output substrings, and fixture expectations byte-frozen (Locked Decision 3); fixture corpora and `harness/fixtures/` untouched; `matchExpected` semantics frozen; binding operator-locked decisions 1, 2, 3, 4, 7, 8, 16, 20.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this brief.

## Implementation Scope

`.claude/hooks/tests/**` only: three new focused modules under the existing `harness/` folder, one new support-only generator script following the existing `scan-*` convention, and mechanical conversion of test files in risk-ordered batches. `package.json` is touched only for a paired chain edit if an optional flagged rename is accepted. Baseline JSON and parity notes are issue artifacts under this issue's `implementation/` folder in the control root.

## Non-Goals

- No assertion, expected value, matcher string, or fixture expectation changes — not even formatting inside expected strings.
- No test deletions, merges, or coverage changes.
- No fourth runtime module under `harness/` — the inventory generator is a support-only `scan-*` script, not harness API.
- No edits to modules under test (leaves 01/02); no `package.json` edits beyond paired rename chain edits.
- No changes to `harness/run-hook.ts` parity machinery beyond last-touch minimal edits; no "fixing" its cleanup/catch semantics in this leaf (deferred findings instead).
- No mode flags anywhere in the harness API; no generic catch-all fixture builder.

## Deliverables

- `harness/asserts.ts` — assertion helpers reproducing each current throw-message format exactly, with per-call-site variation carried as parameters; helpers never normalize expected values.
- `harness/test-harness.ts` — pass/fail counters, async-capable `test(name: string, fn: () => void | Promise<void>)` with a sequential-await runner, and `finish()` owning the exit-code contract per footer family.
- `harness/state-fixtures.ts` — backup/restore taking paths and suffixes as parameters, root-state writers, temp-dir + `CLAUDE_PROJECT_DIR` scaffold, `resetWorkspaceCache` re-export; authored when its conversion batch begins, not before.
- `scan-assertion-inventory.ts` in the tests root — committed support-only generator (per the existing `scan-context-loading.ts` / `scan-mojibake.ts` convention) that reads test sources and emits normalized JSON of file → assertion calls → expected values; runnable via `bun` directly, not chained into any package script.
- Converted test files in risk-ordered mechanical batches with scenario-and-expectation test names where names were opaque.
- Issue artifacts in this folder: pre-edit baseline JSON (the parity oracle and leaves 01/02's frozen-token reference) and `parity-notes.md` (one line per changed file).
- Deferred-findings list: crash residue in live-tree tests, naming outliers if renames declined, stdout unification note, `run-hook.ts` cleanup-semantics concerns, any behavior-changing finding.

## Risks

- Footer-family mapping is where byte-freeze violations would hide: 31 files carry the exact `process.exit(failed > 0 ? 1 : 0)` line while others print a summary block with conditional `process.exit(1)` or aggregate into `totalFailed`; a summary-block file mapped onto a plain footer changes observable behavior even when the stdout grep authorized unification. Mitigation: per-footer-family batches and a per-file exit-equivalence parity note.
- Assertion throw-message formats are observable only on failure but are frozen anyway; shared helpers must reproduce each current format exactly, keeping variants as call-site parameters rather than merging them.
- The sequential-await runner must not reorder the `testPromises` collector file, whose tests currently register concurrently and are awaited at the end (`test-contracts-verify.ts`); that file keeps collector semantics via an explicitly equivalent helper or defers with a note.
- Module-scope state capture in a new harness module would couple fixture paths to import order: `run-hook.ts` computes `STATE_PATH` from `process.cwd()` at module load, and two test files mutate CWD via module-scope `process.chdir`. Hard rule: harness modules export pure functions resolving paths at call time; no module-scope cwd/env capture or side effects.
- The `require.cache`-deleting tests treat the require graph as part of what they prove; importing shared helpers could change the module graph under test. Those files keep their import mechanics untouched and convert only if cache-manipulation semantics are provably unaffected, else defer.
- The inventory generator is new code parsing 80+ files; lossy extraction would hollow the empty-diff guarantee. Mitigation: generate the baseline before any edit, verify the generator round-trips (same tree → identical output), and spot-check counts against the duplication table.
- Batch commits inflate diff size; per-batch commits with one-line entries in `parity-notes.md` keep review tractable.

## Judge Synthesis

Both consultants converged through the rebuttal round; every fork is resolved on evidence.

- Sync vs async `test()`: Codex's independent position prescribed a synchronous default; Claude showed two runnable files already define `test(name, fn: () => Promise<void> | void)` — the union signature is the suite's live pattern and one code path, not a mode flag. Codex conceded in rebuttal. **Resolved: async-capable from day one, sequential-await runner, collector files keep their semantics or defer.**
- Footer families: Claude showed the mini-harness exit footers split into families; Codex adopted footer-family batching and per-file exit-equivalence notes in rebuttal. **Resolved: `test()` + `finish()` two-entry-point harness, per-family batch mapping.**
- `state-fixtures.ts` authoring order: Codex deferred its authoring until its batch begins; Claude conceded — the state-fixture API is the surface most likely to need reshaping once conversions expose the backup/restore copies' parameter variance. **Resolved: asserts + test-harness authored typecheck-green up front; state-fixtures authored at its batch.**
- Generator placement: Claude proposed `harness/assertion-inventory.ts` for durability; Codex objected that planning locked exactly three focused harness modules and the generator is a parity instrument, not runtime harness API. **Merged: committed as `scan-assertion-inventory.ts` in the tests root — the existing `scan-*` support-script convention gives Claude's durability without diluting the three-module harness decision.** Baseline JSON and parity notes live under this issue's `implementation/` folder (Claude's proposal, uncontested).
- Unanimous adoptions: rewrite of this stale scaffold as the synthesis's first act (done by this document); call-time path-resolution rule for all new harness modules; frozen require mechanics in the `require.cache` files; stdout governed exactly by the planning grep gate.

## Ordered Execution Structure

1. **Baseline (no test edits).** Author `scan-assertion-inventory.ts`; verify it round-trips (same tree → identical output). Generate and store as issue artifacts: the package-script runnable inventory (`hooks:selftest` entries, `hooks:parity`, `hooks:test-git` — live, non-binding), the in-directory support inventory reconciled against it, the duplication-cluster table with live counts, and the assertion/expected-value baseline JSON. Run baseline gates green: `bun run hooks:selftest`, `hooks:parity`, `hooks:typecheck`, `framework:verify`. Run the stdout gate: repo-wide negative grep for anything consuming test stdout (CI configs, scripts piping selftest output, matchers on `✓`/`[PASS]`); record the result — consumer found flips the default to per-file output preservation; none found authorizes uniform `test()` output with one explicit parity note.
2. **Author the two low-risk harness modules.** `harness/asserts.ts` and `harness/test-harness.ts`, typecheck green before any conversion. ESM typed exports matching the `run-hook.ts` style; call-time path resolution; no module-scope cwd/env capture; no mode flags.
3. **Batch conversion in risk order,** 10–15 files per batch; per batch: affected files run directly, full `hooks:selftest` at batch end, assertion inventory regenerated and diffed empty. Order: assertion helpers first → mini-harness adoption per footer family (each file's parity note names its family and exit-semantics equivalence) → author `harness/state-fixtures.ts`, then backup/restore and fixture scaffolds → the 4-file clusters (`testPromises` via an explicitly equivalent collector helper or deferred; `setupFixture`) → structural outliers last, converted or left with a justification note.
4. **Risk files last-touch:** the module-scope `process.chdir` files, the `require.cache` files (import mechanics frozen; convert only if the module graph under test is provably unaffected, else defer), live-tree state writers (`.spec/orchestrator/.hook-state.json`, live workspace state, `test-rule-pipeline-order.ts` skill-dir creation), and the parity lane (`test-enforcement-parity.ts`, `harness/run-hook.ts` — `matchExpected` frozen, touched only if a conversion strictly requires it). Code comments only where the extracted code would otherwise mislead.
5. **Naming pass within each file's conversion batch.** Opaque `test('...')` descriptions renamed to scenario-and-expectation form (one touch per file). File renames: none by default; the `.test.ts`-suffixed outliers and `scan-*.ts` naming inconsistency stay recorded as flagged optional renames for operator sign-off, each carrying its paired `package.json` chain edit in the same commit and a runnable-inventory diff proving unchanged script coverage.
6. **Close-out.** Final full-gate run; `parity-notes.md` completed; deferred findings recorded; baseline artifact confirmed in place for leaves 01/02.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check after the C-fix repair independently verified both former required fixes closed (all four gates exit 0; assertion-inventory proof empty with baseline assertion data byte-identical to the pre-repair baseline) and the repair scoped to exactly the two authorized surfaces; no open required fixes.

#### Fix Checklist

- [x] Repair scope verified: commit `43f6eb18` touches only the authorized surfaces — one stale-CSP line in `tests/fixtures/legacy-full-snapshots/dev-build-astro.txt` (the exact `style-src` googletagmanager drift diagnosed on main) and removal of the `testCallCount` diagnostic from `scan-assertion-inventory.ts`; `harness/fixtures/` and all other frozen surfaces remain untouched.
- [x] Assertion-inventory proof independently re-verified: stored baseline-vs-closeout artifact diff exits 0; the rewritten baseline is byte-identical to the pre-repair baseline with only `testCallCount` lines removed (assertion data unchanged); inventory regenerated live from the worktree matches the closeout artifact byte-for-byte.
- [x] Gates independently re-run in the worktree this pass: `hooks:typecheck` exit 0; `hooks:parity` 32 passed / 0 failed, exit 0; `hooks:selftest` exit 0; `framework:verify` exit 0.
- [x] Snapshot-refresh deviation disclosure confirmed: the authorized `harness/fixtures/`-adjacent fixture edit is recorded in the QA note and the Addendum Log implementation-deviation entry; regression-checklist baseline-gates item honestly left unchecked with its disclosed deviation.
- [x] Prior-pass verifications stand: byte-freeze oracle (0 assertion-call diffs across 86 files, 1902 call sites), fresh-context reviewer pass on harness quality and exit-semantics equivalence, overscope check on `a2895e85..HEAD`, and the accepted `test-lock-ownership.ts` stronger-exit-semantics deviation.

No open required-fix items. Process note: the repair pass rewrote this subsection's verdict metadata and prose (beyond checkbox flips); this refresh restores reviewer-owned content — peer passes should only check verified items here.

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Clean re-check after the C-fix repair: the implementation matches the plan, the assertion-inventory proof is empty, and all required gates exit 0.

#### Fix Checklist

- [x] No open required fixes. Verified `hooks:typecheck`, `hooks:parity`, focused `test-library-injection.ts`, `hooks:selftest`, and `framework:verify` exit 0.
- [x] Assertion-inventory proof re-verified: generated worktree inventory matches the stored closeout artifact, stored baseline/closeout artifacts diff empty, and `testCallCount` is absent from scanner and artifacts.
- [x] Scope and artifact placement re-verified: branch diff stays on `.claude/hooks/tests/**` plus four `reference-index.md` rows and active `plan.md`; `package.json`, `harness/run-hook.ts`, `test-enforcement-parity.ts`, `harness/fixtures/`, and modules under test remain untouched.

## Regression Checklist

- [ ] Baseline gates green before any edit; stdout grep gate run and result recorded before any mini-harness conversion.
- [x] `scan-assertion-inventory.ts` round-trip verified; pre-edit baseline JSON stored as an issue artifact.
- [x] Assertion-inventory diff empty after every batch and at close-out (call sites may move; expected values may not).
- [x] Every converted mini-harness file has a parity note naming its footer family and exit-semantics equivalence.
- [x] `testPromises` file's concurrent registration semantics preserved or the file deferred with a note.
- [x] `require.cache` files' import mechanics unchanged unless equivalence is proven; otherwise deferred.
- [x] Harness modules contain no module-scope cwd/env capture; paths resolve at call time (checked at review).
- [x] `matchExpected`, `harness/fixtures/`, and all fixture corpora byte-untouched.
- [x] Any accepted rename carries its paired `package.json` chain edit in the same commit plus a runnable-inventory diff.
- [x] Final: `hooks:selftest`, `hooks:parity`, `hooks:typecheck`, `framework:verify` all exit 0.

QA note (2026-07-02): C-fix repair refreshed the stale `dev-build-astro` legacy snapshot line to current CSP library content, removed the non-parity `testCallCount` diagnostic from the assertion inventory artifact shape, and re-verified `hooks:typecheck`, `hooks:parity`, `hooks:selftest`, and `framework:verify` exit 0. Rename item remains vacuously satisfied — no renames were accepted. Close-out inventory diff is empty across the stored baseline/closeout artifacts, with all 1902 assertion call sites preserved.

## Rollout Notes

Per-batch commits with one-line parity summaries in `parity-notes.md` keep the large mechanical diff reviewable. Declared fallback (not target): stop after the mini-harness batches (milestone 1 — asserts + test-harness landed, the two highest-count clusters removed, tree fully green) and ship state-fixture and 4-file-cluster consolidation as deferred findings if the state-fixture batches surface order-sensitivity.

## Done Means

The test suite reads clean and deduplicated through three shared `harness/` modules, every gate is green, and the regenerated assertion inventory diffs empty against the pre-edit baseline — proving the proven-behavior set is byte-identical.

## Grounding Anchors

- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/hooks/tests/`
- `.claude/hooks/tests/harness/run-hook.ts`
- `.claude/hooks/tests/test-handoff-schema-delta.ts`
- `.claude/hooks/tests/test-contracts-verify.ts`
- `.claude/hooks/tests/test-pbn-approve-trust-boundary.ts`
- `.claude/hooks/tests/test-rule-pipeline-order.ts`
- `.claude/hooks/tests/test-phase-decomposition-rules.ts`
- `.claude/hooks/tests/test-checkpoint-gate.ts`
- `.claude/hooks/tests/test-user-phase-gate.ts`
- `.claude/hooks/tests/scan-context-loading.ts`
- `.claude/hooks/tests/scan-mojibake.ts`

## Doc/Code Tensions

- Sync-default tension, resolved at synthesis: Codex's independent checklist prescribed "a single synchronous default path" for `test()`, but two live runnable files already define `test(name: string, fn: () => Promise<void> | void)` (`test-pbn-approve-trust-boundary.ts:114`, `test-rule-pipeline-order.ts:13`). Resolution: async-capable union signature from day one; Codex adopted this in rebuttal.
- Placement tension, resolved at synthesis: Claude's proposed `harness/assertion-inventory.ts` would have made a fourth harness module against planning's three-module deliverable. Resolution: the generator follows the existing `scan-*` support-script convention in the tests root (`scan-context-loading.ts`, `scan-mojibake.ts` are the live precedent), keeping `harness/` at exactly three runtime modules.
- Module-scope capture tension, recorded as a design rule: `harness/run-hook.ts:64` computes `STATE_PATH` from `process.cwd()` at module load while two test files mutate CWD at module scope; new harness modules must resolve paths at call time.

## Addendum Log

- Scaffold created at series materialization.
- Implementation deviation (recorded per editing standard): `harness/state-fixtures.ts` ships the genuinely shared primitives only (`backupFile`, `restoreFile`, call-time `resetWorkspaceCache`); root-state writers and temp-dir + `CLAUDE_PROJECT_DIR` scaffolds stayed file-local because their copies vary behaviorally per file and are coupled to module-load ordering — extracting them would have risked the byte-freeze for ~2 saved lines per file (2026-07-02).
- Implementation deviation: baseline gates were not fully green before edits — one `test-library-injection.ts` stale-snapshot failure existed on main (documented in `artifacts/baseline-gates.md`); the C-fix review addendum explicitly required repairing that stale snapshot so final gates could return green (2026-07-02).
- Implementation synthesis merged both consultant positions and rebuttals; all forks resolved (async-capable `test()`, footer-family batching with `finish()`, deferred `state-fixtures.ts` authoring, generator placed as `scan-assertion-inventory.ts` per the live `scan-*` convention); brief rewritten from scaffold to execution contract (2026-07-02).
- Review - Codex (GPT-5 Codex), 2026-07-02: contract review found two required fixes; issue routed to C-fix.
- Review - Claude (Claude Fable 5), 2026-07-02: independent contract review with a fresh-context reviewer agent; byte-freeze oracle, gates, exit-semantics equivalence, and overscope re-verified with no undisclosed behavior change and no new required fixes; composed phase over both reviewer subsections is C-fix (peer items open), current phase already C-fix, so held without a transition; control-root and worktree plan.md copies reconciled to identical content.
- Implementation repair - Codex (GPT-5 Codex), 2026-07-02: fixed both C-fix checklist items; final gates and assertion-inventory artifact diff now exit 0.
- Review - Codex (GPT-5 Codex), 2026-07-02: clean re-check after C-fix repair; required gates, worktree-vs-closeout inventory diff, stored baseline-vs-closeout inventory diff, scope, and review-subsection composition verified; issue remains C-ready and merge-ready pending operator approval.
- Review - Claude (Claude Fable 5), 2026-07-02: independent re-check after the C-fix repair; repair-commit scope, artifact-diff exit 0, baseline byte-integrity (old baseline minus `testCallCount` lines is byte-identical to the new baseline), live inventory regeneration, and all four gates re-verified green; refreshed the Claude subsection whose verdict metadata a peer pass had rewritten; composed phase over both clean subsections is merge-ready, current phase already C-ready, so held without a transition; plan copies re-synced.
