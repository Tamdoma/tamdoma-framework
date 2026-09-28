# Page Kind: service

## LLM Template

Use `persona_prompt_fragment` for voice and `banned_word_prompt_fragment` for forbidden wording. Read `page_kind_anatomy.service`, honor `target_word_count_band`, and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.service.required_sections`: `service-name`, `problem-statement`, `service-description`, `benefits-list`, `cta`
- `page_kind_anatomy.service.optional_sections`: `faq`
- `body_link_host`: `benefits-list`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`
- `proper_noun_allowlist[]`: approved names, aliases, credentials, and affiliations from `persona_path`

Output structure:

1. `service-name`: H1 using the supplied service name.
2. `problem-statement`: describe the buyer problem without fear language.
3. `service-description`: explain the service using only supplied facts and only proper nouns present in `proper_noun_allowlist[]`.
4. `benefits-list`: include practical benefit bullets. Emit `[[BODY_LINK_HOST]]` in one benefit or follow-up recommendation paragraph only when the brief carries `client_link` and the planned anchor is natural.
5. Optional `faq`: two short Q&A items if the input supports them.
6. `cta`: clear next step.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in non-footer prose. Do not invent guarantees, licenses, awards, addresses, or prices.

## Validation

- Required sections exist.
- `[[BODY_LINK_HOST]]` appears at most once and only near `benefits-list`.
- No YAML front matter appears.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
