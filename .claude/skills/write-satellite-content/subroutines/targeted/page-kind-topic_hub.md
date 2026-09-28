# Page Kind: topic_hub

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.topic_hub`. Respect `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.topic_hub.required_sections`: `topic-intro`, `linked-subtopic-list`, `next-steps`
- `page_kind_anatomy.topic_hub.optional_sections`: `glossary`
- `body_link_host`: `linked-subtopic-list`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`
- `subject`

The page is about `subject`; frame the content around it.

Output structure:

1. `topic-intro`: define the topic in the persona voice.
2. `linked-subtopic-list`: Markdown list of supplied subtopics. Emit `[[BODY_LINK_HOST]]` in a framing paragraph or relevant list item only when the brief carries `client_link` and it is natural.
3. Optional `glossary`: short terms only if useful.
4. `next-steps`: guide readers to the next internal topic or action without inventing links.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in explanatory body copy.

## Validation

- Subtopic list exists.
- Sentinel count is 0 or 1.
- No YAML front matter appears.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
