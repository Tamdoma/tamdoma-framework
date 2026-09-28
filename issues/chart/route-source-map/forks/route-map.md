# Route map

## Question
3 (round 1). How should two tools find out which data file feeds which web page?
- 3a (recommended) The website build writes one page map (page, data file, template), and both tools read it.
- 3b Each tool works it out on its own.

### Carries
- #101 data files already declare their own `route` field.
- #98 includes a canonical-domain precedence defect that needs no fork.

## Findings
- `link-check.ts:38-51`, `route-pairing.ts:15-29,61-68`, `data-extractor.ts:78-83` (B, C).
- C proposed the shared map. B asked for explicit route-to-source evidence checkable against built routes, not inferred imports, and noted the two consumers need different facts: changed-source evidence and full route identity.

## Taken
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Answer 3a. Reason: one source fixes both bugs and the tools cannot drift apart. Foreclosed: 3b, per-tool inference.
