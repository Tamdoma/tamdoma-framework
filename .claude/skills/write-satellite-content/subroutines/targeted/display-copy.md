---
name: display-copy
parent_skill: write-satellite-content
inputs:
  required:
  - key: network_config_path
    type: path
    description: Path to satellite-network-config.json.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network artifact root seo/satellite-network/<network_id>.
  - key: providers_path
    type: path
    description: Path to 00-network/providers.json.
  - key: site_id
    type: string
    description: The site this unit writes display copy for.
---

# Targeted: Display Copy

Writes the site's home display sidecar, `<network_root>/<site_id>/04-content/home-display.json`, and nothing else.

Read the site's home body `04-content/pages/home.md`, the providers dossier at `providers_path` (use the geography matching the site's target city from `network_config_path`), the persona's `editorial_identity` at `01-persona/persona.json`, and the site entry's `supplied_facts`.

Write exactly one JSON file, this shape:

```json
{
  "schema_version": 1,
  "headline": { "text": "...", "claims": [] },
  "lines": [{ "text": "...", "claims": [] }]
}
```

`lines` holds at most three entries; zero is fine. Headline and lines are the display copy printed on the rendered home page, drawn from the home body's claims and the editorial identity.

A display field is plain text: no markdown links, no images, no bare URLs. Every run of two or more capitalized words must appear in the proper-noun allowlist the check builds from the providers dossier, persona, supplied facts and the sitemap home page, the home page's dilutor titles, the recorded publishers of those dilutor URLs, and the site's region and service-area names; a name that is not listed is rejected. Every number the dossier records (a provider rating, review count, fact-claim number or ranking-evidence value) that is printed in a field must be covered by a claim binding in that same field's claims[] whose provider, dossier_ref, source_url and observed_at match the dossier entry exactly. A number the dossier does not record needs no binding.

Each binding in a field's `claims[]` is a `{claim, provider, dossier_ref: {kind, key}, source_url, observed_at}` object; `dossier_ref.kind` is one of `fact`, `google_rating`, `google_review_count`, `ranking_evidence` and names the dossier entry the printed number comes from.

Before finishing, run `bun .claude/skills/write-satellite-content/scripts/check-home-display.ts <network_config_path> <network_root> <site_id> <providers_path>`. Each `HOME_DISPLAY_INVALID` line names a field and code; fix the sidecar and rerun until the command exits 0.
