# Review A: unrun-checkpoint-skip

Base: `8d960a4616dfd261e9e10b00b35160f2b9133134`. Reviewed head: `1d905dbc1` (3 commits).

## Evidence

- `git diff $AKROGON_BASE...HEAD` — 6 files: `hook-state-checkpoint.ts`, `hook-state.ts`, `userprompt-controls.ts`, `checkpoint-skip.test.ts`, two orchestrator docs.
- `akrogon verify` on head (report): `verify leaf 1d905dbc19603dba8eeb018560e083dab18396ff: green`.
- `check post-pick unit T: 0` → `implementation/check-post-pick%20unit%20T-1793135070913-1757255.log` (15 pass).
- `check post-pick unit D docs: 0` → `implementation/check-post-pick%20unit%20D%20docs-1793135073362-1759143.log`.
- Deliberate-break logs b1/b2 and baseline red cited in plan.md.
- `Test-Change:` trailer on `5511684de` — single-line value parsed by `%(trailers)`, covers the only test-file change; accepted by the phase move.

## Judgment

- D1–D6 landed as planned: `persistedGate` early return narrowed to non-skip outcomes; `invalid-selection` propagates before gate derivation; `liveGate = persistedGate ?? transientSkipTarget(...)`; `unavailable` refusal covers no-gate; `!liveGate` → "not a checkpoint phase" refusal; `resolveCheckpointGate` early return narrowed; prompt handler keeps stopped/approved refusals and runs `deliverableRefusal` on `gate ?? unrunCheckpointSkipTarget()`.
- Refusal invariants verified by test: non-checkpoint, `approval_required`, missing `phase_entered_at` (via `missingEntryTimeStop`), stale tuple, invalid selection — all byte-identical state.md, no outcome, no persisted gate.
- C1 verified: transient gate binds `phase_entered_at`, `advanceFromChecked` advances once, `armManualCheckpointGate` arms the next manual gate, outcome recorded `skipped`/`user-command`; second SKIP resolves the armed live gate; the free phase dispatch is credited to blueprint completion.
- C3 verified: APPROVE with no gate is a no-op (no reply text, no state change, no outcome).
- Docs: both amendments accurate; the `interaction-checkpoints.md` line keeps every documented refusal.

## Fix

None.

## Nit

- **N1 — refusal-reason ordering for `approval_required` unrun phases.** `unrunCheckpointSkipTarget()` returns a target for `approval_required` phases, so `deliverableRefusal` can emit a deliverable-shaped refusal before the transition's more accurate "approve or stop" refusal — only when recorded deliverable problems exist for that phase+skill, which requires a prior entry that left open problems. Deferred: the refusal still happens and blocks correctly; the wording concern needs recorded open problems on an `approval_required` phase to matter. Would promote to Fix if a real blueprint shows open deliverable problems surviving into an `approval_required` checkpoint entry.

## Verdict

nits
