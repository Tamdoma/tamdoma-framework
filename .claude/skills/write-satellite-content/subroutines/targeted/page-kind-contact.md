# Page Kind: contact

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.contact`. Respect `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.contact.required_sections`: `nap-block`, `form-or-instruction`, `hours`, `map-placeholder`
- `page_kind_anatomy.contact.optional_sections`: `service-area-note`
- `body_link_host`: null
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`

Output structure:

1. `nap-block`: use only supplied contact details; omit unknown fields.
2. `form-or-instruction`: explain the contact path without inventing forms.
3. `hours`: use supplied hours or say hours are provided by the site owner only if that exact fallback is in the input.
4. `map-placeholder`: placeholder copy only; do not invent an address.
5. Optional `service-area-note`: include supplied service areas.

Do not emit `[[BODY_LINK_HOST]]`. A contact brief never carries `client_link`, so contact pages never host body client links. Link each `dilutors[]` URL exactly once as `[worded anchor](url)` when `dilutor_link_count` is nonzero.

## Validation

- Sentinel count is exactly 0.
- Required contact sections exist.
- No invented phone, street address, email, or map location is introduced.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
