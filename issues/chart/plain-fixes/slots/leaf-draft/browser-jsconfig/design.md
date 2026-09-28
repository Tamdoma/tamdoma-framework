# Design: browser-jsconfig

## Binding decisions, verbatim

None apply to this leaf.

### Excluded decisions
- No binding decisions apply.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: the test parses the real file.
- Negative case: the test fails on the old file.
- End to end: criterion 3.

## Leaf architecture

Owned surfaces: `.claude/browser-core/jsconfig.json`, one browser-core test.

Dependencies: none.
