# Page Kind: article

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `the lead-in`, `the body sections`, `the conclusion`
- `optional_sections`: `the sources note`
- `body_link_host`: `the conclusion`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `subject`

The page is about `subject`; frame the content around it.

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the opening` (prose only): a line or two opening the article; it carries no heading because the hero prints the planned title.
- `the lead-in` (prose only): clear thesis and scope.
- `the body sections` (heading plus prose): multiple sections with subheadings where useful.
- Optional `the sources note` (heading plus prose): mention only provided authority context; no fabricated citations.
- `the conclusion` (heading plus prose): practical recommendation. Emit `[[BODY_LINK_HOST]]` near the conclusion only when the brief carries `client_link` and the planned anchor is editorially justified.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — spread across non-adjacent sections.

## Validation

- The opening, lead-in, body, and conclusion parts are all present.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
