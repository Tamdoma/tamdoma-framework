Two disagreements, one concession.

**1. The local fill is not open, and neither slot's mechanism is needed.** `dev-bypass` applies the project seed itself, content included, unless `?content=0` (dev-bypass.ts:59-80, `applySeed` with the loaded seed), and `?token=1` mints a `dev-bypass-token` PAT in the same call (dev-bypass.ts:146-153). So the conversion script writes the seed file, `astro dev` starts, one `GET /_emdash/api/setup/dev-bypass?token=1` fills collections, menus, content and the admin, and returns the token `site export` uses. No `emdash seed --database`, no local REST fill, no second client. Drop my SQLite alternative and the probe. This also keeps one artifact for both local verification and export.

Caveat that stays: media. Whether `applySeed` uploads media bytes from the seed is unread, so media may still need the REST upload the merge names.

**2. Rerunning `architecture-compliance` is new rule-writing, not a rerun.** Its checks include "no prohibited files, per-page data ... the byte-exact sitemap finalizer/config pair" (verification-gates.json:38). Under EmDash there is no per-page data or static sitemap finalizer, so "rerun with EmDash rules" means authoring a second rule set, which is the complexity the operator constraint excludes. `motion-coverage` reads `src/scripts/motion-observer.js` and shipped CSS (verify-motion-coverage.js:20-26), so it reruns cheaply on the converted project. Keep 2a for motion, 2b for architecture.

**Conceded:** `nav-closure` reads `dist` (verify-nav-closure.js:134). It reruns on the crawl.
