# Brief U6: pattern files

## 1. Goal

Write the twelve `pattern-*` wiring files. Plan decision D5 (thin wiring over pure modules); acceptance AC1.

## 2. Numbered acceptance criteria

- U6.1: `kit/emdash/pattern-emdash-astro-config.mjs`: `output: "server"`; `cache: { provider: cacheCloudflare() }` (from `@astrojs/cloudflare/cache`); `routeRules` with `/` and `/sitemap.xml` at `{ maxAge: 300, swr: 86400 }` plus a `conversion adds one entry per routable collection URL pattern` comment with an example; `react()`, `svelte()`, `buildOrigin`; `emdash({ database: d1({ binding: "DB", session: "auto" }), storage: r2({ binding: "MEDIA" }) })`; `adapter: cloudflare({ configPath: process.env.EMDASH_LOCAL_WRANGLER_CONFIG })`; `site` from `site-url.cjs` (same call as the static template); `trailingSlash: "never"`, `toolbar: false`, `updateCheck: false`, `authProviders: [github()]`, `plugins: [cloudflareEmail({ from: "[EMAIL_FROM]" })]`, `admin: { siteName: "[SITE_NAME]", logo: "[LOGO_PATH]", favicon: "[FAVICON_PATH]", footerLabel: "[FOOTER_LABEL]" }`; no `@astrojs/sitemap`, no sitemap finalizer, no page-map writer.
- U6.2: `pattern-emdash-worker.ts` exports a default handler with `scheduled: createScheduledHandler()` plus `PluginBridge`; its `fetch` calls `matchWorkerRedirect` (from `../emdash/worker-redirects` — see mapping table) against the imported `worker-redirects.json` table first, then the EmDash handler. Verify the composition against `/tmp/emdash-probe/cf/package/src` (scheduler and bridge usage) and record what was confirmed versus assumed; U8 boots it.
- U6.3: `pattern-emdash-middleware.ts` merges `security-headers.json` values into responses lacking them; sets `Cache-Control: public, max-age=3600` when the response `Content-Type` starts with `image/` and the path starts with `/_emdash/api/media/file/` or `/_image`; leaves EmDash admin CSP/baseline headers unchanged.
- U6.4: Routes, each setting every cache hint in its frontmatter via `Astro.cache.set` and passing data to layouts as props: home (loads `pages` entry by `entryIds.home`, `site` entry, menus by name with `getMenuWithCacheHint`, settings with `loadSiteSettings`); entry (one entry by slug, 404 when missing or when it is the home entry); offer (`/<offer_slug>` via `entryIds.offers[toSchemaSlug(slug)]`); offer-variant (`/<offer_slug>/v/[variant]`, same entry, headline/CTA from code, 404 on unknown variant); 404 (real 404 status, `noindex` meta, no canonical/og:url/twitter:url); sitemap route (`sitemap.xml.ts`: routable SEO collections via `getDb()` from `emdash/runtime`, cursor walk until `nextCursor` is `undefined`, partial walk throws `SITEMAP_PARTIAL_WALK`, drops drafts/`site`/noindex/non-canonical, home at `/` by `entry.data.id`, code routes from `static-routes.json`, hint union including empty collections, one flat `urlset`); collection route (`sitemap-[collection].xml.ts` returns 404).
- U6.5: `pattern-emdash-layout.astro` takes `seo: SeoMeta` as a prop, renders `<title>`/meta from it, keeps the framework `@graph` JSON-LD as the only JSON-LD, favicons at `/images/brand/`, no `EmDashHead`/`EmDashBodyStart`/`EmDashBodyEnd` imports, never calls `Astro.cache.set`. `pattern-emdash-sections.astro` renders `blocks` via `src/emdash/block-registry.ts` lookup plus `blockToSectionProps`, throwing on unknown `_type`. `pattern-emdash-image.astro` wraps `Image` from `emdash/ui` with props `{ image: ImageValue, alt, sizes, size?: { width, height }, priority? }`, eager+`fetchpriority="high"` only when `priority` is true, lazy otherwise.
- U6.6: No `.astro` pattern outside `src/pages` targets calls `Astro.cache.set`; every route pattern sets all its hints in frontmatter. Prove by grep over the new files (routes must match, layouts/components/patterns for them must not).

## 3. Read-first list

- `plan.md` leaf-arch routes/rendering/config sections (leaf folder, read-only reference)
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`, `pattern-layout-template.astro`, `pattern-page-template.astro`
- Verified import surface (plan note N4): `emdash` root loaders; `getDb` from `emdash/runtime`; `Image` from `emdash/ui`; default from `emdash/astro`; `github` from `emdash/auth/providers/github`; `d1`/`r2` from `@emdash-cms/cloudflare`; `cloudflareEmail` from `@emdash-cms/cloudflare/plugins/cloudflare-email`; `createScheduledHandler`/`PluginBridge`/default from `@emdash-cms/cloudflare/worker`; `cacheCloudflare` from `@astrojs/cloudflare/cache`. Sources under `/tmp/emdash-probe/`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

This unit owns (no prerequisites): the twelve files `kit/emdash/pattern-emdash-{astro-config.mjs,worker.ts,middleware.ts,home-route.astro,entry-route.astro,offer-route.astro,offer-variant-route.astro,404.astro,sitemap-route.ts,sitemap-collection-route.ts,layout.astro,sections.astro,image.astro}` (under `.claude/skills/dev-build-astro/`).

Assumed project mapping (record in report for `emdash-conversion`): `kit/emdash/*.ts` pure modules land at `src/emdash/*`; home/sitemap patterns land directly under `src/pages/` (import `../emdash/<mod>`); entry pattern lands two levels deep (`../../emdash/<mod>`); offer-variant three levels (`../../../emdash/<mod>`); worker/middleware land at `src/` (`./emdash/<mod>`); layout/sections/image land at `src/layouts|components/` (`../emdash/<mod>`). JSON data files import relatively the same way. Bracket slots (`[SITE_NAME]`, `[LOGO_PATH]`, `[FAVICON_PATH]`, `[FOOTER_LABEL]`, `[EMAIL_FROM]`) stay literal for the conversion to fill; this unit never reads env.

## 5. Do-not, reasons and exceptions

- Do not edit the static kit templates: they stay byte-unchanged (AC1). Exception: none.
- Do not call `Astro.cache.set` in layout/sections/image patterns: tags set outside route frontmatter are lost (probe-recorded cause). Exception: none.
- Do not read `Astro.locals.emdash.db` anywhere: anonymous visitors get undefined (probe-recorded 500). Exception: none; `getDb()` only.
- Do not fill bracket slots with real values: the conversion owns them. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: static templates untouched; cache sets in routes only; `getDb()` only; slots stay literal; mismatches come back to A.

## 6. Ordered steps

1. Write a checklist test? No committed test for patterns (U7/U8 prove them); instead start from the section-2 checklist as the review sheet. (~12 files, under 40 turns.)
2. Write config, worker, middleware (U6.1-U6.3), verifying worker composition against `/tmp/emdash-probe/cf/package/src`.
3. Write the seven routes (U6.4).
4. Write layout, sections, image (U6.5).
5. Run the U6.6 grep proof plus a frontmatter eyeball pass that every route sets all its hints, then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `grep -rn "Astro.cache.set" .claude/skills/dev-build-astro/kit/emdash/pattern-*` (routes only) and `grep -rn "locals.emdash.db\|getSiteSettings(" .claude/skills/dev-build-astro/kit/emdash/ || true` (empty). Do not run the full suite.

## 8. Done-when, evidence and report

Done when U6.1-U6.6 hold with pasted grep results. Record the project mapping table, the worker-composition confirmed-vs-assumed split, and any pattern content U7 must adjust per collection.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
