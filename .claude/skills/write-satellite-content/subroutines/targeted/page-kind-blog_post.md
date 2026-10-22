# Page Kind: blog_post

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `the lead-in`, `the body sections`, `the conclusion`, `the call to action`
- `optional_sections`: `the checklist`
- `body_link_host`: `the conclusion`
- `dilutor_link_count`: the length of the brief's `dilutors[]`

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Output structure:

1. `the opening` (prose only): a line or two opening the post; it carries no heading because the hero prints the planned title.
2. `the lead-in` (prose only): short context paragraph.
3. `the body sections` (heading plus prose): sections with concrete steps the reader can take, check or ask about, within the writing brief's facts.
4. Optional `the checklist` (heading plus prose): use only when it helps the topic.
5. `the conclusion` (heading plus prose): summarize the practical recommendation. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and the anchor fits.
6. `the call to action` (heading plus prose): restrained next step.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — across separate editorial sections.

## Validation

- The conclusion part exists.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
