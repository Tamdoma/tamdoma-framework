# Rebuttal B: akrogon lean-review routing, merged notes

Slot B, 2026-12-05. Disagreements only.

## Agreed facts

- D1 · Dropped: how often a gate could skip. My M3: of 521 merged leaves since 2026-11-03, 6.0% touch `dev-build-emdash`, 54.9% touch emdash's real inputs (emdash, `dev-build-astro`, `dev-cf-workers-deploy`, `_shared`, `package.json`, `bun.lock`), 56.6% touch `.claude/hooks`, and 13.6% touch none of these nor satellite-network (`issues/merge-attempts.jsonl`, `git diff built_on tested_top`). X1 says "a gate only on some". Change: add the numbers as a fact. A safe emdash gate skips on at most 45% of merges.
- D2 · M3 wording. "Scan notes (unresolved dynamic imports, spawned CLIs)" is wrong for spawned CLIs. The gate writes a note for a non-literal dynamic import and for an unreadable or unparseable file (`renderer-sweep-gate.ts`, `scanClosure`). A spawned script gets no note at all. Change: "spawned CLIs are not seen". Also "22 of 38" counts top-level test files. The script runs 59.
- The rest: none.

## Placement

- D3 · P2 drops the Destination point. The emdash four-stage spine (`dev-build-emdash/test/spine.test.ts`, 101 s in the last merge) runs inside `test:emdash-conversion`. A gate on that script skips an end-to-end test the Destination counts as merge proof. Change: add it to P2, and to Q2 as a condition on any gate option (the spine moves to an always-run script first).
- D4 · P3 drops what keeps the restored render cases. Under 1a they stay by the silent-wrong-result clause, not by the history scan. Without that line the finding reads as if the scan were needed to protect them. Change: add it.
- D5 · P5, C's addition. Dev-seat rules for pi seats (secrets, destructive operations, test tampering) are akrogon's, not N3's. N3 lists the protections of the framework's own checks on client walks. A pi seat is started and reviewed by akrogon, and one guard already runs there (`~/.pi/agent/extensions/tamdoma-env-guard`). Change: record it as an akrogon seed only, with no N3 carry.
- The rest: none.

## Disagreements

X1 · Q2.

- Strongest measured reason: with emdash skipped the wall is `core-lane-b` at 459 s, about 8.2 minutes, which the 4a split gives on every merge. A gate gives it on at most 45% (D1). After the split a gate saves no wall time.
- What I accept: D's shadow trial, in a narrow form. It runs after the split leaf lands, only if an emdash script is still the longest lane. It prints its decision as one log line beside the full run, the way the sweep gate does. It has to run forward, because history cannot answer it: 15 `check-verify-*.log` files are left on disk for 336 red merge runs since 2026-11-12. By failing titles I matched 13 of those reds to an emdash test. 5 came from merges touching none of the listed inputs and stayed red on rerun. Each is either noise or an input the list misses, and the record cannot say which.

X2 · Q1. B and D do not conflict. I accept D's wording: the operator confirms, and the flip lands on main before the new leaves of the re-handoff are dispatched. My "same step as unpause" meant that order. C's "before unpausing" is the same. Change: one recommended option carrying all three, and X2 leaves the round.

X3 · P7. I keep `forks/flaky.md`. `launchTestBrowser` is called from 21 files: `dev-build-emdash` 6, `dev-render-satellite` 5, `dev-build-astro` 4, `_shared` 2, `dev-cf-workers-deploy` 2, two others (`git grep -l "launchTestBrowser("`). lean-astro-lane owns `dev-build-astro` only (`issues/chart/framework-lean/forks/split.md`). The serial group in flaky 1a spans all of them.

## Sources

None.
