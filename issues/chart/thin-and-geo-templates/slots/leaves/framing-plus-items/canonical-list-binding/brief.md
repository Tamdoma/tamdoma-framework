# Brief: canonical-list-binding

## What

Add a canonical projection binding kind to page-data-by-script's schema module beside writer ref and literal, and a script that builds a page's sibling-town list from the stamped page plan: the `geo_area` routes sharing the page's `office`, without the page's own town (for a `geo_service` page, its `tree_parent` town). A section's heading and intro props bind to writer sections and its collection prop to that projection, in the same page data.

## Why

Thin town pages could not show nearby towns as tiles, because a section cannot take its heading from writer copy and its tiles from canonical route data (Tamdoma/tamdoma-framework#818). The town list's one home is the page plan. Consumes page-data-by-script's `page-data-derivation` schema module and derivation script.

## Done-criteria

1. On page-data-by-script's committed Buffalo snapshot, each `geo_area` page's projected list equals the other `geo_area` routes of its office in the page plan.
3. On a hand-built page plan with a `geo_service` page, its list equals the `geo_area` routes of its office without its `tree_parent` town.
2. A section binding writer heading and intro plus the projection for its items derives page data holding the writer text and the projected routes; a projection name the module does not know fails derivation naming it.
