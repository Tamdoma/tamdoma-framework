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

A `dilutor_choice` unit resolves one `dilutor_refresh` idea, and the idea covers one citing-page group: `idea.slugs` names that group's member pages, and one choice applies to the whole group. The brief at `spec_path` carries it in `update.ideas`, the candidate pool in `idea.candidate_urls`, and every source page's body plus `body_sha256` in `update.sources` — pages whose body links the idea's `replace_url`. Judge the group's members only — your `judged_sources` must name exactly `idea.slugs` — and judge from these recorded bodies only; read no page.

1. Read each group member's source body: its link to `replace_url` and the paragraph around it.
2. Choose the one `candidate_urls` entry that fits as the replacement link in every member page of the group, or `null` when no candidate fits them all.
3. Write the choice file to `output_path`:

```json
{ "cycle_id": "...", "idea_id": "...", "candidate_urls": ["..."],
  "judged_sources": [{ "slug": "...", "body_sha256": "..." }],
  "dilutor_url": "https://... or null" }
```

Copy `cycle_id`, `idea_id`, `candidate_urls` and `judged_sources` (slug plus `body_sha256` only, no `body`) from the brief — `judged_sources` covers the idea's `slugs` exactly, so a choice written against a different membership is stale and gets re-judged. `dilutor_url` is one candidate or `null`. Edit no page and run no assembly — finalize applies the swap, and `null` rejects only this group's idea `NO_REPLACEMENT_CHOSEN`.
