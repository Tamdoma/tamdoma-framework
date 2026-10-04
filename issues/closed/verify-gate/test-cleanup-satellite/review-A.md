# Review A — test-cleanup-satellite

Base `23fe38631`; reviewed head `cb5259b7f` (8 commits). Diff: 56 files, +1077/−1712. Judged against plan.md (D1–D9, waves), brief done-criteria 1–4, design verdict rules, and the live surface.

## Verified evidence (this pass, on the reviewed head)

- Diff inspected commit by commit: runner aggregation diffs (`run-fixture-network`, `shutdown-proof`, `record-expectations`), the nine red-at-base repairs, deletions, `package.json` wiring, `Test-Change` citation commit.
- Deletion claims re-verified on base: `asserters/byte-identical.ts` and `no-external-resources.ts` have zero importers at `23fe38631`; each deleted `setup.ts` is an identical 2-line stub exporting only its own name.
- Aggregation seams re-verified: all three runners export an injectable `runSteps`/`runAllChecks`/`executeSteps` collector; the three criterion-3 tests each inject two failures around a pass and assert both names + non-zero (4 pass run during implement, files reviewed here).
- `executeSteps` preserves first-error `code`/`details` on the aggregate, and `negative-suite` reads the first fail row — the negative-lane contract survives run-on semantics.
- All 22 owned scripts ran solo during implement, exit 0; `hooks:parity` 17/0, `contracts:verify` ok (pre-existing warnings only) — consistent with criterion 1 and 4, spot-checked against report.md.
- Criterion 2: every removed/replaced check maps to a named survivor in the report's old→new table; deletions' survivors (`CONTENT_HASH_NO_OP`, `NO_EXTERNAL_RESOURCES`/`FORBIDDEN_*`) were green after deletion; U5 executed a real seeded break (zeroed `tokens_sha256` → named fail, exit 1, restored).
- Docs: `write-network-link-plan/test/README.md` records the wiring; no AREA.md in the diff (one line: no documented behavior changed beyond that README).

## Findings

No Fixes.

### Nits

- **N1.** `run-fixture-network.ts:928` uses `if (!import.meta.main) { /* empty */ } else if (...)` — a dead empty branch reads awkwardly vs `if (import.meta.main && argv.includes('--child'))`. No failure today.
- **N2.** `report.md` and verdict rows still mention a `test:satellite-decommission-tests` alternative name that U7 did not use. Cosmetic staleness in an artifact, not live docs.
- **N3.** `test:satellite-network` dir sweep re-runs the three ledger files that `test:satellite-ledger-*` also run in `verify:core` (~25 s redundant coverage per full run). U1 flagged the alternative; U7 chose the sweep.
- **N4.** `run-fixture-network.ts --to-gate` remains red at base (`GATE_ADVANCE_REFUSED`, reproduced on base by U1); sibling/operator concern, recorded as a limitation.
- **N5.** `question-records.test.ts` uses `slice(36)` mirroring the shifted draw; a future shift silently re-drifts (same class as the 22→36 break it repaired). A drawn-count-derived slice would self-heal but adds indirection; deferred.

## Verdict: nits

All four done-criteria carry evidence on the reviewed head; findings are cosmetic or deferred-scope items.
