# Dilutor audit

## Question
How does the audit read the producer's dilutor shape, and what verdict does a 403 bot wall get?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a; shared reads-declaration fork

## Findings
- audit-core.ts:144,925 reads `urls`, producer writes pages[].dilutors[] (A,B,C) [map-merged](../slots/map-merged.md)
- reads-declaration Taken 2026-10-10 applies: audit declares `reads:` for dilutors.json and loads write-network-link-plan/dilutors.schema.json. dilutors.json has two writers, write-network-link-plan and write-satellite-content/scripts/finalize-network.ts:5-9,366-376 (C reads-declaration rebuttal R2); both must name the same schema.
