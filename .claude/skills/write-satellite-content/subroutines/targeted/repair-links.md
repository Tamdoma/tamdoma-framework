---
name: repair-links
parent_skill: write-satellite-content
inputs:
  required:
  - key: path
    type: path
    description: Published page or choice file this unit rewrites.
  - key: spec_path
    type: path
    description: Repair brief written by verify; the prep brief plus a refreshed update block, with remedies for every reported finding.
  - key: output_path
    type: path
    description: Output path the unit resolves to.
---

# Targeted Repair: Links

A repair unit whose `repair.kind` is `links`. Link and evidence findings — `anchor_judgment_*`, `body_hash_mismatch`, `link_target_missing`, `anchor_text_mismatch`, `dilutor_swap_pending`, `dilutor_choice_stale` — are the usual load, but the entry carries every finding of the page.

One repair entry per page: `repair.items` lists every finding of this page as `<code>: <detail>` strings; resolve every item whatever its kind, then end by re-judging every anchor of the final body.

Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.

The shared resolutions and mechanics are in subroutines/shared/repair-page-procedure.md, included once in this context.
