# Page speed source

## Question
Q1. Run PageSpeed through Screaming Frog (`--use-pagespeed`, `PSI.secretkey`) or a resumable direct PSI integration?
Q2. What holds the audit and what reports partial coverage: exhausted quota, unreachable page, lab failure, no CrUX data?
Q3. Field data from the CrUX API under its own contract, or PSI's field data?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- [schema-capture](schema-capture.md) shares the crawl entry point, separate outcome

## Findings
- No export tier includes PageSpeed `integrations/seo-spider/shared.ts:111`; the ingest expects a `pagespeed` handler and treats its absence as a data gap `spider-findings-ingest.md:117`, `:142` (A,B).
- better-than-training: Google PSI guide, 2026-10-12: PSI field data from CrUX is being removed, CrUX API recommended; keys recommended for automated use (B).
- better-than-training: CrUX API guide, 2026-10-12: a URL or origin can have no data, so "every page has field metrics" cannot be a criterion (B).
- The reported keyless 429 is one environment's observation (B).
- Needs before proofs: PSI and CrUX API key, enabled APIs, quota, remote holder (B). No key was read and no live call made.
