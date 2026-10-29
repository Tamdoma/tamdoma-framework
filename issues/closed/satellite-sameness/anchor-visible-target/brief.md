# Brief: anchor-visible-target

## What

The rendered-review anchor capture navigates to the first `h2` with an id that the browser renders visible on the page, instead of the first `h2 id` in the HTML source. A page whose first h2 is hidden by the site's CSS measures `target_visible true` on the next visible heading.

## Why

Tamdoma/tamdoma-framework#463: firstHeadingId picks the target with a regex over dist HTML. A site design that hides the first h2 (`.answer > h2:first-child { display: none; }`) makes the capture report "target_visible false, page stays at top" on a correct page, and network-review-verify halts PAGE_CONTENT_REPAIR_REQUIRED with no acceptance path.

## Done-criteria

1. On a page whose first `h2[id]` is `display:none` and a later `h2[id]` is visible, the anchor capture measures `target_visible true` with the page scrolled to that visible heading. Shown red on the base. (B,C) The measured anchor keeps its current fields; no id field is added.
2. A page whose first `h2[id]` is visible captures that heading, as today.
3. A visible target covered by a pinned header still measures `covered_by_pinned true`.
4. A page with h2 ids that are all hidden measures the first source h2 id and reports `target_visible false`, as today; a page with no h2 id gets no anchor job, as today.
5. The capture reaches the target by fragment navigation after the viewport is set (no scrollIntoView).
