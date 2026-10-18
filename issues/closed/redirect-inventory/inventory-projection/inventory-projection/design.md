# Design: inventory-projection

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

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stage: the production projection reads the recorded Screaming Frog 24.3 CSV from seo-crawl-evidence (CLI command and output in `issues/chart/seo-crawl-evidence/forks/schema-capture.md:42-44`). The checkout stores it with LF endings (`.gitattributes:1`), so the test makes no byte-digest claim about it. Its rows are the good case. Synthetic rows extend a copy of it and are labelled synthetic.
- A fixture manifest and site root around the CSV are local test context only. They prove nothing about run binding.
- Existing harness: `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`, run by `bun run test:redirect-continuity` (`package.json:39-41`). Its hand-typed CSVs without `Content Type` (`.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts:358-376`) change with a `Test-Change:` trailer citing #267 and this brief.

## Leaf architecture
Owned surfaces: `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` (parser import, columns, projection, collision messages, CLI summary), `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`, `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` `coverage_basis.surface`, `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`, `.claude/extensions/redirect-continuity/extension.md` coverage lines, `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`.

Literal interfaces: CSV headings `Address`, `Status Code`, `Content Type`, `Canonical Link Element 1`, exclusion reasons `status`, `media-type`, `hashbang`, the existing-url-inventory schema (unchanged), the CLI JSON line.

States and their consumers: the CLI summary is read by the prep subroutine's execution log. Inventory entries keep their shape for `propose-map.ts` and `verify-redirect-continuity.ts`.

Exclusions: `latest.json` reading, the crawl command and profile selection (held leaf run-binding), seo-crawl-exports' export set, redirect-crawl-input.

Dependencies: none.

Open for the plan: the summary's key names.
