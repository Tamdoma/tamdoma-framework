---
name: repair-paragraphs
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

# Targeted Repair: Paragraphs

A repair unit whose `repair.kind` is `paragraphs`. Paragraph findings — `unknown_proper_noun`, `unsourced_number`, `update_idea_pending`, `cross_site_sentence_repeat`, `cross_site_copy_review`, `cross_site_heading_repeat`, `within_site_heading_repeat` — are the usual load, but the entry carries every finding of the page. The cross-site codes rewrite colliding copy under the rule in `subroutines/shared/cross-site-copy-rule.md`.

One repair entry per page: `repair.items` lists every finding of this page as `<code>: <detail>` strings; resolve every item whatever its kind, then end by re-judging every anchor of the final body. Repair prose follows the brief's `direction` and voice fields like any page the kind writes; contact, thank_you and dilutor_choice briefs carry no `direction`, so their prose follows the voice fields and the page-kind rule alone.

Rewritten passages obey the reader-focus rule in `kit/quickref.md` "Writing brief": body copy talks to the reader about the topic, never the page's drafting inputs, missing sources or drafting constraints.

The shared resolutions and mechanics are in subroutines/shared/repair-page-procedure.md, included once in this context.
