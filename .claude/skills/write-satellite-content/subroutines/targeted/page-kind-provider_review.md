# Page Kind: provider_review

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `the verdict`, `the pros and cons`, `the alternatives comparison`, `the call to action`
- `optional_sections`: `the pricing note`
- `body_link_host`: `the alternatives comparison`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `proper_noun_allowlist[]`: geography provider names, names in provider fact claims and the ranking label, persona credentials and affiliations, dossier city names, and `Google`
- `provider_record`: the geography record named by the sitemap `provider_name`, including `facts[]`, `google_rating`, and `google_review_count` with their `source_url` and `observed_at`
- `ranking`: the geography `ranking` (`label`, `criterion`, `direction`, `evidence`, `order`)

Citation rule, literal: every number, date, or named credential printed about a provider has a matching `claim_bindings[]` entry in the evidence draft and is cited in one of two forms:

- The provider has a `google_business_profile` URL: link the supporting words in that sentence to the profile URL — `a [4.8 rating across 190 reviews](https://www.google.com/maps/place/ChIJaaaa)` — or cover several of that provider's facts with one page-level line `Source: [Sunward Air](https://www.google.com/maps/place/ChIJaaaa), 2026-09-28`.
- The fact's `source_url` host is the provider's own website, or the provider has no profile: name that host in plain text with no link and no scheme, inline or as `Source: sunwardair.example, 2026-09-28`.

Never print a raw URL. A link whose anchor names a provider targets that provider's `google_business_profile` URL or the link does not exist. A null value is described as unavailable, never printed as a number.

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the opening` (prose only): a line or two opening the review, naming the provider from `proper_noun_allowlist[]`; it carries no heading because the hero prints the planned title.
- `the verdict` (heading plus prose): careful, evidence-light summary. For the client page, state `ranking.label`, its direction, and the client's evidence value as the reason for first place.
- `the pros and cons` (heading plus prose): balanced bullets without fake firsthand claims.
- Optional `the pricing note` (heading plus prose): include only supplied pricing context.
- `the alternatives comparison` (heading plus prose): compare fit and alternatives. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and the planned anchor fits.
- `the call to action` (heading plus prose): next-step language.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — outside footer-like copy.

## Validation

- The opening names the provider.
- The verdict and the pros-and-cons parts exist.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
