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
    description: Repair brief written by verify; the prep brief plus a refreshed update block.
  - key: output_path
    type: path
    description: Output path the unit resolves to.
---

# Targeted Repair: Paragraphs

A repair unit whose `repair.kind` is `paragraphs`. Paragraph findings — `unknown_proper_noun`, `unsourced_number`, `update_idea_pending` — are the usual load, but the entry carries every finding of the page.

One repair entry per page: `repair.items` lists every finding of this page as `<code>: <detail>` strings; resolve every item whatever its kind, then end by re-judging every anchor of the final body. Repair prose follows the brief's `direction` and voice fields like any page the kind writes.

Rewritten passages obey the reader-focus rule in `kit/quickref.md` "Writing brief": body copy talks to the reader about the topic, never the page's drafting inputs, missing sources or drafting constraints.

## Item resolutions

- `unknown_proper_noun: <name>` — rewrite the named paragraph to use only names in the brief's `proper_noun_allowlist` or in the provider fact claims and ranking label of `provider_context`.
- `body_h1: body line <n> <text>` — delete the named heading line because the hero prints the planned title; the page's h1 is renderer-owned.
- `unsourced_number: <detail>` — re-source the number from the brief's `provider_context` or remove it. Citation and link findings share this repair surface: `claim_binding_missing` (a printed dossier number has no binding), `claim_binding_unknown_fact` and `claim_binding_wrong_provider` (fix the draft's `claim_bindings[]` so each entry names a real dossier fact, rating, review count, or ranking-evidence key for the right provider), `raw_url_in_text` (delete the bare URL; cite per the page kind instead), `provider_link_wrong_target` (a provider-named anchor must link that provider's `google_business_profile` URL), `provider_website_linked` (cite the provider's website host in plain text, no link), `rank_item_link_forbidden` (no link in top-N rank items except the client URL inside the client's own ranked item of the planned top-N page — the slug the brief names as `planned_topn_slug`), `client_link_misplaced` (the client URL in any other rank item, or inside the client's item of a non-planned page), `dilutor_link_missing`, `dilutor_link_duplicate`, `dilutor_anchor_empty`, `dilutor_anchor_is_url` (each `dilutors[]` URL linked once with a worded non-URL anchor), `outbound_link_unplanned` (absolute links only to planned dilutors, the planned client URL, or dossier profile URLs), `hub_child_link_missing`.
