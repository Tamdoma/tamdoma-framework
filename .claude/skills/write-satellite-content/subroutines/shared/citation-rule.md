# Citation rule

This file is the single statement of the citation rule for ranked, comparison and review pages and for the repair writers that fix their bodies. The context builder includes it once in each of those contexts; the page-kind and repair subroutines point here and never restate it.

Every number, date, or named credential printed about a provider has a matching `claim_bindings[]` entry in the evidence draft, and the binding is credited in one of two forms:

- The binding is a `google_rating` or `google_review_count` of a provider that carries a `google_business_profile`, or any binding whose `source_url` is that profile: link the supporting words in that sentence to the profile URL — `a [4.8 rating across 190 reviews](https://www.google.com/maps/place/ChIJaaaa)`.
- Every other binding — a fact or a ranking-evidence value from any other source, including a Google kind on a provider with no profile: name the binding's `source_url` host in plain text in that sentence.

A figure printed in a `##` heading needs a resolved binding and a matching credit in the section under it. Digits inside a provider's name need no binding; any other unbound printed dossier number is refused. A page-level `Source: [Name](profile-url), YYYY-MM-DD` line stays an accepted credit. A web address may be printed as text, though naming the source is preferred over printing its address. A link whose anchor names a provider targets that provider's `google_business_profile` URL or the link does not exist. A null value is described as unavailable, never printed as a number. Competitors get no claim beyond their sourced facts.
