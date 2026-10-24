# Brief: pinned-favicon-record

## What

A satellite site that carries a favicon record rebuilds on any pinned frozen renderer with its recorded `favicon.png` written into dist, and the per-site audit fails any site, with or without a favicon record, whose pages link a local icon file that is not in dist. Fresh mark allocation stays current-renderer only.

## Why

Report #350: after a framework update raises `RENDERER_VERSION`, sites pinned to an older bundle (1.8.4) rebuild on that frozen bundle, which links `/favicon.png` on every page, but `render-sites.ts` writes the PNG only when the pinned version equals the current one. The audit then halts `FAVICON_RECORD_MISMATCH ... favicon.png missing` and network-build stops at the first pinned site. Every frozen bundle from 1.7.0 links the PNG, so this recurs on every release bump. Separately, the per-site audit checks icon links only when a favicon record exists, so a recordless page linking a missing icon passes it.

## Done-criteria

1. A fixture site that carries a real `favicon-assignment.json` (captured from a render on the current renderer) and a build record pinned to frozen bundle 1.8.4 rebuilds through `render-sites.ts` on the 1.8.4 bundle and passes the per-site audit: dist holds `favicon.png` whose bytes equal the record's `png_sha256`, `favicon-assignment.json` is byte-identical before and after, and `build-record.json` keeps `renderer_version` 1.8.4 with a `dist_tree_hash` that includes `favicon.png`. This fails on the current base before the fix. (A,C)
2. A site pinned to 1.6.3 with no favicon record still renders with no `favicon.png` and no `favicon-assignment.json`, its pages link the logo SVG as icon, and the per-site audit's icon-link check passes it.
3. A pinned rebuild does not allocate marks: no site without a favicon record gains one when it renders on a renderer other than the current one.
4. For a site with no favicon record, the per-site audit halts with a halt code other than `FAVICON_RECORD_MISMATCH`, naming the site and page, when a page's local `rel="icon"` href resolves to no file in dist (proven on a dist whose pages link `/favicon.png` with the file absent). A page with zero icon links passes this check.
5. The icon-link check resolves root-relative hrefs against dist and relative hrefs against the linking page's directory (proven on a nested page), ignores `?` and `#` suffixes, skips external and `data:` hrefs, and halts on an href resolving outside dist. It percent-decodes hrefs before resolving (proven on an encoded local href) and halts with the new code on a malformed percent sequence instead of throwing. (A,C)
6. A site with a favicon record keeps today's audit checks, halt codes and messages: a recorded site whose `favicon.png` is missing still halts `FAVICON_RECORD_MISMATCH`.
