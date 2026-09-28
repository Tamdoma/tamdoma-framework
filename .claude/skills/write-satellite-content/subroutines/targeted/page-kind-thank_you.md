# Page Kind: thank_you

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.thank_you`. Respect `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.thank_you.required_sections`: `confirmation`, `next-steps`
- `page_kind_anatomy.thank_you.optional_sections`: `privacy-note`
- `body_link_host`: null
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`

Output structure:

1. `confirmation`: confirm the form submission went through, voiced by `editorial_identity.voice`; write this page's copy fresh for this site, never reusing another site's thank-you wording.
2. `next-steps`: point the reader back to the site's coverage, consistent with `editorial_identity.topic_focus`; no email, phone, or address.
3. Optional `privacy-note`: one sentence noting the form sends nothing anywhere.

The page is `noindex`; its copy still comes from the brief like any page. No NAP, no business identity facts. Do not emit `[[BODY_LINK_HOST]]`. Thank-you pages never host body client links. Link each `dilutors[]` URL exactly once as `[worded anchor](url)` when `dilutor_link_count` is nonzero.

## Validation

- Sentinel count is exactly 0.
- Required sections exist.
- No phone, street address, email, or business identity facts are introduced.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
