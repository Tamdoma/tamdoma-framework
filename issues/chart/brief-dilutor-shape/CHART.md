# Chart: brief-dilutor-shape

## Destination
Page briefs written by content-prep always match `page-brief.schema.json`: `prepare-briefs.ts` writes each dilutor as `{url, title}` and validates every brief against the schema before writing, so live-replay's live run clears content-writing.

## Forks taken
- [owner](forks/owner.md): content-batch side owns the fix. The brief schema is right and `prepare-briefs.ts` copies plan provenance fields into briefs without validating.

## Open forks

## Fog

## Off route
- Widening `page-brief.schema.json` to allow `source` and `verified_at`. Writers do not need provenance, and the schema is the writer contract.
- Removing provenance from plan's `dilutors.json`. Plan-script stamps it on purpose.
- Reopening merged leaves. akrogon treats merged as terminal (akrogon src/phase.ts:186), so the fix is a new leaf.
Handed off 2026-09-28
