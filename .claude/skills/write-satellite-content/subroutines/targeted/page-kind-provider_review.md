# Page Kind: provider_review

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.provider_review`. Respect `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.provider_review.required_sections`: `provider-name`, `verdict`, `pros-cons`, `comparison-summary`, `cta`
- `page_kind_anatomy.provider_review.optional_sections`: `pricing-note`
- `body_link_host`: `comparison-summary`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`
- `proper_noun_allowlist[]`: geography provider names, persona credentials and affiliations, dossier city names, and `Google`
- `provider_record`: the geography record named by the sitemap `provider_name`, including `facts[]`, `google_rating`, and `google_review_count` with their `source_url` and `observed_at`
- `ranking`: the geography `ranking` (`criterion`, `direction`, `evidence`, `order`)

Citation rule, literal: every number, date, or named credential printed about a provider has a matching `claim_bindings[]` entry in the evidence draft and is cited in one of two forms:

- The provider has a `google_business_profile` URL: link the supporting words in that sentence to the profile URL — `a [4.8 rating across 190 reviews](https://www.google.com/maps/place/ChIJaaaa)` — or cover several of that provider's facts with one page-level line `Source: [Sunward Air](https://www.google.com/maps/place/ChIJaaaa), 2026-09-28`.
- The fact's `source_url` host is the provider's own website, or the provider has no profile: name that host in plain text with no link and no scheme, inline or as `Source: sunwardair.example, 2026-09-28`.

Never print a raw URL. A link whose anchor names a provider targets that provider's `google_business_profile` URL or the link does not exist. A null value is described as unavailable, never printed as a number.

Output structure:

1. `provider-name`: H1 using the supplied provider name from `proper_noun_allowlist[]`.
2. `verdict`: careful, evidence-light summary. For the client page, state `ranking.criterion`, its direction, and the client's evidence value as the reason for first place.
3. `pros-cons`: balanced bullets without fake firsthand claims.
4. Optional `pricing-note`: include only supplied pricing context.
5. `comparison-summary`: compare fit and alternatives. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and the planned anchor fits.
6. `cta`: next-step language.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — outside footer-like copy.

## Validation

- Provider name appears in heading.
- Pros and cons sections exist.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
