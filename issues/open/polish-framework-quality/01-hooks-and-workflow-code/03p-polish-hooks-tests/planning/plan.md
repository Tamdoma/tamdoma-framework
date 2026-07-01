# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `01-hooks-and-workflow-code`
Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/03p-polish-hooks-tests/`

## User Intent Snapshot

Polish the hook test suite (~23.2k lines under `.claude/hooks/tests/`) with every assertion byte-frozen.

- Requested change: bring `.claude/hooks/tests/` up to `.claude/docs/quality-standards.md` Part I structurally, without touching what any test proves.
- Outcome sought: same assertions verbatim, deduplicated setup, clearer test names and structure.
- Why this matters now: the test suite is the series' parity instrument; its own copy-paste sprawl makes every future hook change harder to review.
- Constraints and exclusions: assertions, expected values, and fixture expectations byte-frozen (Locked Decision 3); fixture corpora untouched.
- Decision trigger: operator explicitly chose "polish, assertions frozen" in grill round 3 (2026-07-01).

## Observed Symptom

Heavy copy-paste across test files; setup duplication obscures what each test proves.

Concretely, both consultants' live scans quantified it: a per-file mini-harness (module-level pass/fail counters, a local `test(name, fn)` wrapper, a `process.exit(failed > 0 ? 1 : 0)` footer) repeats in ~65 of the 68 selftest-chained files; `assertEqual` is byte-identical in 36 files; `assertTrue`/`assertFalse`/`assertNull`/`assertNotNull` in 30+; a ~15-line `backupFile`/`restoreFile` pair in 13; a `resetWorkspaceCache` require-shim in 21; a temp-dir + `CLAUDE_PROJECT_DIR` scaffold in 10; plus smaller clusters (`assertHasBlock`/`assertNoBlocks` in 7, root-state writers in 6, `testPromises` in 4, `setupFixture` in 4). Test naming style is inconsistent across files grown over many issues.

## Expected Behavior

Same assertions and expected values verbatim, deduplicated setup, clearer test names.

Observable end state: `hooks:selftest` and `hooks:parity` pass with the identical set of logical assertions; a diff of the generated assertion inventory shows zero changed assertion or expected value; shared setup lives in focused modules under the existing `.claude/hooks/tests/harness/` folder.

## Scope Of The Leaf

`.claude/hooks/tests/**` only.

Named surfaces: every `.ts` file under `.claude/hooks/tests/` (generated inventories define the exact sets — see Findings), plus new focused helper modules under the existing `.claude/hooks/tests/harness/` folder. Fixture corpora referenced by tests are read-only. `package.json` is touched only if a within-leaf file rename requires its paired chain edit.

## Non-Goals

- No assertion, expected value, matcher string, or fixture expectation changes — not even formatting inside expected strings.
- No test deletions or merges that change the set of verified behaviors; no coverage changes.
- No edits to the modules under test (leaves 01/02) or to `package.json` beyond paired rename chain edits — the `hooks:selftest` chain entries stay as-is unless a file is renamed within-leaf, in which case the chain entry updates in the same commit (a mechanical rename, flagged in the plan).
- No new `.claude/hooks/tests/helpers/` directory — the existing `harness/` folder is the shared-helper home (Decision, fork 1).
- No changes to `harness/run-hook.ts` parity machinery beyond last-touch minimal edits; `matchExpected` comparison semantics are frozen.

## Deliverables

- Focused helper modules under `.claude/hooks/tests/harness/`: `harness/asserts.ts` (assertion helpers), `harness/test-harness.ts` (counters, `test()`, exit protocol), `harness/state-fixtures.ts` (backup/restore, root-state writers, temp-dir scaffold, `resetWorkspaceCache` re-export). Strictly typed, single-purpose, no mode flags, no generic catch-all fixture builder.
- Restructured test files converted to the shared modules in mechanical batches, with scenario-and-expectation test names where names were opaque.
- Generated baseline artifacts: package-script runnable inventory, in-directory support inventory, and file-by-file assertion/expected-value inventory (the parity oracle; also the frozen-token reference for leaves 01/02).
- Per-file parity notes proving assertion-set identity; deferred findings (crash residue in live-tree tests, naming outliers if not renamed, stdout unification note).

## Inputs Reviewed

Parent seed, quality-standards Part I (§3 functions, §4 naming, §12 thresholds; Deno test-naming rule), `package.json` hooks script surface, reference-index Hooks section, both planning consultant files (independent positions, rebuttal addendums, and the operator-requested deeper-debate round).

## Findings

- Live inventory (verified 2026-07-01, non-binding — regenerated at implementation start): the tests folder holds 125 files total, 87 recursive `.ts`, 86 direct `.ts`; `hooks:selftest` chains exactly 68 explicit `bun <path>` entries, `hooks:parity` runs `test-enforcement-parity.ts`, and four git tests live in a separate `hooks:test-git` script outside the selftest chain. The brief's original "87 test files" was the recursive `.ts` count (support-inclusive), not the runnable count. No prose count enters the execution contract; implementation generates the runnable, support, and assertion inventories from the live repo before any edit.
- `hooks:selftest` invokes each test file by explicit path — renaming a test file requires the paired `package.json` chain edit; the operator's within-leaf restructuring right covers this but each such rename must be flagged.
- The folder already has a sanctioned shared-helper home: `harness/` with `run-hook.ts` (subprocess runner and state backup/restore machinery, imported only by the parity test). No `helpers/` directory exists.
- Tests match hook message substrings; those matched substrings inside tests are themselves frozen (they define the frozen tokens for leaves 01/02). This leaf's assertion-inventory artifact must land early enough for leaves 01/02 to grep against.
- The per-file mini-harness prints inconsistent per-test stdout (`✓`/`✗` in some files, `[PASS]`/`[FAIL]` in others). Nothing known consumes test stdout — the chain's contract is exit codes — but that claim is verified by a repo-wide negative grep before any conversion (Decision, fork 3).
- Risk files where mechanical conversion can silently change semantics: module-scope `process.chdir` (`test-phase-decomposition-rules.ts`), `require.cache` deletion for forced reloads (`test-checkpoint-gate.ts`), live-tree state writes with backup/restore (`.spec/orchestrator/.hook-state.json`, live workspace state, `test-rule-pipeline-order.ts` skill-dir creation), and the parity lane machinery itself.
- Live-blueprint phase-count assertions (34/26 in `test-phase-actor.ts`) couple this leaf to leaf 15's blueprint surfaces; leaf 15 freezes phase tables so no conflict is expected, but the coupling is recorded in both plans.
- Deno style: test names state scenario and expectation — the naming target for this leaf.

## Judge Synthesis

Both consultants converged through the rebuttal rounds; three forks were live at some point and all three are resolved on evidence.

- Fork 1 — helper home: Codex initially proposed a new `tests/helpers/` directory; Claude showed `harness/` already exists as the shared-helper primitive and `helpers/` fails the absence-of-primitive test. Codex adopted `harness/` in rebuttal with the caveat that `run-hook.ts` is parity machinery, so new modules must be narrow siblings. **Resolved unanimously: extend `harness/` with three focused modules; parity machinery stays frozen.**
- Fork 2 — inventory counts: both consultants' prose counts contained errors (Claude conceded 68 runnable entries and 87 recursive `.ts`; Codex's rebuttal numbers verified correct). **Resolved: no static count is contractual; inventories are generated live at implementation start.** Codex's dual-inventory framing (runnable vs support) is adopted.
- Fork 3 — stdout default for the shared `test()`: Codex wanted per-file output style preserved by default; Claude argued preservation requires a mode-flag API that Codex's own bar forbids, and progress stdout is in no frozen list. **Resolved as preservation-by-proof:** the repo-wide negative grep for test-stdout consumers is a hard Workstream A precondition. If it finds any consumer, the default flips to preservation and unification is off the table without an operator decision. If it finds none, `test()` emits one uniform output format and the unification is recorded once as an explicit parity note. Identical safety to preserve-by-default, without a mode-flagged harness API or 65 surviving style variants.
- Minor: constraint comments in risk files — adopted Codex's narrower rule: list the risk files as last-touch surfaces with parity notes and deferred findings; add code comments only where the local code would otherwise be misleading after extraction.

## Decision

Extract shared test infrastructure into three focused modules under the existing `.claude/hooks/tests/harness/` folder, convert call sites in mechanical staged batches ordered by risk (assertion helpers → mini-harness → state fixtures → small clusters → outliers/risk files last), with generated live inventories as the parity oracle and the stdout question settled by the preservation-by-proof grep gate. Filenames stable by default; renames are opt-in churn paired with chain edits. The plan is staged so stopping after milestone 1 (asserts + mini-harness) still leaves a coherent, fully green tree.

## Decision Framing

All planning forks are settled (see Judge Synthesis); inherited operator-locked decisions 1, 2, 3, 4, 7, 8, 16, 20 remain binding and are not re-opened. No operator fork remains for this phase.

## Detailed Checklist

Workstream A — audit and baseline (before any edit):
- [ ] Generate the package-script runnable inventory from `package.json` (`hooks:selftest` entries, `hooks:parity`, `hooks:test-git`).
- [ ] Generate the in-directory support inventory (all `.ts` under `.claude/hooks/tests/` not in the runnable set) and reconcile the two.
- [ ] Generate the scripted assertion inventory (file → assertion calls → expected values) as the frozen baseline artifact; this doubles as leaves 01/02's frozen-token reference and must land early.
- [ ] Regenerate the duplication-cluster table with counts as evidence (mini-harness ~65, `assertEqual` 36, boolean/null asserts 30+, backup/restore 13, `resetWorkspaceCache` 21, temp-dir scaffold 10, `assertHasBlock` 7, root-state writers 6, `testPromises` 4, `setupFixture` 4 — verify live).
- [ ] Baseline gates green: `bun run hooks:selftest`, `hooks:parity`, `hooks:typecheck`, `framework:verify`.
- [ ] Stdout gate: repo-wide negative grep proving nothing consumes test stdout; record the result. Consumer found → stdout preservation becomes the default and unification is dropped; none found → uniform `test()` output authorized with one explicit parity note.

Workstream B — restructuring:
- [ ] Author `harness/asserts.ts`, `harness/test-harness.ts`, `harness/state-fixtures.ts` — strictly typed (Part I §2), single-purpose, no mode flags, no generic fixture builder; parameters carry per-file variation (path constants, suffixes) — helpers never normalize values.
- [ ] Convert call sites in mechanical batches of 10–15 files, gates run per batch, in risk order: assertion helpers first → mini-harness adoption → backup/restore and fixture scaffolds → 4-file clusters (`testPromises`, `setupFixture`) → structural outliers last or left with a justification note.
- [ ] Risk files last-touch, semantics preserved exactly: module-scope `process.chdir` (`test-phase-decomposition-rules.ts`), `require.cache` deletion (`test-checkpoint-gate.ts`), live-tree state writes, `test-rule-pipeline-order.ts` skill-dir creation; add code comments only where the extracted code would otherwise mislead.
- [ ] `harness/run-hook.ts` and `test-enforcement-parity.ts` touched last and minimally; `matchExpected` comparison semantics frozen.
- [ ] Rename opaque `test('...')` descriptions to scenario-and-expectation form (names are not assertions — renameable).
- [ ] File renames default to none; the `.test.ts`-suffixed outliers and `scan-*.ts` naming inconsistency are recorded as flagged optional renames, each requiring its paired `package.json` chain edit in the same commit, for the operator to accept or decline.
- [ ] Apply Part I basics to test code (types, control flow, naming) without touching expectations.

Workstream C — verification and preservation:
- [ ] Regenerate the assertion inventory after each batch; the expected-value diff must stay empty (call sites may move).
- [ ] All gates green: `hooks:selftest`, `hooks:parity`, `hooks:typecheck`, `framework:verify`.
- [ ] Per-file parity note (one line: mechanical conversion named; assertion inventory diff empty).
- [ ] Any accepted rename carries its `package.json` chain edit in the same commit, flagged.
- [ ] Deferred findings recorded: crash-residue hazards in live-tree tests (no `finally` cleanup), naming outliers if renames declined, the stdout unification parity note, and any code-quality finding that would require changing behavior.
- [ ] Fixture corpora and `harness/fixtures/` JSON baselines byte-untouched.

## Acceptance Criteria

`hooks:selftest` and all gates green; diff shows zero assertion/expected-value changes.

Checkable: gate commands exit 0; the assertion-inventory before/after diff is empty; every helper extraction lists its evidence cluster; the stdout grep result is recorded before any mini-harness conversion; every rename (if any) has its paired chain edit in the same commit; parity notes exist for every changed file.

## Constraints And Exclusions

Assertions, expected values, matched hook-output substrings, and fixture expectations byte-frozen; fixture corpora untouched; `matchExpected` semantics frozen; helper APIs strict and single-purpose with no mode flags.

Binding operator-locked decisions: 1, 2, 3 (dominant here), 4, 7, 8, 16, 20 (see seed).

## Done Means

The test suite reads clean and deduplicated through shared `harness/` modules, every gate is green, and a mechanical diff of the generated assertion inventory proves the proven-behavior set is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/hooks/tests/`
- `.claude/hooks/tests/harness/run-hook.ts`
- `.claude/hooks/tests/test-handoff-schema-delta.ts`
- `.claude/hooks/tests/test-phase-actor.ts`
- `.claude/hooks/tests/test-blueprint-extension-points.ts`
- `.claude/hooks/tests/test-workspace-state-scoping.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Inventory tension, resolved at synthesis: the brief's "87 test files" is the recursive `.ts` count (support-inclusive), while the runnable surface is 68 `hooks:selftest` entries plus `hooks:parity` plus 4 `hooks:test-git` segments (verified live at synthesis, 2026-07-01: 125 files total, 87 recursive `.ts`, 86 direct `.ts`). Resolution: no static prose count is contractual; implementation generates runnable/support/assertion inventories from the live repo before editing.
- Placement tension, resolved at synthesis: the materialized brief's original "`tests/helpers/` modules" wording named a directory that does not exist; the live shared-helper primitive is `.claude/hooks/tests/harness/`. Resolution: helper modules live under `harness/`; no `helpers/` directory is created.

## Addendum Log

- Codex planning-position grounding pass recorded the live test-inventory count tension and kept the leaf scope unchanged (2026-07-01).
- Codex rebuttal-pass grounding refined the test inventory count and recorded `harness/` as an existing helper primitive (2026-07-01).
- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 (test-code fork settled in round 3) plus the Phase-01 round bound this brief (2026-07-01).
- Planning synthesis merged both consultant positions, rebuttals, and the deeper-debate round; all three forks resolved (harness/ home, generated inventories, preservation-by-proof stdout gate); no operator fork remains (2026-07-01).
