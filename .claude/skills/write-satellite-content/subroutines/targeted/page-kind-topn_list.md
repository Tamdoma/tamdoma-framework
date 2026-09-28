# Page Kind: topn_list

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.topn_list`. Stay within `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.topn_list.required_sections`: `intro`, `methodology-note`, `ranked-list`, `entry-blurbs`, `verdict`
- `body_link_host`: `entry-blurbs`
- `dilutor_placeholder_count`
- `target_word_count_band`
- `provider_records[]`: the geography records for every provider in `ranking.order`, including `facts[]`, `google_rating`, and `google_review_count` with their `source_url` and `observed_at`
- `ranking`: the geography `ranking` (`criterion`, `direction`, `evidence`, `order`)
- `proper_noun_allowlist[]`: geography provider names, persona credentials and affiliations, dossier city names, and `Google`
- `subject`

The page is about `subject`; frame the content around it.

Prose rule, literal: a number, date, or named credential about a provider appears only with its `source_url` in the same sentence or a footnote line `Source: <url>, <observed_at>`. A null value is described as unavailable, never printed as a number. Competitors get no claim beyond their sourced facts.

Output structure:

1. `intro`: explain the list scope.
2. `methodology-note`: required; name `ranking.criterion`, the client's evidence value, and its source.
3. `ranked-list`: numbered entries in `ranking.order`.
4. `entry-blurbs`: one useful blurb per entry. Emit `[[BODY_LINK_HOST]]` in one relevant blurb only if natural.
5. `verdict`: summarize fit, tradeoffs, and next step.

Emit exactly `dilutor_placeholder_count` `[[DILUTOR_PLACEHOLDER_<N>]]` tokens in list entries or intro content, never in hidden metadata.

## Validation

- Ranked entries are present.
- Sentinel count is 0 or 1.
- Dilutor placeholders are not duplicated.
