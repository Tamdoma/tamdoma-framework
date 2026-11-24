# build-input-truth proposed final shape (A's pick under full autopilot), 2026-11-23

One batch: every mechanism or contract correction from A's pick after the merge and rebuttals. Corrections against the merged notes are marked [corr].

## Q1 (#860) finalize writes no clock

- Writers stop stamping: `finalize-network.ts` placed rows and the top-level `refusals.json` stamp; `assemble-page.ts` placed rows and its `priorTimestamps` map; `verify-network.ts` `isoNow` row stamp. Local types drop the member.
- `weave-manifest.schema.json` `$defs.placed_dilutor_url` and `refusals.schema.json` drop `iso_timestamp` from `required` and keep it a declared optional property (both schemas validate on read, so files on disk and committed recordings stay valid; 8a).
- Finalize writes its three per-site files with its own existing `atomicWriteIfChanged`. [corr] `assemble-page.ts` and `verify-network.ts` keep `atomicWrite`: assemble runs only on a body change and reorders `pages`, verify writes only inside an applied swap (B RB2).
- `contract-test.ts` stops requiring the stamp; `finalize-network.test.ts` stamp assertions are replaced by the done-criterion proof.
- Done-criterion: on one fixture network, finalize run twice with no content change leaves every site's `weave-manifest.json`, `refusals.json` and `refusals-explained.md` byte-identical and the `weave_manifest` input hash unchanged; after an edit to one site's page, only that site's outputs and hash change. No committed recording changes.
- Leaf `finalize-no-clock`. No dependency.

## Q3 the build record writes no clock

- [corr] `built_at` is deleted from the satellite `BuildRecord` type, from `build-record.schema.json` (`required` and the property) and from the `requireString` in `parseBuildRecord` (B RB1: the schema validates on write only, its sole user is `writeBuildRecord`; `parseBuildRecord` copies named keys, so records on disk that still carry `built_at` parse). A stray stamp then fails type-check and the write-time schema check.
- The three writers stop writing it: `render-sites.ts`, `run-satellite-cadence-capture.ts`, `regenerate-fixture.ts`. Test helper literals drop it. Build time keeps its one home in the ledger `site-render` phase log.
- `writeBuildRecord` is unchanged (no write-if-changed; no consumer keys on mtime).
- The website `.build-published.json` `built_at` is out of scope.
- Done-criterion: one fixture network rendered twice at different clocks with unchanged inputs leaves every `site-build-record.json` byte-identical and every site's `reviewFreshness` `fresh`. No committed record, review record or recording changes.
- Leaf `build-record-no-clock`. No dependency.

## Q2 (#861) one build freshness rule before the review spend

- [corr] One shared function in `build-record.ts`, e.g. `buildFreshness(siteRoot, siteUrl)`, returning the list of reasons, empty when fresh: the record parses, `record.dist_tree_hash` equals the current dist tree hash, and `staleBuildInputs` is empty. It holds no ledger leg: approval and deploy keep their ledger `site-render` `output_hash` comparison and approval its audited-dist comparison inline, since they own those receipts (C rebuttal 1: the comparison and prep test cases carry no `site-render` entries; a caller-supplied optional ledger hash would be a mode flag). Approval (`resolve-gate.ts` `assertReviewedBuilds`) and deploy (preflight `assertRendererBuildFresh`, `run-network.ts`) replace their inline dist-equals-record and `staleBuildInputs` calls with it and keep their own halt codes.
- [corr] One site URL source: the exported `siteAddress` (`domain-purchase-core.ts`, already used by `render-sites.ts`) replaces the three reader copies (approve `rendererSiteUrl`, preflight, `run-network.ts`) (C rebuttal 1; B and C agreed one source).
- Callers added: `audit-core.ts` `verifyPayloadFreshness` per held site (covers the `render-sites.ts` network-build exit, `verify-rendered-review.ts` `rerunComparison` and readiness), and `prepare-rendered-review.ts` before capture. Halt `BUILD_INPUTS_STALE` names every stale site with its reasons and the route (re-enter `network-build` for those sites).
- [corr] `runNetworkComparisonStrict` removes `network-deploy-readiness.json` (`rmSync` with `force`) right after resolving `networkDir`, before any check, as `verify-rendered-review.ts` does for `repairs.json`, so a halted run leaves no earlier `pass` on disk (B finding, C rebuttal 3 on placement).
- Test seed helpers compute `input_hashes` with `currentBuildInputHashes` (`run-fixtures.ts` `writeRendererArtifacts`, `rendered-pairs-test.ts`, the `satellite-review-spine.test.ts` staged case); the spine case expecting `SITE_REVIEW_STALE` on a `site.css` drift is re-pointed at the halt that now fires first. No paid re-record.
- Archived scope: charting probe whether approval's `config.sites` loop ever reaches an archived site that the comparison skips; if so, the leaf uses the comparison's held-site set for approval's freshness loop (open for the plan otherwise).
- Done-criteria: (1) a built network where one site's hashed input changed after its build halts at network-build and at review-prep naming that site and key, and leaves no readiness file; (2) a fresh network passes both and writes readiness `pass`; (3) approval and deploy refuse the same stale case with their existing halt codes through the shared function.
- [corr] Order: no `blocked-by` on `finalize-no-clock`. Q2 alone moves approval's refusal to the network-build exit; with the default all-site render after finalize the check passes; only a caller-chosen subset is stopped, which approval refuses today (B RB3). Recommended landing order Q1, Q3, Q2 is stated in the handoff review. Standing dissent C: a real dependency, because a partial rebuild after finalize halts network-build until Q1 lands.
- Leaf `one-build-freshness-rule`.

## Recorded only

- Whether `weave_manifest` belongs in the input keys at all (B); payload `link_plan_hash`/`persona_hash` duplicates (B); identical-rebuild per-site re-audit rewriting `08-audit/deploy-readiness.json` (C); `verify-network.ts` `verified_at` rides a real swap (C conceded).
