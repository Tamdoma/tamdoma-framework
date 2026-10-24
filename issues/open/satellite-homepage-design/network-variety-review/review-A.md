# Review A — network-variety-review

Base: `ebd5e74a781fbcd527742c82c00906c37f192e26`. Reviewed head: `bb1b95baf837fcad5678d1df1e1b5839b9930ba7`.

## Verification evidence

- `akrogon verify` → `verify leaf 36df83e95: green` (`implementation/check-cheap-1792778230908-2794392.log`); head since gained only the trailer-only `Test-Change` citation commit `bb1b95baf`, which the move guard accepted.
- All five done criteria green on head via `crit2-schema` (31/31), `crit1345-fixtures` (5/5 prep), `crit34-verify` (all verify cases incl. request/blocked/merge/acceptance/STATUS and four halt codes), `crit3-designprep` (30/30).
- Walked every file in `git diff ebd5e74a7..HEAD` against plan D1–D18 and the brief; checked the peer-capture staleness path, request consumption in `design-prep.ts`, the resume path keeping the stored variety unit, the inventory `existsSync` filter, and `currentCaptureHash` covering `findings.sites` (siteIds = all config sites).

## Fixes

None found. The U4 worker deviations the report lists are consistent with the tests and `design-prep.test.ts`; the doc gaps it flagged were repaired in `36df83e95`.

## Nits

- N1. The request-manifest variety `spec_path` is `08-review/variety-spec.json` (outdir-relative) while site units' `spec_path` is repo-rooted `seo/satellite-network/<net>/...`. Consequence today: none — designed networks always take the `_dispatch-manifest.yaml` emit path, so nothing resolves the request's variety spec_path; a reader could misresolve it later. Deferred: pinned by the fixture's `variety.spec_path` assertion, both resolved forms exist on disk.
- N2. Acceptance `build_record_hash` copies `review.build_record_hash` (hash at review time) rather than hashing `05-design-system/build-record.json` at verify time. Consequence today: none — the capture-freshness gate already halts verify when the build moved since review, so the two are equal on the only path that writes.
- N3. `parseVarietyFindings` requires every `capture_manifest_hashes` key to be in `sites` but not the reverse; a site missing its hash entry halts `VARIETY_FINDINGS_STALE` (undefined vs current hash) rather than `INVALID`. Same halt family, loud either way; the writer always emits all.
- N4. A `findings.sites` member not in config halts `VARIETY_FINDINGS_STALE` with a misleading `undefined !== <hash>` comparison rather than a coverage/invalid code. Same halt family, blocked either way.
- N5. `mergeSites` only includes designed sites; an undesigned site named in a `same_design` pair holds implicit allowance and can be picked, receiving `design-review-request.json` without a manifest. Deliberate reading of "undesigned = 0 used" and the desirable outcome (redesign the copy); design-prep treats a missing manifest as revision 0. Noted so B can weigh it.
- N6. `DESIGN_REVIEW_REQUEST_SCHEMA` lacks `additionalProperties` and item types; consumers parse the file anyway. Documentation surface only.

## Verdict

`nits` — all five done criteria proven on the reviewed head, `akrogon verify` green, no Fix-grade defect.
