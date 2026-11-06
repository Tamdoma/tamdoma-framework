# Brief: loop-extra-pages

## What

In a Lens loop round, the connector can publish extra page mockups (for example a product and a category page) next to `final.html` in the same gallery. The operator names them in one new handoff input, `extra_pages`: a source root, a served folder, and the pages. The gallery and the stager both read that one record, so what the gallery links is what gets staged and uploaded. Pages keep their folder layout, so their relative assets still load. The evidence check confirms the staged gallery links exactly the staged pages, and the font check covers every staged page. The duplicate round-1 page picker in the gallery is removed.

## Why

On Tamdoma/korvat round 3, the operator needed a product and a category mockup beside the refined homepage. Loop rounds stage only `final.html`, and the upload prunes anything not staged, so the operator hand-staged the pages and hand-wrote `publish.json` and the session row, outside the skill's gates (Tamdoma/tamdoma-framework#560).

## Done-criteria

1. A loop round with `extra_pages` naming pages under a root outside `variants_dir` produces a gallery that shows `final.html` first and then the extra pages in input order. The staged publish set holds exactly the gallery, `final.html`, the extra pages at `<served_prefix>/<path>`, every local file those pages and the gallery depend on at the same relative layout, and `_font-delivery.json` when the presentation carries `font_delivery`.
2. The evidence result for that round lists every staged file with its hash, HTML pages in gallery order. A later restyle of that round keeps the same pages and card order.
3. A loop round without `extra_pages` publishes the same set as today.
4. The stager halts before copying, naming the path, when an extra page or one of its references is missing, a reference escapes the page root, an HTML file would enter only as another page's dependency, a served path collides with the gallery, `final.html`, the font note, a `variants_dir` file or another entry, or `extra_pages` is given in round 1.
5. The evidence check fails a loop round when a gallery card links a page that is not staged, or a staged page has no gallery card.
6. The publish-dir font check fails a nested extra page with a stale or missing font note or missing font files, resolving its note against the page's own folder, and passes a correct one. The mockups-dir font check gives the same results as today.
7. Round 1 publishes the same set as today, with the gallery reading the same page picker as the stager.
