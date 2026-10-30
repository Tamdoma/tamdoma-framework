# Brief: package-output-signatures

## What

The satellite package renderer ships as the next frozen version after the current `RENDERER_VERSION` (1.13.2 at charting), with these output changes for package sites:

- The stylesheet carries none of the four renderer banner comments; the package stylesheet stays verbatim, its own comments included.
- `04-content/chrome.json` is a required package render input: `loadSiteInputs` halts with a named missing-input error when it is absent, and the derived-nav and "Menu" fallbacks go with it in this version.
- The 404 page is built from `chrome.json` `not_found`: title = `heading`, meta description = `body`, body = `body` plus a homepage link labelled `return_link`, all three encoded as literal text; it stays noindex with no canonical and an empty schema graph. One 404 source serves `renderSitePackage` and the save check `checkPackagePagesRender`.
- Photo source files and their WebP derivatives are named from the sitemap page slug instead of the source basename.
- Share tags: `og:image` is the absolute URL of this page's first `hero-image`/`hero-background` photo (photos.json order) with `og:image:width`, `og:image:height`, and `og:image:alt` when the photo is non-decorative; a page with no hero photo has no `og:image`; every page carries `og:type` `website` and `og:site_name` = business name.
- Each declared font licence is copied to the output assets directory plus its package-relative `licence_path` (`<out>/` + `licence_path`), so `fonts/OFL.txt` stays `fonts/OFL.txt` and `fonts/Inter/LICENSE` becomes `fonts/Inter/LICENSE`, the same in dist and both preview copies; the package validator refuses a `licence_path` outside `fonts/` or one that would land on a copied font file.

Unchanged: head order, robots.txt, loc-only sitemap.xml, skip link, breadcrumbs, `text-role-*` carriers, token variable names, 16-hex asset hashes, declared font faces.

## Why

#503: every package-rendered site ships the same renderer-owned CSS comments (one names "satellite"), the same hardcoded English 404 while each site's chrome.json already holds its own checked 404 copy, every page photo as `photo.*`, and the 96x96 favicon as the share image on every page, below share minimums and representing no page. With two font families today the second family's licence file overwrites the first, so one required notice does not ship.

## Done-criteria

1. A package site rendered through the new frozen version ships a stylesheet with none of the four renderer banner comments and no renderer-emitted "satellite" text, while a comment inside the package stylesheet is still present verbatim.
2. A package site with no `04-content/chrome.json` halts the new version with an error naming that file, and no dist is written or removed; a site pinned to `1.13.1` or `1.13.2` still renders without chrome.json through its frozen bundle.
3. The emitted `404.html` carries the site's `not_found.heading` as title, `not_found.body` as meta description and body text, a link to `/` labelled `not_found.return_link`, noindex and no canonical; two sites with different `not_found` copy emit different 404 pages; a `return_link` containing Markdown link syntax renders as one link to `/` whose label is that exact text; the save check renders the same 404 source and passes on it.
4. Every photo source file and WebP derivative in dist is named from its page's slug (the home page included), and every photo `src`, `srcset` and section background URL in the HTML resolves to an emitted file.
5. A page whose photos include a hero carries `og:image` with the absolute URL of its first hero photo plus `og:image:width` and `og:image:height` equal to that photo's size, and `og:image:alt` when the photo is non-decorative; a page with only an inline photo, and a page whose only hero belongs to another page, carry no `og:image` and no favicon URL in share tags; every page carries `og:type` `website` and `og:site_name` equal to the business name.
6. A package declaring two font families with different `licence_path` values ships both licence files in dist and in both preview copies, each at its package-relative path; two families sharing one `licence_path` ship it once; the save check refuses a `licence_path` outside `fonts/` and one equal to a copied font file's output path, naming the field.
7. The new version's frozen directory and its expectations file are written by `freeze-renderer.ts`; every earlier frozen renderer directory and expectations file is byte-identical to its committed bytes.
