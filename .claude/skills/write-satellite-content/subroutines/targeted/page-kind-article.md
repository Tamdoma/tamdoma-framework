# Page Kind: article

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `the lead-in`, `the body sections`, `the conclusion`
- `optional_sections`: `the sources note`
- `body_link_host`: `the conclusion`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `subject`

The page is about `subject`; frame the content around it.

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Output structure:

1. `the opening` (prose only): a line or two opening the article; it carries no heading because the hero prints the planned title.
2. `the lead-in` (prose only): clear thesis and scope.
3. `the body sections` (heading plus prose): multiple sections with subheadings where useful.
4. Optional `the sources note` (heading plus prose): mention only provided authority context; no fabricated citations.
5. `the conclusion` (heading plus prose): practical recommendation. Emit `[[BODY_LINK_HOST]]` near the conclusion only when the brief carries `client_link` and the planned anchor is editorially justified.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — spread across non-adjacent sections.

## Validation

- The opening, lead-in, body, and conclusion parts exist in order.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
