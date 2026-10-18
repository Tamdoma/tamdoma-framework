# Crawl input

## Question
Q1: How are hashbang rows such as `https://modernmedicalfl.com/store#!/~/cart` treated?
- Strip every fragment (C).
- Strip ordinary `#anchor` fragments only, and report hashbang app routes with their original URLs, since a server redirect cannot keep them (B).

Q2: How does the inventory choose its crawl?
- Pass an approved profile name through to `seo-spider pull --config` (A,B,C).
- Read an existing crawl folder by run id instead of always crawling, so the operator picks the crawl (A).

### Carries
- Locks: [seo-crawl-evidence](../../seo-crawl-evidence/CHART.md) lines 9-11, approved profile bound by digest and run-id output folder.
- Related: [redirect-crawl-input](../../redirect-crawl-input/CHART.md), handed off 2026-09-29, covers handoff input wiring only (#105), not inventory content.

## Findings
- `test-audit-technical-seo/scripts/build-redirect-inventory.ts` has its own parseCsv with no BOM strip (`:80-100`), while `scripts/lib/parse-csv.ts:56` and `integrations/seo-spider/shared.ts:289` strip it (A,C). Use the shared parser and delete the local one (A).
- Only status 200 is filtered, with no content-type filter (`:200-221`), and source identity drops the query (`:121-129`), so asset `?v=` variants throw a duplicate at `:219` (A,B,C). Keep text/html and application/pdf with a visible excluded count, and report real query collisions with their URLs (B).
- Fragments throw (`:124,135`) (A,B,C).
- The crawl command is fixed with no profile (`:243-245`), while `integrations/seo-spider/commands/pull.ts:20` accepts `--config` (B). `seo-spider/config.yaml:23-24` approves only technical-audit-v1 (A).
- The inventory reads the mutable `latest.json` after its own pull (`:146`), so a concurrent pull could attach another run's crawl (B). Pin the inventory to its own run id.

## Taken
A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../slots/forks-merged.md), [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R1-R3.

- The inventory is the redirect-coverage sensor. Its scope is crawled HTML and PDF server paths, not every 200 row. (A,B)
- Parser and filter: reuse `scripts/lib/parse-csv.ts`, require `Address`, `Status Code` and `Content Type`, keep status 200 rows whose media type (before `;`, trimmed, lowercased) is exactly `text/html` or `application/pdf`. Other rows are excluded and counted by reason. (A,B)
- Q1 fragments: an ordinary anchor maps to its fragment-free path, and rows that then share a path coalesce when status and canonical agree, otherwise fail. A hashbang (`#!`) row is reported with its original URL as a client route outside server-path coverage. Cloudflare evaluates source fragments in the browser, not the network (https://developers.cloudflare.com/pages/configuration/redirects/#structure, read 2026-10-18). The canonical fallback strips ordinary anchors the same way. (B; A moved)
- Query collisions: distinct eligible HTML or PDF query variants on one path fail with the path and every original URL. (A,B R2)
- Diagnostics: counts and hashbang URLs go in the command's JSON summary. The prep subroutine records that summary in its execution log and names client routes as outside server-path coverage. The verifier's coverage wording narrows to eligible crawled HTML and PDF server paths. No inventory schema change. (A; B R1 withdrew the schema change)
- Q2 crawl choice: the inventory never reads `latest.json`. A fresh crawl forwards an approved profile name (default technical-audit-v1) to `pull --config` and reads the run pull returns. An existing run is read by run id from the local crawl root, with no fetch and no fallback. Both check manifest, run id, site, approved profile and recorded digest. A name not in `settings.approved_profiles` is refused. (A,B)
- Fog closed: technical-audit-v1 renders JavaScript (`CrawlerMode` `RENDER` at byte 8364, built from `js-rendered`, seo-crawl-evidence `forks/schema-capture.md:24`, digest matches `integrations/seo-spider/config.yaml:24`). A profile's settings do not prove that a crawl found every JS-only link. (B, A checked)
- Split: leaf inventory-projection transfers now. Its good case replays the real Screaming Frog CSV recorded 2026-10-13 (`issues/chart/seo-crawl-evidence/recordings/sd-controlled-2026-10-13/internal_all.csv`, BOM, MIME parameters, a query URL). Synthetic variations cover PDF, assets, fragments, missing columns and collisions. Held leaf run-binding (profile selection, pull-result binding, existing-run read) waits on one real crawl of https://modernmedicalfl.com/ with `pull --config technical-audit-v1 --export-tier full` on the SSH Screaming Frog host, shared with seo-crawl-exports. The 2026-10-13 grant covered seo-crawl-evidence only, so this crawl needs a new operator grant. (A,B R3)

Rejected: strip every fragment (hides client routes and collides with the bare path, B). Exclude every fragment row (loses a page seen only through an anchor, B). Persist diagnostics in the inventory schema (no reader acts on them, B R1). `--skip-crawl` as the existing-run read (it downloads a remote run, B). A new js-rendered profile (the approved one already renders, B).

## Proof records

### Shared crawl, 2026-10-18T06:33:38Z, grant G2
- Command: `bun run integration seo-spider pull --url https://modernmedicalfl.com/ --config technical-audit-v1 --export-tier full`, exit 0, 5m28s.
- Identity: `SEO_SPIDER_SSH_HOST`, `_USER`, `_KEY_PATH`, framework `.env`.
- Result: result JSON `crawl.runId` 2026-10-18T06-33-38Z-6fcb2760 and `crawl.path`. Manifest status complete, profile technical-audit-v1, `config_sha256` equal to `integrations/seo-spider/config.yaml:24` but uppercase, 152 URLs, `internal_all.csv` with a UTF-8 BOM. The stream mixes Screaming Frog log lines and PowerShell progress XML before the JSON.
- Recording: `recordings/modernmedicalfl-2026-10-18/` (manifest.json, internal_all.csv, pull-result.json with the repo path replaced by `<repo>`).
- Cleanup: none, read-only crawl of a public site.
- Limits: one site, one run, no concurrent pull.
