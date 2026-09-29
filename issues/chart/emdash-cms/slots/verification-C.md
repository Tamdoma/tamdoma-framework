Paths under `.claude/skills/dev-build-astro/` or the EmDash clone, read 2026-09-29.

### 1 · What proves the EmDash version matches the approved static site?

The static `dist/` is the approved artifact, so the comparison target is HTML, which is also what the gates read (`verification-gates.json`, `subroutines/phases/build-verify.md:130-145`).

Research: better-than-training · `reference/cli.mdx:82-99` (`emdash seed --database` writes schema and content into a local SQLite file), `astro/routes/api/setup/dev-bypass.ts:2-19` (dev-only endpoint creates an admin and completes setup), template `package.json:10` (`astro dev`), `guides/site-transfer.mdx:10,190,448` (import reads the site back and issues a verified receipt with digests).

- **1a (recommended)** Crawl-to-folder comparison. The script writes the seed, fills the local database, starts `astro dev`, and crawls every route in `.page-map.json` into `dist-emdash/`, plus the 404 route and the sitemap. Both sides are normalized the same way: parse the DOM, drop `script`, `style`, `link[rel=modulepreload]`, hashed `/_astro/` names, `data-astro-*` attributes, EmDash editor markup and whitespace. Must be equal: title, meta description, canonical, robots, JSON-LD, heading sequence, ordered text of every section, image `src` basename and `alt`, every `href`. May differ: asset hashes, cache headers, block `_key` ids. The lock's reverse check (imported text must appear in static text) runs on the same normalized text.
- **1b** Compare `src/data` against the exported package. Cheaper, but proves the data moved, not that templates render it.
- **1c** Screenshot diff. Noisy and cannot say which text changed.

Local run: `emdash seed seed.json --database <local sqlite>`, then `astro dev`, then `emdash site export --url http://localhost:4321 --token <dev token>`. Two probes: whether `astro dev` serves the `d1()` adapter from Wrangler's local SQLite file, and whether `dev-bypass` yields a token `site export` accepts. If either fails, the local run uses `sqlite({ url })` (`deployment/database.mdx:27-32`) in a dev-only config.

Pitfalls: the fork's F5 losses (multi-line paragraphs, GFM tables, non-ASCII collapse under Bun) become converter fixtures, and any lossy case fails the run before filling. `trailingSlash` stays `never` (B F14), so route keys match dist file names.

### 2 · Which gates re-run, which the comparison covers, which are dropped, and what runs after import?

Research: better-than-training · gate descriptions in `verification-gates.json` · `deployment/cloudflare.mdx:172-177` (pages without `Cache-Control` are cached two hours, editors can receive the cached anonymous page), `:161-167` (`cache.purge` by tag), `guides/site-transfer.mdx:315,422` (warnings copied into the receipt, keep the site private until verified), `emdash-runtime.ts:3247-3290` (API reads overlay the draft).

- **2a (recommended)** Re-run the dist readers unchanged against `dist-emdash/`: `default-404` (unknown URL saved as `404.html`, status 404 checked), `markdown-leak-dist` (the Markdown-in-repeater lock makes this the key one), `h1-meta-content`, `page-map`, `archetype-intent`, `consent-lifecycle`, `analytics-id-presence`, `schema-conformance`, and `script-execution` served from the crawl folder. `sitemap-shape` re-runs against the crawled sitemap with one EmDash-aware rule, since EmDash emits per-collection sitemaps (`guides/seo.mdx:131`). Dropped: `data-granularity` (no dist JSON under SSR). Source-only gates (`composition-coverage`, `architecture-compliance`, `motion-coverage`, `nav-closure`, `mockup-prefix`) stay on the static build.
- **2b** Re-run every gate through crawl. Adds a JSON-size rule with no meaning under SSR.
- **2c** Comparison only. Misses runtime behavior.

First-boot checks on the deployed site, in order:
1. Import receipt `Verified`, digests recorded, warnings empty or approved (`site-transfer.mdx:190,315`).
2. Crawl the deployed `workers.dev` site and run the same comparison and gates. This catches D1 read-back issues (booleans as 0/1, empty datetimes, B F19).
3. Cache: every public response carries an explicit `Cache-Control` from `routeRules` and the adapter's tag header. A response without one fails (`cloudflare.mdx:174`). Which header carries tags is a probe.
4. Edit, publish, purge: update one field on a throwaway entry through the content-authority REST path, fetch fresh, require the new text within the rule's max age, revert.
5. Draft versus published: save a draft, fetch the public page, require the published text, discard the draft. The overlay only affects API reads, so the visitor read is what matters.
6. Admin sign-in, media upload, scheduled handler visible in `wrangler tail` (`cloudflare.mdx:382`).

External operations: `emdash seed --database`, `astro dev`, `GET /_emdash/api/setup/dev-bypass`, `emdash site export --url --token` (local), `emdash site import --analyze` then `--plan --confirm` and `site import receipt` (admin token), `PUT /_emdash/api/content/{collection}/{id}` and `.../publish` (bearer, `content:write`), `wrangler tail` (`CLOUDFLARE_API_TOKEN`), page fetches (none).

Recommend 1a and 2a.
