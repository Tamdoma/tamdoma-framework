# Page Kind: topic_cluster

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the topic opening`, `the question list`, `the expert guidance`
- `optional_sections`: `the related topics`
- `body_link_host`: null
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the topic opening` (heading plus prose): introduce the topic cluster.
- `the question list` (heading plus prose): list the brief's `children[]`, one `[title](url)` Markdown link each — every child linked exactly once. Children differ through supplied facts only.
- `the expert guidance` (heading plus prose): guidance that ties the questions together.
- Optional `the related topics` (heading plus prose): related topics when the input supplies them.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Do not emit `[[BODY_LINK_HOST]]`; this page kind hosts no body client link. Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

## Validation

- The opening, question-list, and guidance parts are all present.
- Every `children[]` entry is linked exactly once in the question list.
- Sentinel count is exactly 0.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
