# Page repair procedure

This file is the shared repair mechanics for every `paragraphs`, `links`, and `review` page-repair unit dispatched to write-satellite-batch. It does not apply to `dilutor_choice` repairs. The context builder includes it once per batch that carries any page-repair unit. The unit's targeted repair doc carries its kind-specific notes; the repair brief's `remedies` carry each item's per-code instruction.

## Draft conversion and swap repairs

For a page repair other than a swap, convert the published body at `path` to draft form: drop any injected footer line and remove the old body client link. Put `[[BODY_LINK_HOST]]` where the body link should go if the repair brief calls for one and you are not refusing it. Keep the writer-written dilutor links. Assembly validates those links but never injects them. Then resolve the items on the draft.

Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.

A swap repair works on the published body with no conversion or sentinels. For each `dilutor_refresh` in the brief's `update.ideas` with `outcome.status` `applied` and `outcome.slugs` naming this page, rewrite every Markdown link from `replace_url` to `dilutor_url` with an anchor that fits its paragraph. Record each applied idea per the evidence draft contract so assembly can recognize the completed update on rerun. Assembly checks that no `replace_url` link remains and compares the `dilutor_url` link count against the pre-repair `replace_url` count.

## Evidence, judgments, assembly

Keep the prior `meta_description` when still valid. For field shapes and meanings, use the injected `## Evidence draft fields` section. Follow `## Work` in `write-satellite-batch` to write the working body, hash the final body, complete the draft, and run assembly.

## Refusals

When a finding is genuinely unfixable, record a refusal per the injected `## Evidence draft fields` section and follow the retry rule in `## Work`. Verify still fails the site when the plan required the refused link on that page. Never invent a different fix to force a pass.
