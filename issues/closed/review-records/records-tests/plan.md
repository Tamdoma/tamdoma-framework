# Plan: records-tests

Rewrite `.claude/skills/_shared/libraries/satellite-review-records.test.ts` to the P1-only record contract that dcf95e7bf8 (2026-10-27) left in `satellite-review-records.ts`, `site-review.schema.json` and `site-design.ts`. One owned file; no production change.

## Decisions

- **D1**: Drop `p2` from the `review` base fixture and delete every case and helper of the removed behaviors (`assignment` finding kind + `profile` field, `p2[0].page_kind` rejection, peer-manifest freshness via `compared_with`). Reason: dcf95e7bf8 removed them on purpose; no producer emits them. Locked by design map-locks Q1.
- **D2**: The 8 `unknown kind "assignment"` cases collapse into one kept rejection case, `parseSiteReviewValue refuses the removed assignment finding kind as unknown`. Answers design "Open for the plan" #1: it names `assignment` specifically so a regression re-accepting the removed kind fails here; the existing `bogus`-kind case stays as the generic unknown-kind refusal.
- **D3**: New case `writeSiteReview refuses a record carrying the removed p2 field`. The current `SiteReview` record carries no `profile` field under another name (answers design "Open for the plan" #2), and `p2` rejection moved from the parser's page-kind check to the schema's `additionalProperties: false`, exercised at the write boundary through `writeSiteReview`.
- **D4**: Add the three packaged-site freshness cases `makeSite` never built: bound-to-live-package reads fresh, package-byte drift reads stale, capture manifest without `site_package_hash` reads stale. Async and sync twins are asserted in each case. Reason: criterion 2 names "site package" among the freshness inputs a deleted/rewritten case covered; `all-kind-review.test.ts` covers the drifted-hash case for the audit lane but this file covers the record contract directly.
- **D5**: Proof command is `bun test --isolate ./.claude/skills/_shared/libraries/satellite-review-records.test.ts`, the leaf's own suite (test wiring 4a): no `package.json` script is added; row N4 keeps that as the operator's pending late item.
- **D6**: No site package in `makeSite`; packaged sites come from `makePackagedSite` which writes `05-design-system/site-design/{manifest.json,site.css}` and binds `site_package_hash` via the real `sitePackageHash` — the same hash `sitePackageHashSync` produces, so both twins agree.

## Read first

- `leaf/brief.md`, `leaf/design.md` — done-criteria and locked map-locks decisions.
- `.claude/skills/_shared/libraries/satellite-review-records.test.ts` — the file being rewritten.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — contract under test (unchanged).
- `.claude/skills/_shared/libraries/site-review.schema.json` — `additionalProperties: false`, P1-only `findings.kind` enum.
- `.claude/skills/_shared/libraries/site-design.ts` (`SITE_PACKAGE_DIR`, `hasSitePackage`, `sitePackageHash`/`Sync`) — package fixture surface.
- `git show dcf95e7bf8` — evidence for every deletion reason.
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — sibling coverage pattern for package staleness (minimal package manifest shape).
- `learnings/LESSONS.md` — no applicable active lesson for this repair.

## Interfaces needed (all existing)

`parseSiteReview`, `parseSiteReviewValue`, `writeSiteReview`, `siteReviewPath`, `reviewFreshness`, `reviewFreshnessSync`, `ReviewRecordHalt`, types `SiteReview`/`ReviewResult`/`ReviewFinding`/`P1Result` from `./satellite-review-records`; `SITE_PACKAGE_DIR`, `sitePackageHash` from `./site-design`; `buildRecordPath` from `./build-record`; `treeHash` from `./tree-hash`. No new interface, no new proof machinery — the bun:test runner exists at `AKROGON_BASE`.

## File/criterion checklist

### Wave 1 (serial-solo: exactly one unit, so A implements the plan itself, no workers)

**Unit U1 — rewrite `satellite-review-records.test.ts` to the P1-only contract.**

- Owns: `.claude/skills/_shared/libraries/satellite-review-records.test.ts` (only file).
- Shared test resources: none (tmp dirs only). Depends on: nothing.
- Deleted cases, each named with reason dcf95e7bf8 for `implementation/report.md`:
  - `parseSiteReviewValue accepts an assignment finding carrying a complete profile` — kind removed.
  - `parseSiteReviewValue refuses a judged fail missing or invalid in %s` (test.each, 7 rows) — profile contract removed with the kind.
  - `parseSiteReviewValue refuses a profile finding naming no failed p2 entry` — p2/profile removed.
  - `writeSiteReview round-trips a profile finding through parseSiteReview` — profile removed.
  - `parseSiteReview halts SITE_REVIEW_INVALID on an unknown page_kind` — `p2[0].page_kind` field removed; replaced by D3's write-schema `p2` refusal.
  - `reviewFreshness is fresh/stale … compared peer …` (4 cases) + `makeNetwork`, `reviewComparing`, `failedReviewComparing` — peer freshness removed.
- Rewritten/kept cases: everything else, with `p2` dropped from `review`.
- New cases: D2, D3 and the three D4 package cases.
- Docs: none — no agent or human doc references this test file's case names; `docs/reference-index.md` and `.claude/skills/AREA.md` are untouched.

### Done-criterion proofs

| # | Criterion | Observation (real boundary, before → after) | Command | Size | Rerun trigger |
|---|-----------|----------------------------------------------|---------|------|---------------|
| 1 | Suite by path exits 0; no case expects `p2`/`assignment` acceptance | `bun test` runner on the rewritten file. Before: 23 of 42 fail (charting R1). After: 32 pass, 0 fail; new cases assert rejection of `p2` and `assignment`, none expects acceptance. Catches: a regression restoring the removed record fields or breaking any kept contract | `bun test --isolate ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` | seconds | any diff to `satellite-review-records.ts`, its schema, `site-design.ts` package-hash logic, or the test file |
| 2 | Behaviors the module still has stay exercised by a passing case | Same suite: own-hash freshness (build/dist/capture × pass/fail × async/sync), packaged-site freshness (bound/drift/unbound), round-trip, unknown-kind, schema rejection at write boundary, envelope parse — all passing at leaf head. Catches: coverage silently deleted with the removed-behavior cases | same as above | seconds | same as above; the deleted-case list above is the report's accounting |

Condition checks beside the criteria:

- **D4 condition "package drift or unbound capture must read stale"**: violation shown red at planning — temporarily removed the `hasSitePackage`/`sitePackageHash` guard in both `reviewFreshness` and `reviewFreshnessSync`; the drift and unbound cases each failed (`check red-package-guard: 1`, `implementation/check-red-package-guard-1794486277012-964410.log`); edit discarded. Fresh-bound case stays green under the violation because `freshnessFromHashes` is independent.
- **D3 condition "a `p2` field must be refused at the write boundary"**: violation shown red — removed `additionalProperties: false` from `site-review.schema.json`; `writeSiteReview` accepted the legacy record and the case failed (`check red-schema-additional: 1`, `implementation/check-red-schema-additional-1794486283218-967196.log`); edit discarded.
- **D2 condition "kind `assignment` must be refused"**: violation shown red — temporarily accepted `kind === "assignment"` in `parseFinding`; the case failed (`check red-assignment-kind: 1`, `implementation/check-red-assignment-kind-1794486294298-970586.log`); edit discarded.
- **Criterion-1 condition "no case expects a `p2`/`assignment` acceptance"**: verified by construction plus the suite green at leaf head — any such expectation would fail against the current contract (before-state evidence: charting proof R1, 23/42 fail).
- **Sync/async twin agreement (D6)**: each package case asserts `reviewFreshness` and `reviewFreshnessSync`; a drift where the twins diverge fails the case in the same run.

### Verification summary

- Green at leaf head `26510a19b`: `check review-records-suite-rewritten: 0`, 32 pass / 0 fail (`implementation/check-review-records-suite-rewritten-1794486246849-952175.log`).
- Reds shown at planning: `red-package-guard` (2 fails), `red-schema-additional` (1 fail), `red-assignment-kind` (1 fail) — logs cited above.
- Test commit: `26510a19b test(review-records): rewrite satellite-review-records cases to the P1-only record contract` (carries `Test-Change` trailer for the added cases).

## Open limitations

- The file still runs in no `package.json` script; row N4's pending late item (wire library tests into `test:audit-satellite-network`) is the operator's, explicitly excluded by the design.
- `p2_coverage` in the envelope stays: it is the envelope's own contract (`parseReviewEnvelope`), unrelated to the removed site-record `p2`.

## Notes for review

- Brief vs design: no conflict. Brief's criterion-2 list "own-site freshness over build, dist and capture hashes and site package" is taken at face value; D4 adds the missing package cases rather than relying on `all-kind-review.test.ts` alone.

## Count lines

No grants, paid launches or env values in this leaf — no `grants[]` entries, `env_names: []` on `akrogon status`, and every check ran through `akrogon run-check` as recorded above.
