# Prose variance

## Question
1 (round 1). When the site-writing check blocks a site for "robot-like" sentence lengths, should we keep that check?
- 1a (recommended) Keep it but only measure real paragraphs, using the seed's proven fix.
- 1b Delete it and leave writing quality to the reviewing agent.

### Carries
- Seed #88 local fix: split at block-level element boundaries, count only segments closed by . ! ?. All 10 sites 0.46-0.60, thresholds unchanged. Fixture pages needed a second sentence.

## Findings
- `audit-core.ts:840-846` whole-page split (A, B, C).
- B preferred 1b: the band was never calibrated against labelled writing. A and C kept 1a: the fix is measured and keeps an automatic guard.

## Taken
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Answer 1a. Reason: proven on 10 real sites, keeps an automatic guard. Foreclosed: 1b, removing the variance blocker.
