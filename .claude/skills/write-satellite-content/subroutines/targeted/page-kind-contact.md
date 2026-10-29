# Page Kind: contact

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the invitation`
- `optional_sections`: `the business details`, `the hours`, `the map placeholder`, `the service area note`; the business details, hours, and map placeholder splice only when `entity_intake` holds real business facts
- `body_link_host`: null
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`
- `contact_form_fact`: the brief states the page renders a contact form whose messages are not delivered

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `the invitation` (prose only): a short invitation voiced by `editorial_identity.voice`, consistent with `site_reason` and `topic_focus`.
- When `entity_intake` holds real business facts, also write `the business details`, `the hours`, and `the map placeholder` (prose only): the business details use only supplied contact details and omit unknown fields; the hours use supplied hours or say hours are provided by the site owner only if that exact fallback is in the input; the map placeholder is placeholder copy only and invents no address.
- Optional `the service area note` (prose only): include supplied service areas.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

The brief's `contact_form_fact` states it: the page renders a contact form whose messages are not delivered. Never claim the page has no form, and never claim a submitted message is sent, stored, received or answered.

The body names no form service or provider and describes no data collection, storage or privacy handling.

Do not emit `[[BODY_LINK_HOST]]`. A contact brief never carries `client_link`, so contact pages never host body client links. Link each `dilutors[]` URL exactly once as `[worded anchor](url)` when `dilutor_link_count` is nonzero.

## Validation

- Sentinel count is exactly 0.
- The business details, hours, and map placeholder appear only when `entity_intake` holds real business facts.
- No invented phone, street address, email, or map location is introduced; without `entity_intake` none appears at all.
- The body claims neither that the page has no form nor that a message is sent, stored, received or answered; `contact_form_fact` is the fact.
- The body names no form service or provider and describes no data collection, storage or privacy handling.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
