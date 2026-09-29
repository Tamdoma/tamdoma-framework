# EmDash integration — big-picture pitfalls

Taken from three live integrations. Only the big items are listed; details live in each project's logs.

| Project | Topology | EmDash |
|---|---|---|
| Younger You Aesthetics | Full SSR: the whole site runs through EmDash, content read live from D1 | 0.32 |
| Cro Mechanix | Hybrid: the site is static, a few pages + `/_emdash` render on demand | 1.0.1 |
| Maintenance Bar | Satellite: a separate CMS Worker writes content back to git, the site stays static | 0.34 |

---

## 1. Pick the topology first. It decides everything else

- **Full SSR** puts EmDash in the path of every request. The site goes down if the CMS or D1 goes down. Edge caching (KV object cache plus `s-maxage`) keeps it fast.
- **Hybrid** keeps most of the site static. It still needs the Worker entry, D1/R2/KV/cron and SSR build quirks.
- **Satellite + git write-back** (the safest so far): a CMS outage can only delay a publish, content history stays in git, and dropping EmDash stays possible. The cost is 1–2 minutes per publish, a second deployment, a sync worker and generated files that need a CI drift guard.
- EmDash is still preview-grade. The extension should make the topology an explicit choice and default to the least coupled one.

## 2. Ownership boundary: what stays in git and what goes to the CMS

- Keep routes, redirects, nav, sitemap, SEO titles/metas, schema.org and legal pages in git. Give the client body copy, prices, hours, promos and allowlisted image slots.
- Collections get SEO fields by default (`hasSeo: true`). Turn that off, or the client can edit metas from day one.
- EmDash can't restrict record creation per collection. Enforce it in your own code.
- EmDash ships its own sitemap and robots routes and injects URLs. These have to be overridden or blocked. `@astrojs/sitemap` also stops working under SSR because it only sees prerendered pages.

## 3. Platform and build requirements (breaking changes for an existing Astro site)

- Needs Astro 6+, `output: server` (or hybrid) plus the Cloudflare adapter, and **Workers, not Pages**, with D1, R2, KV (session/cache), IMAGES, a cron and `main: src/worker.ts` for `scheduled()`.
- An upgrade from Astro 5 breaks `@astrojs/tailwind`. The admin also ships compiled Tailwind 4 CSS, which crashes a Tailwind 3 PostCSS setup unless Tailwind is scoped to first-party files.
- **Prerendering runs in workerd, not Node** (`cloudflare:workers` imports). This caused side effects, including Astro deleting images that were referenced only from JSON-LD.
- **Worker size limit**: the admin bundles about 30 locale catalogs, which put the build over the 3 MB Free-plan limit. They have to be stripped.
- `public/_headers` doesn't apply to Worker-rendered responses, so security headers must go into middleware.
- The Free plan allows **5 cron triggers per account**, so a staging worker can take production's slot.
- The framework's `dev-cf-workers-deploy` skill currently overwrites `wrangler.jsonc` as a static-only config, **which breaks the CMS**. The deploy skill needs to be aware of Worker/D1/R2 configs.

## 4. `trailingSlash: 'always'` breaks EmDash

- The admin and API use unslashed URLs, so they 404. Rewriting them in middleware fixes the admin but breaks auth: public auth routes are matched by exact pathname, so **passkey login is impossible on a deployed build**. It worked in dev and in the wizard, so nobody noticed.
- The fixes were a patch-package patch (Younger You) or switching to `trailingSlash: 'ignore'` plus our own 301s (Cro Mechanix). The bug is still present in 1.0.0 and hasn't been reported upstream yet.

## 5. Auth, accounts and email

- Setup is passkey-only and **bound to the domain**. The wizard must run on the production domain, because rpId and `site_url` are write-once. Running it on workers.dev or a temporary host poisons both.
- Browser automation can't complete passkey registration. A human has to do it. `dev-bypass` works in dev only.
- **Email is effectively a prerequisite.** Without it there's no magic link, no password recovery and invites are copied by hand. Cloudflare Email Sending works well.
- Every user should register two passkeys, or losing a device means a lockout.
- `EMDASH_ENCRYPTION_KEY` is a manual secret. A D1 backup is useless without it.
- API tokens: the CLI always asks for the `admin` scope, scopes get silently cut back to the role, and tokens last about 1 hour. PAT-authored revisions have `authorId = null`.

## 6. Seed / first boot

- Invalid seeds are **silently skipped** at boot. Validate the seed yourself before deploying.
- A large seed fails on the deployed worker because of the per-request budget. Retrying is safe and incremental (`onConflict: skip`), so the extension should retry automatically. Expect a few minutes of public downtime until the seed completes.
- A partial seed can commit an entry without its revision. After seeding, check that the entry and revision counts in D1 match.
- The wizard must have "include content" checked, because auto-seed is schema-only. `content create` auto-publishes unless `--draft` is passed.

## 7. Upstream bugs to build around

- **Markdown/Gutenberg → Portable Text converter**: newlines inside paragraphs get lost or turned into blocks, GFM tables aren't supported, and under Bun non-ASCII strings make the whole document collapse into one block.
- **Booleans come back as 0/1** from D1, so `=== true` fails. Coerce values in both directions.
- Empty optional datetimes are rejected and must be omitted.
- `--published` reads return the pending **draft**.
- `afterPublish` fires even when nothing changed, which caused empty commits and needless builds.
- Content hooks are silently skipped without `content:read`, and `media:afterUpload` doesn't fire for API/CLI uploads.
- Media are stored under `meta.storageKey`, not `{id}.{ext}`.

## 8. Operations

- Bulk publishes through a sync worker hit GitHub rate limits. A serial queue (Durable Object) with Retry-After handling is needed.
- Workers Builds: separate prod and preview build commands, stale Pages integrations and old triggers from the static era can auto-deploy the wrong pipeline. Disconnect them before cutover.
- A Worker calling another `*.workers.dev` Worker on the same account gets a 404, so use a custom domain.
- Orphaned `workerd` processes after a failed build lock `dist/`.
- There's no Croatian admin translation, and select fields show raw keys to the client.

## What the extension should cover (suggestion)

1. A topology choice (satellite / hybrid / SSR) with a default.
2. A git-vs-CMS ownership template plus an SEO lock (hasSeo off, custom sitemap/robots).
3. An infra/deploy-skill update for Worker + D1/R2/KV/cron/IMAGES, including the bundle-size check.
4. A trailing-slash fix built in.
5. A go-live runbook: production-domain wizard, email, second passkey, encryption key backup, seed retry and audit.
6. Shared workarounds for the upstream bugs (converter, booleans, drafts), plus the existing `emdash-sync-worker-template`.
7. A changelog/SEO monitor over the revisions API (already exists in Younger You: `seo/emdash-changelog.ts`).
