# Implementation report — gate-approval-one-rule

Base: `889c3e2cb7fae6e482f129572d34971189d2a90b` (origin/main at refresh). Head: `102a46781e8c12c6e081c35ec95895cf7f47a5dd`. Refresh 2026-11-23: pre-refresh head `afc799b9b1`, post-refresh `8ede333a3e`; one test-batch commit rebased, no conflicts.

## Commits

| Commit | Content |
|---|---|
| `8ede333a3e` (rebased `afc799b9b1`) | Test batch: 5 criterion proofs, committed red at plan.synthesis |
| `2d5247045b` (picked `e673a85d68`) | U1 product: `GateApprovalProof` union, proof guard on `awaiting_user` approves, `clearGate`+unavailable-clear deleted, `recorded_intent` outcome field, `formatCheckpointApprovalCommand` at all three refused messages, `SATELLITE_APPROVAL_UNSTAMPED` in approve/reject CLIs, `resolveCheckpointGate` proof-required signature |
| `590bb87a16` (picked `48cd1bcf0c`) | U2: `.claude/hooks/tests/` approve call sites carry proofs; real-hook stamping; `hook-state.test.ts` checkpoint-gate describe reseeds bound `wireframing` (index 7) state.md + `website` workspace sentinel |
| `4c6582b6f4` (picked `856d3a5736`) | U3: satellite tests/fixtures + docs; `resolve-gate.test.ts` temp root now symlinks the whole `.claude` (mirrors an installed project); post-subprocess reads bypass the 1s state cache; `manual-gate-entry`, discard fixtures, replay/blueprint drivers, `dev-cf-domain-purchase` test proofed; 5 docs updated |
| `102a46781e` | Lane fix: stamp arm skips `stopped` persisted gates so they fall to the RESUME refusal instead of the stale-stamp refusal (see Implementation notes in plan.md) |

Worker reports: `implementation/report-u2.md`, `implementation/report-u3.md` (u1's report was read before worktree removal; its findings are folded below and in plan.md Implementation notes).

## Deviations recorded by workers (verified by A)

- `approveSatelliteGate(networkId, nowIso: string, caps: SpendCaps | undefined, proof: GateApprovalProof)` — the brief's optional `nowIso?`/`caps?` before required `proof` is TS1016; signature keeps argument order, `nowIso` became required (all call sites updated). Design doc signature updated by U3.
- `hook-state.test.ts` checkpoint-gate describe reseeds `wireframing` at its real `local-business-website` index 7, not `wireframes` (not a real tuple); hook state is `website`-scoped because the resolvable context needs that workspace's sentinel. No expectation changed.
- U3 widened to real call sites its AC covers that the brief under-listed: `run-satellite-update-replay.ts`, `test-satellite-network-blueprint.ts`, `run-fixture-network.ts`, `dev-cf-domain-purchase/test/purchase-approval.test.ts`. All are approve call sites needing proofs — in scope.

## Commands run (proofs on head `102a46781e`)

- `check c1-unstamped-approve: 0` (2 unstamped legs) and `check c1-resolve-gate-full: 0` — 27 pass. Unstamped approve + unstamped partial-reject refuse; stamped legs resolve; the refusal prints the runnable command and it resolves when run from the owner cwd.
- `check c2-intent-outcome: 0` — 12 pass; outcome carries `recorded_intent.recorded_at`, no `prompt_stamp`.
- `check c3c5-hook-state: 0` — 34 pass; unavailable phase context refuses instead of clearing; proofless approve refuses at run time and `@ts-expect-error` is a used suppression.
- `check typecheck: 0` — `tsc --noEmit` clean (62 → 0 after wave 2).
- `check hooks-tests-changed: 0` — 244 pass across 9 changed hooks test files.
- `check satellite-tests: 0` — 22 pass (approve-suite + discard body-binding).
- `check RESUME` run in u3 worktree: `legacy partial reject preserves a stopped checkpoint until RESUME` — pass after lane fix `102a46781e`.
- `akrogon verify` — `verify leaf 102a46781e: green` (full `framework:verify:cheap` on a fresh checkout, ~wall-time suite).

## Criterion → evidence

1. Unstamped approve / partial approve → hard refusal: c1 checks above; also `SATELLITE_APPROVAL_UNSTAMPED` thrown by approve CLI when `prompt_stamp` absent.
2. `--from-recorded-intent` approve resolves, outcome carries `recorded_intent`: c2 check.
3. Approve during unavailable phase context refuses, state.md/gate/ledger unchanged: c3 test in `hook-state.test.ts`.
4. Refused approve prints the runnable command: c4 test asserts bare `bun .claude/skills/admin-satellite-approve/scripts/resolve-gate.ts <network_id>` line, no placeholders, caps in prose, and the extracted command resolves when spawned.
5. `resolveCheckpointGate` approve requires proof: C5's `@ts-expect-error` is a used suppression under `hooks:typecheck` (tsc would error if the param became optional); runtime refusal verified.

## Known limitations

- `formatCheckpointApprovalCommand` prints declared binding values only; a gate whose blueprint declares keys the snapshot never binds prints a shorter command (skipped keys), which the c4 test's no-placeholder assertion covers.
- The replay script's approve calls are diff-evidenced by its own run inside `verify` (`test-satellite-network-blueprint`/`run-fixture-network` ran green in the suite).

## Unverified criteria

None.
