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
