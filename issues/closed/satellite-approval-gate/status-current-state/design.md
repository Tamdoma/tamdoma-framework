# Design: status-current-state

## Binding decisions, verbatim

None apply to this leaf.

### Excluded decisions
- `gate-arming` (2a) belongs to `manual-gate-entry`. This leaf reads phase and gate state and does not arm anything.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: fixtures render the real STATUS through the real gatherer.
- Negative and edge cases: criterion 3.
- End to end: criterion 4 renders STATUS.html from fixture ledgers.

## Leaf architecture

Owned surfaces: `skills/cast-satellite-status-report/scripts/gather-network-state.ts`, its tests and fixtures.

Dependencies: none.
