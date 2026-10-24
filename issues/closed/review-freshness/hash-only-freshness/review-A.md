# Review A: hash-only-freshness

Base `fe67110ec`, reviewed head `0e22cf1bf`. Diff `main...HEAD`, 11 files. Debate `no`; no peer artifacts. Plan, design, brief, report and ponytail read; live surfaces traced in the worktree.

## Verification evidence

- `check records-final: 0` — 32 pass on head.
- `check replay-final: 0` — 25 pass; `review-failed.json` → `review-failed`.
- `check audit-final: 0` — 166 fixture cases + 32 bun:test pass, incl. all three new gate cases.
- `check status-final: 0` — `REVIEW_STALE_MARKING` pass; `validateState` ran inside `gatherNetworkState`.
- `verify cheap: 0` — `akrogon verify` receipt green on `0e22cf1bf`.
- `check peer-drift-scenario: 0` — targeted rerun of the stale-failed-peer case to confirm the fixture's claimed mechanism (capture-manifest drift keeps site-1 fresh).
- Trailer check: four changed old test files each carry `Test-Change:` in `817bdf5ef`'s final trailer block; added fixture `review-failed.json` was recorded at the plan.synthesis→implement move.
- `failed`-freshness sweep: literal remains only in test fixture names and unrelated status vocabularies (unit-outcomes, phase_log, purchase/deploy verdicts).

## Judgment vs plan and criteria

- D1/D4: union and both early returns removed correctly; `missing` ordering preserved before the hash path; async/sync twins consistent.
- D2: peer branch runs freshness first, then the verdict check with detail `peer review failed`, before `reviews.set` — unreachable for menu-open evidence, coverage and merge. Affected branch behaviorally unchanged.
- D3: `review-failed` sits after all hash checks; a drifted `fail` entry still yields `review-hash-mismatch`, a matching one `review-failed`. The reorder commit `a1f48592c` restores locked Q3a over the worker's inverted placement.
- D5/D6: `resolve-gate.ts` correctly untouched; phase doc step 3 accurate.
- Each done-criterion has a test that would catch its failure; reds were recorded at plan time for the drift cases.
- No `AREA.md` in the diff; docs checked: `rendered-review-verify.md` updated; no other doc names `failed` freshness.

## Findings

### Fixes

- F1 — `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (~line 4124), new `cycle-peer-stale-fail` case: the comment states "site-2's build-record edit leaves site-1 fresh", but the mutation appended two lines later edits `08-review/capture/manifest.json`, not the build record. Realistic source: the test-authoring flow — the mutation was switched to the capture manifest (the only artifact outside `source_artifact_hashes`, so the only mutation that reaches review freshness instead of halting `STALE_PAYLOAD_DETECTED` at line 1828 of `audit-core.ts`) and the prose was left behind. Consequence today: the file asserts a false mechanism at the boundary this leaf exists to exercise; a maintainer trusting it would mutate `build-record.json`, get `STALE_PAYLOAD_DETECTED` before any review check, and misjudge the case. Repair: correct the comment to name the capture-manifest mutation (comment-only; a `Test-Change:` trailer on the repair commit since it touches a test-path file).

### Nits

- N1 — `.claude/workflow/scripts/check-satellite-live-replay.ts` header docstring enumerates the C1 invariant set ("each site has exactly one fresh review_results entry") but omits the new `review-failed` verdict check. Every listed claim is still true; the list is incomplete about what `checkReview` enforces. Deferred: no failing consequence today; promotion evidence would be an operator or consumer misreading the invariant set as complete.

## Verdict

`fix` — one concrete Fix; the product diff itself is correct and every criterion is green on the reviewed head.
