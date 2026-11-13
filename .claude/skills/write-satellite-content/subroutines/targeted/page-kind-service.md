# Page Kind: service

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `dilutor_link_count`: the length of the brief's `dilutors[]`
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `proper_noun_allowlist[]`: approved names, aliases, credentials, and affiliations; names in the brief's provider fact claims and ranking label are also allowed

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Duties:

- Open with a line or two naming the supplied service; it carries no heading because the hero prints the planned title.
- Describe the buyer problem without fear language.
- Explain the service using only supplied facts and only proper nouns present in `proper_noun_allowlist[]` or the brief's provider fact claims and ranking label.
- Practical benefit bullets.
- Two short Q&A items if the input supports them.
- A clear next step.

When the brief carries `client_link`, emit `[[BODY_LINK_HOST]]` where the planned anchor fits the page and the writing brief's client-link rule allows.

`direction.section_intents` steers the section plan. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in non-footer prose. Do not invent guarantees, licenses, awards, addresses, or prices.

Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.

## Validation

- The page covers its kind's duties per the writing brief and `direction.section_intents`.
- `[[BODY_LINK_HOST]]` appears at most once.
- Sentinel count is 0 or 1.
- No YAML front matter appears.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
