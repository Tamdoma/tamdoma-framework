# Page Kind: geo_cluster

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the geo opening`, `the local questions`, `the service area context`
- `optional_sections`: `the nearby questions`
- `body_link_host`: null
- `dilutor_link_count`: the length of the brief's `dilutors[]`, 2-4 links

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Output structure:

1. `the geo opening` (heading plus prose): introduce the area this page covers.
2. `the local questions` (heading plus prose): the local questions this page collects.
3. `the service area context` (heading plus prose): how the coverage ties to the service area.
4. Optional `the nearby questions` (heading plus prose): nearby-area questions when the input supplies them.

Do not emit `[[BODY_LINK_HOST]]`; this page kind hosts no body client link. Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

## Validation

- The opening, local-question, and service-area parts exist in order.
- Sentinel count is exactly 0.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
