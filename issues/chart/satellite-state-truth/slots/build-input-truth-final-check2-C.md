# Final-shape check 2: satellite-state-truth / build-input-truth (slot C)

Two defects in items 1–2 against HEAD (`cd021adb3d`); items 3 and 6 hold with no defect.

### 1. Item 1 — Exporting `siteUrlFor` from `render-sites.ts` creates a circular import and still crashes `run-fixtures.ts`

- **Circular import & heavy graph:** `dev-render-satellite/scripts/render-sites.ts` (`:62-70`) already imports `test-audit-satellite-network/scripts/audit-core.ts`. Having `audit-core.ts` import `siteUrlFor` from `render-sites.ts` creates a direct module cycle (`audit-core.ts` ↔ `render-sites.ts`) and loads the full renderer graph into `audit-core.ts` and `prepare-rendered-review.ts` (reversing `3caa52db1d`). **Fix:** Place `siteUrlFor` in `domain-purchase-core.ts` (beside `siteAddress`) or `build-record.ts`.
- **Fixture crash still unaddressed:** `render-sites.ts` `siteUrlFor` (`:181`) delegates to `domain-purchase-core.ts` `siteAddress` (`:381`) → `effectiveSiteDomain` (`:373`, unguarded `config.per_site_overrides.find(...)`). `audit-core.ts` `AuditConfig` (`:131`) types `per_site_overrides?` as optional, and `test-audit-satellite-network/test/run-fixtures.ts` `writeBaseConfig` (`:454-482`) omits `per_site_overrides` and `sites[].domain` while `ledgerSiteRow` (`:419`) sets `domain: null`. Calling `siteUrlFor` in `audit-core.ts` `verifyPayloadFreshness` will throw `TypeError` on `run-fixtures.ts` network-comparison cases unless `effectiveSiteDomain` guards `config.per_site_overrides ?? []` and `run-fixtures.ts` seeds site domains matching `writeRendererArtifacts` (`:813`).

### 2. Item 2 — `{ distMatches, changedInputs }` omits `record` and `distHash` needed by approval and deploy

- **Evidence:** `admin-satellite-approve/scripts/resolve-gate.ts` `assertReviewedBuilds` (`:111-113`) needs `record.dist_tree_hash` and `currentHash` to compare against `recordedHash`/`auditedHash` and format `SATELLITE_APPROVAL_DIST_STALE`; `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` `assertRendererBuildFresh` (`:74-82`) compares `recordedHash !== distHash` and returns `distHash`.
- **Consequence:** Omitting `record` and `distHash` forces both callers to duplicate `parseBuildRecord` and `treeHash(dist)` inline. Return `{ record, distHash, distMatches, changedInputs }`.
