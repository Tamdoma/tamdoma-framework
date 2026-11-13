# Page Kind: service_city

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Duties:

- Open with a line or two naming the service and city; it carries no heading because the hero prints the planned title.
- Mention supplied city/geography as context, not as a claimed office address.
- Explain the service plainly.
- Benefits tied to local needs.
- Provided service-area names only.
- A modest local next step.

When the brief carries `client_link`, emit `[[BODY_LINK_HOST]]` where the planned anchor fits the page and the writing brief's client-link rule allows.

`direction.section_intents` steers the section plan. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in body sections. Do not fabricate NAP details.

Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.

## Validation

- The page covers its kind's duties per the writing brief and `direction.section_intents`.
- City context appears in substantive prose.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
