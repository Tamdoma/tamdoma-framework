# Page Kind: blog_post

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `the lead-in`, `the body sections`, `the conclusion`, `the call to action`
- `optional_sections`: `the checklist`
- `body_link_host`: `the conclusion`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the opening` (prose only): a line or two opening the post; it carries no heading because the hero prints the planned title.
- `the lead-in` (prose only): short context paragraph.
- `the body sections` (heading plus prose): sections with concrete steps the reader can take, check or ask about, within the writing brief's facts.
- Optional `the checklist` (heading plus prose): use only when it helps the topic.
- `the conclusion` (heading plus prose): summarize the practical recommendation. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and the anchor fits.
- `the call to action` (heading plus prose): restrained next step.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — across separate editorial sections.

## Validation

- The conclusion part exists.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
