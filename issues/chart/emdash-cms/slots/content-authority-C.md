This round settles how framework writes reach content after import, when EmDash is truth and nothing syncs back. Paths under `.claude/` or the EmDash clone `packages/core/src/`, read 2026-09-29.

### Who writes content after import

Only `seo-fix-call`: it runs `technical-seo-fix.md:21-25` (`dev-build-astro` `targeted/apply-change`, which edits project files, `subroutines/targeted/apply-change.md:30-32`). Every other content writer runs before the attach point. A direct-mode apply-change dispatch on a launched site is the same case.

The remediation mapping (`test-audit-technical-seo/docs/consumer-design-notes.md:84-108`) splits cleanly:
- Code targets: canonical, robots, hreflang, redirects, headers, sitemap, structured data, pagination. Layouts and config still ship through Builds.
- Content targets: `page-title`, `meta-description` (entry SEO panel), `h1` (hero field), `h2` (block headings), `image-alt` (block image fields), `internal-link` (block text). These are entries now.

### Verified facts

- `emdash content update` requires `--rev`, auto-publishes unless `--draft`, and fails on another editor's lock unless `--override-lock` (`cli/commands/content.ts:215-270`). The handler validates `_rev` inside the write transaction (`api/handlers/content.ts:1447-1530`).
- The CLI cannot write the SEO panel: `client.update` accepts `data, slug, status, _rev, locale, migrateBlocks, replaceBlocks, overrideLock` and no `seo` (`client/index.ts:891-904`). REST `PUT /_emdash/api/content/{collection}/{id}` forwards `seo` and `_rev` (`astro/routes/api/content/[collection]/[id].ts:130-141`, handler `:1464`), and MCP `content_update` takes `seo` (`mcp/server.ts:1268-1296`). Non-SEO collections reject `seo` with `VALIDATION_ERROR` (`:1176-1185`).
- `content get` overlays draft data unless `--published` (`cli/commands/content.ts:143-147`), so the 0.34 draft-read bug in the field report (`emdash-extension-pitfalls.md:22`) is fixed by that flag in 1.0.1.

### Options

- **O1 (recommended)** The mapping script from runtime-shape 2a gets one `update` mode. Import records an ID map, `src/data` page path to entry ID (content-model 2a already records the homepage ID). A content fix is a patch `{entry, field path, new value}` produced by the fix plan. The script reads the published entry with `_rev`, patches `data` or `seo`, PUTs through REST with `_rev`, never `overrideLock`, then re-fetches the page. Code fixes keep the file path. No `src/data` write, so the lock holds. One script, one token, no model.
- **O2** Content fixes become editor tasks: the fix plan lists entry, field and value, and the client or agency admin applies them in the dashboard. No new write path, but `verify-applied-fixes` (`technical-seo-fix.md:26-30`) waits on a person.
- **O3** Write `src/data`, then push the diff as updates. Two truths after go-live, exactly what the lock forbids; rejected.

### Pitfalls

- Edit locks: a client with the entry open returns 409 (`cli.mdx:322`). The script halts and reports the entry; it never overrides.
- Auto-publish: every fix goes live on publish. The fix plan is approved at `seo-review` before, so this is intended; `--draft` is not used.
- Cache: publish must purge the page's tags or the fixed page stays cached up to the rule TTL (runtime-shape 1a). Prove with a fresh fetch after publish.
- `image-alt` is data only: block image fields have no alt input in the admin (GH #2943), so alt fixes can be written but not later edited by the client.
- If the client deleted or reordered blocks after import, a block field path may not exist. The script fails that item and reports it.
- Tokens: the CLI login token lasts about an hour and scopes shrink to the role (`emdash-big-picture-pitfalls.md:48`). The leaf uses a REST bearer token with `content:write`, created by the admin, held in an env var.

### External operations the leaf calls

| Operation | Identity |
|---|---|
| `GET /_emdash/api/content/{collection}/{id}` (published, with `_rev`) | bearer token, `content:read` |
| `PUT /_emdash/api/content/{collection}/{id}` with `data` or `seo`, `_rev` | bearer token, `content:write` |
| `POST .../publish` (only when the collection keeps drafts) | same |
| Fresh page fetch after publish (cache proof) | none |

Recommend O1.
