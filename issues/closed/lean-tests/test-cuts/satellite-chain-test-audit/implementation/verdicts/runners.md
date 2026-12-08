# Runner verdicts — satellite-chain-test-audit finalization F1

F1, 2026-12-05. Verdicts for the five `package.json` lines the leaf owns per plan D12. Codes: KEEP (line stays byte-identical, wiring 2a) / CUT (script entry removed, lane token removed with it). Every judgment reads against the audit tables u1/u2/u3 and the executor evidence in the report.

## line: test:satellite-fixture-network
- entry: `"test:satellite-fixture-network": "timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts"` (package.json line 226)
- lane: `framework:verify:cheap` (line 194, only lane membership)
- verdict: KEEP | reason: the custom runner `run-fixture-network.ts` executes the chain-negative replay lane and the run-1/run-2 determinism comparison in its own process, work no test file performs — u3 rows "review/favicon > is committed…/findings cover…/carries a not-converged homepage_photos block…" are KEEP exactly because the favicon leg replays only through this runner's chain-negative phase, and u1 chain-recorded-audit case "the fixture-network script replays with tools unable to start and reports the recorded set" is KEEP as the only end-to-end guard of the runner itself. Cutting the lane token would leave the chain-negative lane and determinism comparison running nowhere, a real coverage loss, not a double-run. The leaf's deletions touch none of what the runner executes (X deleted cases only, no whole files, no fixture-network deletions). | runner-file note: the runner module survives regardless — imported by homepage-chain-spine.test.ts, chain-recorded-audit.test.ts, chain-evidence.test.ts, chain-evidence-replay.test.ts, chain-capture-refresh.test.ts, phases-run-fixture-network.test.ts and run-fixture-network.test.ts (plan D17 confirmed).
- evidence: git grep over the tracked tree for `test:satellite-fixture-network` returns one match, the runner's own comment at run-fixture-network.ts:1088 — no test asserts the line's existence, but existence is not the reason to cut: coverage uniqueness is the reason to keep.

## line: test:satellite-network
- entry: `"test:satellite-network": "bun test --isolate ./.claude/workspaces/seo/satellite-network/test/"` (package.json line 139)
- lane: `framework:core-lane-b` (line 197)
- verdict: KEEP as written | reason: the directory scan runs every surviving leaf file plus `homepage-chain-spine.test.ts` — the spine belongs to the merged satellite-spine-trim leaf, so the line never ran "only leaf files" and brief criterion 1's expected outcome is keep-as-written per wiring 2a. It is also the sole lane wiring for the three ledger files once their single-file lines are cut (see below) and for every other surviving audit file — deleting it would unwire the entire audit surface. Survivor stays byte-identical, no conversion to any other runner (wiring 2a).
- evidence: the scan is how u3's 105 KEEP cases and u1/u2's survivors execute in the lane; no delete verdict in any table touched a file this line alone would orphan.

## line: test:satellite-ledger-write-paths
- entry: `"test:satellite-ledger-write-paths": "bun test --isolate ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-write-paths.test.ts"` (package.json line 229)
- lane: none — verified at planning and re-verified in the refreshed base (report refreshes section): appears in no verify lane.
- verdict: CUT | reason: unwired single-file line whose file survives whole (u3: 1 case, KEEP — the single-writer lint) and runs inside `test:satellite-network`'s directory scan. The file's cases execute in every lane run regardless; the line is a pure double-run producing zero additional coverage, the exact double-run shape correction B2/B3 removes. No test asserts the line exists: `git grep test:satellite-ledger-write-paths` across the whole tracked tree returns zero hits outside package.json, in particular nothing under .claude/hooks/tests/.
- evidence: u3 table note (file header) names the line a double-run candidate with all cases surviving; the runner verdict only formalizes it.

## line: test:satellite-ledger-instructions
- entry: `"test:satellite-ledger-instructions": "bun test --isolate ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-instructions.test.ts"` (package.json line 230)
- lane: none (same verification as above).
- verdict: CUT | reason: identical shape — unwired single-file line; u3 keeps the file's sole case (the SKILL.md ledger-write-discipline lint), which runs inside `test:satellite-network`. Zero readers: `git grep test:satellite-ledger-instructions` returns nothing outside package.json.
- evidence: u3 note + file verdict row.
- note (2026-12-05, check.fix F3): the file this line ran was deleted as TEXT on the redo — the CUT verdict is unaffected (the line was already removed in F1; a line running a deleted file could never survive).

## line: test:satellite-ledger-concurrency
- entry: `"test:satellite-ledger-concurrency": "bun test --isolate ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-concurrency.test.ts"` (package.json line 232)
- lane: none (same verification as above).
- verdict: CUT | reason: identical shape — unwired single-file line; u3 keeps all 3 cases (the mixed-writer stress cases are the surviving catchers of the satellite-ledger-core DUP deletion, so their file must keep running — and it does, inside `test:satellite-network`). Zero readers: `git grep test:satellite-ledger-concurrency` returns nothing outside package.json.
- evidence: u3 satellite-ledger-core DUP row names this file as the catcher whose coverage strictly contains the deleted core case; the single-file line's removal deletes no coverage because the scan still runs the file.

## Summary

| line | verdict | coverage effect |
|---|---|---|
| test:satellite-fixture-network | KEEP | chain-negative lane + determinism comparison run nowhere else |
| test:satellite-network | KEEP as written | the scan every survivor and the spine run under |
| test:satellite-ledger-write-paths | CUT | none — file still runs inside test:satellite-network |
| test:satellite-ledger-instructions | CUT | none — same |
| test:satellite-ledger-concurrency | CUT | none — same |
