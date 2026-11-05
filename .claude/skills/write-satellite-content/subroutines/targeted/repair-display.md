---
name: repair-display
parent_skill: write-satellite-content
inputs:
  required:
  - key: path
    type: path
    description: The site's 04-content/home-display.json file this unit rewrites.
  - key: spec_path
    type: path
    description: Display repair brief written by verify; site_id, editorial_identity, supplied_facts, proper_noun_allowlist and provider_context.
  - key: output_path
    type: path
    description: Output path the unit resolves to.
---

# Targeted Repair: Display

A repair unit whose `repair.kind` is `display`. The unit rewrites only the `home-display.json` at `path`; it writes no page body, evidence draft or other file.

`repair.items` lists every finding as `<code>: <detail>` strings naming the field (`headline` or `lines[n]`); resolve every item, then write the complete repaired file.

## Item resolutions

- `home_display_invalid: <detail>` — the file failed the boundary parse; rewrite it to the contract shape `{schema_version: 1, headline: {text, claims}, lines: [{text, claims}]}` with at most three lines.
- `unknown_proper_noun: <name>` — rewrite the named field to use only names in the brief's `proper_noun_allowlist` or in the provider fact claims and ranking label of `provider_context`.
- `claim_binding_missing: <number>` — the named field prints a dossier number with no binding; add a `claims[]` entry resolving it from `provider_context` or remove the number.
- `claim_binding_unknown_fact: <detail>` — the binding's `dossier_ref` names no real dossier entry; fix it to a fact, rating, review count or ranking-evidence key `provider_context` carries, with that entry's `source_url` and `observed_at`.
- `raw_url_in_text: <url>` — delete the bare URL.
- `display_link_forbidden: <anchor> -> <target>` — remove the link; display fields are plain text.

A display field is plain text: no markdown links, no images, no bare URLs. Every run of two or more capitalized words must appear in the proper-noun allowlist the check builds from the providers dossier, persona, supplied facts and the sitemap home page, the home page's dilutor titles, the recorded publishers of those dilutor URLs, and the site's region and service-area names; a name that is not listed is rejected. Every number the dossier records (a provider rating, review count, fact-claim number or ranking-evidence value) that is printed in a field must be covered by a claim binding in that same field's claims[] whose provider, dossier_ref, source_url and observed_at match the dossier entry exactly. A number the dossier does not record needs no binding.

Write the repaired file to `path` and stop.
