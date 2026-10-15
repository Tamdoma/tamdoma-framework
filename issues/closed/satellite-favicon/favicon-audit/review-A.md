# Review A: favicon-audit

- Base: `6b835b104` (origin/main)
- Reviewed head: `14b0e857a`
- Diff: `origin/main...HEAD`, 16 files, +1057/-134

## Verification evidence

- `akrogon run-check --name verify` (flock install + guard own-modules + framework:verify) at `cd59d9caa`: green, 0 `(fail)`, rest-a/rest-b/selftest/cheap all pass; log `implementation/check-verify-1791994355482-198023.log`. Head `14b0e857a` differs by docs-only `quickref.md`; `skills:scan` and `sections:scan` rerun after it: compliant, 0 violations.
- Leaf suites inside that verify: `test:audit-satellite-network` 0 fail (147 fixture cases incl. every new FAVICON_* case), `test:render-satellite` 0 fail, `test:satellite-fixture-network` RENDERED_PAIRS PASS.
- Prior flaky red `test:emdash-kit` cold-install resolved by comparison record `implementation/compare-verify-emdash-kit.yaml` (known-red on base `adee5774a`); green on this head inside verify.

## Judgment against plan and brief

- D1–D9 implemented as planned. `verifyFavicon` takes `siteId` (noted in plan D5); draw failure maps to `FAVICON_RECORD_MISMATCH`, not the `FAVICON_RENDER_FAILED` the plan's interface list names — design's "any failure throws FAVICON_RECORD_MISMATCH" wins.
- Held set = configured sites minus ledger `current_state === 'archived'` plus unledgered config sites; payload matching by `inferSiteRootFromPayloadPath`, all paths resolved absolute; archived payload paths dropped before any read (c7, c8).
- Order holds: preflight (no site-artifact reads in network-comparison mode) → `auditContract` (0.3.0 → AUDIT_CONTRACT_REFUSED before site reads, c9) → `MISSING_INPUTS network_root` → held-set payload/record scan → `MISSING_INPUTS payload_paths` → reads/freshness/QA → `assertUniqueFavicons` before `minSites` skip (c2–c4, c8).
- Schema: `_schema_version` enum gains 3.2.0; allOf arm requires `favicon` + `favicon_assignment_hash` at 3.2.0; enum-owner table pins the conditional pointer; `PayloadFavicon` declared after `Payload` deliberately (comment cites the lazy-match reason).
- render-sites and verify-rendered-review pass the full held set without the existence filter (D6).
- Docs: `network-comparison.md` (5 network codes), `per-site.md` (RECORD_MISMATCH), `run-network-comparison.ts` header, `kit/quickref.md` halt table. No AREA.md touched; none needed.
- Criterion coverage in run-fixtures: c2/c3 name sites + mark/hash at two sizes; c4 covers no-record, pre-3.2.0 payload, no-path and missing-file; c5 covers all six negative branches incl. non-home page; c6 STALE on record-only edit; c7 archived exclusion incl. listed-but-deleted path; c8 network_root required/absolute/relative; c9 refusal before artifact reads.

## Fixes

None.

## Nits

- N1 `assertUniqueFavicons` uses `sites.indexOf(site)` (identity lookup, O(n²)) where an indexed loop suffices. No consequence today (held sets are small); deferred — a map refactor is churn without a bug it fixes.
- N2 plan.md's "Needed interfaces" lists `FAVICON_RENDER_FAILED` as a new halt code; implementation emits `FAVICON_RECORD_MISMATCH` for draw failures per the design. Doc-drift only; promoting would need a consumer of the distinct code, which nothing has.

## Operator actions

None.

## Verdict

ready
