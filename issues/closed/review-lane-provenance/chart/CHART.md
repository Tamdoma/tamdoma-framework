# Chart: review-lane-provenance

## Destination
A `review_or_comparison` site reviews real providers found by a web-search agent, ranks the client first on verifiable data with the reason printed, emits no rating or reviewer markup, and halts before planning when the data cannot rank the client first.

## Forks taken
- [Third-party identity](forks/third-party-identity.md): real providers found, not invented; client ranked first on verifiable data with the reason stated (2026-09-22, Q1).
- [Provider source](forks/provider-source.md): web-search agent writes the frozen provider file, no approval gate, every fact carries source URL and date (2026-09-22, Q2, Q6, Q7).
- [Review markup](forks/review-markup.md): full prose reviews from the data, no rating or reviewer markup, halt `CLIENT_NOT_RANKABLE` (2026-09-22, Q3 to Q5).

## Open forks

## Fog

## Off route
- Client identity (`partner_business` NAP from `entity_intake`): already enforced (`arch-discover-page-schema/process.md:13`).

Handed off 2026-09-22
