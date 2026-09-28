# Page Kind: article

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.article`. Stay within `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.article.required_sections`: `title`, `intro`, `h2-h3-structure`, `conclusion`
- `page_kind_anatomy.article.optional_sections`: `sources-note`
- `body_link_host`: `conclusion`
- `dilutor_placeholder_count`
- `target_word_count_band`
- `subject`

The page is about `subject`; frame the content around it.

Output structure:

1. `title`: H1 matching the article topic.
2. `intro`: clear thesis and scope.
3. `h2-h3-structure`: multiple H2 sections with H3 detail where useful.
4. Optional `sources-note`: mention only provided authority context; no fabricated citations.
5. `conclusion`: practical recommendation. Emit `[[BODY_LINK_HOST]]` near the conclusion only when the planned anchor is editorially justified.

Spread `[[DILUTOR_PLACEHOLDER_<N>]]` tokens across non-adjacent sections according to `dilutor_placeholder_count`.

## Validation

- Target word count band is respected.
- H2 structure exists.
- Sentinel count is 0 or 1.
