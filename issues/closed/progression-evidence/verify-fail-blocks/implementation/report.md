# Implementation report: verify-fail-blocks

## What landed

Mode: serial-solo (plan's single wave holds one unit). Tests were written and committed during plan.synthesis per the plan-issue rule (tests before product code); this pass carried the implementation.

- `a80dff0` `test(verify-fail-blocks): ...` — new `verify-fail-blocks.test.ts` (criterion-4 instruction pins), criterion-1 `run-dir` tests + widened fixtures in `gate-repairs-adapter.test.ts` (incl. `test-vfb-gate` blueprint fixture), `vfb c2`/`vfb c3` in `phase-advance-replays.test.ts`, comp-lane refit in `foundation-split-acceptance.test.ts`. Committed with `Test-Change:` trailers.
- `a11dd69` `fix(verify-fail-blocks): ...` — `gate-repairs.ts` `run-dir` resolves the handoff's effective phase via `resolveHandoffPhaseDetailed`; prints the run dir only when the phase declares `repairs_with`, `NOT_REPAIRS_GATE` (exit 0) otherwise, `gate-repairs:` exit 1 on unresolvable. `GateHandoffLike` widened (mode/blueprint/skill/scope). `test-verify/SKILL.md`: FAIL on a non-repairs phase writes `result: FAILED` + `coverage: complete`; the epilogue runs `run-dir` first on every route; "whatever the verdict" and the `ROUTE_KINDS` applicability rule deleted. `receipt.json` `epilogue_sha256` re-pinned.
- `f15307e` `chore(verify-fail-blocks): Test-Change citations` — trailer-only commit satisfying the move guard (git ignores trailers not separated from the subject by a blank line; the first attempts failed, so branch messages were rewritten via a tmp branch — trees identical).

## Base and head

- Branch refreshed onto `origin/main` = `ab3d72c20` at check.fix (rebase, no conflicts); implement base was `8d960a461`, prior base `4d6c1ff7f`.
- Head: `513fb7862`. Prior reviewed head: `f15307e29`. check.fix handed-off head: `513fb7862` on base `ab3d72c20`.

## check.fix repair (2026-10-28): review B-F2 (merge return)

- Recorded merge run: `akrogon verify --attempt 761c0435-fbce-4e8e-bd5c-ade6e3d5aa39` failed on `bun run framework:verify` (exit 1) via `hooks:selftest` → `scratch-root-inventory` naming three checkout writes in `gate-repairs-adapter.test.ts` (lines 47, 48, 758). Rejected run base `3dacef9c6`, rejected head `cd80bd27e`; run evidence in review-B.md (`check verify: 1`).
- Reproducing command (B-named, narrow): `check merge-F2-repro: 1` — `bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts` red on `cd80bd27e` before repair.
- Fix commit `845c0eec8`: the `test-vfb-gate` blueprint no longer writes into `.claude/workspaces/global/blueprints/` through the scratch symlink; it lives in an isolated mkdtemp git root (`vfbRoot`) carrying only `.claude/workspaces/global/manifest.yaml` + the blueprint file, and the `NOT_REPAIRS_GATE` case spawns `run-dir` with `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` bound to it. Assertions unchanged.
- Rerun green on `845c0eec8`: `check merge-F2-green: 0` (scratch-root-inventory clean), `check gate-repairs-adapter: 0` (28 pass — the criterion-1 proof rerun, its inputs changed), all other proofs re-green (logs below); `check cheap: 0`; `akrogon verify` on `845c0eec8` → green.
- B-N1 (provenance test needs the historical Git object) stays deferred per review-B.md; unchanged.

## check.fix repair (2026-10-27): review B-F1

- Finding: `receipt.json` `epilogue_sha256` was hand-pinned to the live epilogue hash while every other capture field names the old recording — falsified provenance that made the `epilogue-changed` stale-instruction refusal vacuous.
- Plan correction: D5 rewritten in plan.md — the receipt keeps the recorded hash; the edit is declared in the new sidecar `receipt.epilogue-drift.json`, and the checker accepts declared drift by sidecar while still refusing undeclared `epilogue-changed`.
- Reproduction (red before fix): `check fix-B-F1-repro: 1` — new case in `gate-receipts-live-replay.test.ts` asserting the receipt hash equals the epilogue sha at `source_revision` (expected d1c34cc…, got 958d5c5…). Committed `a361b60d9`.
- Fix commit `513fb7862`: `receipt.json` restored to `d1c34cc…`; new `receipt.epilogue-drift.json` declares `declared_sha256` = live `epilogueSectionSha()` with reason; `check-gate-run-receipts.ts` validates the sidecar (undeclared edits still `epilogue-changed`).
- After (green): `check fix-B-F1-green: 0` — all 3 tests pass on `513fb7862`, including the declared-drift replay and the drift-rejection case.

## Proofs (all green on committed head `f15307e`)

- `check gate-repairs-adapter: 0` — `.claude/hooks/tests/gate-repairs-adapter.test.ts` (28 tests; criterion 1: `NOT_REPAIRS_GATE` for `test-vfb-gate`/`development-render-verify` (a `ROUTE_KINDS` key, no `repairs_with`) and `mockups-content-verify`; dirs for `content-writing-verify`/`development-render-verify` `repairs_with` gates; loud exit-1 on unresolvable phases).
- `check verify-fail-blocks: 0` — `verify-fail-blocks.test.ts` (3 pins; criterion 4).
- `check foundation-split-acceptance: 0` — `foundation-split-acceptance.test.ts` (4 tests; refit callers still pass).
- `check phase-advance-replays: 0` — `phase-advance-replays.test.ts` (41 tests; criterion 2: FAILED+complete blocks, DONE rerun advances; criterion 3: non-empty repairs refuses with the unit count, PASS rerun closes).
- `check cheap: 0` — configured cheap check.
- `check gate-receipts: 0` — `check-gate-run-receipts.ts` (epilogue pin validates).
- `akrogon verify` on `f15307e29`: **green** (superseded: latest green verify on `845c0eec8`, head after B-F1+B-F2 repairs).

## Red evidence (recorded during plan.synthesis)

- `check-plan-red-c4-*` — all 3 criterion-4 pins fail at base.
- `check-plan-red-adapter-*` — 26 refitted pass; the 2 criterion-1 tests fail at base (unconditional dir print).
- `check-plan-red-replays-vfb-*` — c2/c3 pass at base (pre-existing LOG_RESULT_FAILED / checkGateRule consumers; they pin the contract the writer must satisfy).
- `check-plan-red-foundation-split-*` — refit fixtures pass.
- Deliberate break (plan-time): `run-dir` keyed on `ROUTE_KINDS` turns both criterion-1 tests red; reverted.

## Docs

- `test-verify/SKILL.md` — the instruction surface being fixed.
- `check-gate-run-receipts.ts` header comment unchanged (usage text already describes the pin mechanism generically); the sidecar contract is documented in the checker's `declaredEpilogueDrift` comment and the sidecar's own `reason` field.
- No other doc names the `run-dir` contract or the verdict rule; `docs/reference-index.md` unchanged; no stale doc found in the diff.

## Limitations / notes

- `run-dir` still errors loudly on a non-blueprint walk or stale handoff (intended per design: `NOT_REPAIRS_GATE` covers only a resolvable phase).
- `state.yaml` `phase` transitioned `plan.synthesis` → `implement` via `akrogon phase verify-fail-blocks implement --slot A` → `moved implement` after the citation commit.
