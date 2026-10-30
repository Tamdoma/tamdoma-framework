# Review A — gate-runs-outside-hooks

- Base: `06df22700d` (origin/main at plan time)
- Reviewed head: `2cb7e82b11`
- Verdict: **ready**

## Verification evidence

- `akrogon verify` green receipt on `2cb7e82b1` (full `checks.cheap` suite).
- Report records: criterion suite 20/20 green (twice), residue-verdicts suite green, gate-suites green, `bun run hooks:typecheck` clean, deliberate breaks B1/B2/B3 each hit their planned test and were reverted.
- One flaky `lagging fork with persisted delivery` effort-evidence-reconcile test marked `inconsistent` by the implementer; not touched by this diff (no effort-evidence test-file change; the diff there is caller-side).

## Done-criteria walk

1. **No hook executes gates** — `spawnSync`/executor imports removed from `skill-completion.ts`; `runVerificationGates` deleted; `completeDispatchResult` calls `consumeVerificationGates` (state reads only). No other hook path imports `executeVerificationGates` — only `run-verification-gates.ts`, `recheck-completion.ts`, `effort-evidence-reconcile.ts`. Criterion met.
2. **Runner resolves record, refuses missing/claimed** — `--handoff` resolves `resolveDispatchByWindowKey(normalizeRepoRelative(path))` (equivalent to `skill_dispatches[normalize]`); `claimed_at !== undefined` exits 1 naming `replayCommand`; stamps `{session_id, window_key, opened_at}`.
3. **Resume runs only missing** — executor skips gates with a `gateRunCurrent` run for the same attempt; records each gate as it finishes.
4. **Consume judges complete set; unrun names executable command** — `consumeVerificationGates` per-gate: current failed run → `failGate` (same recipe); missing/stale → unknown problem `unrun: <recovery>`; blocked result `GATE_UNRUN`. `gateRecoveryCommand` precedence: live dispatch → `replayCommand` (recheck), retained drain → `effort-evidence-reconcile`, retained selector → runner `--step/--session/--window/--opened_at`, bare recordless → `rerun skill`. Close: `uncoveredRequiredGates` now excludes `outcome.kind === 'failed'` runs (previously a failed run counted as coverage — a real improvement consistent with criterion 4's "same verdicts as today" since a failed run previously produced a blocking finding anyway).
5. **Foreign-attempt runs not consumed** — `gateRunCurrent` requires field-for-field triple match; attempt in `gateRunKey` prevents same-attempt overwrites, so at most one current run per gate per attempt exists and consume's `.find` is unambiguous.
6. **Retire/clear at consume** — `recordGateRun` is writes-only; `consumeGateRunSideEffects(attempt, produced)` clears `unknown:` problems and retires same-work findings only for `gateRunCurrent` runs of the consuming attempt, skipping keys just produced.
7. **Inline recovery** — `gate_attempt` captured at deferral (record triple or fabricated `{session, argsPath-window, Date.now()}`); `GATE_UNRUN` re-stores retained entries (`openPendingInlineCompletion`) so pretool reconcile and `effort-evidence-reconcile` (which executes under the retained attempt) can drain; identity-less legacy entries drain and name `rerun skill`.
8. **Recheck/reconcile execute outside lease lock** — `recheck-completion` resolves the attempt, executes, then re-resolves inside `withLeaseLock`; `effort-evidence-reconcile` executes in `applyDeferredProgression`/`reconcilePendingEntry`, neither under a lock (grep confirms no `withLeaseLock` in that file).
9. **Direct-mode** — recordless completions record unknowns with the fabricated retained selector; runner `--step` form accepts it; `GATE_UNRUN` does not advance phases (blocked completion, progression deferred as before).

## Doc check

- `.claude/hooks/AREA.md`: names `scripts/run-verification-gates.ts`, `gate_runs`, `GATE_UNRUN`, recheck/effort-reconcile scripts — all exist; claim matches the diff.
- 7 SKILL.md files carry the identical last-step line `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`; the script exists and accepts `--handoff`.
- `skill-completion.ts` header comment block unchanged in wording but the module no longer contains gate execution — the header describes ordering, not gate mechanics; no false claim found.

## Test-Change trailers

(Slot-B item; noted anyway.) `201d368db4` trailers used basenames; commits `c3afb61ce` and `2cb7e82b1` carry the full-path citations the guard requires.

## Nits

None held.

## Findings

None. Implementation matches plan D1–D12, all 9 done-criteria verified against code, deliberate-break discipline recorded in the report.
