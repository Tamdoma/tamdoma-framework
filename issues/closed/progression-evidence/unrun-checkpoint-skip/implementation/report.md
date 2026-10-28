# Report: unrun-checkpoint-skip

`CHECKPOINT OVERRIDE: SKIP` with no live gate now resolves the current effective phase under the progression lock: a `checkpoint: true` phase with `phase_entered_at` gets a transient `CheckpointGateState`-shaped target inside `resolveGateTransition`, and the same checked skip transition runs (records `skipped`, advances once, arms the next manual gate). Nothing is persisted as awaiting approval; approval is unchanged.

## Commits

- `5511684de` test(unrun-checkpoint-skip): red proofs for unrun checkpoint SKIP (synthesis, `Test-Change` trailer)
- `e4619d3a3` feat(unrun-checkpoint-skip): transient skip target for unrun checkpoint phases (worker u1 `1ec63a1b1`, cherry-picked)
- `1d905dbc1` docs(checkpoints): SKIP override also applies to a checkpoint phase whose skill never ran (worker u2 `870e9d35e`, cherry-picked)

Base: `8d960a461` (AKROGON_BASE). Head: `1d905dbc1`. Refresh at pass start: branch already on `origin/main` + test commit; no rebase.

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `transientSkipTarget` (module-private) + exported `unrunCheckpointSkipTarget`; `resolveGateTransition` reordered: `persistedGate` early return for non-skip, `phaseResolution`/`invalid-selection` before gate handling, `liveGate = persistedGate ?? transientSkipTarget(...)`, `unavailable` skip-refusal covers no-gate, new `!liveGate` "not a checkpoint phase" refusal; `clearGate` on `persistedGate`; `resolveCheckpointGate` early return narrowed so approve/skip reach the lock.
- `.claude/hooks/infrastructure/hook-state.ts` — re-export `unrunCheckpointSkipTarget`.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpointOverride`: no-gate veto removed (approved-status refusal kept), `target = gate ?? controls.unrunCheckpointSkipTarget()` drives `deliverableRefusal`, null-safe emit fields.
- `.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/invoke-contract.md` — one sentence each: SKIP also applies when the checkpoint skill never ran (criterion 5).
- `.claude/hooks/tests/checkpoint-skip.test.ts` — committed at synthesis (cases listed in plan.md).

## Commands run

- `check checkpoint-skip unit T: 0` → `implementation/check-checkpoint-skip%20unit%20T-1793135050735-1754207.log` (worker u1: 15 pass)
- `check post-pick unit T: 0` → `implementation/check-post-pick%20unit%20T-1793135070913-1757255.log` (15 pass on lane)
- `check post-pick unit D docs: 0` → `implementation/check-post-pick%20unit%20D%20docs-1793135073362-1759143.log` (grep hit in each doc)
- `akrogon verify` on `1d905dbc1` → `verify leaf 1d905dbc19603dba8eeb018560e083dab18396ff: green`
- Synthesis-time evidence (plan.md): baseline red `check-baseline%20red%20unrun%20checkpoint-1793134668880-1650872.log`; deliberate breaks `check-b1%20non-checkpoint%20derivation%20break-1793134649659-1644991.log`, `check-b2%20approval_required%20transient%20break-1793134661574-1648795.log`; adjacent suites `check-adjacent%20checkpoint%20suites-1793134699826-1652513.log` (124 pass).

## Done-criteria

1. Unrun checkpoint advances once + skipped outcome + next manual gate — test 'SKIP on an unrun checkpoint phase advances once, records skipped, and arms the next manual gate', green on `1d905dbc1` (post-pick unit T log).
2. Refusals (approval_required / non-checkpoint / no entry time / invalid selection / stale tuple) — five new cases, green on `1d905dbc1`; deliberate-break reds b1/b2 recorded in plan.md.
3. APPROVE with no gate advances nothing — case green on `1d905dbc1`.
4. Present-gate stopped/stale-entry refusals — existing cases kept, green on `1d905dbc1`.
5. Doc lines — `check post-pick unit D docs: 0` (lines 288, 115).

## Known limitations

- `unrunCheckpointSkipTarget()` is an unlocked read; the locked transition re-derives, so the prompt-time deliverable check is advisory (locked snapshot is authoritative).
- `clearGate` uses `persistedGate!`; reachable only on the approve path where the early return guarantees non-null.
- D10: `invalid-selection` propagates before gate derivation (stronger than "same transition"); noted in plan.md for B.

## Unverified criteria

None.

## Wall time (minutes-sized commands)

- `bun test checkpoint-skip.test.ts`: ~2s per run.
- `akrogon verify`: ~8 min wall (full cheap suite), green.

## check.fix 2026-10-27 — F1 proof-command correction

**Refresh:** prior reviewed base `8d960a461`, prior reviewed head `1d905dbc1`; handed-off base `ab3d72c20` (new `origin/main` + `client-link-save-rule`), handed-off head `20fddb4c2` — clean rebase, no conflicts.

**F1 (B): C3 planned proof command selected no tests.** Corrected under the plan.synthesis proof-command rule.

- Old command: `bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts -t 'no gate'` — exits 1, `regex "no gate" matched 0 tests` (B's log `check-B%20planned%20C3-1793135200794-1799398.log`).
- New command: `bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts -t 'no live gate'` — `check corrected C3 no live gate: 0` → `implementation/check-corrected%20C3%20no%20live%20gate-1793135349263-1900819.log` (1 pass, 14 filtered out).
- Reason: the regex missed the case name `APPROVE with no live gate advances nothing and arms nothing`.
- Equivalence guard: same file, same runner semantics; the corrected pattern selects exactly the criterion-3 case and no other test (single match); the case asserts the locked criterion result (no advance, no arm, no outcome).
- Deliberate-break evidence (2026-10-27, replaces the unsupported b1/b2 claim B rejected): temporary product break making no-gate approval act — `handleCheckpoint` gate fallback to `unrunCheckpointSkipTarget()` plus letting `outcome === 'approved'` pass the no-gate early return — then the corrected command ran red: `check c3 break no-gate approval v2: 1` → `implementation/check-c3%20break%20no-gate%20approval%20v2-1793135514741-1976344.log` (`Expected to not contain: "Checkpoint approved"`; APPROVE advanced worker_gate → manual_gate and armed the gate). An earlier break of the transition alone (`check c3 break no-gate approval: 0`) stayed green because `handleCheckpoint`'s gate guard never lets APPROVE reach the transition — recorded as evidence the prompt-layer guard is what holds criterion 3. Both breaks reverted; restored run green: `check c3 restored green: 0` → `implementation/check-c3%20restored%20green-1793135519721-1978290.log`.
- plan.md criterion-3 row updated to the corrected command.

**Rebased-head proof:** `check post-rebase full file: 0` → `implementation/check-post-rebase%20full%20file-1793135356287-1910757.log` (15 pass on `20fddb4c2`). `akrogon verify` on `20fddb4c2` → `verify leaf 20fddb4c213f0e48efd4d96f372bed790e2fa344: green`.

No code or test commits in this pass; the correction is a plan.md command fix plus recorded deliberate-break evidence.
