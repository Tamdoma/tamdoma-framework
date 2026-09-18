# Chart: consent-jurisdiction-path

## Destination
A US-only, analytics-only site with no banner is expressible as a first-class config shape that passes analyze-requirements, consent-lifecycle and the schema, and the library's guidance conditions "deny first" on the signals that actually carry risk (opt-in jurisdictions, Clarity, ad tags) instead of a blanket rule.

## Forks taken
- [regions-empty-meaning](forks/regions-empty-meaning.md): Q1: `us` default, `[]` fail-closed, jurisdiction check at analyze-requirements Step 2. Q2: deny-when-in-doubt conditioned on opt-in regions, Clarity, ad tags.

## Fog
None.

## Off route
- Legal advice on whether a given client needs a banner: the framework records the operator's jurisdiction answer, it does not decide it.
- Emitting Google's `region` parameter in the consent default call: no reporter ask, and the framework's `regions` field is a jurisdiction list, not a gtag scope.

## Territory map
Single slot. Research in forks/regions-empty-meaning.md.

Handed off 2026-09-18
