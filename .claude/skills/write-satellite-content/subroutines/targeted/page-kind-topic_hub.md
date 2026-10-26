# Page Kind: topic_hub

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the topic intro`, `the subtopic list`, `the next steps`
- `optional_sections`: `the glossary`
- `body_link_host`: `the subtopic list`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `subject`

The page is about `subject`; frame the content around it.

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the topic intro` (prose only): define the topic in the `editorial_identity.voice` voice.
- `the subtopic list` (heading plus prose): Markdown list of supplied subtopics. List the brief's `children[]`, one `[title](url)` Markdown link each — every child linked exactly once. Children differ through supplied facts only. Emit `[[BODY_LINK_HOST]]` in a framing paragraph or relevant list item only when the brief carries `client_link` and it is natural.
- Optional `the glossary` (heading plus prose): short terms only if useful.
- `the next steps` (heading plus prose): guide readers to the next internal topic or action without inventing links.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in explanatory body copy.

## Validation

- The subtopic list exists.
- Sentinel count is 0 or 1.
- No YAML front matter appears.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
