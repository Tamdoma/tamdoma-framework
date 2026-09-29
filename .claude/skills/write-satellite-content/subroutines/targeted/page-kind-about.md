# Page Kind: about

## LLM Template

Use `persona_prompt_fragment`, `banned_word_prompt_fragment`, and `page_kind_anatomy.about`. Respect `target_word_count_band` and write Markdown body only.

Inputs to splice:

- `persona_prompt_fragment`
- `banned_word_prompt_fragment`
- `page_kind_anatomy.about.required_sections`: `site-purpose`, `coverage-focus`, `research-method`, `values`, `community-mention`, `cta`
- `page_kind_anatomy.about.optional_sections`: `timeline`
- `body_link_host`: `community-mention`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `target_word_count_band`
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`
- `supplied_facts` (optional): `author_name`, `narrator_headcount`, `background`; splice each only when the brief carries it
- `proper_noun_allowlist[]`: the brief's `proper_noun_allowlist` field of approved names, aliases, credentials, and affiliations (built from dossier geography, `supplied_facts.author_name`, persona credentials/affiliations, and the page's own subject entities (sitemap title and `city`/`geo_scope`))

Output structure:

1. `site-purpose`: state `editorial_identity.site_reason` as the reason this site exists; no invented founding dates or origin claims.
2. `coverage-focus`: state `editorial_identity.topic_focus` as the scope of coverage.
3. `research-method`: state `editorial_identity.research_method` as how the site researches its coverage.
4. `values`: concise value statements consistent with `editorial_identity.voice`.
5. `community-mention`: supplied geography/community context. Emit `[[BODY_LINK_HOST]]` in this section only when the brief carries `client_link` and the anchor fits.
6. Optional `timeline`: include only when supplied facts support it.
7. `cta`: calm next step.

Splice `supplied_facts.author_name`, `supplied_facts.narrator_headcount`, and `supplied_facts.background` only when the brief carries them; when absent, the page names no one and states no headcount or background. Invent no dates, names, or credentials.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — outside the footer.

## Validation

- Required about sections exist.
- Every identity section states only its `editorial_identity` field; supplied facts appear only when the brief carries them.
- Sentinel count is 0 or 1.
- No invented dates, names, headcounts, or credentials are claimed.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
