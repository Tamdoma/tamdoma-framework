# Issue: service-coverage

service-page coverage claims only what a dated page inventory proves (#228 scope, intake F4)

- [coverage-unavailable-guard](coverage-unavailable-guard/brief.md): Service-page coverage becomes a deterministic script the subroutine calls, reading cluster ids and counts from `cluster.csv` and taxonomy vocabulary from the manifest, and writing `analysis/coverage-findings.json`
- [technical-pack-selection](technical-pack-selection/brief.md): Backlink setup selects the technical SEO pack by host identity read from a declared root field `provenance.target_host` in its `findings.json`; the technical writer contract declares that field first
- [technical-page-inventory](technical-page-inventory/brief.md): A new deterministic mapper in the technical skill, called from the existing ingest, writes a page inventory under the root key `page_inventory` of the shared `findings.json` from the crawl's `Internal:All` export: crawl root, crawl date, manifest status, and one row per crawled address with status code, content type, indexability, canonical state (`none`, `self`, `other`, `conflicting`) with its target, title, H1 and an `incomplete` flag naming facts the row lacks
- [coverage-page-inventory](coverage-page-inventory/brief.md): The coverage script counts service pages from the selected pack's inventory with a fixed rule
