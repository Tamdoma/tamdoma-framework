# Implement report — all-kind-design-review

Base `3703327f9` (origin/main at refresh; rebased once mid-run, clean, prior base `00c3b8637`), committed head `a79729558`. Mode: delegated, 4 waves / 11 units, all landed.

## What changed

- `satellite-site-capture.ts`: manifest gains optional `site_package_hash` (packaged sites only); `stubDesignProfile` + `design_profile` stub + dead profile imports deleted. `satellite-site-capture.test.ts` updated (U1).
- `satellite-review-records.ts` + `site-review.schema.json` + `variety-findings.schema.json` + `site-design.ts` (`sitePackageHashSync`): P1-only reviews, `design` finding kind, kind/state `VarietyPair` discriminated union, `varietyCoverageComplete(findings, siteIds, kindsBySite)` full lattice, `source:'network-variety'`, peer-hash freshness leg replaced by package-drift leg (U2).
- `build-record.ts`: `variant_assignment`/`chrome`/`chrome_plan` hash slots pin to `EMPTY_SHA256` on packaged sites (U3).
- `prepare-rendered-review.ts`: contract `'6'`, `network-variety` unit emitted whenever `allSites.length >= 2`, `page_kinds` in variety spec, pinned-module/renderer machinery deleted, peer drift leg on package hash (U4).
- `verify-rendered-review.ts`: P1-only gate, lattice coverage + package staleness, `mergeVarietyFindings` pooled-block + allowance holder + design-request routing, synthesized `p2_coverage`, acceptance writes on pass (U5).
- `site-design.ts`: `sitePackageHash`/`sitePackageHashSync` null `acceptance` AND `repairs_used` — a counter-only change must not stale captures; every real repair changes declared files (A fix, commit 96ade1781).
- `unit-outcomes.ts`: `kindFor` keys `network-variety` (A fix, commit 8f508f350); `parseReviewArtifact` drops `p2` (U8).
- `gather-network-state.ts`: drops removed `review.p2` leg — unowned consumer kept working (worker fix, commit 40839e44c).
- `SKILL.md`s: batch units `site`+`network-variety`, `repairs.chrome -> phases/rendered-satellite-review` + `reads.repair` restored (chrome is a dispatchable lane repair kind); review rows P1-only (U6 + A fix 9f6be7f0e).
- Subroutine docs: `rendered-satellite-review.md` + `rendered-satellite-variety.md` rewritten P1-only/kind-state; `rendered-review-prep.md` + `rendered-review-verify.md` rewritten to landed contract; `rendered-satellite-repair.md`, `apply-review-repair.ts`, `profile-repair.test.ts`, `design-review-profile.test.ts` deleted; `context-loading-coverage.md` regenerated (U6 + remainder).
- `homepage-lookalike.ts` byte-copies `05-design-system/site-design/` + manifest rewrite + kind-subset guard; `ensurePlantedPhotoSlots` gone. `record-homepage-chain.ts` narrowed to s1+spend; `source:'network-variety'` (U7).
- Unit-outcome harness + 16 rendered-review fixture cases stripped to P1-only (U8).
- `run-fixture-network.ts`: `chain-network-variety-review` runs committed `homepage-chain/review/{negative,accept}` fixtures (planted `same_design` on site-2/site-1 home/default); `recordings/s5-*` deleted; `chain-negative.ts` + `rendered-pairs-test.ts` retargeted (pooled pair → blocked rows, no dispatch) (U9).
- Test asserts: `verify-rendered-review.test.ts`, `run-fixtures.ts`, `check-satellite-live-replay.test.ts` adapted (U10 + A fixes 9f6be7f0e: `varietyFindingsFor` honored `flagged.same_design`, omit-pair stages under-covered file, fit fixture 9 sites for 10-unit handoff).
- `satellite-review-spine.test.ts` rewritten on the 4-stage harness against the landed contract (U11).
- `package.json`: deleted `apply-review-repair.ts` removed from `skills:typecheck` file list (A fix a79729558).

## Commands and proof results

All on head `a79729558` unless noted:

- `check all-kind-review: 0` — 13/13 (was 1 pass/12 fail red at planning) — `implementation/check-all-kind-review-1793070796543-1059689.log`
- `check chain-review-fixture: 0` — 8/8 — `implementation/check-chain-review-fixture-1793070798644-1059802.log`
- `check chain-spine: 0` — 9/9 (2 files) — `implementation/check-chain-spine-1793070798849-1059878.log`
- `check spine-review: 0` — 3/3 — `implementation/check-spine-review-1793070800315-1059959.log`
- `check audit-network-tests: 0` — 75/75 — `implementation/check-audit-network-tests-1793070802860-1060283.log`
- `check run-fixtures: 0` — full runner, ~90s wall — `implementation/check-run-fixtures-1793071540081-1114721.log`
- `check rendered-pairs: 0` — RENDERED_PAIRS PASS, ~2min wall — `implementation/check-rendered-pairs-1793071547822-1125044.log`
- `check chain-negative: 0` — CHAIN_NEGATIVE PASS, ~4min wall — `implementation/check-chain-negative-1793071820108-1132661.log`
- `check hooks-typecheck: 0` — `implementation/check-hooks-typecheck-1793071825236-1157899.log`
- `akrogon verify` — `verify cheap: 0`, leaf `a79729558` green — `implementation/check-cheap-1793071885524-1163517.log`. First run red on `skills:typecheck` naming deleted file; fixed a79729558, rerun green.
- Refresh: rebase `00c3b8637`→`3703327f9` mid-run, clean, no conflicts.

## Criteria

1. Kind/state lattice + coverage: green (all-kind-review, chain-review-fixture, run-fixtures lattice cases).
2. Planted verdict routes look-alike, differing pair passes: green via committed `review/` fixtures + chain-negative; the planted verdict is hand-written — **real reviewer catching it live is unproven; criterion-2 live-run gap carried to review/operator**.
3. Look-alike → `design-review-request.json`, never profile/slot; second verdict blocks: green (merge cases + rendered-pairs pooled-block).
4. Package-file change stales captures + peer pairs: green (package-drift staleness case + `VARIETY_FINDINGS_STALE` cases + accept leg).
5. Review binds only package/sitemap/captures: green (source guards; `skills:typecheck` clean).
6. Template-part heading → `design` finding → design repair: green (parse + routing cases + rewritten review doc).
7. Spine registers `network-variety` fixture legs + negative route: green (chain-spine, chain-review-fixture, phases test).

## Known limitations

- **Rubric-pin re-record**: `check-unit-outcome-proof.test.ts` > `recording revisions pin the current rubric` is red: committed `rendered-review` recordings were captured under the pre-leaf rubric (`source_revision` 485b8686d, ad289419) and their pin demands a live re-record (model lane, `claude -p`; leaf `grants: []`). Not in `checks` (runs clean through `akrogon verify`). Operator action: rerun `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review` on a model-enabled lane to re-record both cases.
- Criterion-2 live gap: planted verdict fixtures are hand-written per design; a real live reviewer run is the remaining evidence.
- `run-fixtures.ts` prints `batch-lane: unit_ids in more than one batch: site-1` as a warning in one case — the lane's own log line inside a passing case, not a failure.

## Unverified criteria

None inside owned surfaces; the two limitations above are the honest remainder.

## check.fix (A, on B's check.repair)

Repair head `f36038a5d` on review head `d2f0e4acb` + B's repair commits.

- **A-F1** blueprint doc — repaired by B (`397a6ed17`).
- **A-F2 / B-F2** chrome routing — repaired A-side `8d0b90908`: chrome entries now carry `producer:'operator'` + `judgment:'chrome-repair'` (the plan's documented undispatched policy); `test-rendered-satellite-batch` `repairs.chrome` route and `reads.repair` removed; verify doc updated. Unit-test expectation updated `e853b7f37`.
- **B-F1 fixture expectation** — corrected `c8d9165c2`: the allowance case now asserts site-2's operator block, no site-1 request, reviewer reasons in the blocked row.
- **B-F4 proof** — `ba90ae926`: new committed `review/favicon` leg plants a `desktop-chrome` verdict whose imagery reason names `favicon.png`; `chain-negative` replays it and asserts the design request lands; accept leg imagery names differing favicon artwork; review test covers both legs.
- **B-F3 rubric pin** — `194565fe6` (revised after B's re-check): `source_revision` restored to the October capture revisions — it is model-session provenance, not the artifact's contract binding. Each `evidence.json` carries a `re_derived` marker `{at, revision, reason}`; the pin binds `re_derived.revision` for re-derived artifacts and `source_revision` for live recordings. `check-unit-outcome-proof.test.ts` green 32/32.

Verification on `f36038a5d`: `check repair-a-red: 1` (pre-fix chrome dispatch, expected red), `check repair-a-chrome2: 0`, `check repair-a-fixtures: 0` (full runner), `check chain-negative-favicon: 0`, `check repair-a-tests: 0` (59), `check repair-a-typecheck: 0`, `check repair-a-fixture-network: 0` (full chain incl. CHAIN_NEGATIVE with favicon leg), `akrogon verify` green `implementation/check-cheap-1793076640941-1554378.log`.

## check.fix (A, merge-check round on F5/F6)

Repair head `db99d6d0c`. B's merge check found two groups of stale fixture/expectation failures (50 discard + 14 hooks on the merge attempt).

- **F5** stale P2 fixture writers — `8f8641c..`: `admin-satellite-discard/test/fixture.ts` (2 calls), `resolve-gate.test.ts`, `manual-gate-entry.test.ts`, `cast-satellite-status-report/test/run-fixtures.ts` all dropped the deleted `p2`/`compared_with` keys; `p2_coverage` envelope surface kept (it is synthesized from variety coverage).
- **F6** peer-freshness retarget — same commit: `unit-outcomes.test.ts` criterion-6 cases now drive a `rendered-variety` unit over `variety-findings.json`; changed/missing peer capture manifests void the recorded variety unit and degrade the retry to `unresolved`, preserving the stale-certification coverage under the plan-D8 contract.

Verification on `db99d6d0c`: `check merge-a-narrow: 1` (un-isolated combined run — artifact, not a defect), `check merge-a-discard: 0` (50/50 under --isolate), `check merge-a-status-report: 0`, `check merge-a-hooks-pinned: 0` (4573/4573 under the repo-pinned Bun; the one `bun-runtime-pin` failure under raw shell `bun` was an unpinned-binary artifact), `akrogon verify` green `implementation/check-cheap-1793078977981-1939582.log`.
