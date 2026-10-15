# Export set

## Question
Q1: Which exports does the full tier add?
- The four missing `:All` tabs plus the five `Security:Missing * Header` filters, named now (C).
- Fix the list only after one real crawl with the installed Screaming Frog and the approved profile shows each consumer column (A,B).

### Carries
- Locks: [seo-crawl-evidence](../../seo-crawl-evidence/CHART.md) lines 9-11, approved profile bound by digest and run-id output folder.

## Findings
- The full tier at `integrations/seo-spider/shared.ts:158-177` omits Images:All, Content:All, Pagination:All and JavaScript:All, which `spider-findings-ingest.md:100-121` reads (C).
- Per-header security findings come from the Security missing-header filters, not Security:All (C).
- Tab names alone cannot prove per-URL columns or rendered JavaScript, so consumer columns and crawl settings must be named and proven in the same run (B).
