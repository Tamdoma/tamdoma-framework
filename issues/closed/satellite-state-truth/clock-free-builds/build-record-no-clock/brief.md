# Brief: build-record-no-clock

## What

`built_at` is deleted from the satellite `BuildRecord` type, from `build-record.schema.json` (property and `required`) and from `parseBuildRecord`. `render-sites.ts`, `run-satellite-cadence-capture.ts` and `regenerate-fixture.ts` stop writing it, and test literals drop it. `writeBuildRecord` is unchanged. Build time keeps its one home in the ledger `site-render` phase log. The website `.build-published.json` is out of scope.

## Why

#860, second half: every render writes `built_at` from the clock into `07-build/build-record.json`, and the file hash keys review freshness, the capture manifest, the request fingerprint, the audit payload, approval's gate intent, reject and deploy. An identical rebuild therefore marks every rendered review stale and pays for a new review. No code reads `built_at`.

## Done-criteria

1. One fixture network rendered twice at different clocks with unchanged inputs leaves every site's `07-build/build-record.json` byte-identical and every site's `reviewFreshness` `fresh`. Proof: own test, failing before the change.
2. A build record on disk that still carries `built_at` parses through `parseBuildRecord`. Proof: own test.
3. No committed build record, review record or recording changes. Proof: the diff. (B)
