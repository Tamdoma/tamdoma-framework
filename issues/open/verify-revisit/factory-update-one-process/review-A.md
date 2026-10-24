# Review A: factory-update-one-process

Base `448d255fe1a0069d19fccc562582b290376f595e`, reviewed head `18851dace479ad5593374f8c88bd412ec0975ae8`. Verdict: `nits`.

## Evidence checked

- Diff (3 files, +128/-20): runner loop is sequential `await import()` in sorted glob order; `process.exit` stub during evaluation reports `exit(n)` as that file's failure; whole-run stdout/stderr wrap preserves the timestamped log. `release-strip.fixtures.ts`: `process.exit(1)` → `throw`, assertions untouched. Proof test exercises throw, `exit(7)`, glob-join, one-pid sentinel, log write.
- Proof chain: red pre-change (`check-criterion-2-3-proof-1792865330963-550111.log`, pids 4), green post-change (`check-criterion-2-3-proof-1792865404161-820892.log`, exit 0). Full real suite `all 51 fixture files passed` (`check-criterion-1-full-run-1792865463276-874481.log`). `skills:typecheck` green after one self-caught signature fix (`check-typecheck-1792865421675-842037.log`). `akrogon verify` cheap green on head (`check-cheap-1792865637574-1289200.log`).
- Test-Change trailers on both `test/`-segment commits, sources cited correctly.
- Criterion-1 walls recorded: 74.59s clean before (`check-verify-1792859803083-2861540.log`), 1m8.158s at load ~38 after (`check-criterion-1-wall-1792865551993-1057101.log`), merge verify is the full-run after for the door.
- Design exclusions held: no assertion edits, no lane changes, no machinery added. No AREA.md or doc page in the diff; grep finds no page describing the old per-file spawn — no documented behavior changed.

## Findings

### Nits

- N1: a fixture that defers a rejection past module evaluation (unawaited promise, detached callback throwing) now dies via `unhandledRejection` after its import resolved — the run exits non-zero mid-loop with no `FAIL <file>` line and remaining files skipped, while the old per-child runner named the file and continued. Deferred because every current fixture surfaces async work through top-level `await` or awaited registry calls (all 51 pass); promotion evidence: a real fixture run where a post-import rejection kills the run unlabeled, or a fixture that fires one on a planted defect.

## Judgments

- D2's `insideFixture` never resets between files but only gates `realExit` passthrough outside the loop — cosmetic, not a defect.
- L1 (no per-file timeout) is a declared plan limitation, accepted under the cut-license frame; not re-flagged as a finding.
