# Page Kind: blog_post

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `title`, `intro`, `h2-sections`, `conclusion`, `cta`
- `optional_sections`: `checklist`
- `body_link_host`: `conclusion`
- `dilutor_link_count`: the length of the brief's `dilutors[]`

Output structure:

1. `title`: H1 matching the page topic.
2. `intro`: short context paragraph.
3. `h2-sections`: H2 sections with concrete steps the reader can take, check or ask about, within the writing brief's facts.
4. Optional `checklist`: use only when it helps the topic.
5. `conclusion`: summarize the practical recommendation. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and the anchor fits.
6. `cta`: restrained next step.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — across separate editorial sections.

## Validation

- Conclusion exists.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
