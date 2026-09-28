# Chart: brief-plan-projection

## Destination
Every page brief field that content-prep builds from plan output is projected to the `page-brief.schema.json` shape, and content-prep is proven against real plan-script output, so live-replay's live run clears content-prep and content-writing with no further brief schema failures.

## Forks taken
- [owner](forks/owner.md): content-batch side owns the fix, one leaf covering every plan-derived brief field instead of one field per leaf.

## Open forks

## Fog

## Off route
- Widening `page-brief.schema.json` to allow `body_link_planning` or other plan extras. The schema is the writer contract.
- Removing planning fields from plan's link-plan. Plan-script writes them on purpose.
- Reopening merged leaves. akrogon treats merged as terminal (akrogon src/phase.ts:186), so the fix is a new leaf.
Handed off 2026-09-28
