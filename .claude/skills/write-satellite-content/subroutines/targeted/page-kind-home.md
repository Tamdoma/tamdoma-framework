# Page Kind: home

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `hero`, `services-summary`, `about-snippet`, `cta`, `footer`
- `optional_sections`: `local-proof`
- `body_link_host`: `about-snippet`
- `dilutor_link_count`: the length of the brief's `dilutors[]`, inside the anatomy range
- `proper_noun_allowlist[]`: approved names, aliases, credentials, and affiliations; names in the brief's provider fact claims and ranking label are also allowed

Write Markdown body only. Do not emit YAML front matter. Use this section order:

1. `hero`: one specific local opening tied to `editorial_identity.site_reason`.
2. `services-summary`: summarize the core service set without inflated claims.
3. `about-snippet`: include one natural editorial paragraph. Use named people only when present in `proper_noun_allowlist[]` or the brief's provider fact claims. Emit `[[BODY_LINK_HOST]]` inside that paragraph only when the brief carries `client_link` and the planned anchor fits the topic.
4. Optional `local-proof`: use only supplied geography or `supplied_facts` evidence.
5. `cta`: direct but modest next step.
6. `footer`: short footer-ready line; do not place client links here. Footer client links are renderer-owned and never authored.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in editorial sections, not in YAML or code fences.

## Validation

- Required sections exist in order.
- Sentinel count is 0 or 1.
- Dilutor link count stays inside the anatomy's dilutor count range.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
