# Trailing slash

## Question
Drop trailing slash scoped to the satellite caller, slash URLs, or emit `/about.html` files under the Workers default?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- cf-workers-deploy/index.ts:105-108 sets no html_handling (A,B,C)
- Third option and emission points render-page.ts:462,492,495, site-dist.ts:355,358,870 (C map rebuttal R3)
- Probe needed: html_handling on a throwaway Worker
