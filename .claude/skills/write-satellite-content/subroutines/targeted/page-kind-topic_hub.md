# Page Kind: topic_hub

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `topic-intro`, `linked-subtopic-list`, `next-steps`
- `optional_sections`: `glossary`
- `body_link_host`: `linked-subtopic-list`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `subject`

The page is about `subject`; frame the content around it.

Output structure:

1. `topic-intro`: define the topic in the `editorial_identity.voice` voice.
2. `linked-subtopic-list`: Markdown list of supplied subtopics. List the brief's `children[]` in sitemap order, one `[title](url)` Markdown link each — every child linked exactly once. Emit `[[BODY_LINK_HOST]]` in a framing paragraph or relevant list item only when the brief carries `client_link` and it is natural.
3. Optional `glossary`: short terms only if useful.
4. `next-steps`: guide readers to the next internal topic or action without inventing links.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in explanatory body copy.

## Validation

- Subtopic list exists.
- Sentinel count is 0 or 1.
- No YAML front matter appears.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
