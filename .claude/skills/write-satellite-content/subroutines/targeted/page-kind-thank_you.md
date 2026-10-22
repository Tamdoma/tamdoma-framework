# Page Kind: thank_you

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the confirmation`, `the onward reading`
- `body_link_host`: null
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Output structure:

1. `the confirmation` (prose only): acknowledge the page as the end of the contact path and state that nothing was sent or stored, voiced by `editorial_identity.voice`; write this page's copy fresh for this site, never reusing another site's thank-you wording.
2. `the onward reading` (prose only): point the reader back to the site's coverage, consistent with `editorial_identity.topic_focus`; no email, phone, or address.

The page is `noindex`; its copy still comes from the brief like any page. No NAP, no business identity facts. Do not emit `[[BODY_LINK_HOST]]`. Thank-you pages never host body client links. Link each `dilutors[]` URL exactly once as `[worded anchor](url)` when `dilutor_link_count` is nonzero.

## Validation

- Sentinel count is exactly 0.
- The confirmation and onward-reading parts exist.
- The confirmation claims no delivery, receipt, or reading, and names no email, phone, or address.
- No phone, street address, email, or business identity facts are introduced.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
