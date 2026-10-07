# Offer reservation on non-offer builds

## Question
Q1: Split offer reservation into its own route (Stopsol), or keep one route and make the subroutine not require inputs when no offer_slug is bound?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L03 route split: issues/closed/fork-context-size/route-required/brief.md:16.

## Findings
- Stopsol patch: new route offer-data-extraction-prep used by advertising-landing-page.
- Round 24 exchange (2026-10-06, batched with sibling forks): A view consumer-repo-health/slots/round24-A.md, B blind round consumer-repo-health/slots/round24-B.md, merged consumer-repo-health/slots/round24-merged.md (rebuttal applied), rebuttal consumer-repo-health/slots/round24-rebuttal-B.md. Recommend 1a release-owned scope with migration findings, 2a offer-data-extraction-prep route, 3a explicit apply-change routes with the targeted bundles retired; hook-test-budget moot (A,B unless marked).

## Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 24 Q2: 2a.

Reason (operator, recommended option): each route asks only for what it runs.

- New dev-build-astro route offer-data-extraction-prep = data-extraction-prep plus prep/offer-reservation in its current order. data-extraction-prep drops offer-reservation (SKILL.md:255-265).
- advertising-landing-page.md:99-103 and every direct offer caller select it. A bound offer_slug dispatch must use the offer route, and validation rejects a bound offer on the plain route.
- Plain repairs: offer-reservation frontmatter and body agree on workspace (offer-reservation.md:10-14,55). offer_slug and slug reconcile (:49,56,63). Bound reservation receives resolved workspace, project, form and variant facts (reserve-offer.ts:104-109).
- Union validator unchanged (validate-handoff-schema.ts:1197-1215).
- Designed from HEAD, not ported from Stopsol's local route.
- Done criteria: non-offer build with no offer facts, offer build with valid facts, bound offer missing a fact (refused), real route collision, no offers entry written on a non-offer run.

Foreclosed: conditional no-op reservation in one route (2b).
