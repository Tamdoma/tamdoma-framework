This round settles what proves the EmDash site matches the approved static site, and which checks run again after conversion and after import. Paths under `.claude/skills/dev-build-astro/` or the EmDash clone, read 2026-09-29.

### 1 · What proves the EmDash version matches the approved static site?

The approved static `dist/` is the target, and it is HTML, which is also what the gates read (build-verify.md:130-145, A,B,C). Locally, the EmDash template runs `astro dev` (templates/starter-cloudflare/package.json:10). The dev-only `/_emdash/api/setup/dev-bypass` endpoint applies the project seed, content included, creates an admin, and with `?token=1` returns an API token (astro/routes/api/setup/dev-bypass.ts:59-80,146-153, C). An invalid seed is skipped without an error (:63-64), which matches the field report, so the seed is validated first with `emdash seed --validate` (cli/commands/seed.ts:105,176). Seeds bring media through `$media` URLs downloaded into storage (seed/apply.ts:209-252). `emdash seed --database` writes a SQLite file, not Wrangler's local D1 (reference/cli.mdx:82-100), so it isn't used (B,C).

Research: better-than-training · sources above, guides/site-transfer.mdx:10,190,448 (import reads back and issues a verified receipt) · all slots chose a crawl comparison of every route. C's rebuttal settled the local fill: one seed file, applied by dev-bypass.

- **1a (recommended, A,B,C on the comparison)** Crawl and compare every route.
  1. The conversion script writes one seed file: collections, fields, menus, the `site` entry, page content and `$media` images. `emdash seed --validate` must pass. `astro dev` starts, and one `GET /_emdash/api/setup/dev-bypass?token=1` fills everything and returns the token `site export` uses (C). This is EmDash's own seed format, with no second client. Whether `$media` can read the project's local images is a probe. If it can't, media goes through the local REST upload (C).
  2. Crawl every route in `.page-map.json`, plus sitemap-found routes, redirects and one unknown URL for the 404, into `dist-emdash/`.
  3. Normalize as little as possible: the local and static origins, mapped media URLs, JSON key order, collapsible whitespace outside `pre` and `code`, documented dev-only nodes, and asset hashes only where the assets are verified equal (B). Anything wider can hide a rendering defect.
  4. Require equal: status, title, meta description, canonical, robots, JSON-LD, heading order, ordered section text, element structure and classes around each section, image file and alt, every link, navigation, forms, and scripts by source (B,C). Scripts are never dropped from the comparison (B).
  5. Check both directions. Approved text missing on EmDash fails. Text on EmDash that isn't on the static page fails, which is the lock's prose check.
  6. `site export` runs from this same verified local site.
- **1b** Compare `src/data` against the export package. Cheaper, but it proves the data moved, not that the templates render it (C).
- **1c** Screenshot diff alone. Noisy, and it can't say what changed (B,C).

Pitfalls:
- Markdown-to-Portable-Text losses (multi-line paragraphs, tables, non-ASCII under Bun) are fixtures, and a lossy case fails before filling (C).
- `trailingSlash` stays `never`, so crawled routes match `dist` file names (C).
- The blocks renderer can add wrapper elements that shift layout. The structure-and-class check catches this. B would also take browser screenshots for layouts HTML can't prove.

### 2 · Which checks run again, and what runs after import?

Research: better-than-training · verification-gates.json, scripts/verify-nav-closure.js:134 and verify-schema-conformance.js:195 (also read `dist`, B), deployment/cloudflare.mdx:161-179 (pages without a cache header are cached about two hours, and cookies don't bypass the edge cache), emdash-runtime.ts:3247-3290 (API reads blend drafts), api/routes/content/[collection]/[id]/publish.ts:101 (publish invalidates tags) · slots split on source gates.

- **2a (recommended, A,C)** Rerun every output gate against the EmDash site, with `dist-emdash/` standing in for `dist`. The crawl produces real files, not stand-in manifests (B).
  - Rerun on the crawl: `default-404` (real 404 status), `markdown-leak-dist`, `h1-meta-content`, `page-map`, `archetype-intent`, `nav-closure`, `schema-conformance`, `consent-lifecycle`, `analytics-id-presence` and `data-granularity`.
  - `script-execution` runs its browser checks against the running local site, not its own static server (verify-script-execution.js:178,324-327, B).
  - `sitemap-shape` gains one rule for EmDash's per-collection sitemaps (guides/seo.mdx:131, C).
  - `motion-coverage` reruns cheaply because it reads the observer script and CSS (verify-motion-coverage.js:20-26, C).
  - `architecture-compliance`, `composition-coverage` and `mockup-prefix` keep their static pass. `architecture-compliance` checks for per-page data and the static sitemap finalizer, which don't exist under EmDash (verification-gates.json:38), so rerunning it would mean writing a second rule set. The comparison proves the converted templates' output instead (C).
- **2b (B)** The same, plus `architecture-compliance` rerun with new EmDash rules. It checks the converted template code directly, at the cost of a second rule set.
- **2c** The comparison only. This misses runtime behavior.

First-boot checks on the deployed workers.dev site, in order (B,C):
1. The import receipt is verified and its digests recorded. Warnings are empty or approved. Relationships, media and revisions are checked by meaning, not just counts.
2. Crawl the deployed site and run the same comparison and gates. This catches values read back from the database, such as booleans as 0/1 and empty dates.
3. Cache: every public page sends an explicit cache header and its tag header, and a page without one fails. Which header carries tags is a probe.
4. Warm the cache first: fetch a real entry page and the listings that show it. Then save a draft and check anonymous visitors still see the published text on those same pages. Then publish through the content-authority path, check those same pages refresh, and revert. A cold throwaway page would pass even with broken purging (B).
5. Field fixtures round-trip locally and on the deployed site: true and false, an omitted date, Unicode, multi-line paragraphs, tables, nested lists and links. Real pages may contain none of these (B).
6. Admin sign-in, media upload, and the scheduled task firing in `wrangler tail`.
After go-live, steps 2 and 3 rerun on the real domain (B).

External operations (probed before handoff): `emdash seed --validate`, `astro dev`, `GET /_emdash/api/setup/dev-bypass?token=1`, `$media` from local images (fallback: local REST media upload), `emdash site export`, `emdash site import --analyze` (writes staging state, B) then `--plan --confirm`, the import receipt, content-authority `PUT` and publish, `wrangler tail`, page fetches.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check
- 2a vs 2b: B wants `architecture-compliance` rerun on the converted code. A,C keep its static pass because rerunning means a second rule set, and the comparison already proves the output.
- C left `nav-closure` source-only in its round. It reads `dist` (verify-nav-closure.js:134), and C conceded.
- Rebuttals (`verification-rebuttal-{B,C}.md`) corrected: the local fill is one seed through dev-bypass, not REST or `seed --database` (C), narrow normalization (B), `data-granularity` kept (B), `script-execution` against the running site (B), a warmed cache test (B), field fixtures (B), architecture rerun would be new rules (C).
