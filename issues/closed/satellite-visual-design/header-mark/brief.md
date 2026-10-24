# Brief: header-mark

## What

The satellite header shows the site's recorded favicon mark and the business name once as HTML text, in every render mode that writes pages.

1. `headerModule()` in `render-page.ts` renders `/favicon.png` as the mark, followed by the business name as HTML text in the heading text role. The separate logo image beside the name is removed.
2. The favicon file is written in every page-emitting mode. Today prepare and preview record `favicon: null`. In prepare, the `photo-gate.ts` prepare caller produces it from the site's favicon assignment using the existing favicon plan and commit functions. For a fresh site that first assignment is created there, by the existing allocator, before preview pages are read, and the final build reuses it. The header reads the assignment and never assigns. There is no second allocator, no reassignment of an existing mark and no fallback to the old logo (B,C).
3. Consumers of `logo.svg` (prepare preview, schema, og-card) are inventoried, and those still consumed keep working.
4. A new frozen renderer version holds the change, and its upgrade note names the header change.

## Why

Tamdoma/tamdoma-framework#344: logos are primitive and favicons do not match them. Today the header places a template logo beside a second business-name string (`render-page.ts` `headerModule`), so wordmark logos repeat the name, and the favicon is drawn separately.

## Done-criteria

1. In final renders of the fixture network every page's header shows an image served from `/favicon.png` whose bytes equal the site's favicon file. In prepare the preview pages reference the favicon file written beside them by a relative path, with equal bytes. In both, the business name follows once as text and no logo image appears in the header (C).
2. Rendering preserves every pre-existing favicon record, recipe and PNG. A fresh prepare creates the site's first assignment through the existing allocator, and later prepare, preview and final renders reuse it unchanged (B).
3. Every consumer of `logo.svg` found by the inventory still receives a valid file or no longer references it, as listed in the implementation report.
4. The implementation report shows the header at 360 and 1440 in each theme mode the fixture sites use, with the mark at its rendered size against the header surface.
5. The change ships as a new frozen renderer version whose upgrade note names the header change. Sites recorded on older versions render byte-identical.
