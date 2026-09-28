# What does retirement deliver now, and what waits for v2?

## Question
Q1 · What does the retirement leaf change now, before any network has moved?
Q2 · Who moves each old network onto v2, and how is "moved" checked?

### Carries
- [legacy-route](legacy-route.md) Taken 1a.
- satellite-update-loop Q40-44: renderer upgrades are explicit and pinned.
- Published routes must not be re-slugged (topical-page-planning findings).

## Findings
- The runbook, lock Q12 text and v1 blueprint describe legacy rebuilds as supported. (B,C)
- Deleting dev-build-astro and dev-anonymize-dom before old networks move leaves in-flight builds without tools. (A)
- Not yet researched: whether v2 network-build can take an existing network's domains, routes and content without re-slugging.

## Taken
