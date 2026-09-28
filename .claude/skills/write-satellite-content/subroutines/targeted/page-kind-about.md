# Page Kind: about

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.about`. Respect `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.about.required_sections`: `founding-story`, `values`, `team-snippet`, `community-mention`, `cta`
- `page_kind_anatomy.about.optional_sections`: `timeline`
- `body_link_host`: `community-mention`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`
- `proper_noun_allowlist[]`: approved names, aliases, credentials, and affiliations from `persona_path`

Output structure:

1. `founding-story`: grounded origin narrative from the persona, with no invented dates.
2. `values`: concise value statements that match the voice seed.
3. `team-snippet`: human but non-specific unless `proper_noun_allowlist[]` provides names.
4. `community-mention`: supplied geography/community context. Emit `[[BODY_LINK_HOST]]` in this section only when the anchor fits.
5. Optional `timeline`: include only if source facts support it.
6. `cta`: calm next step.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — outside the footer.

## Validation

- Required about sections exist.
- Sentinel count is 0 or 1.
- No unverifiable credentials are claimed.
