---
name: dilutor-choice
parent_skill: write-satellite-content
inputs:
  required:
  - key: spec_path
    type: path
    description: Choice brief; its update block carries the idea, candidate_urls and judged source bodies.
  - key: output_path
    type: path
    description: Choice file path under 04-content/update-choices/<cycle_id>/<idea_id>.json.
---

# Unit: dilutor-choice

A `dilutor_choice` unit resolves one `dilutor_refresh` idea. The brief at `spec_path` carries it in `update.ideas`, the candidate pool in `idea.candidate_urls`, and each source page's body plus `body_sha256` in `update.sources`. When `idea.slugs` is present, it declares the page group and `judged_sources` must name exactly those members. Keep every supplied member, including pages already swapped or never linked to `replace_url`. A legacy idea without `slugs` covers all currently citing pages on the site, supplied in `update.sources`. Judge only these recorded bodies; read no page.

1. Read every supplied source body. Where it still links `replace_url`, inspect the link and its surrounding paragraph. Retain sources that already swapped or never linked it in your judgment.
2. Choose the one `candidate_urls` entry that fits as the replacement link in every supplied source page, or `null` when no candidate fits them all.
3. Write the choice file to `output_path`:

```json
{ "cycle_id": "...", "idea_id": "...", "candidate_urls": ["..."],
  "judged_sources": [{ "slug": "...", "body_sha256": "..." }],
  "dilutor_url": "https://... or null" }
```

Copy `cycle_id`, `idea_id` and `candidate_urls` from the brief. Build `judged_sources` from every `update.sources` entry using only `slug` and `body_sha256`, without `body`. For grouped ideas this must equal `idea.slugs`; changed membership makes the choice stale. For legacy ideas without `slugs`, retain every supplied site-wide source. `dilutor_url` is one candidate or `null`. Edit no page and run no assembly — finalize applies the swap, and `null` rejects only this idea `NO_REPLACEMENT_CHOSEN`. An idea whose `candidate_urls` hold no non-withdrawn entry never emits this unit: the withdrawn drop lane removes the URL at verify/finalize, and the pages still linking it arrive in the links repair lane carrying `outbound_link_unplanned: <url>` — a `null` choice on a withdrawn `replace_url` records that drop (link removed), never `NO_REPLACEMENT_CHOSEN`.
