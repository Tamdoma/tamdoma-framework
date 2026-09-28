# Design: prose-variance

## Binding decisions, verbatim

### prose-variance (framework chart audit-prose-and-log, operator 2026-09-28)

1 (round 1). When the site-writing check blocks a site for "robot-like" sentence lengths, should we keep that check?
- 1a (recommended) Keep it but only measure real paragraphs, using the seed's proven fix.
- 1b Delete it and leave writing quality to the reviewing agent.


Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Answer 1a. Reason: proven on 10 real sites, keeps an automatic guard. Foreclosed: 1b, removing the variance blocker.


### Excluded decisions
- The network comparison log belongs to `comparison-log`.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: fixtures run the real audit on built HTML.
- Negative and edge cases: criterion 3.
- End to end: criterion 4.

## Leaf architecture

Owned surfaces: `checkLlmTic` and its helpers in `skills/test-audit-satellite-network/scripts/audit-core.ts`, that skill's fixtures and tests.

Dependencies: none.
