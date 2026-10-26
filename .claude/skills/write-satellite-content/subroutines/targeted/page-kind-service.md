# Page Kind: service

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `the problem`, `what the service is`, `the benefits`, `the call to action`
- `optional_sections`: `the questions`
- `body_link_host`: `the benefits`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `proper_noun_allowlist[]`: approved names, aliases, credentials, and affiliations; names in the brief's provider fact claims and ranking label are also allowed

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the opening` (prose only): a line or two naming the supplied service; it carries no heading because the hero prints the planned title.
- `the problem` (heading plus prose): describe the buyer problem without fear language.
- `what the service is` (heading plus prose): explain the service using only supplied facts and only proper nouns present in `proper_noun_allowlist[]` or the brief's provider fact claims and ranking label.
- `the benefits` (heading plus prose): include practical benefit bullets. Emit `[[BODY_LINK_HOST]]` in one benefit or follow-up recommendation paragraph only when the brief carries `client_link` and the planned anchor is natural.
- Optional `the questions` (heading plus prose): two short Q&A items if the input supports them.
- `the call to action` (heading plus prose): clear next step.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in non-footer prose. Do not invent guarantees, licenses, awards, addresses, or prices.

## Validation

- Every part the page needs is present.
- `[[BODY_LINK_HOST]]` appears at most once and only near the benefits part.
- No YAML front matter appears.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
