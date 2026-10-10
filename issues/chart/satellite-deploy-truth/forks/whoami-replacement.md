# Whoami replacement

## Question
Does the account check move to an API read or to a wrangler pin bump?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 3a

## Findings
- preflight/index.ts:87 calls whoami --json, dry run skips it :137,:159,:167; pin 4.54.0 (A,B,C)
- Probe needed: whoami on the pinned version (A,B,C)
