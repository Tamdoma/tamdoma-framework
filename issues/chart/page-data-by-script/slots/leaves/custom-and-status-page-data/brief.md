# Brief: custom-and-status-page-data

## What

Extend the derivation script to custom (`composition-v1`) pages, secondary (legal) pages, the `client-gallery` section and the `/thank-you` and `/form-error` status pages, with a fixed framework binding for the status archetype. Offer data stays on agent extraction in this chart. Consumes from page-data-derivation: the vocabulary contract, the item grammar, the check mode and the Buffalo snapshot.

## Why

Keeping agents for the 11 non-template Buffalo pages keeps the whole second path alive (`dev-extract-batch`, its outcome records, finalize and `_approved`). Status page data is seeded once from `STATUS_COPY` and never refreshed from its writer page (#807). Main's `main()` refuses `composition-v1` today (charting observation in forks/page-data-design.md).

## Done-criteria

1. Each custom page in the snapshot (`homepage`, `about-us`, `contact`, `services`, `locations`, `commercial-pest-control`) yields page data under `data.sections[<consumer id>]` or a named misfit with file and line, with CUSTOM N:1 slices resolved or halted as `N1_SOURCE_UNRESOLVED`; `core-pages/contact.md:32` and `core-pages/homepage.md:29` halt with their named-misfit codes.
2. Secondary units (`privacy`, `terms`) yield `{meta, content}`, the contract page assembly's prose wrapper reads today, with every writer unit once.
3. A status page is a writer manifest unit found through `units[]` by route. One plain JS module with no side effects maps a route to `thank-you` or `form-error` and nothing else; `generate-status-pages.mjs` and the derivation import it.
4. The status binding writes `meta` from the meta lookup, `hero`, `home`, `homeHref` (the hero's onward link target; `form-error` gives `/contact`) and `block` when the page has a second section. A status unit with no meta row halts naming the route. After a status writer page changes, the next run's data shows the change.
5. `generate-status-pages.mjs` keeps seeding `STATUS_COPY` where no derived data exists; its self-tests pass unchanged.
6. On the snapshot's `about-us` `client-gallery`, `photos[]` take `heading` and `caption` from the four H3 units and `src`, `alt`, `width`, `height` and `candidates` from composition `images[]` by position; a count mismatch halts. Custom images take `alt` from composition `images[].alt` and follow the same singular `image` rule as templates, and an image with none halts `IMAGE_ALT_MISSING`.
7. The snapshot manifest gains the two status `units[]` rows by hand (both writer pages exist under `custom-pages/`), and the six custom compositions gain `images[].alt` on their 18 slots (14 copied from Buffalo's current `src/data/pages/*.json`, the four `about-us` gallery photos written by hand), each listed as a fixture edit.
