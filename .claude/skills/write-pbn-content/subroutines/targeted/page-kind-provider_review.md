# Page Kind: provider_review

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.provider_review`. Respect `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.provider_review.required_sections`: `provider-name`, `verdict`, `pros-cons`, `comparison-summary`, `cta`
- `page_kind_anatomy.provider_review.optional_sections`: `pricing-note`
- `body_link_host`: `comparison-summary`
- `dilutor_placeholder_count`
- `target_word_count_band`

Output structure:

1. `provider-name`: H1 using the supplied provider name.
2. `verdict`: careful, evidence-light summary.
3. `pros-cons`: balanced bullets without fake firsthand claims.
4. Optional `pricing-note`: include only supplied pricing context.
5. `comparison-summary`: compare fit and alternatives. Emit `[[BODY_LINK_HOST]]` here only when the planned anchor fits.
6. `cta`: next-step language.

Place `[[DILUTOR_PLACEHOLDER_<N>]]` tokens outside footer-like copy according to `dilutor_placeholder_count`.

## Validation

- Provider name appears in heading.
- Pros and cons sections exist.
- Sentinel count is 0 or 1.
