# Review A: unit-outcome-transfer

Base: `7720675756` → reviewed head `a6afdb27713bdb43f375e715fb3a605dd229977f` (test commit `0065c0f7c` + product commit `a6afdb277`).

## Diff judged

`.claude/skills/_shared/scripts/unit-outcomes.ts` (+115/-24), `.claude/hooks/tests/unit-outcome-transfer.test.ts` (new, +369). Checked against plan D1–D7, brief criteria 1–3, design corrections (entry-equality minus status, rewrite set, verbatim history, `carried_from`).

## Verification evidence

- `check transfer-tests: 0` — 5/5 criterion tests green, incl. real spawned `bun batch-lane.ts sync` (`1 complete\n5 pending`).
- `check outcome-regressions: 0` — 28/28 in `unit-outcomes.test.ts` + `unit-outcome-consumers.test.ts` (MAIN_ID pin proves no-field hashing unchanged).
- `check typecheck: 0`, `check lint-file: 0`; `akrogon verify` receipt green on head.
- Red-at-planning recorded: `check plan-tests-red2: 1` (missing export + unhashed generation) — intended red for new behavior, consistent with standing-design.

## Findings

**Docs:** `.claude/skills/AREA.md` (the only page describing the changed file) reviewed — it describes consumers of the evaluator, not its export list; the additive export doesn't falsify it. All paths it names exist (listed live). No documented behavior changed.

**Test-Change trailers:** none required — the only test file is new in `<base>..HEAD`.

### Nits

- **N1 — `carried` return semantics are ambiguous.** `carried` lists units eligible for carry even when `next.units[unitId] !== undefined` skipped the copy — the comment says records are "never overwritten" but the rerun return includes them. Deliberately kept for rerun-return determinism (verified by the criterion-3 byte-identical assertion); deferred because the only caller (unit-inventory-reconcile) doesn't consume the field yet. Promote to Fix if a caller starts treating `carried` as "written" units.
- **N2 — `withOutcomeLock` is defined after `evaluateAttempt`'s use site.** Runtime-safe (called, not loaded), but the file's other internals read top-down; cosmetic.
- **N3 — `predIndex` building duplicates `readOutcomes`' index-construction shape (~10 lines, try/catch + parse + `manifestUnitIndex`).** Acceptable duplication; a shared `requestIndex(request)` helper would remove it if a third site appears.

No Fixes. Criterion-named scenarios all proven; lock discipline, liveness gating, fill-missing merge and verbatim copy match the locked corrections. Attempt-history and `log_fingerprint` are asserted verbatim in tests.

## Verdict

`nits`
