# Consumer audit

## Question
Q9b. Is the deployed-consumer audit a read-only inventory leaf in this repo, or an operator step outside the framework? Which repos are in scope?

### Carries
- A's read-only sweep of ~/Work above (one router hit: Igor Zujic).
- A leaf cannot write to consumer repos; an inventory deliverable can.

## Findings
- better-than-training (A): grep of ~/Work consumer layouts, 2026-09-18.
- model-knowledge (both): scope needs the operator's list of deployed sites and framework revisions; no source can supply it.
- Recommendation (both): separate read-only inventory deliverable with per-site router, Astro version and GA4 history-measurement status. Rewriting consumers is not in scope.

## Taken
Operator 2026-09-18: "9b - don't check anything. I'll tell the devs to check and reimplement"
No audit leaf and no operator inventory in this chart. Consumer checks are the developers' job outside the framework. Foreclosed: inventory leaf.
