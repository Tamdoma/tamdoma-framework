# Design: comparison-log

## Binding decisions, verbatim

None apply to this leaf.

### Excluded decisions
- `prose-variance` (1a) belongs to `prose-variance`.
- `postAudit` overwrite (#90 item 1): no v2 route calls `post-audit.ts`, so it needs no work.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: fixtures run the real comparison.
- Negative and edge cases: criterion 3.
- End to end: criterion 4.

## Leaf architecture

Owned surfaces: `runNetworkComparison` in `skills/test-audit-satellite-network/scripts/audit-core.ts`, its fixtures and tests.

Dependencies: none.
