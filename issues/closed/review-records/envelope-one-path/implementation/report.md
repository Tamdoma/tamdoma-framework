# Implementation report: envelope-one-path

Slot A, implement phase, 2026-11-12. Delegated run (`implement: subagents`); U1 and U5 implemented by A on the lane, U2/U3/U4 delegated to workers in one wave (max 3), each in a detached worktree under `/home/ivan/.akrogon/worktrees/framework/envelope-one-path-u<N>`.

Base: `bb97317f0bdf854e729791e32a1372ae38f395ed` (origin/main after refresh). Committed head: `e6c25ecebad0f15e95d42584b66682719f6ac0ea`. Refreshes: initial rebase `25b9ba5ad3→b6ba9a77b2` base (test commit rebased `5e09f2952e→1207db752a`), second refresh `b6ba9a77b2→bb97317f0b` (incoming commits trailer-only, no code drift; no rerun needed beyond final head verification).

## Commits on the leaf branch (base → head)

- `623c5f84a7` test(review-records): red-first tests (plan commit, carried from plan.synthesis; `Test-Change` trailers on all four test files)
- `9b5d67c988` feat(review-records): export `reviewEnvelopePath` from `network-paths` (U1, by A)
- `f01fb1bb0d` feat(review-records): ledger run-dir resolves canonical envelope dir (U5, by A)
- `a3dff69e71` feat(review-records): one-arg verify at the canonical repairs envelope (U2, worker, cherry-picked from `fc930f583b`)
- `b1a10d7a76` feat(review-records): canonical 08-review dir first in `gateReceiptDirs` (U3, worker, cherry-picked from `70f4ddb776`)
- `3d6ad68833` readers: `gather-network-state` + `discard-update` through `reviewEnvelopePath` (U4, worker, cherry-picked from `5e34f7db43`)
- `e6c25eceba` fix(review-records): narrow `GateHandoff` type (A repair: strict `skills:typecheck` rejected optional-typed `inputs`/`id` after the new guard; type narrowed to `id: string`, `inputs: { network_id: string } & Record<string, unknown>`)

## Changed files and reasons

- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — new export `reviewEnvelopePath(networkRoot)` (D1).
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — private copy dropped, imports the export (D1).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — one-arg signature; `inputs.network_id` refusal `INVALID_GATE_HANDOFF`; start-of-run envelope removal; canonical `writeJsonAtomic`; `gateRunDir` dropped; `review_record` via `path.relative`; stamp `envelope.repairs.length`; one-arg CLI (D2–D6).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — one-arg command, `network_id` input row removed, `report_dir` sentence removed, real `repairs_envelope` semantics (D12).
- `.claude/skills/test-audit-satellite-network/SKILL.md` — verify row drops `network_id` (D12).
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `gateReceiptDirs` prepends `dirname(reviewEnvelopePath(networkArtifactRoot(inputs.network_id)))` for `network-review-verify` with a non-empty string id; no candidate/never throws otherwise (D7).
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` — envelope read via export.
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` — envelope removal via export.
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` — `gateRunDirOf` gains the handoff record; canonical consumer-root dir for `network-review-verify` with string `network_id` (D8, local copy kept per plan).
- Callers: `test/run-fixtures.ts` (`reviewGateHandoff` blueprint-shaped, all 28 call sites one-arg), `test/verify-rendered-review.test.ts` (one-arg), `hooks/tests/satellite-review-spine.test.ts` (skill corrected to `test-audit-satellite-network`, blueprint-shaped handoff), `run-fixture-network.ts` + `rendered-pairs-test.ts` (`inputs.network_id` added, one-arg), replay/record scripts (`canonicalEnvelope` flag on `runGatePhase`: no `report_dir`, one-arg spawn; `scriptRepairsAbs` via `reviewEnvelopePath` on review legs only).

## Commands run and results

| Proof | Command | Result | Log |
|---|---|---|---|
| T1a write | `run-fixtures.ts --only 'blueprint-shaped handoff writes'` | PASS | `check-c1-blueprint-write-1794489389524-2565938.log` |
| T1b close | `--only 'advance-phase closes network-review-verify'` | PASS | `check-c1b-advance-close-1794489396118-2566602.log` |
| T2 halt-removal | `--only 'halted rerun leaves no repairs envelope'` | PASS | `check-c2-halt-no-envelope-1794489399263-2567726.log` |
| T4 stamp | `--only 'gate log stamp counts design repairs'` | PASS | `check-c4-stamp-design-1794489402298-2568356.log` |
| T5a refusal | `bun test verify-rendered-review.test.ts` | 27 pass | `check-u2-verify-unit-1794489375901-2562445.log` |
| T5b dirs | `bun test gate-repairs-adapter.test.ts` | 33 pass | `check-receipt-dirs-1794489050066-2434568.log` |
| T3 ledger | `bun test satellite-trial-ledger.test.ts` | 16 pass | `check-ledger-consumer-1794489014090-2406515.log` |
| C1 approval path | `resolve-gate.test.ts` + `manual-gate-entry.test.ts` (+ spine, phase-advance) | 204 pass across 6 files | `check-spine-tests-1794489429199-2571410.log` |
| C3 readers | `test:cast-satellite-status-report` + `test:satellite-update-discard` | PASS (50 discard tests) | `check-status-and-discard-1794489444851-2581068.log` |
| Full audit suite | `run-fixtures.ts` (all cases) | 256 cases, 0 fail | `check-audit-suite-1794489493890-2570435.log` |
| Regression | `test:satellite-network` | 201 pass / 0 fail | `check-satellite-network-tests2-1794490082763-2816849.log` |
| Regression | `test:satellite-fixture-network` | PASS | `check-fixture-network-1794490103366-2889136.log` |
| Typecheck | `bun run hooks:typecheck` | clean | `check-typecheck-final-1794490108375-2891362.log` |
| Configured checks | `akrogon verify` on `e6c25eceb` | **green** | `check-cheap-1794490158563-2895441.log` (first run red on `skills:typecheck` TS2741 — repaired by `e6c25eceba`, rerun green) |

Wall time: full audit suite ~4min; `test:satellite-network` 267s; `akrogon verify` ~4min (fresh checkout, cheap checkset). `akrogon stop-run` was not needed; one timed-out wrapper's capture pair was cleared (`cleared-ea8eaf6b-*.md`, rerun green as `satellite-network-tests2`). An earlier plan-pass pair was already cleared (`cleared-e4d0b112-*.md`).

## Done-criteria

1. Blueprint-shaped handoff writes canonical envelope; `advance-phase` closes by `gate_handoff_id`; approval accepts — T1a/T1b green; approval path green via resolve-gate + manual-gate-entry (204 tests).
2. Halted rerun leaves no envelope — T2 green.
3. STATUS/discard/acceptance `review_record` reach the envelope; trial ledger resolves `08-review` in consumer root — readers switched to the export; T3 + status/discard suites green.
4. Stamp `repairs === envelope.repairs.length` with/without design repairs — T4 green (design-blocked case: stamp 2 = envelope 2); existing two-chrome-repair stamp case still green in the full suite.
5. `INVALID_GATE_HANDOFF` refusal on missing/non-string `network_id`; `gateReceiptDirs` adds nothing and never throws unbound; other gates unchanged — T5a/T5b green.

## Worker count lines

- U2 (Gandalf): 1 worker run, no paid commands (fixture suites only).
- U3 (Merry): 1 worker run, no paid commands.
- U4 (Frodo): 1 worker run, no paid commands.

## Known limitations

- Envelopes previously written under `<deliverable_dir>/_variant-review` remain orphaned (signpost 6a, fix-forward; D15). Networks re-verify rather than migrate.
- `akrogon verify` first run failed `skills:typecheck` TS2741 (strict mode) — a worker-side type looseness on `GateHandoff`; repaired in `e6c25eceba` by narrowing the type to the guard's postconditions. All other verify output green.

Unverified criteria: none.

## check.fix round 1 (merge rejection)

Rejected run: merge attempt `0647ec61-bff1-457e-b284-9cc90e040c9f`, verify `9785eed0-21c0-4330-8af6-19f2e4ddc6ae`, `bun run framework:verify` exit 1 on rejected head `e6c25eceba` at base `bb97317f0b`. Kept log `check-verify-1794491047766-2946083.log`. Two findings:

- F1: `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads` flagged `verify-rendered-review.ts:network_id` and `gate-repairs.ts:network_id`.
- F2: the new `workspaces/seo/satellite-network/lib/network-paths` import in `gate-repairs.ts` broke the slot-render/inject-context/handoff-fit private copies (skills + hooks only, no workspaces tree): 18 fail, 1 error.

Reproduction on rejected head `e6c25eceba` (narrow commands, both red):

- `akrogon run-check --name f1-input-contract-red -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 1 fail (`check-f1-input-contract-red-*.log`)
- `akrogon run-check --name f2-copies-red -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/slot-render.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/handoff-fit.test.ts` → 18 fail, 1 error (`check-f2-copies-red-*.log`)

Repairs:

- `46b7269579` F2: `gate-repairs.ts` drops the workspace import; `gateReceiptDirs` resolves the canonical receipt dir from the same `seo/satellite-network/<id>/08-review` segments `reviewEnvelopePath` joins, documented beside the read. The network-paths module stays the named owner (D10); this file cannot load it because it sits in the inject-context graph that runs against workspace-less copies.
- `1b891e038a` F1: `test-audit-satellite-network` SKILL manifest declares `network_id` variant-required on `route: rendered-review-verify` (the handoff-carried binding the gate reads); `gate-repairs.ts:network_id` joins `KNOWN_RUNNER_KEY_DEFECTS` as a gate-handoff read no owning manifest can declare; the declaration retires the stale `audit-core.ts:network_id` KNOWN entry. `Test-Change` trailer on the test edit.

Green reruns on repaired head `1b891e038a` (base `bb97317f0b`, unchanged — main did not move):

| Check | Result | Log |
|-------|--------|-----|
| `validate-handoff-schema.test.ts` (F1 reproducer) | 292 pass / 0 fail | `check-f1-check-green2-*.log` |
| `slot-render` + `inject-context` + `handoff-fit` (F2 reproducer) | 69 pass / 0 fail | `check-f2-check-green-*.log` |
| `gate-repairs-adapter` + `satellite-trial-ledger` + `verify-rendered-review` | 76 pass / 0 fail | `check-fix-targeted1-*.log` |
| T1a canonical write | PASS | `check-fix-audit-only-*.log` |
| T1b advance-phase close | PASS | `check-fix-t1b-*.log` |
| T2 halted rerun | PASS | `check-fix-t2-*.log` |
| T4 stamp count | PASS | `check-fix-t4-*.log` |
| `akrogon verify` on `1b891e038a` | green | verify leaf receipt |

No refresh was needed: `origin/main` still at `bb97317f0b` (`git fetch` + `git rebase` = up to date). Handed-off base `bb97317f0b`, handed-off head `1b891e038a`. Prior reviewed base `bb97317f0b`, prior reviewed head `e6c25eceba`. N1 (literal path at `run-satellite-update-replay.ts:2230`) is a Nit per both reviews and receives no work.
