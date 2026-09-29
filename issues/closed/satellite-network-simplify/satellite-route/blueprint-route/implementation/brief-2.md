# Brief 2: v2 dispatch tests (resume, close order, parallel, bindings)

## 1. Goal

Prove the v2 route dispatches correctly against real machinery (plan D8, D10): legacy resume intact, batch close order, parallel enforcement clean, binding scoping. Covers plan steps 4-7 and criteria C6, C7, C8, C17.

## 2. Numbered acceptance criteria

1. `v2-resume.test.ts`: a state with `blueprint: satellite-network`, `blueprint_version: 1.0.0`, index past content resolves the same phase name via the real phase-sequence validator as at base (compare against `git show $AKROGON_BASE` manifest expectation); a legacy per-site phase dispatched through the real `orchestrator-wrapper.ts` + phase-input map resumes.
2. `v2-close-order.test.ts`: with the real `advance-phase` CLI, `content-writing` closes on `--manifest` once every unit page exists, then `content-finalize` runs, then `content-verify` closes on `--gate-handoff` with `repairs: []`; same for `network-rendered-review` then `network-review-verify`; each at 10 sites (one batch) and 11 sites (two batches).
3. `v2-parallel.test.ts`: a 10-site/12-page fixture dispatch of every v2 phase through the real parallel-execution validator raises no `parallel-required` block and the test adds no hand-written `parallel_execution` state.
4. `v2-bindings.test.ts`: two networks on disk; enter with each `network_id` binding; every drafted v2 handoff names only the bound network (network_config_path, ledger_path, network_root derived from the binding).

## 3. Read-first list

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (brief-1 output; phases + bindings frontmatter)
- `.claude/workflow/scripts/advance-phase.ts` (CLI flags and manifest/gate-handoff shapes)
- `.claude/hooks/validation/validate-phase-sequence.ts` and `validate-parallel-execution.ts` (call the real validators)
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` + `phase-input-map.json` (C6 path)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` (binding derivation)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `.claude/workspaces/seo/satellite-network/test/v2-resume.test.ts`
- New `.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts`
- New `.claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts`
- New `.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts`
- Reuse existing harnesses: `.claude/hooks/tests/harness/temp-project-root.ts` (createTempProjectRoot), satellite-config-fixture; check how `test-satellite-network-blueprint.ts` builds fixture state and copy that pattern.
- Producer units are stubbed at manifest-unit level (fixture pages on disk satisfying the manifest's unit check), never by importing sibling producer code (D10).
- `advance-phase` invoked as a real CLI (`bun .claude/workflow/scripts/advance-phase.ts --from ...`) in an isolated temp state dir, not the live worktree state.

## 5. Do-not, reasons and exceptions

- Do not touch the live worktree git state or real `.spec` state dirs: dispatch tests must be hermetic (lesson 2026-09-12 checkpoint-gate-worktree-destruction). Use temp roots. Exception: none.
- Do not hand-add `parallel_execution` state to make C8 pass: the criterion forbids it. Exception: none.
- Do not import sibling producer skills to build fixtures: D10 keeps this leaf decoupled. Manifest-unit-level stubs only. Mismatch with evidence if a unit shape is unknowable. Exception: revised brief from B.
- Do not weaken a criterion when the validator disagrees: validators are ground truth; mismatch to B. Exception: revised brief from B.
- Restated: hermetic temp state (no worktree destruction), no hand-added parallel state (C8), no producer imports (D10); validator conflicts return as mismatch unless B revises the brief.

## 6. Ordered steps

1. Resume test (criterion 1): derive from C6, write failing test, make green with real validator + wrapper.
2. Close-order test (criterion 2): 10-site case red/green, then 11-site two-batch case.
3. Parallel test (criterion 3): dispatch every v2 phase, assert no block.
4. Bindings test (criterion 4): two networks, both bindings, handoff scoping assertions.
5. Run section 7 commands.

Advisory size: about 4 files and under 16 turns; beyond that return mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./test/v2-resume.test.ts ./test/v2-close-order.test.ts ./test/v2-parallel.test.ts ./test/v2-bindings.test.ts
```

Run the `bun test` line from `.claude/workspaces/seo/satellite-network/` (note `./` prefix requirement per lesson 2026-09-13 bun-test-path-needs-dot-slash).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command results.

Changed files and reasons:
- .claude/workspaces/seo/satellite-network/test/v2-resume.test.ts (new): criterion 1. Legacy blueprint: satellite-network @ 1.0.0 resolves per-site-build (index 11, past content) to the same phase name as the AKROGON_BASE manifest via resolveCanonicalPhaseTarget + validatePhaseSequence; the same phase dispatched through orchestrator-wrapper + phase-input-map runs, records 'completed', drives building->built, and a resumed decideAndRecordPhaseRun reports 'skipped: already complete'. Guard test: v2-only phase network-build is unresolved against the legacy manifest.
- .claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts (new): criterion 2. Runs the real advance-phase.ts CLI as a subprocess and the real in-process advancePhase() for completion phases; enter-blueprint -> content-writing --manifest (with a missing-unit refusal before the last page exists) -> content-finalize -> content-verify --gate-handoff (with a non-empty-repairs refusal first) -> network-build -> review-prep -> network-rendered-review --manifest -> network-review-verify --gate-handoff -> network-human-gate; executed at 10 sites (1 batch record) and 11 sites (2 batch records sharing the manifest).
- .claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts (new): criterion 3. Dispatches all 13 skill phases of v2 (human gate excluded as actor: user) through validateParallelExecution against a 10-site/12-page (120-unit) fixture with work.items for the parallelizable phases; no parallel-required or mandate block, and the state file is asserted to contain no parallel_execution key. Control: write-content in-lane with 12 items still blocks parallel-required without parallel state.
- .claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts (new): criterion 4. Two networks on disk; real enter-blueprint.ts CLI entered with each network_id binding (plus BLUEPRINT_BINDING_INVALID refusals for missing/extra binds); all 13 drafted phase handoffs carry inputs.network_config_path/ledger_path/network_root equal to the paths derived from the binding via lib/network-paths.ts and name only the bound network id.

Tests run (from .claude/workspaces/seo/satellite-network):
- AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab bun run hooks:parity -> 17 pass, 0 fail.
- bun run contracts:verify -> 'contracts: ok' (pre-existing warns in test-audit-backlink-portfolio only).
- bun test ./test/v2-resume.test.ts ./test/v2-close-order.test.ts ./test/v2-parallel.test.ts ./test/v2-bindings.test.ts -> 10 pass, 0 fail, 290 expect() calls.
- bun .claude/workflow/scripts/test-satellite-network-blueprint.ts (AKROGON_BASE set) -> all PASS including blueprint-v2-frontmatter and legacy-manifest-unchanged.
- bun run hooks:typecheck -> clean.

Known limitations: records, manifests and repairs.json are seeded as the real writers leave them (batch-lane emitHandoffs shape, gate repairs envelope) rather than produced by running batch-lane create; producer units are file stubs per D10. Tests bind state through TAMDOMA_TEST_SPEC_ROOT instead of a temp CLAUDE_PROJECT_DIR because bun shares module state across test files in one invocation and repoRoot() memoizes the first root it sees.

Unverified criteria: none; criteria 1-4 verified by the pasted results above.
