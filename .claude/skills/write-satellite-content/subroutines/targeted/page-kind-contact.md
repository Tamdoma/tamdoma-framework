# Page Kind: contact

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.contact`. Respect `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.contact.required_sections`: `invitation`, `form-instruction`, `response-note`
- `page_kind_anatomy.contact.optional_sections`: `nap-block`, `hours`, `map-placeholder`, `service-area-note`; `nap-block`, `hours`, and `map-placeholder` splice only when `entity_intake` holds real business facts
- `body_link_host`: null
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`

Output structure depends on whether the site's `entity_intake` holds operator-supplied business facts:

1. `invitation`: a short invitation voiced by `editorial_identity.voice`, consistent with `site_reason` and `topic_focus`.
2. When `entity_intake` holds real business facts, also write `nap-block`, `hours`, and `map-placeholder`: `nap-block` uses only supplied contact details and omits unknown fields; `hours` uses supplied hours or says hours are provided by the site owner only if that exact fallback is in the input; `map-placeholder` is placeholder copy only and invents no address.
3. `form-instruction`: explain that the page carries a form the reader fills in; the writer never writes form HTML and never invents form fields.
4. `response-note`: state that the submission is read on the site; promise no reply time and print no email, phone, or address.
5. Optional `service-area-note`: include supplied service areas.

Do not emit `[[BODY_LINK_HOST]]`. A contact brief never carries `client_link`, so contact pages never host body client links. Link each `dilutors[]` URL exactly once as `[worded anchor](url)` when `dilutor_link_count` is nonzero.

## Validation

- Sentinel count is exactly 0.
- `nap-block`, `hours`, and `map-placeholder` appear only when `entity_intake` holds real business facts.
- No invented phone, street address, email, or map location is introduced; without `entity_intake` none appears at all.
- `response-note` promises no reply time.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
