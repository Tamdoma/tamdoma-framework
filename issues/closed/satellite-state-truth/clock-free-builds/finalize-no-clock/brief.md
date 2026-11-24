# Brief: finalize-no-clock

## What

`finalize-network.ts`, `assemble-page.ts` and `verify-network.ts` stop writing `iso_timestamp`: no placed-row stamp, no `refusals.json` top-level stamp, no `priorTimestamps` map, no `isoNow` row stamp; local types drop the member. `weave-manifest.schema.json` `$defs.placed_dilutor_url` drops `iso_timestamp` from `required` and keeps it a declared optional property. `refusals.schema.json` deletes it. Finalize writes each site's `weave-manifest.json`, `refusals.json` and `refusals-explained.md` with its existing `atomicWriteIfChanged`. `contract-test.ts` stops requiring the stamp, and the stamp assertions in `finalize-network.test.ts` are replaced by the proof of criterion 1.

## Why

#860: finalize takes one clock value per run and writes it into every affected site's `weave-manifest.json`, which `currentBuildInputHashes` hashes raw as the `weave_manifest` build input. With no open update cycle every config site is affected, so any finalize makes every site's build stale and forces a full rebuild and re-review. No code reads the stamp. Removing it removes the churn; guarding the hash would keep it.

## Done-criteria

1. On one fixture network, finalize run twice with no content change leaves every site's `weave-manifest.json`, `refusals.json` and `refusals-explained.md` byte-identical and its `weave_manifest` input hash unchanged. Proof: own test, failing before the change.
2. After one site's page is re-assembled through `assemble-page.ts` from a changed body between the two runs, no other site's files or `weave_manifest` hash change. Proof: own test. (B)
3. Committed recordings and committed `weave-manifest.json` files that still carry `iso_timestamp` validate against `weave-manifest.schema.json` on read, and no committed recording changes. Proof: own test and the diff. (B)
