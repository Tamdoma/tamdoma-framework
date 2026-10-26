# Page Kind: question_detail

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `the short answer`, `the diagnostic context`, `the next steps`, `the expert note`
- `optional_sections`: `the related questions`
- `body_link_host`: `the next steps`
- `dilutor_link_count`: the length of the brief's `dilutors[]`, 2-5 links
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the opening` (prose only): a line or two setting up the question; it carries no heading because the hero prints the planned title.
- `the short answer` (heading plus prose): the direct answer up front.
- `the diagnostic context` (heading plus prose): the context a reader needs to judge the answer.
- `the next steps` (heading plus prose): what the reader does next. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link`.
- `the expert note` (heading plus prose): the expert's closing observation.
- Optional `the related questions` (heading plus prose): related questions when the input supplies them.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

## Validation

- The opening, answer, context, next-step, and expert parts are all present.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
