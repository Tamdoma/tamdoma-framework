# Forks merged, redirect-inventory

Sources: [forks-map-A](forks-map-A.md), [forks-map-B](forks-map-B.md).

1. The inventory is the redirect-coverage sensor and its target, every 200 row, is wrong. The scope is crawled HTML and PDF server paths (A,B).
2. Parser: delete the local parseCsv and reuse `scripts/lib/parse-csv.ts:36,56` (A,B). Require `Address`, `Status Code` and `Content Type`. A missing column is malformed input (B).
3. Filter: status 200, media type before `;` trimmed and lowercased, exactly `text/html` or `application/pdf`. Blank or unknown types are excluded visibly. No extension guesses (A,B).
4. Fragments: ordinary anchors map to the fragment-free path and coalesce when status and canonical agree. Conflicts fail. Hashbang (`#!`) rows are reported with their original URL as client routes outside server-path coverage. Canonical fallback strips ordinary anchors too (B; A moved from excluding every fragment row, since an anchor-only row can be the only row for a page).
5. Query collisions: distinct HTML query variants on one path still fail, listing the path and every original URL (A,B).
6. Run binding: the inventory never reads `latest.json`. A fresh crawl forwards an approved profile name (default technical-audit-v1) to `pull --config` and reads the run pull returns. An existing run is read by run id from the local crawl root, with no fetch and no fallback. Both check the manifest, run id, site, approved profile and recorded digest (A,B; B corrected A: `--skip-crawl` downloads a remote run, so it is not an offline read).
7. Approval: refuse a profile name not in `settings.approved_profiles` (A,B).
8. Fog closed: technical-audit-v1 is serialized with `CrawlerMode` `RENDER` (byte 8364), was built from `js-rendered` (seo-crawl-evidence schema-capture.md:24), and hashes to the approved digest (B, A checked the offset). A profile's settings do not prove a crawl found every JS-only link.
9. Diagnostics, disagreement:
   - A: counts and exceptions go in the command's JSON summary. The inventory schema and its readers stay unchanged.
   - B: persist the run reference, counts and hashbang exceptions in the inventory, with schema, type and reader updates, because proposal and verification read only `entries` (`propose-map.ts:50`, `verify-redirect-continuity.ts:319`).
10. Proof: one real crawl of https://modernmedicalfl.com/ with `pull --config technical-audit-v1 --export-tier full` on the SSH Screaming Frog host, shared with seo-crawl-exports. The 2026-10-13 grant covered seo-crawl-evidence test crawls only, so this crawl needs a new operator grant (A; B: execute under applicable grants). The recorded run is the leaf's good case (B P1, sysmap-merged:104).
11. One leaf. seo-crawl-exports stays separate and shares the recording (A,B).
