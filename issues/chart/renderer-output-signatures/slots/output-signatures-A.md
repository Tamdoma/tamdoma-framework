# Fork notes, slot A: output-signatures

## Q1
- Pick 1a. Each change deletes a fixed string or reads per-site data that already exists (chrome.json not_found, page slug); no new seed, no check rewrites. Cost: one frozen renderer version and re-recorded expectations; pinned sites unchanged until upgraded.
- Rejected 1b: head order, class names, token names and hash shape are what any template engine emits on unrelated sites; varying them rewrites contrast-core (text-role), page measures and package CSS that reference token vars, for no reader benefit, and breaks reproducible output.
- Rejected 1c: a second writer of dist after checks measured it splits audited from shipped output (map B,C).
- Evidence: Google Search Central "Google Images SEO best practices" (better-than-training, last updated 2026-03-02, read 2026-10-29): "use filenames that are short, but descriptive", avoid generic names like `image1.jpg`. So slug-named photos are a search improvement, not only de-fingerprinting. Code: styles.ts packageStylesheetLines banners; site-package-render.ts renderSitePackage 404 sources (dist ~675, preview ~827); site-dist.ts copyPhotosToAssets uses path.basename(filePath) = `photo`.
- Pitfalls: (1) chrome.json optional in site-dist loadSiteInputs; the 404 must halt loudly when chrome.json is absent for a package site, never fall back to English (check whether any package flow lacks it). (2) Two photos on one page need distinct names; hash suffix already keeps them distinct, slug plus a placement index if needed. (3) Frozen expectations re-record at freeze; no hand-edits.
- Extra question: does the font licence file name (package licence_path basename, e.g. LICENSE or OFL.txt) count? It is package-owned, keep.

## Q2
- Pick 2a. Meta sharing docs (better-than-training, no date, read 2026-10-29): minimum og:image 200x200, recommended 1200x630; the 96x96 favicon is below the minimum, so today's tag is a wrong default on every page. ogp.me (read 2026-10-29): og:type is one of four required properties; og:site_name is the site's display name. Hero photo where present, otherwise omit og:image and let platforms choose.
- Rejected 2b: keeps a below-minimum image on most pages. 2c: keeps a missing required tag and the shared favicon default.
- Pitfall: og:image must be absolute (siteUrl + href); the hero is the first placed photo for that page, already known in renderPackagePage.
