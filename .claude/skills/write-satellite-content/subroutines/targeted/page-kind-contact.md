# Page Kind: contact

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Duties:

- A short invitation, prose only, voiced by `editorial_identity.voice`, consistent with `site_reason` and `topic_focus`.
- When `entity_intake` holds real business facts, also write business details, hours, and a map placeholder (prose only): the business details use only supplied contact details and omit unknown fields; the hours use supplied hours or say hours are provided by the site owner only if that exact fallback is in the input; the map placeholder is placeholder copy only and invents no address.
- Supplied service areas only.

`direction.section_intents` steers the section plan. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

The page's body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered, and nothing about what the form does or does not do. An invitation may point at the form and may not promise what happens after; never say there is no form and never claim receipt.

The body names no form service or provider and describes no data collection, storage or privacy handling.

Do not emit `[[BODY_LINK_HOST]]`. A contact brief never carries `client_link`, so contact pages never host body client links. Link each `dilutors[]` URL exactly once as `[worded anchor](url)` when `dilutor_link_count` is nonzero.

Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.

## Validation

- Sentinel count is exactly 0.
- Business details, hours, and a map placeholder appear only when `entity_intake` holds real business facts.
- No invented phone, street address, email, or map location is introduced; without `entity_intake` none appears at all.
- The body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do. Never claim the page has no form, and never claim receipt.
- The body names no form service or provider and describes no data collection, storage or privacy handling.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
