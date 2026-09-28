# Page Kind: comparison

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.comparison`. Keep inside `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.comparison.required_sections`: `intro`, `methodology-note`, `comparison-table`, `row-commentary`, `verdict`
- `page_kind_anatomy.comparison.optional_sections`: `faq`
- `body_link_host`: `verdict`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`
- `provider_records[]`: the geography records for every provider in `ranking.order`, including `facts[]`, `google_rating`, and `google_review_count` with their `source_url` and `observed_at`
- `ranking`: the geography `ranking` (`criterion`, `direction`, `evidence`, `order`)
- `proper_noun_allowlist[]`: geography provider names, persona credentials and affiliations, dossier city names, and `Google`
- `subject`

The page is about `subject`; frame the content around it.
The `subject` frames the comparison angle; still table every ranked provider.

Citation rule, literal: every number, date, or named credential printed about a provider has a matching `claim_bindings[]` entry in the evidence draft and is cited in one of two forms:

- The provider has a `google_business_profile` URL: link the supporting words in that sentence to the profile URL — `a [4.8 rating across 190 reviews](https://www.google.com/maps/place/ChIJaaaa)` — or cover several of that provider's facts with one page-level line `Source: [Sunward Air](https://www.google.com/maps/place/ChIJaaaa), 2026-09-28`.
- The fact's `source_url` host is the provider's own website, or the provider has no profile: name that host in plain text with no link and no scheme, inline or as `Source: sunwardair.example, 2026-09-28`.

Never print a raw URL. A link whose anchor names a provider targets that provider's `google_business_profile` URL or the link does not exist. A null value is described as unavailable, never printed as a number. Competitors get no claim beyond their sourced facts.

Output structure:

1. `intro`: frame what is being compared.
2. `methodology-note`: required; name `ranking.criterion`, the client's evidence value, and its source.
3. `comparison-table`: Markdown table with plain criteria.
4. `row-commentary`: prose explanation for each row.
5. Optional `faq`: two concise questions if source context supports them.
6. `verdict`: recommendation paragraph. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and the planned anchor fits.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — outside the table so link syntax does not corrupt table rows.

## Validation

- Comparison table exists.
- Verdict exists.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
