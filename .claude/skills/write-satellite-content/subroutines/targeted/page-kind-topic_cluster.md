# Page Kind: topic_cluster

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Duties:

- Introduce the topic cluster.
- List the brief's `children[]`, one `[title](url)` Markdown link each — every child is linked at least once, each `children[]` entry on its `title` and `url`. Children differ through supplied facts only.
- Guidance that ties the questions together.
- Related topics when the input supplies them.

`direction.section_intents` steers the section plan. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Do not emit `[[BODY_LINK_HOST]]`; this page kind hosts no body client link. Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

## Validation

- The page covers its kind's duties per the writing brief and `direction.section_intents`.
- Every child is linked at least once.
- Sentinel count is exactly 0.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
