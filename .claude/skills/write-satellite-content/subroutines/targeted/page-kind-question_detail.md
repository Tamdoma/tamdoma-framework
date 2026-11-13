# Page Kind: question_detail

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `dilutor_link_count`: the length of the brief's `dilutors[]`, 2-5 links
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Duties:

- Open with a line or two setting up the question; it carries no heading because the hero prints the planned title.
- The direct answer up front.
- The context a reader needs to judge the answer.
- What the reader does next.
- The expert's closing observation.
- Related questions when the input supplies them.

When the brief carries `client_link`, emit `[[BODY_LINK_HOST]]` where the planned anchor fits the page and the writing brief's client-link rule allows.

`direction.section_intents` steers the section plan. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.

## Validation

- The page covers its kind's duties per the writing brief and `direction.section_intents`.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
