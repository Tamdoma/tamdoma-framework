# Page Kind: comparison

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.comparison`. Keep inside `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.comparison.required_sections`: `intro`, `methodology-note`, `comparison-table`, `row-commentary`, `verdict`
- `page_kind_anatomy.comparison.optional_sections`: `faq`
- `body_link_host`: `verdict`
- `dilutor_placeholder_count`
- `target_word_count_band`
- `provider_records[]`: the geography records for every provider in `ranking.order`, including `facts[]`, `google_rating`, and `google_review_count` with their `source_url` and `observed_at`
- `ranking`: the geography `ranking` (`criterion`, `direction`, `evidence`, `order`)
- `proper_noun_allowlist[]`: geography provider names, persona credentials and affiliations, dossier city names, and `Google`
- `subject`

The page is about `subject`; frame the content around it.
The `subject` frames the comparison angle; still table every ranked provider.

Prose rule, literal: a number, date, or named credential about a provider appears only with its `source_url` in the same sentence or a footnote line `Source: <url>, <observed_at>`. A null value is described as unavailable, never printed as a number. Competitors get no claim beyond their sourced facts.

Output structure:

1. `intro`: frame what is being compared.
2. `methodology-note`: required; name `ranking.criterion`, the client's evidence value, and its source.
3. `comparison-table`: Markdown table with plain criteria.
4. `row-commentary`: prose explanation for each row.
5. Optional `faq`: two concise questions if source context supports them.
6. `verdict`: recommendation paragraph. Emit `[[BODY_LINK_HOST]]` here only when the planned anchor fits.

Emit `[[DILUTOR_PLACEHOLDER_<N>]]` tokens outside the table so replacements do not corrupt table syntax.

## Validation

- Comparison table exists.
- Verdict exists.
- Sentinel count is 0 or 1.
