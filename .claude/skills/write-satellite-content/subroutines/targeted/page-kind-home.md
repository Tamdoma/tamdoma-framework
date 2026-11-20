# Page Kind: home

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `dilutor_link_count`: the length of the brief's `dilutors[]`, inside the anatomy range
- `direction.section_intents`: the ordered intents for this page kind, which steer the section plan
- `proper_noun_allowlist[]`: approved names, aliases, credentials, and affiliations; names in the brief's provider fact claims and ranking label are also allowed

Write Markdown body only. Do not emit YAML front matter.

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Duties:

- Identity statements state only their `editorial_identity` field (`topic_focus`, `research_method`, `voice`). The page never opens with the site describing itself.
- Give the site's `site_reason` in this page's own words, whether it arrives as the `editorial_identity` field or inside a `direction.section_intents` intent that quotes it; never copy a sentence of it.
- Local claims come only from the brief's supplied geography or `supplied_facts` evidence; invent no place, number or proof.
- Never place `[[BODY_LINK_HOST]]` in the page's final paragraph. Footer client links are renderer-owned and never authored.
- One editorial paragraph on who writes the site, anywhere in the body and under no heading of its own; named people only when present in `proper_noun_allowlist[]` or the brief's provider fact claims.

The section plan comes from `direction.section_intents`.

When the brief carries `client_link`, emit `[[BODY_LINK_HOST]]` where the planned anchor fits the page and the writing brief's client-link rule allows.

`direction.section_intents` steers the section plan. When inputs disagree, `direction` wins over `editorial_identity`, which wins over the brief's voice fields.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in editorial sections, not in YAML or code fences.

Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.

## Validation

- The page covers its kind's duties per the writing brief and `direction.section_intents`.
- The opening never has the site describing itself.
- The page gives `site_reason` in its own words and copies no sentence of it from the `editorial_identity` field or a direction intent.
- Sentinel count is 0 or 1.
- Dilutor link count stays inside the anatomy's dilutor count range.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
