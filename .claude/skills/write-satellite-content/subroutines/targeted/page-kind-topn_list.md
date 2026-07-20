# Page Kind: topn_list

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.topn_list`. Stay within `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.topn_list.required_sections`: `intro`, `ranked-list`, `entry-blurbs`, `verdict`
- `page_kind_anatomy.topn_list.optional_sections`: `methodology-note`
- `body_link_host`: `entry-blurbs`
- `dilutor_placeholder_count`
- `target_word_count_band`

Output structure:

1. `intro`: explain the list scope.
2. Optional `methodology-note`: simple criteria, no invented scoring source.
3. `ranked-list`: numbered entries.
4. `entry-blurbs`: one useful blurb per entry. Emit `[[BODY_LINK_HOST]]` in one relevant blurb only if natural.
5. `verdict`: summarize fit, tradeoffs, and next step.

Emit exactly `dilutor_placeholder_count` `[[DILUTOR_PLACEHOLDER_<N>]]` tokens in list entries or intro content, never in hidden metadata.

## Validation

- Ranked entries are present.
- Sentinel count is 0 or 1.
- Dilutor placeholders are not duplicated.
