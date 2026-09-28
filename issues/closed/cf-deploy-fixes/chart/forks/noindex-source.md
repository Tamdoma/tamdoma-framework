# Noindex source

## Question
1 (round 2). Should deploy allow a site where every page is hidden from Google?
- 1a (recommended) Deploy looks at the built pages. If every page is noindex, it skips the sitemap and records that.
- 1b Deploy also reads the declared hidden-pages list and requires both to match.

### Carries
- Round 1 question 4 was asked back as an explanation request: "When did this happen? ... why there would be a website that has no index at all ... landing pages workspace".

## Findings
- Reported 2026-09-28 11:27 UTC by CastrumS, consumer advertising landing project, every route noindex by operator decision.
- `advertising-landing-page.md:771,1156,150-174`, `deploy-core.ts:450-456,769-812`, `verification-gates.md:241` (A).
- B preferred 1b (intent plus pages), C switched to 1a: pages cannot disagree with what ships.

## Taken
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

Answer 1a. Reason: no new setting, matches what ships, the build already checks declared noindex routes. Foreclosed: 1b, a second intent check at deploy.
