# Page repair procedure

This file is the shared repair mechanics for every `paragraphs`, `links`, and `review` page-repair unit dispatched to write-satellite-batch. The context builder includes it once per batch that carries any page-repair unit. The unit's targeted repair doc carries its kind-specific notes; the repair brief's `remedies` carry each item's per-code instruction.

## Draft conversion and swap repairs

Any page repair other than a swap works in draft form: the session body carries the client-link sentinel and writer-written dilutor links. Convert the published body at `path` by dropping the injected footer line and replacing the body-position client link with `[[BODY_LINK_HOST]]` when the repair brief carries `client_link` — a brief without `client_link` has nothing to convert. Keep every dilutor link as written; assembly validates, never injects, them. Then resolve the items on the draft.

Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.

A swap repair — the brief's `update.ideas` holds a `dilutor_refresh` idea with `outcome.status` `applied` whose `outcome.slugs` names this page — works on the published body with no conversion and no sentinels: rewrite every Markdown link to `replace_url` so it links `dilutor_url`, choosing an anchor that fits its paragraph. Record the idea's `dilutor_refresh` `idea_id` in the draft's `applied_ideas` so the assembly source guard short-circuits on rerun. Assembly refuses the repair unless no `replace_url` link remains, the `dilutor_url` link count equals the pre-repair `replace_url` count, and every body link has a judgment.

## Evidence, judgments, assembly

Write the repaired body to `bodies/<slug>.body.md` and the evidence draft to `evidence/<slug>.json`, both under the `04-content` ancestor of the repair brief. Keep the prior `meta_description` when still valid. Compute the assembled final body and its hash with the final-body command in ## Work — for a swap repair the published-body variant, since nothing is injected — then write one `anchor_judgments` entry per link it carries (the injected client link and the writer's dilutor links for a draft repair; all existing links for a swap repair) plus the new `anchor_judgments_body_sha256`. A `verdict` of `NO` is for an anchor truly incompatible with its target; otherwise `YES` with a short `rationale`.

Run `assemble-page.ts <spec_path> <body_path>`; rewrite the flagged paragraph or draft field and rerun until `ASSEMBLY_OK`.

## Refusals

When a finding is genuinely unfixable, record a refusal entry in the evidence draft — `reason`, `planned_anchor`, `planned_position`, `planned_target_url`, `candidate_section_excerpt`, `probe_response`, `weaver_recommended_action` — and rerun assembly. A refusal whose `planned_target_url` is the client-link URL makes assembly omit that link instead of finding it missing; verify still fails the site when the plan required that link on the page. Never invent a different fix to force a pass.
