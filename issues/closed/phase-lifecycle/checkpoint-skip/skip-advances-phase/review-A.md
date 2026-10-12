# Review A — skip-advances-phase

- Base: `9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3` (AKROGON_BASE)
- Reviewed head: `ead3c87a4`
- Verdict: **nits**

## Evidence

- Read `plan.md` (incl. implementation notes), `design.md`, `implementation/report.md`, full diff `9ac6e93c7..HEAD` (19 files, +791/-150).
- Traced `resolveGateTransition` end to end against the deleted `approveCheckpoint` body: same withProgression callback, same validation order, same advance/arm/state.md write, same step-commit tail. The outcome parameter is the only behavioral seam; approvals now also write `checkpoint_outcomes` `approved` records (design-required durability).
- Verified all `override`/`overrideAt`/`setCheckpointOverride` references are gone outside the new test's negative assertions; pretool `hasValidOverride` bypass deleted.
- Verified real blueprints use only keys in `phases.item_fields`; the new unknown-key validator does not reject live files (selftest 3730 tests, 0 fail at head).
- Done-criteria → test map: 1,2,4,7 → `checkpoint-skip.test.ts` C1/C2/C4/C7 (advance, armed next gate, durable skipped record, `from → to` reply); 3 → the three refusal tests plus the deliverable-failure refusal; 5 → `backlink-review` refuses naming approve-or-stop, approve still advances to `backlink-promote`, `approval_required` parse test; 6 → `step-commit-baseline.test.ts` C3c (frozen list, drift held, late file unstaged) and C3d (no-outputs commits nothing).
- Checks: `akrogon run-check` parity, contracts, test, test_changed, selftest, cheap all exit 0 on head (`implementation/check-*.log`).

## Findings

### Nits

- **N1: skip-on-`unavailable` refusal has no test.** `resolveGateTransition` diverges from approve here deliberately (skip refuses as `invalid-gate` where approve clears). Reachable when the blueprint file disappears mid-run or phases unparse; the divergence is exactly the kind that regresses silently since approve's legacy clear looks "correct" to a reader. Not a Fix: the enumerated done-criterion 3 refusal cases are covered, and the criterion's "no computable next phase" wording maps to advancement failure, which is covered by the stale-gate test's unchanged-state shape. Promotion evidence: a test driving `resolveCheckpointGate({action:'skip'})` with a deleted blueprint file.
- **N2: `checkpoint_outcomes` grows unbounded.** Nothing reads or prunes the map; `resetState` deletes the whole file. Each checkpoint resolution adds one small record; checkpoint frequency is low, so no consequence today. Promotion evidence: any reader or an observed state-file size concern.
- **N3: report lists `docs/reference-index.md` under changed files; it is unchanged** (index has no checkpoint lines to update). Report-accuracy nit only; no verification consequence.
- **N4: refusal wording "no live checkpoint gate" also fires for a gate in `status === 'approved'`.** Such a gate cannot persist through real flows (resolution deletes it), so the message's second meaning is dead. Wording-only.
- **N5: `clearCheckpointGate`'s comment still says "for override flows"** while the flag path is deleted; the export is test-only. Dead comment nit.

## Test-Change trailers (informational)

`62ace024d` (new C3c/C3d, new file), `ad2a50aad` (deleted 3 stale override tests + `override: null` literals, cites design removal), `4317748b3` (fixture moved to `deliverable_dir`, cites pretool auto-create), `ead3c87a4` (fixture `_schema_version` pins bumped, cites legacy-mode enforcement skip). All cite a real source consistent with the diff.
