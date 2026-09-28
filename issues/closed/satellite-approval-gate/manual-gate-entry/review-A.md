# Review A: manual-gate-entry

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
Reviewed head: `20f76cd4e5e9dab09888430f0f0e9a2895af84b2` (worktree clean)

Debate: no — no positions/rebuttal artifacts, expected.

## Scope reviewed

7 files: `hook-state-checkpoint.ts`, `hook-state.ts`, `posttool-core.ts`, `advance-phase.ts`, new `manual-gate-entry.test.ts`, `run-fixture-network.ts` TO_GATE block, surgical `checksums.json`.

## Evidence gathered

- `bun test --isolate ./.claude/hooks/tests/manual-gate-entry.test.ts` → 5 pass, 57 expects
- `bun test --isolate ./.claude/hooks/tests/user-phase-gate.test.ts` → 15 pass (AC3 refusal holds)
- `bun run hooks:parity` → 17 pass; `bun run contracts:verify` → contracts: ok; `bun run hooks:typecheck` → clean
- `grep -rn setCheckpointGate .claude/skills/admin-satellite-approve/` → one match, SKILL.md Must-Not line; zero in scripts (AC3)
- `grep -n setCheckpointGate run-fixture-network.ts` → only `:499` v1 line (AC4)
- Checksums recomputed: SHA256 of all 4 touched hook files match `checksums.json` entries

## Decision-by-decision check

- D1: `armManualCheckpointGate` exports `(state, blueprint, phases, enteredIndex): CheckpointGateState | null`, writes `state.checkpoint_gate` inline, no locking/IO. Re-exported from `hook-state.ts` next to `setCheckpointGate`. Conforms.
- D2: predicate is `entered.skill === 'manual' && entered.checkpoint === true`, actor unread. Conforms.
- D3: idempotent exact match on blueprint/phase/phaseIndex/skill preserves `createdAt`; different gate replaced; out-of-range and `completed` arm nothing (`enteredIndex < 0` / `phases[enteredIndex]` undefined). Conforms; tests prove both.
- D4: all four call sites arm inside `withProgression` and fold `applyPendingCheckpointToStateContent` into the deferred write only when armed. `enterBlueprintChecked` uses the module-internal `armManualCheckpointGateForPhase` with `entry.phase` directly — a deviation from "call D1" that is functionally identical (same helper, `resolveBlueprintEntryIndex` already resolves phase+index) and justified in report: re-reading `parseBlueprintPhases` tripped the effective-phase closure test. `approveCheckpoint` replaces its clear with the apply when the destination arms; consecutive-gate test proves second gate armed with pending state. Cohort paths arm only after the final member (both posttool and advance-phase code confirm ordering).
- D5: completing-skill arming at posttool-core.ts:400-418 unchanged; no `manual` skill created.
- D6: TO_GATE seeds workspace state at `network-review-verify` (index 10) under `TAMDOMA_TEST_SPEC_ROOT` + `CLAUDE_PROJECT_DIR` + `chdir(runRoot)`, advances through `withLeaseLock` + `withProgression` + `parseEffectivePhases` + `advanceFromChecked` + `armManualCheckpointGate`, asserts the exact gate record and pre-gate STATUS. V1 `:499` untouched.
- D7: one test file holds replay + consecutive + 3 negatives; uses the 2-site renderer pattern from resolve-gate.test.ts, no mocks of the unit under test.
- D8: checksums verified cryptographically; only the 4 touched hook files changed.

## AC check

- AC1: verified by tests (re-entry keeps createdAt, non-checkpoint arms nothing).
- AC2: posttool, advance-phase, entry, and approval paths all arm inside the transaction. `--at` covered by construction (`resolveBlueprintEntryIndex` yields the resolved phase+index).
- AC3: verified by grep + 15 user-phase-gate tests.
- AC4: full `--to-gate` run cannot exit 0 — `per-site-audit` halts with `planned_page_missing` for 2 pages, reproduced identically on clean base `172cdc14` (logs-u2/main-baseline.log, logs-b/fixture-togate-lane.log). Pre-existing fixture data rot from `f92040ce9`, outside this leaf's surfaces. The changed block itself is verified end-to-end by `logs-b/togate-harness.ts` (HARNESS PASS, exact gate fields, pending block folded). Not a defect in this diff.
- AC5: replay test exercises the real `resolve-gate.ts` `approveSatelliteGate` with per-site ledger domains, asserts `gate_opened_at`, `current_state: approved`, `purchase_approval` sites; stale evidence halts `SATELLITE_APPROVAL_STALE_AUDIT` with gate still pending.
- AC6: all blocking checks pass.

## Doc check

`phase-lifecycle.md` describes skill checkpoints arming after work — still accurate; manual entry-arming is new behavior documented only in the plan, and the plan names no affected doc. `spec.md`, `state-and-modes.md`, `reference-index.md` claims hold. `v2-close-order.test.ts` uses `advancePhase` (test-only helper) for early phases and never reaches the manual gate; unaffected.

## Findings

None.

## Verdict

ready

---

## Merge evidence (slot A)

- Rebase: `172cdc14c` (old AKROGON_BASE) → `origin/main` = `a652010f4caec972c3a23e5c2a50380e2548e731` (new AKROGON_BASE). Clean, no conflicts. Prior reviewed head `20f76cd4e`; rebased head `f1ef9590b`.
- Post-rebase checks in worktree:
  - `bun run hooks:parity` → 17 pass, 0 fail
  - `bun run contracts:verify` → contracts: ok (pre-existing warnings unchanged)
  - `bun run hooks:selftest` → 1885 pass, 0 fail
  - checksums re-verified post-rebase: all 4 entries match
