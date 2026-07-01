# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `01-hooks-and-workflow-code`
Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/03p-polish-hooks-tests/`

## User Intent Snapshot

Polish 87 hook test files (~23.2k lines) with every assertion byte-frozen.

- Requested change: bring `.claude/hooks/tests/` up to `.claude/docs/quality-standards.md` Part I structurally, without touching what any test proves.
- Outcome sought: same assertions verbatim, deduplicated setup, clearer test names and structure.
- Why this matters now: the test suite is the series' parity instrument; its own copy-paste sprawl makes every future hook change harder to review.
- Constraints and exclusions: assertions, expected values, and fixture expectations byte-frozen (Locked Decision 3); fixture corpora untouched.
- Decision trigger: operator explicitly chose "polish, assertions frozen" in grill round 3 (2026-07-01).

## Observed Symptom

Heavy copy-paste across test files; setup duplication obscures what each test proves.

Concretely: 87 test files chained in `hooks:selftest`, plus `hooks:parity`; recurring hand-rolled fixture-root setup, repeated event-construction helpers, and inconsistent test naming across files grown over many issues.

## Expected Behavior

Same assertions and expected values verbatim, deduplicated setup, clearer test names.

Observable end state: `hooks:selftest` and `hooks:parity` pass with the identical set of logical assertions; a diff audit shows zero changed assertion or expected value; shared setup lives in in-leaf helper modules.

## Scope Of The Leaf

.claude/hooks/tests/** only.

Named surfaces: all 87 test files plus any new in-leaf `tests/helpers/` modules this leaf introduces. Fixture corpora referenced by tests are read-only.

## Non-Goals

- No assertion, expected value, matcher string, or fixture expectation changes — not even formatting inside expected strings.
- No test deletions or merges that change the set of verified behaviors; no coverage changes.
- No edits to the modules under test (leaves 01/02) or to `package.json` beyond nothing — the hooks:selftest chain entries stay as-is unless a file is renamed within-leaf, in which case the chain entry updates in the same commit (a mechanical rename, flagged in the plan).

## Deliverables

- Restructured test files with shared in-leaf helpers; per-file parity notes proving assertion-set identity; deferred findings.

## Inputs Reviewed

Parent seed, quality-standards Part I (§3 functions, §4 naming, §12 thresholds; Deno test-naming rule), package.json hooks:selftest chain, reference-index Hooks section.

## Findings

- `hooks:selftest` invokes each test file by explicit path — renaming a test file requires the paired package.json chain edit; the operator's within-leaf restructuring right covers this but each such rename must be flagged.
- Tests match hook message substrings; those matched substrings inside tests are themselves frozen (they define the frozen tokens for leaves 01/02).
- Deno style: test names state scenario and expectation — the naming target for this leaf.

## Recommended Direction

Extract shared in-leaf test helpers; consolidate duplicated scaffolding; never touch an expectation.

Expansion: identify the 5–10 most duplicated setup patterns (fixture roots, event builders, config stubs), extract each to one helper with strict types, convert call sites mechanically, and rename tests to scenario-and-expectation form where names are opaque.

## Decision Framing

- Helper granularity: one shared helpers module vs per-domain helper files — consultants decide from actual duplication clusters.
- Whether any package.json chain edits (file renames) are worth the churn — default to keeping filenames.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — audit:
- [ ] Cluster duplicated setup patterns across the 87 files with counts as evidence.
- [ ] Extract the assertion inventory (file → assertions) as the frozen baseline artifact for the parity diff.

Workstream B — restructuring:
- [ ] Build typed in-leaf helpers for the top duplication clusters; convert call sites mechanically.
- [ ] Rename opaque test functions/descriptions to scenario-and-expectation form (names are not assertions — renameable).
- [ ] Apply Part I basics to test code (types, control flow, naming) without touching expectations.

Workstream C — verification and preservation:
- [ ] `hooks:selftest`, `hooks:parity`, `hooks:typecheck`, `framework:verify` green.
- [ ] Assertion-inventory diff shows byte-identical assertions and expected values.
- [ ] Any test-file rename carries its package.json chain edit in the same commit, flagged in the plan.
- [ ] Parity note per changed file; deferred findings recorded.

## Acceptance Criteria

hooks:selftest and all gates green; diff shows zero assertion/expected-value changes.

Checkable: gate commands exit 0; the assertion-inventory before/after diff is empty; every helper extraction lists its evidence cluster.

## Constraints And Exclusions

Assertions, expected values, and fixture expectations byte-frozen; fixture corpora untouched.

Binding operator-locked decisions: 1, 2, 3 (dominant here), 4, 7, 8, 16, 20 (see seed).

## Done Means

The test suite reads clean and deduplicated, every gate is green, and a mechanical diff proves the proven-behavior set is unchanged.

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

- Live inventory tension recorded during the Codex planning-position pass: the brief says "87 test files," but `package.json` currently wires 68 `hooks:selftest` entries plus one `hooks:parity` entry, and `.claude/hooks/tests/` currently has 86 direct `.ts` files including helper, scan, and support files. Resolve this as "hook test inventory" rather than a fixed runnable-file count; implementation must generate the runnable/support/assertion baselines from the live repo before editing.
- Rebuttal-pass inventory refinement: `.claude/hooks/tests/` currently has 125 files total, 87 recursive `.ts` files, 86 direct `.ts` files, and 23,290 recursive TypeScript lines; `package.json` currently wires 68 `hooks:selftest` entries, one `hooks:parity` entry, and four `hooks:test-git` entries outside the selftest chain. Keep the implementation contract tied to generated live inventories rather than static prose counts.

## Addendum Log

- Codex planning-position grounding pass recorded the live test-inventory count tension and kept the leaf scope unchanged (2026-07-01).
- Codex rebuttal-pass grounding refined the test inventory count and recorded `harness/` as an existing helper primitive (2026-07-01).
- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 (test-code fork settled in round 3) plus the Phase-01 round bound this brief (2026-07-01).
