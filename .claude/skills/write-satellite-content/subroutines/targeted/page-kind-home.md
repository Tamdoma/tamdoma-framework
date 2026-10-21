# Page Kind: home

## LLM Template

Write in the voice and from the facts the quickref's writing brief names. Write Markdown body only.

Inputs to splice:

- `required_sections`: `the opening`, `what the site offers`, `who writes it`, `the call to action`, `the closing line`
- `optional_sections`: `the local proof`
- `body_link_host`: `who writes it`
- `dilutor_link_count`: the length of the brief's `dilutors[]`, inside the anatomy range
- `proper_noun_allowlist[]`: approved names, aliases, credentials, and affiliations; names in the brief's provider fact claims and ranking label are also allowed

Write Markdown body only. Do not emit YAML front matter.

Every `##` heading you write is written for the reader: choose headings a reader would choose, never placeholder or field names.

Use this part order:

1. `the opening` (prose only): one specific local opening tied to `editorial_identity.site_reason`, sitting under the hero h1; it carries no heading of its own.
2. `what the site offers` (heading plus prose): summarize the core service set without inflated claims.
3. `who writes it` (heading plus prose): include one natural editorial paragraph. Use named people only when present in `proper_noun_allowlist[]` or the brief's provider fact claims. Emit `[[BODY_LINK_HOST]]` inside that paragraph only when the brief carries `client_link` and the planned anchor fits the topic.
4. Optional `the local proof` (heading plus prose): use only supplied geography or `supplied_facts` evidence.
5. `the call to action` (heading plus prose): direct but modest next step.
6. `the closing line` (prose only — no heading): a short closing line; do not place client links here. Footer client links are renderer-owned and never authored.

Link each `dilutors[]` URL exactly once — `dilutor_link_count` `[worded anchor](url)` links total — in editorial sections, not in YAML or code fences.

## Validation

- Every part the page needs is present in order.
- Sentinel count is 0 or 1.
- Dilutor link count stays inside the anatomy's dilutor count range.
- Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
