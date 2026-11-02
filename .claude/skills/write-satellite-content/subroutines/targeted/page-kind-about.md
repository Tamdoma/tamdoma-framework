# Page Kind: about

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`
- `supplied_facts` (optional): `author_name`, `narrator_headcount`, `background`; splice each only when the brief carries it
- `proper_noun_allowlist[]`: the brief's `proper_noun_allowlist` field of approved names, aliases, credentials, and affiliations (built from dossier geography, `supplied_facts.author_name`, persona credentials/affiliations, and the page's own subject entities (sitemap title and `city`/`geo_scope`)); names in the provider fact claims and ranking label of `provider_context` are also allowed

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Duties:

- Open the page in the site's voice on what the reader came for, using the meaning of `editorial_identity.site_reason` as the reason this site exists; no invented founding dates or origin claims. The page never opens with the site describing itself.
- State `editorial_identity.topic_focus` as the scope of coverage.
- State `editorial_identity.research_method` as how the site researches its coverage, in terms a reader of the page needs.
- Concise value statements consistent with `editorial_identity.voice`.
- Supplied geography/community context.
- A timeline only when supplied facts support it.
- Close with a calm next step.

When the brief carries `client_link`, emit `[[BODY_LINK_HOST]]` where the planned anchor fits the page and the writing brief's client-link rule allows.

`direction.section_intents` steers the section plan. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Splice `supplied_facts.author_name`, `supplied_facts.narrator_headcount`, and `supplied_facts.background` only when the brief carries them; when absent, the page names no one and states no headcount or background. Invent no dates, names, or credentials.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — outside the footer.

## Validation

- The page covers its kind's duties per the writing brief and `direction.section_intents`.
- The page never opens with the site describing itself.
- Every identity statement states only its `editorial_identity` field; supplied facts appear only when the brief carries them.
- Sentinel count is 0 or 1.
- No invented dates, names, headcounts, or credentials are claimed.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
