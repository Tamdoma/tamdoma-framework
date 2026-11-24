# Fork notes: satellite-state-truth / build-input-truth (slot C)

## System view: stocks, flows, and loops

Two defects share one structural root across `#860` and `#861`:

1. **Clock leakage into content-hashed stocks (reinforcing rework loop, Q1 + Q3).** Downstream freshness checks hash raw bytes of `04-content/weave-manifest.json` (`currentBuildInputHashes`) and `07-build/build-record.json` (`buildRecordFileHash` / `build_record_hash` across 12 consumers). Both writers inject wall-clock stamps (`iso_timestamp` in `finalize-network.ts`, `built_at` in `render-sites.ts`) that **zero** satellite production code reads, and write unconditionally. A two-page `content-review` edit runs `finalize-network.ts` over all config sites (`affectedSites` with no open cycle) → rewrites every site's `weave-manifest.json` → stales all 10 sites' build inputs → forces an all-site rebuild → `render-sites.ts` rewrites every site's `build-record.json` with a new `built_at` despite identical `dist` → breaks `reviewFreshness`, `requirementsFingerprint`, `peerCaptureCurrent`, `capture/manifest.json`, `per-site-comparison-payload.json`, `gate_intent`, and deploy snapshot revision → forces full recapture and paid rendered review.
2. **Split staleness sensor (late-sensor balancing loop, Q2).** `staleBuildInputs` (`build-record.ts:179`) runs at approval (`admin-satellite-approve`) and deploy (`dev-cf-pages-deploy`), but not at `runNetworkComparison` (which writes `09-network/network-deploy-readiness.json` and is Step 1 of `verify-rendered-review.ts`) or `prepare-rendered-review.ts`. Stale builds pass readiness, spend a paid review round, pass `verify-rendered-review.ts`, and reach the operator before approval refuses.

---

## Q1 (#860): How finalize leaves an unchanged site's build inputs byte-identical

### Pick, reason, cost, leaf, dependency, recorded fixtures

**Pick:** Remove `iso_timestamp` from `required` in `weave-manifest.schema.json` (`$defs.placed_dilutor_url`) and `refusals.schema.json`, keeping `iso_timestamp` allowed as an optional property in `properties`. Stop emitting `iso_timestamp` in all three live writers (`finalize-network.ts`, `assemble-page.ts`, `verify-network.ts`), delete `assemble-page.ts`'s `priorTimestamps` carry-forward map, and switch `finalize-network.ts` (`weave-manifest.json`, `refusals.json`, `refusals-explained.md`), `assemble-page.ts` (`weave-manifest.json`), and `verify-network.ts` (`weave-manifest.json`) to `atomicWriteIfChanged`. Relax `contract-test.ts:140` and test types so `iso_timestamp` is optional.

**Reason:** Removes the clock at the producer instead of guarding it (Signpost 1a, 2a, Destination: "with no run-time stamp"). Zero production code reads `placed_dilutor_urls[].iso_timestamp` (`audit-core.ts:151,1952` ignores it; `verify-network.ts` never reads it) or `refusals.json`'s `iso_timestamp`. Net code change is negative (deletes `isoTimestamp`, `isoNow`, and `priorTimestamps`). Even a clean re-finalize produces byte-identical manifests.

**Cost:** ~6 small files (2 schemas, 3 scripts, contract/unit tests). **Net deletion.**

**Leaf & dependency:** **Leaf 1 (`clock-free-build-state`, #860)** with Q3 (or standalone `finalize-content-stable`; no real dependency between Q1 and Q3).

**Recorded fixtures:** **None stale; zero paid or unpaid re-records.** Keeping `iso_timestamp` optional in `properties` leaves all committed historical fixtures (`fixture-network/sites/site-{1..4}`, `homepage-chain/seed/sites/site-{1,2}`) schema-valid and byte-identical, preserving `homepage-chain/audit-evidence/manifest.json:22,63,100` (`build_input_hashes.weave_manifest`).

### Rejected options

- **Keep `iso_timestamp` required; carry forward prior timestamps in `finalize-network.ts` (matching `assemble-page.ts:736-748`) + `atomicWriteIfChanged`:** Adds carry-forward code for both `weave-manifest.json` and `refusals.json` to preserve a dead field nobody reads; still leaks wall-clock time on fresh builds or new dilutors, violating Signpost 1a and Destination.
- **Drop `iso_timestamp` from `properties` under `additionalProperties: false`:** Rejects 6 committed fixture manifests (`fixture-network/sites/site-{1..4}`, `homepage-chain/seed/sites/site-{1,2}`), cascading into `homepage-chain/audit-evidence/manifest.json:22,63,100` (unpaid Chromium/Lighthouse audit re-record plus weave fixture edits) for zero benefit on new walks (Signpost 8a).
- **Strip `iso_timestamp` inside `currentBuildInputHashes`:** Leaves writers churning disk bytes and mtimes on unchanged sites and adds custom JSON parsing to `build-record.ts`.
- **Narrow `affectedSites` in `finalize-network.ts`:** Without an open update cycle, finalize cannot infer manual `content-review` edits reliably; skipping sites risks stale manifests.

### Evidence (read 2026-11-23)

- `operator`: `INTAKE.md` (`#860`), `CHART.md` (`## Destination`), `forks/signposts.md` (1a, 2a, 8a).
- `better-than-training`:
  - `finalize-network.ts:89-92,384,492-510,540-545` — stamps `isoTimestamp`, calls `atomicWrite` on lines 540-542 despite `atomicWriteIfChanged` at line 89 (used at line 544).
  - `update-cycle.ts:143-148` — `affectedSites` returns all config sites when no cycle is open.
  - `weave-manifest.schema.json:35-62`, `refusals.schema.json:7-19` — `additionalProperties: false`; commit `0c5a9e3dc6` established making unused fields optional (`session_id`/`tool_use_id`).
  - `assemble-page.ts:735-754`, `verify-network.ts:228,280,1238,1258,1266`, `audit-core.ts:150-151,1952` — three writers, zero production readers of `iso_timestamp`.
  - `homepage-chain/audit-evidence/manifest.json:22,63,100`, `contract-test.ts:79,140`, `record-fixture-weave.ts:223`, `record-model-artifacts.ts:232` — fixtures carrying `iso_timestamp` and pinning `weave_manifest` sha256.
- `practitioner`: `learnings/LESSONS.md:153`, `map-merged.md` (rebuttal #860).

### Pitfalls and removers

- **Pre-existing networks carrying old `iso_timestamp` rows:** First finalize strips them once; acceptable under Signpost 8a. Remover: leaf done-criterion proving a second finalize after a one-site edit leaves all other sites' `weave-manifest.json`, `refusals.json`, and `refusals-explained.md` byte-identical (same sha256 and mtime).
- **`contract-test.ts:140` / `finalize-network.test.ts:626` requiring `iso_timestamp`:** Remover: part of option (check `iso_timestamp` only if present in `contract-test.ts`; assert absence in `finalize-network.test.ts`).

### Questions the fork does not ask

- `verify-network.ts:1230` stamps `verified_at: new Date().toISOString()` when synthesizing a `dilutors.json` row during swap resolution (`dilutors` is hashed by `currentBuildInputHashes`). Should swap synthesis also be clock-free?

---

## Q2 (#861): Where the one build-input staleness rule runs, and landing order

### Pick, reason, cost, leaf, dependency, recorded fixtures

**Pick:** Wire the single `staleBuildInputs` contract (`build-record.ts:179`), paired with one shared URL helper `https://${siteAddress(config, ledger, siteId)}` (`domain-purchase-core.ts:381`, deleting the three duplicated `rendererSiteUrl` helpers in `resolve-gate.ts:55`, `preflight/index.ts:86`, `run-network.ts:117`), into **two** upstream call sites:

1. **`audit-core.ts` (`runNetworkComparisonStrict` → `verifyPayloadFreshness`, `:876,1911-1918`)** over every held site (`heldSitesForComparison`). After the existing `source_artifact_hashes` check (keeping `STALE_PAYLOAD_DETECTED` for payload/favicon drift), call `parseBuildRecord` + `staleBuildInputs`; on non-empty `changed`, throw `AuditHalt('BUILD_INPUTS_STALE', ...)`. Because `runNetworkComparison` routes `AuditHalt` into `failNetworkComparison` (`overall_status: 'blocked'`, `halt_code: 'BUILD_INPUTS_STALE'`), this **single** hook gates both `09-network/network-deploy-readiness.json` and `verify-rendered-review.ts:887` (`rerunComparison`, Step 1 — halts before reading reviews, writing `repairs.json`, or logging `DONE`).
2. **`prepare-rendered-review.ts` (beside `gateNetworkText` at `:424-440`)** over all held config sites, halting `BUILD_INPUTS_STALE` **before** launching Chromium (`launchIsolatedBrowser`) or creating paid `test-rendered-satellite-batch` handoffs.

**Reason:** Enforces Signpost 3a (one imported contract for readiness, review prep, review verify, approval, and deploy). Wiring `runNetworkComparisonStrict` avoids duplicating the check in `verify-rendered-review.ts` and guarantees readiness never reports `pass` on stale builds; wiring `prepare-rendered-review.ts` prevents spending captures and paid model reviews on unapprovable builds.

**Cost:** ~4 production files (`build-record.ts`, `audit-core.ts`, `prepare-rendered-review.ts`, deduplicating `rendererSiteUrl`) plus 3 unpaid test-helper updates.

**Leaf & dependency:** **Leaf 2 (`shared-build-input-staleness`, #861)**, **`depends-on` Q1's leaf** (real dependency: without Q1, finalize stales every untouched site's `weave_manifest`, so Q2 would halt review/readiness after every finalize). No dependency on Q3.

**Recorded fixtures:** **Zero paid re-records**; **three unpaid test/fixture updates** (verified by live `bun` probe on HEAD):
1. `run-fixtures.ts:809-828` (`writeRendererArtifacts`): writes synthetic hashes (`sha256(siteId + '|content')`, etc.) before `runNetworkComparison` → switch to `currentBuildInputHashes(siteRoot)` (matching `:1932,2276,5337`).
2. `rendered-pairs-test.ts:207-226`: writes `"x"` placeholders before `verifyRenderedReview` → switch to `currentBuildInputHashes(siteRoot)`.
3. `unit-outcome/rendered-review/{distinct-15,photo-carry}/case/sites/site-1`: committed `build-record.json` is stale on `sitemap`, `link_plan`, `content`, `weave_manifest` (plus `images` in `photo-carry`), AND `satellite-review-spine.test.ts:178,331` assigns a different domain and plants `PLANTED_PACKAGE` without updating `build-record.json`, AND `:497-505` expects `SITE_REVIEW_STALE` on `site.css` drift (which `rerunComparison` now halts first as `BUILD_INPUTS_STALE`). Because `satellite-review-spine.test.ts:379-382` already rebinds recorded `site-review.json` hashes in scratch (and `unit-outcome-spine.test.ts` never invokes prep/verify/comparison), refreshing `build-record.json` in `staged()` and updating line 503 requires **no paid re-record**.

### Rejected options

- **Run `staleBuildInputs` inside `reviewFreshness`:** `reviewFreshness`/`reviewFreshnessSync` (`gather-network-state.ts:274`, `check-satellite-live-replay.ts:389`) has neither `config` nor `ledger` for `site_url`, and would not fix `network-deploy-readiness.json` or `prepare-rendered-review.ts`.
- **Run `staleBuildInputs` in `verify-rendered-review.ts` only:** Leaves `network-deploy-readiness.json` reporting `pass` outside verify and wastes a full capture + paid review round before halting.
- **Land Q2 before Q1:** Halts review/readiness after every `content-review` finalize until Q1 lands.

### Evidence (read 2026-11-23)

- `operator`: `INTAKE.md` (`#861`), `forks/signposts.md` (3a, 5a).
- `better-than-training`:
  - `admin-satellite-approve/scripts/resolve-gate.ts:55-61,92-117`, `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:69-89`, `run-network.ts:113-133` — existing `staleBuildInputs` callers and duplicated `rendererSiteUrl`.
  - `audit-core.ts:615-640,865-924,1911-1918` — `verifyPayloadFreshness` checks only 6 `source_artifact_hashes`, never calls `staleBuildInputs`.
  - `prepare-rendered-review.ts:424-440`, `verify-rendered-review.ts:163-213,887,933` — neither calls `staleBuildInputs`.
  - `domain-purchase-core.ts:381-389`, `render-sites.ts:176-190` — shared `siteAddress`.
  - Live `bun` probe (`2026-11-23`) + `satellite-review-spine.test.ts:178,331,379-382,497-505` + `run-fixtures.ts:809-828` + `rendered-pairs-test.ts:207-226`.
- `practitioner`: `map-merged.md` (`G3`, `Past merge mistakes` #3).

### Pitfalls and removers

- **Archived-site scope mismatch (`runNetworkComparison` excludes `archived`; `resolve-gate.ts:92` loops all `config.sites`):** Remover: charting probe or part of Leaf 2 to align archived filtering across prep, comparison, and approval via one shared `heldSiteIds` filter.
- **Synthetic stale test builders (`run-fixtures.ts:809`, `rendered-pairs-test.ts:207`, `satellite-review-spine.test.ts:331,501`):** Remover: part of Leaf 2.
- **`site_url` mismatch if `ledger.sites[].domain?.name` is absent:** Remover: part of option (share `siteAddress`; keep deploy's `domainReadyForDeploy` gate intact).

### Questions the fork does not ask

- Should `record.dist_tree_hash === currentDistHash` (`resolve-gate.ts:111`) join the same shared helper so hand-edited `dist` files also halt at `prepare-rendered-review.ts`?

---

## Q3 (#860, second half): What review freshness keys on so an identical rebuild stays fresh

### Pick, reason, cost, leaf, dependency, recorded fixtures

**Pick:** Keep `reviewFreshness` (`satellite-review-records.ts:1019-1096`) keying on `(build_record_hash, dist_tree_hash, capture_manifest_hash)` — loosening **nothing** approval or deploy rely on — and **remove the clock from `07-build/build-record.json` at the producer**:

1. Remove `"built_at"` from `required` in `_shared/libraries/build-record.schema.json` (keeping `"built_at"` allowed in `properties` for historical fixtures).
2. Make `built_at?: string` optional in `BuildRecord` and `parseBuildRecord` (`build-record.ts:66,162`).
3. Remove `built_at: input.now ?? new Date().toISOString()` from `render-sites.ts:515` (`ledger.phase_log` `site-render` at `:972-973` already owns build run timestamps — Signpost 1a).
4. Make `writeBuildRecord` (`build-record.ts:116-120`) write-if-changed: skip `writeJsonAtomic` when disk bytes already match and return the existing sha256.

**Reason:** Changing `reviewFreshness` alone fails systems analysis: **12 consumers** hash raw `build-record.json` bytes (`buildRecordFileHash`): `prepare-rendered-review.ts:245,296` (`requirementsFingerprint`, `peerCaptureCurrent`), `satellite-site-capture.ts:601` (`capture/manifest.json`), `audit-core.ts:635,1915` (`per-site-comparison-payload.json`), `verify-rendered-review.ts:929,1247,1294` (`repairs.json`, `site-design` acceptance), `admin-satellite-approve:270` (`gate_intent`), `admin-satellite-reject:94`, `deploy-core.ts:449-510,573,724`, and `run-network.ts:122-135`. Even if `reviewFreshness` dropped `build_record_hash`, an identical rebuild re-stamping `built_at` still busts `requirementsFingerprint` (forcing full recapture + paid review), busts `peerCaptureCurrent`, mutates `capture/manifest.json` (tripping `capture_manifest_hash` and `VARIETY_FINDINGS_STALE`), trips `STALE_PAYLOAD_DETECTED`, trips `GATE_INTENT_MISMATCH`, and publishes duplicate deploy snapshots. Meanwhile, **zero** satellite code reads `build-record.json`'s `built_at`. Making `build-record.json` content-addressed fixes all 12 consumers at one point with net removal, while any real change (`input_hashes`, `dist_tree_hash`, `renderer_version`, `site_url`) still changes `buildRecordFileHash` identically to today.

**Cost:** 3 files (`build-record.schema.json`, `build-record.ts`, `render-sites.ts`) + focused tests.

**Leaf & dependency:** Combine with Q1 in **Leaf 1 (`clock-free-build-state`, #860)** (or standalone `build-record-content-stable`; zero real dependency on Q1 or Q2).

**Recorded fixtures:** **None stale; zero paid or unpaid re-records.** Keeping `built_at` optional leaves every committed `build-record.json` (`fixture-network`, `unit-outcome/rendered-review/*`, `drip-cadence-fixture`) valid and byte-identical. Neither `homepage-chain/audit-evidence/manifest.json` nor `record-expectations.ts` pins `build-record.json` or `built_at`.

### Rejected options

- **Drop `build_record_hash` from `reviewFreshness` (key only on `dist_tree_hash` + `capture_manifest_hash`):** Loosens binding to `renderer_version`/`site_url`/`input_hashes`, AND still triggers Playwright recapture and `capture_manifest_hash` churn via `prepare-rendered-review.ts:245,296` and `satellite-site-capture.ts:601`.
- **Add a second `buildRecordContentHash` (hashing `build-record.json` minus `built_at`) across review/capture/audit:** Adds a duplicate identity contract (violating Signpost 1a & 3a), touches 10+ files, and invalidates every recorded `site-review.json` and `capture/manifest.json` whose stored `build_record_hash` hashed the raw file with `built_at`.
- **Keep `built_at` required; preserve prior `built_at` inside `writeBuildRecord` when content fields match:** Adds read-and-compare code to keep a field zero satellite code reads; two clean builds on identical inputs still diverge.

### Evidence (read 2026-11-23)

- `operator`: `INTAKE.md` (`#860`), `forks/signposts.md` (1a, 2a, 8a).
- `better-than-training`:
  - `render-sites.ts:507-518,969-983`, `build-record.ts:59-67,116-125,144-177`, `build-record.schema.json:7-15,54`.
  - Exhaustive `.claude/` grep for `\.built_at` (`2026-11-23`) — zero satellite production readers (all `.built_at` reads are Astro/EmDash `.build-published.json`/`.build-origin.json`).
  - All 12 `buildRecordFileHash` consumers cited above; `site-design.ts:1081-1111` precedent excluding mutable metadata from content hashes.
- `practitioner`: `map-merged.md` (`Past merge mistakes` #3, #5).

### Pitfalls and removers

- **Pre-existing network with old `built_at`-bearing `build-record.json`:** First identical rebuild drops `built_at` once; all subsequent identical rebuilds and new walks stay byte-identical (Signpost 8a). Remover: leaf done-criterion proving two `renderSites` runs at different clocks (`frozen_time_iso` t1 vs t2) on unchanged inputs keep `build-record.json` byte-identical, `reviewFreshness === 'fresh'`, and `prepareRenderedReview` resuming without recapture.
- **Existing tests passing `built_at` to `writeBuildRecord` (`build-record.test.ts:39`, `redeploy-reconcile.test.ts:593`):** Remover: part of option (`built_at` stays optional in schema and `parseBuildRecord`).

### Questions the fork does not ask

- `render-sites.ts:1002` runs `runPerSite` even when `renderSiteRecorded` produced identical `dist_tree_hash` and `build-record.json`, rewriting `08-audit/deploy-readiness.json`. Should an identical rebuild also skip per-site re-audit, or is re-audit intentional to refresh `audit_evidence_ttl_days`?
