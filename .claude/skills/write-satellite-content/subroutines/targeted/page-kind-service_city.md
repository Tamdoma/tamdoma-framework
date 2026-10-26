# Page Kind: service_city

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `the local context`, `what the service is`, `the benefits`, `the call to action`
- `optional_sections`: `the nearby areas`
- `body_link_host`: `the benefits`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the opening` (prose only): a line or two naming the service and city; it carries no heading because the hero prints the planned title.
- `the local context` (heading plus prose): mention supplied city/geography as context, not as a claimed office address.
- `what the service is` (heading plus prose): explain the service plainly.
- `the benefits` (heading plus prose): benefits tied to local needs. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and it is topically natural.
- Optional `the nearby areas` (heading plus prose): include only provided service-area names.
- `the call to action` (heading plus prose): modest local next step.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in body sections. Do not fabricate NAP details.

## Validation

- Every part the page needs is present.
- City context appears in substantive prose.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
