# Page Kind: service_city

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.service_city`. Keep within `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.service_city.required_sections`: `service-name`, `local-context`, `service-description`, `benefits-list`, `cta`
- `page_kind_anatomy.service_city.optional_sections`: `nearby-areas`
- `body_link_host`: `benefits-list`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`

Output structure:

1. `service-name`: H1 with service and city.
2. `local-context`: mention supplied city/geography as context, not as a claimed office address.
3. `service-description`: explain the service plainly.
4. `benefits-list`: benefits tied to local needs. Emit `[[BODY_LINK_HOST]]` here only when the brief carries `client_link` and it is topically natural.
5. Optional `nearby-areas`: include only provided service-area names.
6. `cta`: modest local next step.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in body sections. Do not fabricate NAP details.

## Validation

- Required service-city sections exist.
- City context appears in substantive prose.
- Sentinel count is 0 or 1.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
