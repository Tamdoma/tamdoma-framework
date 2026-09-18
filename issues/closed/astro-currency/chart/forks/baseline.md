# Baseline

## Question
Q10. Does "latest" mean a recorded, tested baseline (7.3.3 today, integrations and lockfile committed, refreshed on an explicit decision), or resolving npm `latest` at every generation?
Q11. New builds only on the baseline, or also migrate the existing 5.x and 6.4.7 consumers, and if so which ones?

### Carries
- Blocked by astro-mpa-default/route-model for the layout; no intermediate ClientRouter step.
- Node 22.12 must exist in every deploy build (Cloudflare Workers build, local).

## Findings
- better-than-training (both): npm registry astro/latest 7.3.3, engines, read 2026-09-18.
- better-than-training (both): v6 and v7 upgrade guides mapped against kit usage in INTAKE.
- Q10 recommendation (both): recorded tested baseline. Floating `latest` makes "no regression" unrepeatable.
- Q11 recommendation (both): framework output targets the baseline; named consumers migrate through an explicit compatibility transaction with a behavior baseline (routes, redirects, sitemap, forms, pageviews) tested from a 5.x origin and a 6.4.7 origin. Migrating unknown consumers is untestable.
- Pitfalls (B): no kit markup was proven malformed for the Rust compiler in this read; build the materialized kit, do not regex it. Do not remove `.cjs` helpers or rewrite the markdown pipeline by guide heading.

## Taken
Operator 2026-09-18: "10a | 11a - How will this tested upgrade look like? What do I tell the developers? Or is it gonna be automatic? The sides must not break."
Q10: recorded tested baseline (7.3.3 today) with integrations and lockfile, bumped by explicit decision. Q11: framework generation on the baseline plus a tested migration route; no consumer repo touched by a leaf. Operator question on the route's shape answered in round 2. Foreclosed: floating latest, consumer execution in this batch.

Operator 2026-09-18, round 2: "1a"
Migration route as one transaction: read-only preflight that halts on unrecognized shapes, baseline capture, migration on an isolated copy keyed on inspected usage, candidate build compared on routes, sitemap, structural form check and pageview, patch and lockfile applied only on full pass, real project untouched on failure. Two independently buildable origin fixtures (5.x, 6.4.7). Developers run the build skill per project; not automatic across repos. Foreclosed: in-place edits with gates afterwards.
