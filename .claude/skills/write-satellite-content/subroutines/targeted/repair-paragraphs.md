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
- `part_label_heading: <text> at body line <n>` — rename the heading to reader-facing text; never reuse an internal part label as a heading.
- `unsourced_number: <detail>` — re-source the number from the brief's `provider_context` or remove it. Citation and link findings share this repair surface: `claim_binding_missing` (a printed dossier number has no binding), `claim_binding_unknown_fact` and `claim_binding_wrong_provider` (fix the draft's `claim_bindings[]` so each entry names a real dossier fact, rating, review count, or ranking-evidence key for the right provider), `raw_url_in_text` (delete the bare URL; cite per the page kind instead), `provider_link_wrong_target` (a provider-named anchor must link that provider's `google_business_profile` URL), `provider_website_linked` (cite the provider's website host in plain text, no link), `rank_item_link_forbidden` (no link in top-N rank items except the client URL inside item 1 of the planned top-N page — the slug the brief names as `planned_topn_slug`), `client_link_misplaced` (the client URL in any other rank item, or in item 1 of a non-planned page), `dilutor_link_missing`, `dilutor_link_duplicate`, `dilutor_anchor_empty`, `dilutor_anchor_is_url` (each `dilutors[]` URL linked once with a worded non-URL anchor), `outbound_link_unplanned` (absolute links only to planned dilutors, the planned client URL, or dossier profile URLs), `hub_child_link_missing`.
- `topic_binding_unknown_fact: <fact_id>: <passage>`, `topic_binding_passage_absent: <fact_id>: <passage>`, `topic_bindings_missing: <detail>` — the repair brief carries the page's `topic_facts` and its `topic_bindings`. For `topic_binding_unknown_fact` and `topic_binding_passage_absent`, fix the draft's `topic_bindings` so each entry names a `topic_facts` fact id and its passage verbatim as the body prints it, or remove the stated fact from the body. `topic_bindings_missing` is a stale non-array value: replace it with the bindings for the facts the body actually states.
- `update_idea_pending: <idea_id>` — the idea is in the brief's `update.ideas`; apply it to the body and record `{ cycle_id, idea_id }` in the draft's `applied_ideas`.
- `cross_site_sentence_repeat: <detail>`, `cross_site_copy_review: <detail>` — rewrite the colliding passage(s) the item names so this page's copy no longer repeats the other sites' versions the item lists, following `subroutines/shared/cross-site-copy-rule.md`. A `cross_site_copy_review` item also carries the verdict's `direction` for this page — the judge's concrete structure to use and shapes to avoid; follow it in the site's own voice. A `cross_site_copy_review` finding about a heading is resolved by rewriting the heading in reader-facing terms.
- `cross_site_heading_repeat: <detail>` — rewrite the named heading in the site's own voice so it no longer matches the sites the item lists; a ranked-list section heading keeps its required "ranked list" ending.
- `meta_description_missing_or_invalid`, `methodology_note_missing`, `provider_context_missing` — rewrite the draft's `meta_description` (non-empty), add or fix the methodology note naming `ranking.label`, keep provider wording inside `provider_context` and the allowlist (names in `provider_context` fact claims and the ranking label are allowed).
- `evidence_missing`, `evidence_slug_mismatch`, `body_hash_mismatch`, `anchor_judgment_body_mismatch`, `anchor_judgments_missing`, `anchor_judgment_missing`, `anchor_judgment_unmatched`, `anchor_text_mismatch`, `link_target_missing`, `client_link_missing`, `client_link_extra` — evidence and link findings. Fix through the draft conversion and fresh anchor judgments below. A missing link target means the injected link never landed — when the repair brief carries `client_link`, give it a `[[BODY_LINK_HOST]]` host or record a refusal. `client_link_missing` means the planned body link is absent from the page verify names — the homepage of a home site or the `rank_topn_slug` page of a rank site — so give the brief's `client_link` a `[[BODY_LINK_HOST]]` host; on a rank page a refusal is not a resolution. `client_link_extra` means an authored client-domain link sits where the plan expects none — a footer site, a non-planned page, or a second occurrence — so remove or rewrite it.
- `dilutor_swap_pending: <replace_url> -> <dilutor_url>` — a swap repair; see below.
- `dilutor_choice_stale: <idea_id>` — the unit is a dilutor choice, not a page; follow `units/dilutor-choice` against the refreshed `update.sources` and rewrite only the choice file.

## Draft conversion and swap repairs

Any page repair other than a swap works in draft form: the session body carries the client-link sentinel and writer-written dilutor links. Convert the published body at `path` by dropping the injected footer line and replacing the body-position client link with `[[BODY_LINK_HOST]]` when the repair brief carries `client_link` — a brief without `client_link` has nothing to convert. Keep every dilutor link as written; assembly validates, never injects, them. Then resolve the items on the draft.

A swap repair — the brief's `update.ideas` holds a `dilutor_refresh` idea with `outcome.status` `applied` — works on the published body with no conversion and no sentinels: rewrite every Markdown link to `replace_url` so it links `dilutor_url`, choosing an anchor that fits its paragraph. Assembly refuses the repair unless no `replace_url` link remains, the `dilutor_url` link count equals the pre-repair `replace_url` count, and every body link has a judgment.

## Evidence, judgments, assembly

Write the repaired body to `bodies/<slug>.body.md` and the evidence draft to `evidence/<slug>.json`, both under the `04-content` ancestor of the repair brief. Keep the prior `meta_description` when still valid, and preserve `session_id`/`tool_use_id` fields per the evidence schema. Compute the assembled final body and its hash with the final-body command in ## Work — for a swap repair the published-body variant, since nothing is injected — then write one `anchor_judgments` entry per link it carries (the injected client link and the writer's dilutor links for a draft repair; all existing links for a swap repair) plus the new `anchor_judgments_body_sha256`. A `verdict` of `NO` is for an anchor truly incompatible with its target; otherwise `YES` with a short `rationale`.

Run `assemble-page.ts <spec_path> <body_path>`; rewrite the flagged paragraph or draft field and rerun until `ASSEMBLY_OK`.

## Refusals

When a finding is genuinely unfixable, record a refusal entry in the evidence draft — `reason`, `planned_anchor`, `planned_position`, `planned_target_url`, `candidate_section_excerpt`, `probe_response`, `weaver_recommended_action` — and rerun assembly. A refusal whose `planned_target_url` is the client-link URL makes assembly omit that link instead of finding it missing; verify still fails the site when the plan required that link on the page. Never invent a different fix to force a pass.
