# Page Kind: blog_post

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.blog_post`. Keep within `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.blog_post.required_sections`: `title`, `intro`, `h2-sections`, `conclusion`, `cta`
- `page_kind_anatomy.blog_post.optional_sections`: `checklist`
- `body_link_host`: `conclusion`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`

Output structure:

1. `title`: H1 matching the page topic.
2. `intro`: short context paragraph.
3. `h2-sections`: three to five H2 sections with concrete advice.
4. Optional `checklist`: use only when it helps the topic.
5. `conclusion`: summarize the practical recommendation. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and the anchor fits.
6. `cta`: restrained next step.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — across separate editorial sections.

## Validation

- H2 section count is 3 to 5.
- Conclusion exists.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
