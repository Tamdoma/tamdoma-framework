# Review A: handoff-schema-tests

Base: `28912c0b5667bacf608c9508f457f84ac468c775` — reviewed head: `2ca5f36cc` (25 files, +7496/−6321). `debate: no`, so no positions/rebuttal inputs. No `AREA.md` in the diff; no area-file check needed.

## Verification evidence

- `bun run hooks:selftest` → 1469 pass, 0 fail, 107 files.
- `AKROGON_BASE=28912c0b… bun run hooks:parity` → 35 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings in test-audit-backlink-portfolio only).
- `bun run hooks:verify` → exit 0 (checksum green on regenerated `checksums.json`).
- Owner files run standalone: 348 pass, 0 fail across the 10 owner files — exactly the leaf-log totals (280 folded + 68 pre-existing).
- Criterion 1: all 13 input names absent from `.claude/hooks/tests/`; every owner file maps to a real source module (`blueprint-resolution`, `ensure-spec-exists`, `hook-state`, `validate-phase-sequence`, `validate-spec-path`, `validate-orchestrator-work`, `manifest-enforcement`, `validate-handoff-schema`, `handoff-resolver`, `phase-actor` all exist under `validation/`/`infrastructure/`).
- Criterion 2: every `test('...')` name from the four multi-module inputs and `handoff-schema-ownership` found verbatim in an owner file; leaf log carries per-input mapping with before/after counts (280 → 280, runtime basis; authored-site deltas for 3 loop-generated inputs explained).
- Criterion 5 (partial): zero `process.exit`, zero `process.chdir` in created/edited files. Spawn audit: `pretool-skill` spawn uses `cwd: tempRoot`; `handoff-resolver` spawns use `cwd: sourceRoot` but the resolver is a CLI, not a hook (plan D7); `prepare-analysis-directory.ts` spawns use checkout cwd but it is a script, not a hook. Compliant except the harness-import clause — see N1.
- Fold semantics: `createTempProjectRoot` hoisted to per-describe `beforeAll`/`afterAll`, matching or improving base isolation (base conformance file already used `beforeAll`). `require()` style matches base convention.
- Parked-handoff `.spec` write: `predicateParkedHandoffRole` resolves via `repoRoot()` with no `TAMDOMA_TEST_SPEC_ROOT` seam, so the folded case writes the handoff file under the real checkout `.spec` — inherited verbatim from the base input, which left the directories behind. The fold added `cleanupParkedHandoffArtifacts` (removes the file and prunes only empty dirs) and the matching `SANCTIONED_CONSTRUCTION_PROOFS` entry — the hermeticity test's designed mechanism. Net hygiene improvement, not a new defect.

## Fix findings

None.

## Nits

- **N1 — Criterion 5 literal miss: `harness/state-fixtures` and `harness/temp-project-root` imports kept.** All 10 created/edited owner files import these helpers; plan D6 said to replace them and the plan's own verification grep fails. Not a Fix because the criterion is unsatisfiable as written without a maintainability defect: `createTempProjectRoot` rebinds `CLAUDE_PROJECT_DIR` (repoRoot) plus the spec root, which `resetHookState` + the preload cannot replace, so "local helper" means duplicating ~50 lines of env-save/restore into ~8 files — and the merged prune leaf's D5 explicitly kept these two helpers as the sanctioned harness surface (37 base test files import them, including both pre-existing owners). The criterion's intent (no deleted `test-harness`/`asserts`, no new helpers, no `process.exit`, no checkout-cwd hook spawn) is fully met; the deviation is disclosed in the report. Recommend amending criterion 5 to name the banned surface (`test-harness`/`asserts`/new helpers) rather than bouncing correct code.
- **N2 — Report inaccuracy: "ponytail.md does not exist in this skill folder."** It exists at `implement-issue/ponytail.md`; the implementer looked in the wrong place or the read-first reference was ambiguous. Immaterial to correctness.

## Verdict

**nits** — all five done-criteria met in substance: 280/280 cases conserved and verified, all blocking checks green on the reviewed head, no hook source touched, no case dropped. The only deviation (N1) is a defective criterion text, not defective code; the repair it would force is a duplication defect.

## Merge evidence (rebase onto `8e08c59d1c047aedc339a54f18e282d54d8af3cf`)

Rebase conflicts resolved: `checksums.json` regenerated post-rebase (D8); two UD files (`handoff-schema-subroutine-contracts.test.ts`, `input-manifest-vocabulary.test.ts`) deleted per this leaf, with upstream `06cab9014` deltas carried into `validate-handoff-schema.test.ts` (`batch/batch-writer` → `prep/init-manifest` partition case; two `dev-build-astro/batch/*` vocabulary bindings removed). Rebased head `21c720dfb`.

- `AKROGON_BASE=8e08c59d1… bun run hooks:parity` → 35 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (same pre-existing warnings).
- `bun run hooks:selftest` → **1453 pass, 1 fail** (106 files; count delta is upstream browser-tests consolidation).

**Red check — broken default branch, not this leaf.** `(fail) state-inferred batch target is blocked while non-batch mirror stays outside the mandate` at `batch-prep-enforcement.test.ts:328` (`batch.allowed` expected false, got true). Reproduced on a detached worktree at `8e08c59d1` with zero leaf changes: same failure. Root cause: upstream `3fc7fc223` removed the `batch` route from `design-create-components` SKILL.md, so the fixture blueprint's `route: batch` phase resolves to `[]` via `resolveRouteEntries`, `dispatchCarriesUnitEvidence` returns false, and the spawn is allowed before the mandate check. `52e7801d9` rewrote this test but kept `route: batch`. Repair: repoint the fixture's `inferred-batch` phase to a route that still resolves to a non-admitted partition (e.g. `targeted` → `targeted/apply-change`) or whatever preserves the test's intent — a state-inferred non-units/prep entry must hit the mandate.

## Re-check after check.fix (head `e83d6a7a3`)

Repair diff vs prior head `21c720dfb`: 3 files, +21/−10 — `batch-prep-enforcement.test.ts` (`route: batch` → `route: targeted`, `workItems: ['a','b']` added), regenerated `context-loading-coverage.md` (upstream skill edits), regenerated `checksums.json`.

- **Red check resolved**: `route: targeted` resolves `targeted/apply-change` (non-admitted partition → mandate fires); `workItems` supplies the unit evidence the gate requires; the `route: prep` mirror still asserts the non-batch side. Test intent preserved — the inference path is still exercised. `bun test --isolate batch-prep-enforcement.test.ts` → 22 pass, 0 fail.
- Earlier findings confirmed: N1/N2 unchanged (repair touched neither).
- Checks on repaired head: `hooks:selftest` → 1454 pass, 0 fail (106 files); `hooks:parity` → 35/0; `contracts:verify` → ok; `hooks:verify` → exit 0.
- No new defects introduced by the repair.

**Re-check verdict: ready**
