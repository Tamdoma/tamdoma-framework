# Page Kind: question_detail

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `the short answer`, `the diagnostic context`, `the next steps`, `the expert note`
- `optional_sections`: `the related questions`
- `body_link_host`: `the next steps`
- `dilutor_link_count`: the length of the brief's `dilutors[]`, 2-5 links

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Output structure:

1. `the opening` (prose only): a line or two setting up the question; it carries no heading because the hero prints the planned title.
2. `the short answer` (heading plus prose): the direct answer up front.
3. `the diagnostic context` (heading plus prose): the context a reader needs to judge the answer.
4. `the next steps` (heading plus prose): what the reader does next. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link`.
5. `the expert note` (heading plus prose): the expert's closing observation.
6. Optional `the related questions` (heading plus prose): related questions when the input supplies them.

Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

## Validation

- The opening, answer, context, next-step, and expert parts exist in order.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
