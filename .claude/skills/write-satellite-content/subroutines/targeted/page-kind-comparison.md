# Page Kind: comparison

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.comparison`. Keep inside `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.comparison.required_sections`: `intro`, `comparison-table`, `row-commentary`, `verdict`
- `page_kind_anatomy.comparison.optional_sections`: `faq`
- `body_link_host`: `verdict`
- `dilutor_placeholder_count`
- `target_word_count_band`

Output structure:

1. `intro`: frame what is being compared.
2. `comparison-table`: Markdown table with plain criteria.
3. `row-commentary`: prose explanation for each row.
4. Optional `faq`: two concise questions if source context supports them.
5. `verdict`: recommendation paragraph. Emit `[[BODY_LINK_HOST]]` here only when the planned anchor fits.

Emit `[[DILUTOR_PLACEHOLDER_<N>]]` tokens outside the table so replacements do not corrupt table syntax.

## Validation

- Comparison table exists.
- Verdict exists.
- Sentinel count is 0 or 1.
