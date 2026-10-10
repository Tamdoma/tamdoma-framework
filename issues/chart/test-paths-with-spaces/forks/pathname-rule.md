# Pathname rule

## Question
Ban file-URL `.pathname` repo-wide with a lint rule, or fix the two harnesses only?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- 29 `.pathname` sites, 69 files already use fileURLToPath (C systems-C M6)
- Harnesses: admin-factory-update/test/fixture-harness.ts:21, dev-cf-pages-deploy/test/_helpers/network-fixture.ts:332 (C R6)
