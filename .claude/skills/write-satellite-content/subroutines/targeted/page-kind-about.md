# Page Kind: about

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `why the site exists`, `what it covers`, `how it researches`, `what it stands for`, `the community connection`, `the call to action`
- `optional_sections`: `the timeline`
- `body_link_host`: `the community connection`
- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `editorial_identity`: `site_reason`, `topic_focus`, `research_method`, `voice`
- `supplied_facts` (optional): `author_name`, `narrator_headcount`, `background`; splice each only when the brief carries it
- `proper_noun_allowlist[]`: the brief's `proper_noun_allowlist` field of approved names, aliases, credentials, and affiliations (built from dossier geography, `supplied_facts.author_name`, persona credentials/affiliations, and the page's own subject entities (sitemap title and `city`/`geo_scope`)); names in the provider fact claims and ranking label of `provider_context` are also allowed

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Cover these parts:

- `why the site exists` (heading plus prose): open the page in the site's voice on what the reader came for, using the meaning of `editorial_identity.site_reason` as the reason this site exists; no invented founding dates or origin claims. The page never opens with the site describing itself.
- `what it covers` (heading plus prose): state `editorial_identity.topic_focus` as the scope of coverage.
- `how it researches` (heading plus prose): state `editorial_identity.research_method` as how the site researches its coverage, in terms a reader of the page needs.
- `what it stands for` (heading plus prose): concise value statements consistent with `editorial_identity.voice`.
- `the community connection` (heading plus prose): supplied geography/community context. Emit `[[BODY_LINK_HOST]]` in this part only when the brief carries `client_link` and the anchor fits.
- Optional `the timeline` (heading plus prose): include only when supplied facts support it.
- `the call to action` (heading plus prose): calm next step.

`direction.section_intents` steers the section plan; part labels name coverage duties, never headings. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Splice `supplied_facts.author_name`, `supplied_facts.narrator_headcount`, and `supplied_facts.background` only when the brief carries them; when absent, the page names no one and states no headcount or background. Invent no dates, names, or credentials.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — outside the footer.

## Validation

- The why, coverage, research, values, community, and call-to-action parts are all present.
- The page never opens with the site describing itself.
- Every identity part states only its `editorial_identity` field; supplied facts appear only when the brief carries them.
- Sentinel count is 0 or 1.
- No invented dates, names, headcounts, or credentials are claimed.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
