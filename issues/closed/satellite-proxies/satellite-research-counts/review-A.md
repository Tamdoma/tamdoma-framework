# Review A — satellite-research-counts (check.review)

Base `70633028a9`, reviewed head `fcd11566f0` (commits: 937902c7df tests, 4b5eb47171 U1, d97c458ee5 U2, 66930107d5 U3, fcd11566f0 A-correction).

## Verification evidence

- `akrogon verify` on head fcd11566f0: **green** (cheap lane: fixture-network, hooks tests, skill suites).
- `build-pools.test.ts` 43 pass (`check-build-pools-full`), `build-providers.test.ts` 72 pass (`u2-build-providers-r2`), `pool-smell.test.ts` 12 + `page-records.test.ts` 7 + `prepare-briefs -t AC4.1` green (`w1-changed`), `question-records.test.ts` 7 pass (`capacity-kept`), `hooks:typecheck` clean (`check-typecheck`), arch-differentiate acceptance green (`smell-consumers`).

## Criteria vs diff

- **C1** top-N/repetition → `POOL_SMELL_EVIDENCE` + exit 0; duplicate → `POOL_SMELL_FAILED` exit 1; per-record title/slug smell moved to aggregate gate (D4). Verified in committed tests.
- **C2** `--min-providers` absent → no count halt; flag → halt. Verified.
- **C3** group minimums → `POOLS_EVIDENCE page-records group … has N … below minimum M`; `error-page:*` → `POOLS_EVIDENCE citation` print; non-2xx/bot-check/empty-title still `POOLS_SOURCE_REJECTED`; `PAGE_RECORD_GROUP_CAPACITY` untouched (grant re-run 7 pass).
- **C4** `choices[]` schema (`choiceRecord`: enum choice, non-blank reason/evidence, closed) + `POOLS_EVIDENCE decisions recorded: N` print. Function checks only; the recorded choice itself is unproven by design (no paid call) — reviewer reads it on a real research run.
- Docs updated: SKILL.md/quickref/build-providers-file (no "default 12"), search-pools-citations.md (D9 contract), pool-smell/page-records headers.

## Findings

### Fix

- **F1 — silent drop of a zero-observation review city from `providers.json`.** `buildProviders` now emits `geographies = reviewCities.filter(city => obsCount(city) > 0)`. Source: a real provider search that legitimately returns zero results for a review city — exactly the scenario this leaf exists for (no halting on counts). Consequence today: `providers.json` silently omits the geography; downstream consumers see a valid file with no signal the city was skipped — the leaf's own contract is *print evidence, never silently reduce output*. The alternative representations (emit the geography, or drop it with a printed evidence line) were available; the drop was picked only to satisfy `providers minItems 1`. Gap hit: criterion-2's "does not halt" contract — the build should report counts, not silently drop output. Minimal repair: emit a printed line (e.g. `PROVIDERS_EVIDENCE <city>: 0 providers observed`) when dropping, or keep the geography if a legal representation exists.

### Nits

- **N1** `scanPools` missing pool dir/file findings now classify as evidence → `pool-smell` CLI exits 0 and `prepare-briefs` proceeds instead of a clean early refusal; the failure surfaces later and less clearly. Deferred: pools-missing means the content-prep run fails downstream anyway; evidence would promote: a real run where the later failure is confusing or expensive.
- **N2** `POOLS_EVIDENCE decisions recorded` prints before the `network_id` match check — cosmetic ordering; the mismatch still halts.
- **N3** `u2` first suite run showed `71 pass / 1 fail` before a re-run went 72/72 (worker-reported flake); not reproduced on the lane (`w1-changed` 91 pass incl. both min-provider cases).
- **N4** `error-page` print fires inside `assertCitationsAccepted` for citations already frozen as well as fresh ones on the recorded path — harmless duplication of an evidence line.

## Verdict

**fix** — on F1.
