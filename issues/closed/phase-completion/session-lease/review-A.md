# Review A: session-lease

Base: `5202335b888f64b2f481ba7cead9dfc56327d0aa`
Reviewed head: `500ee4e321a14dae906f1ed933fdf76a10693bb2`
Slot: A, phase: check.review. `debate: no`, so no positions/rebuttal artifacts existed to re-read.

## Verification evidence

- `bun run hooks:typecheck` — exit 0, clean.
- `bun run hooks:verify` — exit 0 (typecheck, state-fixtures typecheck, selftest `1862 pass / 0 fail / 121 files`, parity 17/17, libraries, mojibake, image-prop-wiring all pass).
- `bun run hooks:selftest` — 1862 pass, 0 fail.
- `bun run contracts:verify` (AKROGON_BASE set) — `contracts: ok`; warnings are pre-existing `test-audit-backlink-portfolio` outputs_written formatting, unrelated to this diff.
- `checksums.json` diff inspected: only this leaf's touched hook entries changed (16 implementation `.ts`, `session-lease.ts`, 2 new tests, `run-hook.ts`, 5 repaired tests); no reorder noise. Fixture `.json` and `workflow/scripts/` files are not checksum entries — consistent.
- `git status` clean at reviewed head.

## Plan/criteria walk

- D1 module: lease file at `rootSpecPath('orchestrator','session-lease.json')`, `.lock` with the `acquireLock` O_EXCL params (5s/50ms/10s/PID-check), `LEASE_IDLE_MS` 31m, throttle 60s, lock-order header comment, no cache, unparsable→absent with one WARN. Matches.
- D2 `isLeaseScoped` is pure and matches the spec (slot skills, handoff-kind+hasHandoff, admin-activate-workspace).
- D3 `withLeaseAdmission` wraps reconcile→guard→enforcement→declared-output; body returns `AdmissionOutcome`; exits only after the wrapper returns and the lock releases. Refusal returns before any write; verified refusal mutates nothing (R5 c1 asserts byte-identical hook state).
- D4 `HeldLease` threads admission→`reconcilePendingInline`→`completeDispatch`→`processProgression`/`withLeaseOwner`; nested validates `active`+path and never releases; outermost-only create/deactivate in `finally`. Matches.
- D5 `withLeaseOwner`/`withLeaseLock` semantics correct: unowned/expired returns `unowned` with zero callbacks, no take/renew; takeover INFO names previous owner; `leaseNow()` honors `TAMDOMA_TEST_NOW_MS` only when finite.
- D6 refresh fan-out present at all 12 listed entries plus `index.ts` Write/Edit; `posttool-git-executor.ts` correctly untouched; refresh guarded by `sessionId !== null`, never throws, unlocked skip under 60s with locked re-read and owner-only write.
- D7 forked-receipt binding gated by `withLeaseOwner` when lease-scoped (refusal rebinds nothing and never drains the held stop); progression gated only in `processBlueprintProgression`; direct-mode git signals ungated; effort evidence recorded before the gate.
- D8 `advance-phase.ts`, `enter-blueprint.ts`, `approveCheckpoint` wrap `withProgression` in `withLeaseLock(null, ...)`, no owner check. Satellite `resolve-gate.ts` scripts share `resolveCheckpointGate`→`approveCheckpoint`, so no edits needed there — confirmed the gate funnels through the wrapped function.
- D9 release script: no args (stray arg → usage + exit 2), lease-lock delete, prints owner+ISO or `no lease held`, exit 0.
- D10/D11 tests: R5 replay drives the real pretool/posttool/subagentstop entry points plus `advance-phase` and the APPROVE prompt path via `spawnSync`/`Bun.spawn` on temp roots with `TAMDOMA_TEST_NOW_MS` and per-checkout spec roots; session B reuses recorded fixtures with `session_id` rewritten; release contender is async; barrier tests use a controlled Promise gate. No mocks of the unit under test.
- Criterion 12 clause-by-clause coverage confirmed in `session-lease-replay.test.ts` c1–c7, including the idle boundary at exactly 31m, the 59s-throttle case, per-worktree leases, workspace-switch ownership, all five race contenders, the in-admission reconcile-to-progression deadlock probe, unowned late events, and the expired-file zero-callback case.
- `activate-pretool.json` is a real captured payload (10 top-level keys matching `run-a-pretool.json`; report records Claude Code 2.1.280).
- AREA.md files: none in the diff (plan authored none). `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `orchestrator.md`, `.claude/docs/*` checked for claims the lease contradicts: no documented behavior changed; no page claims multi-session dispatch semantics. One line suffices: no documented behavior changed.

## Lock-order audit

No path takes the hook-state lock while holding the lease lock in reverse order. `completeDispatch`'s `claimDispatch` acquires and releases the hook-state lock before `withLeaseOwner` acquires the lease lock; `withProgression` internals do not import session-lease; refresh and release take the lease lock alone.

## Findings

### Fix

None.

### Nits

- N1: `posttool-skill.ts` — a lease-scoped forked receipt arriving with a null `session_id` silently skips `bindDispatchAgent` (no INFO emitted), unlike the refused branch which logs `session-lease-refused`. Correct behavior (nothing bound, no held stop completed), but a dropped bind with no trace hurts diagnosability. One `emit` line would close it. Real payloads always carry `session_id`, so this is a cold path.
- N2: `leaseAdmission` in `pretool-skill.ts` returns a `No session owns the orchestration lease` block for the `unowned` result, which `withLeaseAdmission` can never produce (it takes free leases). Required for exhaustiveness; harmless dead branch.

## Verdict

`nits`

## Merge pass (slot A)

- Rebase target: `origin/main` `86e5fcff0`; prior reviewed head `500ee4e32`; resolved head `0723ac0a5`; old base `5202335b8`.
- Conflict: `.claude/hooks/checksums.json` only (upstream leaves added `check-batch-lane-trace` entries and touched shared posttool files). Resolved by taking the upstream file and recomputing this leaf's 24 entries via exported `generateChecksum`, `_generated` bumped.
- `git range-diff 5202335b8..500ee4e32 86e5fcff0..0723ac0a5`: checksums hunks only; no semantic change to this leaf's code. Upstream also modified `posttool-skill.ts`/`posttool-taskstop-skill.ts`/`subagentstop-skill.ts` (their checksums differ) — applied cleanly, checks below cover integration.
- AKROGON_BASE refreshed to `86e5fcff0` for checks.
- Post-rebase checks (AKROGON_BASE=86e5fcff0): `hooks:parity` 17/17, `contracts:verify` ok (pre-existing warnings only), `test`/`test_changed` ok, `hooks:selftest` 1876/1876, `hooks:verify` exit 0.
