# Slot A: blind fork map, seo-crawl-exports

## Stocks and flows
- Inflow: the hand-kept full-tier list `integrations/seo-spider/shared.ts:158-177`. Outflow: handler rows in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:100-121`. The two lists are kept by hand in two places with no check between them. That is the root of #257: four `:All` tabs the ingest reads (images_all :112, content_all :117, pagination_all :118, javascript_all :120) were never added.

## Wrong sensors
- G1. The manifest says `status: 'complete'` unconditionally (`shared.ts:702`). A requested export that Screaming Frog skipped or misnamed leaves no trace. Only structured data has a presence check (`shared.ts:920-923`).
- G2. The ingest turns an absent conditional export into `data_not_available`, "a factual data-gap finding, not an error" (`spider-findings-ingest.md:85,176-177`). When the cause is our own tier list, the audit reports our omission as a property of the site. Every full-tier audit today emits that gap for content, pagination and javascript.
- G3. images-all is not in the conditional list (`:176`), so its absence emits nothing at all.
- G4. Security:All carries no header columns, so the security handler always falls to `data_not_available` (`:115`). Header facts need the `Security:Missing * Header` filters, which have no handler row yet.

## Forks
- Q1 names now vs after a crawl. Names are discoverable without a crawl: `--help export-tabs|bulk-export|save-report` on 24.3 lists them (`issues/chart/seo-crawl-evidence/forks/schema-capture.md:30`). Columns are not. Recommend: names from `--help` at charting time, columns from the one shared real crawl.
- Q2 one source of truth. Smallest form: a test that every non-conditional and conditional ingest handler pattern family has a full-tier export whose normalized filename matches (`:62-67` normalization), so the two lists cannot drift. Deriving the tier list from the markdown table at runtime adds a parse of prose and is rejected.
- Q3 loud sensor. Pull records, per requested export, whether its file landed, and fails (or marks the manifest not complete) when a requested export is missing. Mirrors `shared.ts:920-923` generically. Risk: Screaming Frog writes no file for a filter with zero rows? Needs one observed case. If it writes header-only files, fail-on-missing is safe.
- Q4 security per-header: add filter exports plus a handler row with its columns, or keep `data_not_available`. Needs the crawl to name columns.
- Q5 JavaScript:All only means something with rendering. technical-audit-v1 has CrawlerMode RENDER (redirect-inventory crawl-input Fog, byte 8364), so no profile change.

## Split
- L1 local now: tier/ingest drift test plus per-export presence in the manifest (G1, G3), with the four `:All` names confirmed from `--help` first. Held only if `--help` needs a new grant.
- L2 held: security filters and handler columns plus the real-crawl proof, shared with redirect-inventory run-binding under one new operator grant.

## Pitfalls
- Adding names without a crawl may pass the drift test while Screaming Frog rejects or silently skips a name. The presence check (Q3) is what catches that on the first real run.
- Failing the whole pull on one missing optional export may block audits that worked before. Prefer manifest `missing_exports` plus ingest naming them as pipeline gaps, distinct from site gaps.
