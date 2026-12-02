# Design: spider-derived-crawl-status

## Binding decisions, verbatim

Source: issues/chart/small-contract-fixes/forks/signposts.md (copy; original in issues/chart/emdash-suite-truth/forks/signposts.md) and forks/crawl-outcome.md, A's picks under Full autopilot 2026-12-01 (operator door message: "Full autopilot mode, even the signposts"), not operator words.

### Signposts (applicable questions and picks)

4. When a test and the product disagree, which is truth? Taken 4a: the current product contract (kit block-map, label catalogs, schema) unless evidence shows real client data regressed; tests read that source instead of hand-copied arrays; input fixtures follow the producer's shape. Rejected 4b (the old tests).
5. Fix shape? Taken 5a: fix at the owning boundary and remove the second copy: success is derived from the result, a missing required input halts with a typed error where it enters, a script finds what it needs from its own inputs, and the outcome check is fixed before any preflight step is added. Rejected 5b (patch the wrong copy (doc, schema, extra flag)).
6. Stale intake? Taken 6a: reproduce every report on main first; a report already fixed is closed with commit and run evidence; a red found on main that blocks the chart's outcome joins that chart. Rejected 6b.
7. Live limit? Taken 7a: no live outside changes; proofs use local runs, recorded output and read-only calls; read-only reads of local consumer checkouts allowed. Rejected 7b (live consumer runs).

Exclusions: signposts 1, 2, 3 (EmDash lane work) and 8 (chart order) do not apply to this leaf. Needs row N1 (VPS SSH env) is not used.

### Crawl outcome (Taken, whole)

- 2a. `summarizeCrawl` reads internal_all.csv's `Status Code` column with `parseInternalAllCsv`, moved into `integrations/seo-spider/shared.ts` (the producer of the file) and imported by pagespeed; manifest `status` is `complete` when at least one row has an HTTP status (a numeric code of 100 or more) and `failed` otherwise (missing file, zero rows, or all status 0), with a non-blank `failure_reason` on `failed`; on `failed`, `latest.json` is not written and `pull` and `resolve` return `ok: false` with the manifest path, so the runner exits 1; the run directory stays as evidence; the same rule holds for `--list` and `--skip-crawl`; C2 reads the pull result and states no rule of its own; no doctor step. Reason: signpost 5a (success derived from the result, outcome check before any preflight step), operator values (no code stacked on code, one owner), and the existing readers already halt on non-complete.
- Rejected: 2b (needs N1, adds a preflight step for a failure the outcome now reports, and misses DNS breaking between doctor and pull); 2c (leaves `ok: true` wrong for every caller); throw before writing (loses evidence); flip `ok` only (latest points at a failed crawl); `no_response` vocabulary (misdescribes a missing export); a share-of-failed-rows threshold (no named source); a new local parser or a skills-tree import (the integration-layer parser for this file already exists).
- Binding avoidance mechanisms: the failing case uses the recorded consumer export (one status-0 row) as a committed fixture; the expected status in tests comes from the fixture export, not a hand-copied value; `countCsvRows` stays for the other files' row counts.
- Consultants: B 2a (accepted uniform rule and `failed`; parser source differed), C 2a. Needs N1 stays pending and unused; the doctor step is cut, landing: Off route.
- Correction 2026-12-01 (A's, from leaf review slots/leaves-review-B.md B5-B10 and leaves-review-C.md): a zero-byte export and an export without a `Status Code` column are also `failed` with a named reason, decided without a broad catch; `--list` and `--skip-crawl` failing cases are done-criteria; the failed consumer export is committed verbatim (its only client value is the public host already named in #952); stub exports in existing tests gain a reachable row rather than a loosened expectation; the spider README's `latest.json` sentence is owned by the leaf.

### Findings these decisions rest on (forks/crawl-outcome.md `## Findings`)

- `writeManifest` hard-codes `status: 'complete'` (type `CrawlManifest.status: 'complete'`); `summarizeCrawl` sets `url_count` to the row count of internal_all.csv; `pull.ts` and `resolve.ts` return `ok: true` after `executeCrawlAndFetch`; `executeCrawlAndFetch` writes `latest.json` for every crawl with `crawl_list === null`.
- Recorded consumer exports: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/seo/buffaloexterminators-com/crawls/2026-11-30T22-04-26Z-00e21a45/raw/internal_all.csv` (1674 bytes, one row `https://buffaloexterminators.com/`, Status Code `0`, Status `Name Not Resolved`); `2026-12-01T07-10-18Z-9aa5cd02` (236 rows, all with an HTTP status).
- `integrations/_runner.ts` sets exit code 1 when `result.ok === false`.
- `parseInternalAllCsv` in `integrations/pagespeed/shared.ts` strips a BOM and handles quoted fields; pagespeed already imports `../seo-spider/shared`.
- `seo-spider.test.ts` asserts a hand-copied `status: 'complete'`.

Standing design: /home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: #952 is a proven bug, so criterion 1 is shown red on the base and green on the head. Criteria 2 to 5 are consequential edge cases with one right answer written at charting. The outside stage (the Screaming Frog crawl on the VPS) is replayed from output recorded from one real run: the failed export is committed verbatim as a test fixture with its source path and date (`crawls/2026-11-30T22-04-26Z-00e21a45`, 2026-11-30) and never hand-patched. It is committed without a scrub because its only client value is the public host `https://buffaloexterminators.com/`, which the report #952 already names; the internal-all-robert scrub precedent covers a full client export (B7, A's choice). The missing, zero-byte, header-only and no-`Status Code`-column cases are hand-written negative inputs. Existing spider tests whose stub runs stage no reachable row flip to `failed`: each such stub export gains one row with an HTTP status and keeps its expected result; no expectation is loosened (B9). Proof runs through `integrations/tests/seo-spider*.test.ts` with the existing `setSeoSpiderRuntimeForTests` hook (existing test runner support, not new machinery), in `test:integrations`. A script decides here only what has one right answer (a row's Status Code is a number of 100 or more); the "crawl reached nothing" rule is literal, so it is a script check. Expected statuses come from the fixture exports, never a hand-copied value; the existing `status: 'complete'` assertion is rewritten to derive from its fixture. Criterion 5 uses the existing runner, run as a subprocess or through `runIntegrationCli` plus the exit mapping, whichever the plan finds cheapest. No live or outside call (signpost 7a).

## Leaf architecture

Owned surfaces:
- `integrations/seo-spider/shared.ts`: `parseInternalAllCsv` (moved here), `summarizeCrawl` (reached count from `Status Code`), `CrawlManifest` (`status: 'complete' | 'failed'`, `failure_reason` present on `failed`), `writeManifest`, `executeCrawlAndFetch` (writes `latest.json` only when the manifest is `complete`; the existing `crawl_list === null` condition stays).
- `integrations/seo-spider/commands/pull.ts` and `commands/resolve.ts`: `ok` follows `result.manifest.status === 'complete'`; the result names the manifest path and the failure reason on `failed`.
- `integrations/pagespeed/shared.ts`: imports `parseInternalAllCsv` from `../seo-spider/shared` and keeps its own `listEligibleUrls` behavior.
- `integrations/tests/seo-spider.test.ts`, `seo-spider-shared.test.ts`, and a committed fixture export under `integrations/tests/fixtures/seo-spider/`.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` step C2: stop on `ok: false` from C1, reporting the pull result's failure reason; C2 keeps naming `manifest.json` before step C3's `pagespeed collect`, which `integrations/tests/seo-spider-subroutines.test.ts` reads (C).
- `integrations/seo-spider/README.md`: the sentence saying `latest.json` points to the last crawl pulled or reused says the last complete one (B8).

Empty and malformed exports: a zero-byte export makes `parseInternalAllCsv` throw `internal_all.csv is empty` today. `summarizeCrawl` treats a missing, zero-byte or header-only file and a missing `Status Code` column as `failed` with a reason naming which, by checking before or by the parser's result shape, never by a broad catch (B5, B6). Open for the plan: whether the parser returns an empty record set for a zero-byte file; pagespeed's `listEligibleUrls` keeps refusing an empty or column-less export either way (its missing-column throw).

Cost: `parseInternalAllCsv` reads the whole export as one string, so each pull loads internal_all.csv once in memory; pagespeed already does this for the same file, and the 236-row consumer export is 171 KB (B10).

State changed and its consumers:
- Manifest `status` can now be `failed`. Readers comparing `status !== "complete"` (`ingest-spider-findings.ts`, `build-redirect-inventory.ts`, `generate-internal-all-robert-fixture.ts`, `spider-findings-ingest.md`) halt as designed and need no change. Open for the plan: any typed reader of `CrawlManifest` found by typecheck.
- `latest.json` no longer moves on a failed crawl. Readers (`commands/project.ts`, audit scripts) keep the last good crawl.
- The pull exit code is now 1 on `failed`. `build-redirect-inventory.ts` `pullCrawl` already throws on a non-zero exit (its message reads "no usable crawl binding (exit 1)"), and `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` asserts `pull.status === 0` over a stub whose `minimalCsvFor` holds a 200 row, so it stays green; neither changes (B8).
- `url_count` keeps its meaning (row count). Open for the plan: whether the manifest records the reached count beside it; the decision requires only `status` and `failure_reason`.
- `--skip-crawl` re-summarizes the reused run's raw files, so its status derives from the same export with no stored flag.

Exclusions: no doctor step (Off route, needs N1); no change to `countCsvRows` for other files; no change to readers that already refuse non-complete manifests; consumer copies update through framework update.

Dependencies: none.
