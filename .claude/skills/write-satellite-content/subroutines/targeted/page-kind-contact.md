# Page Kind: contact

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `invitation`, `reach-note`
- `optional_sections`: `nap-block`, `hours`, `map-placeholder`, `service-area-note`; `nap-block`, `hours`, and `map-placeholder` splice only when `entity_intake` holds real business facts
- `body_link_host`: null
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`

Output structure depends on whether the site's `entity_intake` holds operator-supplied business facts:

1. `invitation`: a short invitation voiced by `editorial_identity.voice`, consistent with `site_reason` and `topic_focus`.
2. When `entity_intake` holds real business facts, also write `nap-block`, `hours`, and `map-placeholder`: `nap-block` uses only supplied contact details and omits unknown fields; `hours` uses supplied hours or says hours are provided by the site owner only if that exact fallback is in the input; `map-placeholder` is placeholder copy only and invents no address.
3. `reach-note`: state that the page carries no way to send a message and that nothing is sent or stored from it; point the reader to the business's own details in `nap-block` when those facts exist, otherwise to the site's other coverage. Promise no reply and print no email, phone, or address.
4. Optional `service-area-note`: include supplied service areas.

Do not emit `[[BODY_LINK_HOST]]`. A contact brief never carries `client_link`, so contact pages never host body client links. Link each `dilutors[]` URL exactly once as `[worded anchor](url)` when `dilutor_link_count` is nonzero.

## Validation

- Sentinel count is exactly 0.
- `nap-block`, `hours`, and `map-placeholder` appear only when `entity_intake` holds real business facts.
- No invented phone, street address, email, or map location is introduced; without `entity_intake` none appears at all.
- `reach-note` names no email, phone, or address and promises no reply.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
