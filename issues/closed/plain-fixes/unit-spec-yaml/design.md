# Design: unit-spec-yaml

## Binding decisions, verbatim

None apply to this leaf.

### Excluded decisions
- No binding decisions apply.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: the test runs the real rule on a real spec shape.
- Negative and edge cases: criterion 2.
- End to end: criterion 2.

## Leaf architecture

Owned surfaces: `hooks/infrastructure/enforcement/rules/context-embed.ts`, its tests, `hooks/checksums.json`.

Dependencies: none.
