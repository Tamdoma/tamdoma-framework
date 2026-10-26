# Page Kind: comparison

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the intro`, `the methodology note`, `the comparison table`, `the row commentary`, `the closing recommendation`
- `optional_sections`: `the questions`
- `body_link_host`: `the closing recommendation`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `provider_records[]`: the geography records for every provider in `ranking.order`, including `facts[]`, `google_rating`, and `google_review_count` with their `source_url` and `observed_at`
- `ranking`: the geography `ranking` (`label`, `criterion`, `direction`, `evidence`, `order`)
- `proper_noun_allowlist[]`: geography provider names, names in provider fact claims and the ranking label, persona credentials and affiliations, dossier city names, and `Google`
- `subject`

The page is about `subject`; frame the content around it.
The `subject` frames the comparison angle; still table every ranked provider.

Citation rule, literal: every number, date, or named credential printed about a provider has a matching `claim_bindings[]` entry in the evidence draft and is cited in one of two forms:

- The provider has a `google_business_profile` URL: link the supporting words in that sentence to the profile URL — `a [4.8 rating across 190 reviews](https://www.google.com/maps/place/ChIJaaaa)` — or cover several of that provider's facts with one page-level line `Source: [Sunward Air](https://www.google.com/maps/place/ChIJaaaa), 2026-09-28`.
- The fact's `source_url` host is the provider's own website, or the provider has no profile: name that host in plain text with no link and no scheme, inline or as `Source: sunwardair.example, 2026-09-28`.

Never print a raw URL. A link whose anchor names a provider targets that provider's `google_business_profile` URL or the link does not exist. A null value is described as unavailable, never printed as a number. Competitors get no claim beyond their sourced facts.

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the intro` (prose only): frame what is being compared.
- `the methodology note` (heading plus prose): required; name `ranking.label`, the client's evidence value, and its source.
- `the comparison table` (heading plus prose): Markdown table with plain criteria.
- `the row commentary` (heading plus prose): prose explanation for each row.
- Optional `the questions` (heading plus prose): two concise questions if source context supports them.
- `the closing recommendation` (heading plus prose): recommendation paragraph. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and the planned anchor fits.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — outside the table so link syntax does not corrupt table rows.

## Validation

- The comparison table exists.
- The closing recommendation exists.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
