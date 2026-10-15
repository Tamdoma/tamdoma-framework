# Brief: technical-page-inventory

## What
A new deterministic mapper in the technical skill, called from the existing ingest, writes a page inventory under the root key `page_inventory` of the shared `findings.json` from the crawl's `Internal:All` export: crawl root, crawl date, manifest status, and one row per crawled address with status code, content type, indexability, canonical state (`none`, `self`, `other`, `conflicting`) with its target, title, H1 and an `incomplete` flag naming facts the row lacks. It is promoted with the pack and covered by its fingerprint. Never a raw CSV copy.

## Why
The full inventory exists only as the crawl's raw `internal_all.csv`, which is not promoted and which Robert's pack points to by a Windows path. The ingest reads it as the master URL inventory (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:79-98`) and discards it. No ingest script exists: the technical skill's scripts are `prepare-analysis-directory.ts` and `build-redirect-inventory.ts`.

## Done-criteria
1. A technical audit on a recorded real `Internal:All` export writes the inventory inside `findings.json` with crawl root, date, manifest status and one row per export row, and the promoted pack carries it.
2. An export missing a column the inventory needs writes no inventory and adds a `data_not_available` finding naming the column; other ingest handlers are unaffected.
3. A page with no canonical tag is `none`, a row lacking a fact is flagged `incomplete` with the fact named, and neither is dropped.
4. On Robert's April crawl export, the inventory holds all 425 rows, of which 145 are status 200 indexable HTML with self or no canonical, across path depths 0 to 3.
