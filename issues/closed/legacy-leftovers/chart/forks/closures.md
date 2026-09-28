# Closures

## Question
7 (round 1). When do we close the reports that need no work on GitHub?
- 7a (recommended) Close #91 and #103 now with proof. Close #87, #89, #99 when the v1 deletion lands.
- 7b Close all five now.

### Carries
- None.

## Findings
- #91 fixed by 0f722250f, #103 by 400609680 (A, B, C). #87, #89, #99 are v1 only.

## Taken
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Answer 7a. Done 2026-09-28: `akrogon close` ran for #91 and #103. #87, #89, #99 wait on remove-legacy-route. Foreclosed: 7b.

Done 2026-09-28 after remove-legacy-route merged: `akrogon close` ran for #87, #89, #99 with `--by "legacy-route-retirement/remove-legacy-route 16408d081"`.
