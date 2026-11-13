# Page Kind: thank_you

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Duties:

- Acknowledge the page as the end of the contact path, prose only, voiced by `editorial_identity.voice`; write this page's copy fresh for this site, never reusing another site's thank-you wording.
- Point the reader back to the site's coverage, prose only, consistent with `editorial_identity.topic_focus`; no email, phone, or address.

`direction.section_intents` steers the section plan. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

The page's body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered, and nothing about what the form does or does not do. An invitation may point at the form and may not promise what happens after; never say there is no form and never claim receipt.

The page is `noindex`; its copy still comes from the brief like any page. No NAP, no business identity facts. Do not emit `[[BODY_LINK_HOST]]`. Thank-you pages never host body client links. Link each `dilutors[]` URL exactly once as `[worded anchor](url)` when `dilutor_link_count` is nonzero.

Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.

## Validation

- Sentinel count is exactly 0.
- The confirmation does not say a message was delivered, received or read, and does not say it was not; it names no email, phone, or address.
- No phone, street address, email, or business identity facts are introduced.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
