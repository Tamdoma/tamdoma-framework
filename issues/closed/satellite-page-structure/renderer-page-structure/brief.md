# Brief: renderer-page-structure

## What

A new frozen satellite renderer version that:

1. Halts at render start, before any page or preview file is written, when any collected page body contains an h1, naming the site, listing every such page (url path, body line, heading text) in one halt, and stating the repair route: repair those bodies through content-writing, whose assembly refuses a body h1 (A,C). It uses `findBodyH1s` from body-h1-detector (blocked-by: this leaf consumes that exported function). The hero h1 from the planned title stays the page's only h1.
2. Renders the 404 page's hero with no lede on every hero variant, so the not-found message appears once on the visible page (in the body, with the return link). `metaDescription` still fills the description and og:description tags.
3. Ships as one new `RENDERER_VERSION` frozen with `freeze-renderer.ts`. An upgraded site whose bodies carry a `# ` title halts with that message until the bodies are repaired; the consumer's local "1.8.7" body-h1 patch is superseded, with no compatibility path. Sites recorded on older versions render byte-identical. No separate upgrade note is written: none exists in dev-render-satellite today, and the halt message is what an upgrading operator sees (A, from C).

## Why

Tamdoma/tamdoma-framework#343: bodies starting with `# <Title>` render a second h1 beside the hero h1. Tamdoma/tamdoma-framework#346: `render404` passes `notFound.body` as `metaDescription`, and `heroModule` prints it as the lede on `hero-lede`, `hero-split` and `hero-band`, while the body repeats it.

## Done-criteria

1. Rendering a fixture site at the new version whose bodies include an ATX h1 on one page and a setext h1 on another stops with one typed halt naming the site, both pages with their body lines and heading text, and the repair route, and writes no dist or preview page. The same site with those headings removed renders, and every rendered page has exactly one `<h1>` inside `<body>`, the hero's.
2. On each of the four hero variants the rendered 404 page shows the not-found message exactly once inside `<body>`, followed by the return link, while the description and og:description tags still carry it.
3. A fixture site recorded on the previous frozen version renders byte-identical to its recorded expectation, and a site upgraded to the new version is judged by both changes.
4. The new version's frozen bundle is self-contained: it renders from the frozen directory with the detector inlined, and `createMarkdown` takes its options from `SATELLITE_MARKDOWN_OPTIONS`.
