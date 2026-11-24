# Brief: thin-state-in-capture

## What

Change the structure measurement the finished-site review capture uses (`EXPR_STRUCTURE` in `.claude/skills/_shared/libraries/page-measure.mjs`) to record each section's non-empty `data-state` attribute value as `state` on its `structure_signature.sections[]` entry, and change review-capture-by-unit's member selection so the required set per page file and template is the union of section names paired with their state, so a member whose section renders a declared thin state is looked at beside a member whose section renders in full.

## Why

Buffalo's second review raised about 36 `library-match` findings on thin states the site approved (Tamdoma/tamdoma-framework#805). Thin states become declared component states with library specimens (thin-collection-state). Review-capture-by-unit picks the smallest member set covering every section name in `structure_signature`; a thin member has the same names as a full one, so the sample can skip every thin state. Consumes review-capture-by-unit's `measurePageLight`, `structure_signature` and selection step. This leaf delivers part of #805; #805's completion owner is the thin-collection-state issue, so this leaf carries no source.

## Done-criteria

1. A page whose section root carries `data-state="single"` yields that section's `structure_signature` entry with `state: "single"`; a section without the attribute, or with an empty one, yields no `state` key, so signatures of pages without the attribute are unchanged.
2. For one page file and template with members A (section `services` with no attribute) and B (section `services` with `data-state="single"`), the capture manifest's looked-at routes include both A and B; with neither carrying the attribute, the selection is the same as before this leaf.
3. A member whose only change since the prior look is a section's `data-state` value counts as changed for the unchanged-render preference.
