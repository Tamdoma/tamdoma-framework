# Review A: satellite-chain-test-audit

Base: e6e6ec18ec (merge-base with origin/main). Reviewed head: 0bf9811c22. Reviewed blind 2026-12-05, lifecycle initial round, before reading review-B.md.

## Verification evidence

- Diff read in full: 19 files, +62/-205. Scope check against design ownership (line 143): all edits are leaf-owned test files, test helpers under `test/`, the product-line cause fix (`capture-chain-evidence.ts` font-gate launch deadlines — an owned consumer of the private-browser tests), the `package.json` script lines the leaf verdicted, one orphaned fixture and its inventory README row. No out-of-scope surface.
- Verdict tables sampled against live code: u1.md (41 rows, all KEEP), u2.md, u3.md. One plant chain verified in substance: `check-u3-plant-negleg-catch` shows the protected replay failing `CHAIN_TEST_FAILED ... exit 1` under the negative-leg deletion and `check-u3-plant-negleg-control` shows 15 pass / 0 fail; the u2 entry-phases triad logs exist (candidate/catcher/control). Objection pass substantive: O3 reversed the phases-run-fixture-network DUP to KEEP with executor-code citations; net deletion set consistent with the diff (13 rows across 7 files, zero whole files, protected files byte-unchanged where unrecorded).
- Trailer audit: 17 test-classified touched paths = 17 `Test-Change:` trailer paths, reasons accurate to the diff; `capture-chain-evidence.ts` correctly carries no trailer (not test-classified under akrogon test-files.ts semantics). Cause-fix trailers state constants matching the shipped code.
- `bun-types` confirms the `{ timeout: ms }` object form is supported API (the U2 edits use it correctly, and satellite-ledger-cli precedent exists pre-leaf).
- Zero-reader grep for the three cut ledger script lines verified green (`check f1-grep-script-lines`); the files still execute inside `test:satellite-network`, so no coverage loss. `akrogon flaky` rows for chain cases (private browser latest 2026-12-03/12-04T02:49) predate the spine-trim merge, consistent with the workers' recorded reading.
- AREA.md: none in the diff, nothing to list. Docs: test infrastructure and package.json script wiring only — no documented user-facing behavior changed; the one fixture-inventory README row was corrected in the deletion commit per D18's inventory-correctness intent.
- Leaf verify green on the reviewed head (`verify leaf 0bf9811c22: green`, setup 0, cheap 0).

## Findings

No Fixes. The deletions are each carried by the required evidence shape: TEXT rows are pure source/prose scans or a shape-pin over a dead fixture (zero-reader proven before deletion); the three DUP rows and five CAUGHT rows carry plant triads and survived substantive objection; the one objection reversal moved a case back to KEEP rather than deleting it. Cause fixes are deadline-class with measured forced-cause pairs, and the shipped constants are consistent with those measurements (chainTest limits raised against measured pass times exceeding the old kills; watchdog 75→150 covers the measured 184s throttled pass because the limit binds per child run).

### Nits

1. **Verdict-table `| fix:` annotations misstate shipped constants.** u1.md says `CHAIN_RUN_LIMIT_S raised 75s to 300s` and chain-evidence timeouts `raised to 90s`; the shipped code and the correct Test-Change trailers are 150s and 120s. No correctness consequence: the proofs read from the cited logs, which match the shipped constants. Deferred as record staleness in a frozen artifact; promotion evidence would be a downstream audit or repair reading the table constants rather than the diff. Reproduction: compare u1.md chain-recorded-audit/chain-evidence rows against run-fixture-network.ts:1089 and chain-evidence.test.ts:241/268.
2. **Stale measurement comments left behind by the timeout raises.** site-design-chain.test.ts:52/76/96/139 still say "Measured 17.0 s under a 15% CPUQuota throttle; limit 2x, rounded up to 5 s" beside `240_000`, and run-fixture-network.ts:1086-1088 still cites "~24.7 s per script run ... 75 s" beside `CHAIN_RUN_LIMIT_S = 150`. The constants are right; the arithmetic narrative is not. Deferred as documentation-in-code drift; promotion evidence is a maintainer mis-tuning a future deadline from the stated derivation.
3. **Inner/outer watchdog ordering inverted in the script lane.** `test:satellite-fixture-network` keeps its outer `timeout --signal=KILL 75s` while the inner child watchdog is now 150s; in the package lane a slow or hung child now dies at the outer 75s before the inner watchdog can print its `RUN n TIMED OUT` diagnostic. The failure rate is unchanged (inner and outer were equal pre-leaf and the script lane never flaked), so the consequence today is lost diagnostics in a scenario that does not currently occur; promotion evidence is a script-lane rescue row post-fix where the inner diagnostic never printed. Noting: the inner raise still does its real work inside chainTest case 8 (`the fixture-network script replays...`), which has no outer 75s and was the actual flaky unit.
4. **Report hygiene**: report.md carries duplicated Wave-3/Wave-4 sections (executor-folded text beside A's own section) and one dead SHA reference (`ed5b969` — never an object in the repo; the correct amended pick `a780a140de` is named in the final-yield section). Materially harmless record noise.

## Verdict

nits — no blocking findings; the four nits above.

## Operator actions

None. No paid sessions: `grants: []` empty, no paid launches in the evidence, nothing unexplained.
