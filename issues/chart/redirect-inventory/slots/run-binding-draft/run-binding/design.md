# Design: run-binding

## Binding decisions, verbatim

### Crawl input
Verbatim from [crawl-input](../../../../chart/redirect-inventory/forks/crawl-input.md) `## Taken`:

A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../../../../chart/redirect-inventory/slots/forks-merged.md), [forks-rebuttal-B](../../../../chart/redirect-inventory/slots/forks-rebuttal-B.md) R1-R3.

- The inventory is the redirect-coverage sensor. Its scope is crawled HTML and PDF server paths, not every 200 row. (A,B)
- Parser and filter: reuse `scripts/lib/parse-csv.ts`, require `Address`, `Status Code` and `Content Type`, keep status 200 rows whose media type (before `;`, trimmed, lowercased) is exactly `text/html` or `application/pdf`. Other rows are excluded and counted by reason. (A,B)
- Q1 fragments: an ordinary anchor maps to its fragment-free path, and rows that then share a path coalesce when status and canonical agree, otherwise fail. A hashbang (`#!`) row is reported with its original URL as a client route outside server-path coverage. Cloudflare evaluates source fragments in the browser, not the network (https://developers.cloudflare.com/pages/configuration/redirects/#structure, read 2026-10-18). The canonical fallback strips ordinary anchors the same way. (B; A moved)
- Query collisions: distinct eligible HTML or PDF query variants on one path fail with the path and every original URL. (A,B R2)
- Diagnostics: counts and hashbang URLs go in the command's JSON summary. The prep subroutine records that summary in its execution log and names client routes as outside server-path coverage. The verifier's coverage wording narrows to eligible crawled HTML and PDF server paths. No inventory schema change. (A; B R1 withdrew the schema change)
- Q2 crawl choice: the inventory never reads `latest.json`. A fresh crawl forwards an approved profile name (default technical-audit-v1) to `pull --config` and reads the run pull returns. An existing run is read by run id from the local crawl root, with no fetch and no fallback. Both check manifest, run id, site, approved profile and recorded digest. A name not in `settings.approved_profiles` is refused. (A,B)
- Fog closed: technical-audit-v1 renders JavaScript (`CrawlerMode` `RENDER` at byte 8364, built from `js-rendered`, seo-crawl-evidence `forks/schema-capture.md:24`, digest matches `integrations/seo-spider/config.yaml:24`). A profile's settings do not prove that a crawl found every JS-only link. (B, A checked)
- Split: leaf inventory-projection transfers now. Its good case replays the real Screaming Frog CSV recorded 2026-10-13 (`issues/chart/seo-crawl-evidence/recordings/sd-controlled-2026-10-13/internal_all.csv`, BOM, MIME parameters, a query URL). Synthetic variations cover PDF, assets, fragments, missing columns and collisions. Held leaf run-binding (profile selection, pull-result binding, existing-run read) waits on one real crawl of https://modernmedicalfl.com/ with `pull --config technical-audit-v1 --export-tier full` on the SSH Screaming Frog host, shared with seo-crawl-exports. The 2026-10-13 grant covered seo-crawl-evidence only, so this crawl needs a new operator grant. (A,B R3)

Rejected: strip every fragment (hides client routes and collides with the bare path, B). Exclude every fragment row (loses a page seen only through an anchor, B). Persist diagnostics in the inventory schema (no reader acts on them, B R1). `--skip-crawl` as the existing-run read (it downloads a remote run, B). A new js-rendered profile (the approved one already renders, B).

### Other redirect-inventory decisions
Excluded: the projection, anchors, counts and coverage text are owned by inventory-projection.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: the run reader, manifest checks and inventory build on the real 2026-10-18 recording (criterion 3, 4).
- Outside stages: only the external SSH process is stubbed. Output routing, serialization and parsing run for real (criteria 1, 5). No live crawl. The binding contract is proven by the G2 crawl recorded in `readiness.yaml` proofs.
- Deliberate breaks: read `latest.json` again (criterion 1 red), drop the digest check (criterion 4 red).

## Leaf architecture
Owned surfaces: the seo-spider pull stream routing (`integrations/seo-spider/shared.ts`, `integrations/_internal/ssh.ts`, `integrations/_runner.ts` as needed, other SSH callers unchanged), `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` (`runSeoSpiderCrawl`, `resolveCrawlArtifacts`, `createRedirectInventory`, CLI args), its tests, the prep subroutine text that names the command's flags (`.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`).

Literal interfaces: `pull --url --config`, pull result `crawl.runId` and `crawl.path`, manifest keys `run_id`, `site`, `config_profile`, `config_sha256`, `settings.approved_profiles`.

States and their consumers: none new. The inventory file and schema are unchanged.

Exclusions: the projection (inventory-projection), the export set (seo-crawl-exports), `--skip-crawl` (it downloads a remote run), new profiles.

Dependencies: inventory-projection, whose projection reads the real BOM CSV that criterion 3 builds from.

Open for the plan: none. The pull output contract is fixed in the brief (B F1).
