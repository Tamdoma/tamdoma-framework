# Crawl outcome (#952)

## Question

1. What does a crawl that reached no URL report? 2a manifest `status` derived from internal_all.csv (`failed` when no row has an HTTP status), `latest.json` unmoved, `pull` and `resolve` return `ok: false`, same rule for list and skip-crawl, no doctor step (recommended) · 2b 2a plus a remote DNS/HTTP doctor step · 2c only C2 prose.

### Carries

- Signposts (forks/signposts.md `## Taken`): 4a, 5a (outcome check before any preflight step), 6a, 7a. Needs N1 pending and conditional: unused under 2a.

## Findings

- Reproduced on main 01b06a57e2 by read (A,B,C): `writeManifest` hard-codes `status: 'complete'` (type `CrawlManifest.status: 'complete'`); `summarizeCrawl` sets `url_count` to the row count of internal_all.csv (a status-0 row counts); `commands/pull.ts` and `commands/resolve.ts` return `ok: true` after `executeCrawlAndFetch`; `executeCrawlAndFetch` writes `latest.json` for every crawl with `crawl_list === null`; `runDoctorChecks` has no DNS/HTTP step.
- Consumer evidence (read-only, signpost 7a): `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/seo/buffaloexterminators-com/crawls/2026-11-30T22-04-26Z-00e21a45` and `...22-06-09Z-c1425477` manifests say `status: complete, url_count: 1`; each export has one row `https://buffaloexterminators.com/`, Status Code `0`, Status `Name Not Resolved`. `2026-12-01T07-10-18Z-9aa5cd02` (after the DNS repair): 236 rows, all with an HTTP status.
- Readers already refusing non-complete: `ingest-spider-findings.ts`, `build-redirect-inventory.ts`, `generate-internal-all-robert-fixture.ts`, `spider-findings-ingest.md` (B,C). No `CRAWL_FAILED` code exists; C2 in `test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` checks file presence and leaves failure to the agent (A,B,C).
- Runner: `integrations/_runner.ts` sets `process.exitCode = 1` when `result.ok === false` (A, C).
- Parser: `parseInternalAllCsv` already exists in `integrations/pagespeed/shared.ts` (BOM strip, quoted fields) and reads the same file; pagespeed already imports `../seo-spider/shared` (A). B preferred `.claude/skills/_shared/libraries/parse-csv.ts`, C a local reader; both rejected a third parser.
- Spider tests on main: 57 pass (direct/check-sc-spider-tests-1796116901732-2565862.log). `seo-spider.test.ts` asserts a hand-copied `status: 'complete'` (B).
- Merged notes: slots/map-merged.md. Rebuttals: slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

### Charting proofs

- P3 (free): the Screaming Frog export marks an unreached URL with Status Code `0` and a reached one with an HTTP code. Command: `bun -e` with `parseInternalAllCsv` over the three consumer exports above, run 2026-12-01 on framework 01b06a57e2, identity: local read of the consumer checkout. Result: failed runs `rows 1 reached 0` (`["https://buffaloexterminators.com/","0","Name Not Resolved"]`); good run `rows 236 reached 236`. Cleanup: none (read-only). Limits: one site and one failure cause (DNS); timeouts and refused connections not observed.
- P4 (free): runner exit mapping by read of `integrations/_runner.ts` `import.meta.main` block (`result.ok === false` → exit code 1). Limits: code read, not a run.

## Taken

A's pick under Full autopilot, not operator words.

- 2a. `summarizeCrawl` reads internal_all.csv's `Status Code` column with `parseInternalAllCsv`, moved into `integrations/seo-spider/shared.ts` (the producer of the file) and imported by pagespeed; manifest `status` is `complete` when at least one row has an HTTP status (a numeric code of 100 or more) and `failed` otherwise (missing file, zero rows, or all status 0), with a non-blank `failure_reason` on `failed`; on `failed`, `latest.json` is not written and `pull` and `resolve` return `ok: false` with the manifest path, so the runner exits 1; the run directory stays as evidence; the same rule holds for `--list` and `--skip-crawl`; C2 reads the pull result and states no rule of its own; no doctor step. Reason: signpost 5a (success derived from the result, outcome check before any preflight step), operator values (no code stacked on code, one owner), and the existing readers already halt on non-complete.
- Rejected: 2b (needs N1, adds a preflight step for a failure the outcome now reports, and misses DNS breaking between doctor and pull); 2c (leaves `ok: true` wrong for every caller); throw before writing (loses evidence); flip `ok` only (latest points at a failed crawl); `no_response` vocabulary (misdescribes a missing export); a share-of-failed-rows threshold (no named source); a new local parser or a skills-tree import (the integration-layer parser for this file already exists).
- Binding avoidance mechanisms: the failing case uses the recorded consumer export (one status-0 row) as a committed fixture; the expected status in tests comes from the fixture export, not a hand-copied value; `countCsvRows` stays for the other files' row counts.
- Consultants: B 2a (accepted uniform rule and `failed`; parser source differed), C 2a. Needs N1 stays pending and unused; the doctor step is cut, landing: Off route.
- Correction 2026-12-01 (A's, from leaf review slots/leaves-review-B.md B5-B10 and leaves-review-C.md): a zero-byte export and an export without a `Status Code` column are also `failed` with a named reason, decided without a broad catch; `--list` and `--skip-crawl` failing cases are done-criteria; the failed consumer export is committed verbatim (its only client value is the public host already named in #952); stub exports in existing tests gain a reachable row rather than a loosened expectation; the spider README's `latest.json` sentence is owned by the leaf.
