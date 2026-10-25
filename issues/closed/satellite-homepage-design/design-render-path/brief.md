# Brief: design-render-path

## What

Freeze a fresh satellite renderer version, `1.11.0`, after `satellite-renderer-1-10-3` lands. When a site has a saved homepage design at `sites/<site>/05-design-system/homepage-design/` (HTML, local CSS, a manifest, palette and fonts), the renderer builds the homepage body from it.

- Bindings to every home body block, the display sidecar, nav, routes, photos and the contact page are resolved. (A,B)
- The h1 takes the sidecar headline from `home-display-copy`.
- The palette comes from the manifest instead of the hash generator.
- Fonts come from the saved files.
- The renderer keeps the head, metadata, schema, menu mechanics, client links and skip links.

Other rules:

- Sites without a design render exactly as on their pinned version.
- A broken binding halts the build and writes a binding-repair request.
- This leaf owns the design hash used for freshness and acceptance. (A,B)
- This leaf also owns the rendered-review profile check's handling of designed homepages. (A,B)

Consumes: the 1.10.3 renderer (blocked-by `satellite-renderer-1-10-3`) and the sidecar schema and path from `home-display-copy`.

## Why

#366: homepages can only print five fixed slots with a hash-drawn palette, so sites look alike and cannot carry a model's design. The design must be saved with the site and reproduced on every render and upgrade, never regenerated.

## Done-criteria

1. Renderer `1.11.0` is frozen under `dev-render-satellite/renderers/1.11.0/`. Every earlier frozen folder is byte-identical to the base.
2. A fixture site with a saved design renders its homepage body from `home.html` and `home.css`:
   - Body-block bindings, including the unheaded opening, render through the existing Markdown renderer with their links kept. (A,B)
   - Scalar and attribute bindings use escaping that fits their context. (A,B)
   - The h1 holds the sidecar headline.
   - `tokens.yaml` holds the manifest palette.
   - Saved fonts are delivered from the site's own files with their licence for the homepage, and the profile faces its inner pages use are still delivered. A design whose families differ from the profile passes both the homepage and inner-page checks, with every referenced font file present. (A,B)
   - The head, schema, menu, client link and skip link match the renderer's own output for that site.
   - The existing contrast check (`validateStaticSemanticCarrier`) runs unchanged on the rendered page, and a design text element with no inherited semantic surface or text role class fails it.
3. A binding naming a missing or stale id halts the build before any output is replaced, naming site and binding. The halt writes `homepage-design/binding-repair.json` with site, binding, failed evidence and the missing input kind (`copy`, `photo` or `design`).
4. Design HTML carrying a `<script>` element, an inline event-handler attribute or a `javascript:` URL halts the build, naming the file.
5. A manifest whose `manifest_version` the renderer cannot read halts before any output is replaced.
6. The design hash covers every render-affecting manifest field, `home.html`, `home.css`, saved fonts and the display sidecar. It excludes `revision`, `repairs_used`, `acceptance` and `binding-repair.json`. It joins build freshness through a compatible build-record version. (A,B)
   - Changing one render input marks the build stale.
   - Writing acceptance or repair-control fields leaves the build fresh.
   - Re-rendering an unchanged design gives byte-identical dist.
   - An older build record without the design key still reads.
   - The review and deploy consumers import this hash rather than computing their own.
7. The rendered-review profile check takes its expectations for a designed homepage from the saved design. (A,B)
   - A designed site with saved fonts passes the existing review path.
   - A measured mismatch against the saved design fails.
   - Historical sites keep their current checks.
8. Through the production render path, the following hold together (A,B):
   - One untouched historical site matches its recorded expectation.
   - One site migrated to `1.11.0` through `renderer_upgrade` renders its design.
   - A mixed network (one site on `1.10.3`, one on `1.11.0` with a design) renders both.
