# Legacy anonymizer retirement

## Question

### Q12 · Is any satellite network started on the old process and not yet deployed (paused or running, any phase)?

### Carries
- process-shape Q2 taken: renderer, no anonymizer pass. Existing networks finish on their recorded contract (process-shape.md Agreed).
- #45: the updater deletes absent framework-owned paths from consumers.
- #53: anonymizer strips data-astro-cid from HTML but not CSS.

## Findings
Full round: slots/quality-*.md.
- Agreed (all): the new route drops the anonymizer phase now. Renderer writes an honest versioned build record with the dist hash; audit, approval and deploy bind to it; readers choose legacy anonymizer-summary or build record by the ledger's recorded contract (dev-cf-pages-deploy preflight/index.ts:4,41-52; ledger.ts:13; audit-core.ts:488,572). treeHash moves to its shared owner first. No fake summary.
- Deleting the skill early breaks every in-flight old network on the next update (F, #45). Condition (B D4): every resumable old-contract network accounted for, any phase, with its compatible release available.
- If none exist: the renderer release retires dev-anonymize-dom and #53 closes with it.
- If some exist: the skill stays until they finish; #53 stays open for them with a named owner who does the class-strategy clean rebuild and verifies scoped styles and audited hashes (B D5; seed 53:75); audit-core.ts:737-739 checks HTML markers only.

## Taken
- Q12 (2026-09-26, operator "12 yes"): old-contract networks exist. dev-anonymize-dom stays until every resumable old-contract network is deployed; the new route drops it now. #53 stays open for legacy runs: point fix in the legacy satellite Astro build (scopedStyleStrategy 'class', seed 53:75) with a scoped-style fixture verifying styles and audited hashes. Deletion is a later leaf once the operator confirms none remain.
