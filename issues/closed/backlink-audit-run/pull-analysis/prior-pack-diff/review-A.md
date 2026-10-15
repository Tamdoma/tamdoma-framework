# Review A: prior-pack-diff

- Base reviewed: `3f0cf70f7985a0e2685fbdd174220f32b6006aa9` (origin/main)
- Head reviewed: `3bd6c47ff` (trailer-only commit atop `745630973`)

## Verification evidence

- `akrogon run-check --name 'cheap' -- sh -c 'flock ... bun install --frozen-lockfile --backend=copyfile && akrogon guard own-modules && bun run framework:verify:cheap'` → exit 0, 0 `(fail)` lines, spine 34/34 (282 expects).
- `akrogon verify` → `verify leaf 745630973...: green` (fresh checkout receipt, `implementation/check-cheap-1792019297130-3117390.log`).
- Direct inspection: `scripts/lib/run-diff.ts` vs `libraries/run-diff-contract.md` line-by-line; prior pack bytes (schema_version 1, `flagged_hosts: ["spam-src-100.test"]`, 4 patent + 7 coverage findings); recorded run-2 `surge-findings.json` (2 persisting surges by derived signature); stage docs, whole-skill step 13, SKILL.md table, package.json script/verify-chain deletions; spine helpers `rec2ThroughDiff`/`restoreRec2PriorPack`/`overlayRec2AgentOutputs` (real rebuild → coverage → disavow → diff script; `diff.json` script-owned and byte-compared).
- No `AREA.md` in the diff. Live docs carry no pointers to deleted paths (`verify-diff-fixture.py`, `test:backlink-diff-fixture` matches exist only inside historical capture transcripts, which are recordings, not docs).

## Criterion check

- C1: real prior pack promoted by real `promote-deliverable.ts`, diff script runs for real on run-2 writer output; added/removed clusters, `competitor_benchmark` rows, toxic-tail entries asserted. Pass.
- C2: six refusal tests on real tree naming file/field (`MISSING_PRIOR_ARTIFACT`, `INVALID_PRIOR_ARTIFACT`, `MISSING_PRIOR_FLAGGED_HOSTS`, `PRIOR_SCHEMA_VERSION`, `MISSING_INPUT`, `UNKNOWN_COVERAGE_STATE`). Pass.
- C3: `no_longer_flagged` = `spam-src-100.test` (prior flagged, absent current) — contract clause "not seen this window, never clean". Pass.
- C4: `per_cluster` `number|null` on absent side, `delta` null; unknown `coverage_status` refuses naming file and signature. Pass.
- C5: fresh `diff.json` byte-equals recorded; `findings.run_diff` embeds it; prose procedure and fixture verifier deleted; transcript carries `diff-vs-prior-run.ts`. Pass.

Contract-vs-code spot checks: `changed:false` whenever either coverage side is `unavailable` is declared contract wording (unchanged semantics from prior contract), code matches. `surge_id`-first matching matches contract; writers emit none today so derived `ISOweek|log2` signature is the live key (verified: prior and current recordings carry no `surge_id`). Prior `brand_share` computed from prior `classification.csv` (no `shares.json`/`brand_share` key in the promoted findings — verified against recorded pack keys). Migration-baseline check ordering matches contract ("after pack presence, before schema hard-fails").

## Findings

N1 (nit) — `verify-single-cohort-benchmark-fixture.py` lost one byte-pair (the pair whose left side lived in the deleted `kit/fixtures/diff-vs-prior-run/` tree) and `fixture-runner-aggregation.test.ts` dropped the dead `verify-diff-fixture` case plus rewrote the cohort case. Reproduction/concern: the cohort verifier now checks one pair instead of two — a small byte-coverage reduction inside that verifier's scope. Deferred: criterion 5 mandates deleting the fixture tree, so the pair could not be kept; the removed case asserted behavior of a deleted verifier. Promotion evidence: a writer change producing CSV bytes the remaining pair does not cover going green.

N2 (nit) — prior `findings.json` read tolerates absent `patent_findings` and `coverage_findings` (`?? []`), while `flagged_hosts` refuses. Concern: a hand-edited or partially-promoted pack missing those keys yields empty surge/coverage dimensions instead of a refusal, presenting absent data as "no surges/coverage". Deferred: criterion 2 names `flagged_hosts` as the refusing field; the contract's hard-fail list does not include these keys; the schema-1 writer always emits them (verified in the recorded pack). Promotion evidence: a real (non-handcrafted) pack missing the keys producing a wrong-but-green diff.

## Verdict

`nits` — all five done-criteria proven at the real boundary; no Fix.
