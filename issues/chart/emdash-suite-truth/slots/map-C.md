# Territory map: emdash-suite-truth (slot C)

## 1. Current state on main (`HEAD 01b06a57e2`)

**Intake `#941`–`#947` reproduction on HEAD:**
- **Already fixed (no longer reproduce):** `#943` (`unit/block-mapping.test.ts` 16/16 pass), `#944` (`build-seed.test.ts` happy path 19/19 pass), `#946` (`LOSSY_MARKDOWN`/`METADATA_IN_CONTENT` pass), `#947` (`normalize.ts:120-121` strips island `uid`; `compare.ts:12-26` content-keys hashed assets; `emdash-compare` passes), `#941`'s headings mismatch (`emdash-compare: pass (0.0s)` inside `spine.test.ts`), `#942` English arm (`acceptance-labels.test.ts:70` passes), and `#945` `Blokovi` (`labels/hr.json:7`).
- **Still reproduces:** only `acceptance-labels.test.ts:88` (`"Tekst"` vs `"Sadržaj"`, shared by `#942` and `#945`).

**Full directory run on HEAD** (`bun test --isolate --parallel=4 --timeout=180000 ./.claude/skills/dev-build-emdash/test/`, log `/tmp/emdash-conversion-p4-slotC.log`: **711 pass, 14 fail across 60 files, 584.0s wall** under concurrent load; sequential probe `/tmp/emdash-conversion-slotC.log` also caught flaky `end-offer.test.ts`):

| Cluster | Failing files & cases | Cause class & evidence |
|---|---|---|
| **A. Croatian label** | `acceptance-labels.test.ts:88` (1 fail) | **Test outdated.** Expects `"Tekst"`; `labels/hr.json:15` is `"content": "Sadržaj"` (`body` is `"Tekst"`). `28a0a570b4` updated `:70` English only. |
| **B. `script-execution` on `fixture`** | `spine.test.ts:99` (1 fail), `route-fidelity.test.ts:256` (1 fail) | **Product/gate regression or fixture drift (verify).** Both pass `emdash-compare` (`0.0s`) then fail `run-gates.ts` -> `gate-script-execution.ts` (`SCRIPT_EXECUTION_FAILED: containerGlobal=false loaderRequest=false`, `consent_update dispatch`). `simple-banner.test.ts` passes the same gate (`simple_banner` mode); `fixture` uses `external_cmp` (`inputs/analytics-config.yaml:22`). |
| **C. `previewCompare` dev vs prod** | `add-offer-publish.test.ts:337` + 5 cascading fails (6 fails) | **Harness/contract mismatch after `production-compare` (`db4d370234`/`b9f25bd1b7`/`c1278f3458`).** `scripts/add-offer.ts:843` calls `comparePages` (now enforcing production-built scripts/assets) against `offer-hub.ts`'s `astro dev` server vs production `--approved-dist` (`PREVIEW_MISMATCH` on `navigation` + `scripts`). |
| **D. Dev-server `app.css` drift** | `add-offer.test.ts:384,:501` (2 fails), `add-offer-sitemap.test.ts:21` (1 fail; already in `rest-d`!), `end-offer.test.ts:281,:287` (2 fails in seq run, passed in p4) | **Product/harness nondeterminism.** `captureRoutes` (`scripts/lib/site-capture.ts`) -> `unchanged-output.ts:1333,1347` diffs `astro dev` `/src/styles/app.css` bytes + HTML across API/file writes (`FIRST_OFFER_CHANGED` / `ended-checks.json`). Flakes even on already-wired `test:emdash-routes`. |
| **E. Media-less principal** | `import.test.ts:209` (1 fail) | **Test outdated.** Expects `receipt.principals` `[]`, receives `["01M8RA3EBBMYSKKP44VHYV8BDA"]`. `fill-local.ts:413-441` (`cfc1c00923`) now unconditionally `PUT`+`publish`es every entry via authenticated dev-bypass token even with 0 media, stamping a principal on every filled package. |
| **F. Root-routes prod crawl** | `crawl-compare.test.ts:771` (1 fail) | **Product or fixture regression (verify).** `fixture-root-routes` with `--offer-slug spring-sale` exits 1 in `crawl-compare.ts` (other `crawl-compare.test.ts` cases pass). |

## 2. Structural change under Signposts 1a, 2a, 3a

**Caller audit (`rg --hidden` excluding `issues/`, `learnings/`):** zero callers outside `package.json` for any of the six subset scripts (`test:static-parity`, `test:emdash-routes`, `test:emdash-launch`, `test:emdash-upgrade`, `test:emdash-offer-join`, `test:emdash-content-fixes`).

- **One directory script:** keep `test:emdash-conversion` as a pure single `bun test` command (no `&&`):
  `bun test --isolate --parallel=4 --timeout=180000 ./.claude/skills/dev-build-emdash/test/`
- **Delete all 6 subset copies:**
  - `test:static-parity` (remove from `framework:verify:rest-c`) and `test:emdash-routes` (remove from `framework:verify:rest-d`). `verify-aliases.test.ts:581-624` (`fileCoveredScripts`) automatically permits retiring both once `test:emdash-conversion` covers their files in `framework:verify`.
  - `test:emdash-launch`, `test:emdash-upgrade`, `test:emdash-offer-join`.
  - `test:emdash-content-fixes` — **first** move its trailing `bun ./.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts --self-test` (currently passes) into a `.test.ts` case inside `.claude/skills/dev-build-emdash/test/` so coverage is preserved without adding `&&` to `test:emdash-conversion`.
- **Keep distinct non-subset scripts:** `test:e2e:emdash-conversion` (Playwright spec; `e2e.spec.ts:18` skips under Bun), `spine:emdash` (CLI), and other-skill scripts `test:emdash-kit` / `test:emdash-fleet`.
- **Placement in `framework:verify:core` & measured runtime:**
  - Summed test duration across 59 files is **2122.9s** (top 8 heavy files sum 1572s: `crawl-compare` 339s, `end-offer` 308s, `add-offer-publish` 205s, `import` 176s, `add-offer` 168s, `static-parity` 130s, `first-boot` 124s, `fill-local` 123s). Sequential `--isolate` takes ~15–25m (1488s in `emdash-base-red`). With `--parallel=4`, measured wall time was **584.0s** under 3 concurrent agent runs (~300–450s unloaded), vs current `framework:verify` baseline **383s normal / 475s slow** (`issues/verify-runs.jsonl`, 2026-11-30).
  - Place `test:emdash-conversion` **directly as a parallel member of `framework:verify:core`** (NOT inside sequential `rest-a..d`, which would add 5–10m onto the critical path).
- **Isolation & port audit:**
  - **Conflict found:** `spine.test.ts:12` hardcodes `BLEPSIS_RUNTIME_DIR ??= path.join(os.tmpdir(), "bc-sp")` without `mintBrowserRuntime` and without pairing `CDP_PROFILE_DIR` — collides with concurrent worktrees/lanes (observed `/tmp/bc-sp` stamped by multiple runs). `simple-banner.test.ts:45-49` and `route-fidelity.test.ts:89-100` already use isolated `mintBrowserRuntime` + paired `CDP_PROFILE_DIR`.
  - **Clean:** no fixed HTTP `listen(port)` calls (all use `freePort()`/`listen(0)`); `test/live/cache-proof-live.test.ts` is pure offline unit logic; `e2e.spec.ts:18` safely skips under Bun.

## 3. Material forks

1. **F1 — Offer-hub dev server vs production parity (Clusters C & D):**
   - *F1a (pick)*: Serve production-built EmDash (`buildEmdashProject` + `serveProductionEmDash`, or fix `captureRoutes`/`offer-hub` at the owning boundary so dev Vite HMR CSS churn cannot occur) in `add-offer`/`end-offer` hubs; keep `comparePages` strict.
   - *F1b*: Relax `comparePages`/`unchanged-output` to ignore dev-server Vite scripts and `/src/styles/app.css`.
   - *Risk*: F1a adds build time to offer tests; F1b silently weakens production script/CSS parity checks across EmDash and `dev-cf-workers-deploy`.
2. **F2 — `framework:verify:core` wall-time envelope:**
   - *F2a (pick)*: Wire `test:emdash-conversion` directly in `framework:verify:core` with `--isolate --parallel=4 --timeout=180000`, measure unloaded full `framework:verify`; only tune `--parallel` (3 vs 4) or deduplicate redundant `beforeAll` builds if total verify exceeds ~475s.
   - *F2b*: Split slow integration tests out of `test:emdash-conversion`.
   - *Risk*: F2a risks pushing `framework:verify` past `normal_ms` (~383s) under heavy CPU contention; F2b violates Signpost 1a by reintroducing hand-listed subset scripts (reopening the unrun-test inflow).
3. **F3 — `import.test.ts:209` zero-principal case:**
   - *F3a (pick)*: Check if any real EmDash path still exports a 0-principal package (e.g., seeded-only DB without `fill-local` API `PUT`); if yes, construct the package via that real path; if no, remove the obsolete case citing `cfc1c00923` (4a/5a).
   - *F3b*: Make `fill-local.ts` skip `PUT` when `media-plan.json` is empty.
   - *Risk*: F3b breaks `cfc1c00923`'s rerun content refresh invariant ("Seed wins").
4. **F4 — `test:e2e:emdash-conversion` (Playwright):**
   - *F4a (pick)*: Leave out of `framework:verify:core` (distinct Playwright runner, outside 1a's Bun directory scope).
   - *F4b*: Add to `rest-a` beside `test:e2e:emdash-kit`.
   - *Risk*: F4b adds Playwright time to `rest-a` without a reported failure.

## 4. Pitfalls over the work's lifetime

- **`&&` in `test:emdash-conversion` breaks `framework:rerun`:** `.claude/hooks/scripts/rerun-named-failures.ts:48` rejects any script containing `&&` from `bunTestScript`. *Removal:* invoke `verify-content-fix-receipt.ts --self-test` inside a `.test.ts` file under `dev-build-emdash/test/`.
- **Fixed `/tmp/bc-sp` blepsis dir (`spine.test.ts:12`):** races parallel verify lanes and peer worktrees. *Removal:* adopt `mintBrowserRuntime` + paired `CDP_PROFILE_DIR` + `afterAll` cleanup (`simple-banner.test.ts:45-57` pattern).
- **Patching `"Tekst"` -> `"Sadržaj"` literally in `acceptance-labels.test.ts:88`:** leaves the second copy to drift again. *Removal:* read `en.json`/`hr.json` directly (4a/5a).
- **Flaky Cluster D passing on a lucky rerun:** `end-offer.test.ts` failed sequentially and passed under `--parallel=4`. *Removal:* eliminate Vite dev-server CSS/HTML mutation at the owning boundary (F1a) and verify repeat runs.
- **`verify-aliases.test.ts` rules:** requires `./` path prefix, single reach count in `framework:verify`, zero orphaned base files. *Removal:* run `bun run test:wiring-checks` in the wiring leaf.

## 5. Proposed split into leaves

1. **`emdash-conversion-greens`** (parallel with Leaf 2):
   - Derive `acceptance-labels.test.ts` expectations from `en.json`/`hr.json` (closes `#942`/`#945`).
   - Root-cause & fix `script-execution` failure on `fixture` (`spine.test.ts`, `route-fidelity.test.ts`) + replace `/tmp/bc-sp` in `spine.test.ts:12` with `mintBrowserRuntime` + paired `CDP_PROFILE_DIR`.
   - Resolve `import.test.ts:209` (F3) and `crawl-compare.test.ts:771` (`fixture-root-routes` `--offer-slug`).
2. **`emdash-offer-harness-parity`** (parallel with Leaf 1):
   - Resolve Cluster C (`add-offer-publish.test.ts` `previewCompare`) and Cluster D (`add-offer.test.ts`, `add-offer-sitemap.test.ts`, `end-offer.test.ts` `app.css` dev-server drift) at the owning boundary (F1).
3. **`emdash-verify-lane-wire`** (depends on Leaves 1 & 2):
   - Wrap `verify-content-fix-receipt.ts --self-test` in a `.test.ts` file under `dev-build-emdash/test/`.
   - Update `test:emdash-conversion` (`--isolate --parallel=4 --timeout=180000`), delete the 6 subset scripts, remove `test:static-parity`/`test:emdash-routes` from `rest-c`/`rest-d`, add `test:emdash-conversion` directly to `framework:verify:core`.
   - Prove `test:wiring-checks`, `framework:rerun` dry/targeted resolution, green `test:emdash-conversion`, and unloaded `framework:verify` wall time.

## 6. Reports to close now as delivered

- **`#943`**: delivered by `666e0afe8f` (`unit/block-mapping.test.ts` 16/16 pass on `01b06a57e2`).
- **`#944`**: delivered by `666e0afe8f` (`build-seed.test.ts` 19/19 pass on `01b06a57e2`).
- **`#946`**: delivered by `666e0afe8f` (`build-seed.test.ts` `LOSSY_MARKDOWN` & `METADATA_IN_CONTENT` pass on `01b06a57e2`).
- **`#947`**: delivered by `b9f25bd1b7` (`normalize.ts:120-121`, `compare.ts:12-26`; `crawl-compare` island checks & `spine.test.ts` `emdash-compare` pass on `01b06a57e2`).
- **`#941`**: original crawl-compare headings mismatch delivered by `666e0afe8f` (`emdash-compare: pass (0.0s)` on `01b06a57e2`); close as delivered, with the newly exposed `script-execution` failure in `spine.test.ts` tracked in Leaf 1.
- *Keep open until Leaf 1 lands:* `#942` and `#945` (both reduce to `acceptance-labels.test.ts:88`; `#942` English arm delivered by `28a0a570b4`, `#945` `Blokovi` by `666e0afe8f`).
