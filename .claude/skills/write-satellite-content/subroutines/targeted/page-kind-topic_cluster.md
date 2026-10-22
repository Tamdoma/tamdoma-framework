# Page Kind: topic_cluster

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the topic opening`, `the question list`, `the expert guidance`
- `optional_sections`: `the related topics`
- `body_link_host`: null
- `dilutor_link_count`: the length of the brief's `dilutors[]`

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Output structure:

1. `the topic opening` (heading plus prose): introduce the topic cluster.
2. `the question list` (heading plus prose): list the brief's `children[]` in sitemap order, one `[title](url)` Markdown link each — every child linked exactly once.
3. `the expert guidance` (heading plus prose): guidance that ties the questions together.
4. Optional `the related topics` (heading plus prose): related topics when the input supplies them.

Do not emit `[[BODY_LINK_HOST]]`; this page kind hosts no body client link. Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

## Validation

- The opening, question-list, and guidance parts exist in order.
- Every `children[]` entry is linked exactly once in the question list.
- Sentinel count is exactly 0.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
