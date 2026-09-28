# Design: changelog-links

## Binding decisions, verbatim

### route-map (framework chart route-source-map, operator 2026-09-28)

3 (round 1). How should two tools find out which data file feeds which web page?
- 3a (recommended) The website build writes one page map (page, data file, template), and both tools read it.
- 3b Each tool works it out on its own.


Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Answer 3a. Reason: one source fixes both bugs and the tools cannot drift apart. Foreclosed: 3b, per-tool inference.


### Excluded decisions
- The map's writer and coverage changes belong to `page-map`.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: fixtures run the real link check.
- Negative and edge cases: criterion 3.
- End to end: criterion 4.

## Leaf architecture

Owned surfaces: `skills/cast-draft-changelog/scripts/{derive-canonical,link-check}.ts` and fixtures.

Dependencies: `page-map` provides `.page-map.json` and its schema.
