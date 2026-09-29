This round settles how the framework changes content after import, when EmDash is the source of truth and nothing syncs back. Paths under `.claude/` or the EmDash clone `packages/core/src/`, read 2026-09-29.

### 1 · How do framework content fixes reach an EmDash site after import?

The only blueprint phase that writes content after import is `seo-fix-call`. It runs `technical-seo-fix`, which edits project files through `dev-build-astro` `targeted/apply-change` (workspaces/website/blueprints/technical-seo-fix.md:21-25,103-120) (A,B,C). A later direct request through `write-content` apply-change, `dev-build-astro` `targeted/missing-fields` or `targeted/apply-site-annotations` on a launched site is the same case (B,C). Advertising-landing-page has no SEO tail (B).

Each SEO fix goes to whoever owns the broken thing, not by category (B). The mapping (test-audit-technical-seo/docs/consumer-design-notes.md:84-108) gives the usual owner (A,B,C):
- Code fixes: the logic that builds canonical tags, robots rules, hreflang, redirects, headers, the sitemap, structured data and pagination. These stay in layouts and config and ship through Builds as today.
- Content fixes: page title and meta description (entry SEO panel), h1 (hero field), h2 (block headings), image alt, internal links in text. These now live in EmDash entries, so editing `src/data` changes nothing on the live site.
- Some categories can be either. An entry stores its own `seo.canonical` and `seo.noIndex` (api/schemas/content.ts:23-30), and robots.txt content is a site setting (site-settings.mdx:16). A broken value goes to EmDash. A broken generator goes to code (B).

Research: operator · src/data-then-EmDash lock and simplicity constraint (2026-09-29) · better-than-training · cli/commands/content.ts:215-270 (`update` requires `--rev`, auto-publishes unless `--draft`, stops on another editor's lock), client/index.ts:891-904 (the CLI cannot send `seo`), astro/routes/api/content/[collection]/[id].ts:118-141 and api/handlers/content.ts:1447-1533 (REST `PUT` takes `data`, `seo` and `_rev`, and checks `_rev` inside the write) · all three slots chose one scripted REST write path.

- **1a (recommended, A,B,C)** The conversion script from runtime-shape 2a gets one update mode:
  1. Import records a map from each `src/data` page to its EmDash entry ID.
  2. When the fix plan is prepared, the script reads each target entry and records an exact patch: entry ID, revision token, field path by block `_key` (not by position), old value and new value. The operator approves these at the existing plan checkpoint (B).
  3. At apply time the script writes through REST with the recorded revision token. If the client changed the entry since approval, the write fails and that item goes back for review. A fresh token is never fetched to push past it (B).
  4. It publishes with the revision returned by the write, then fetches the live page fresh to prove the fix shows and the cache cleared.
  Code fixes keep the file path. There is one script, one API token and no model pass.
- **1b** Content fixes become a task list: entry, field and new value, applied by hand in the dashboard. No new write code, but `verify-applied-fixes` waits on a person, and runtime-shape's "one mapping script serves later edits" is dropped (B).
- **1c** Edit `src/data`, then push the diff to EmDash. This creates two sources of truth after go-live, which the lock forbids (C).

Pitfalls:
- Client edits come first. The script stops on a revision conflict, a held edit lock (409) or a pending client draft. It never overrides and never blindly retries (B,C).
- Page title and meta description are written the moment the entry is saved, with no draft stage. The fix list is approved at the checkpoint before anything is written (B,C).
- The API's `GET` blends a pending draft into the entry (emdash-runtime.ts:3247-3290), and the CLI's `--published` flag only skips the CLI's own blending. The script reads through `.../compare` and proves the result on the served page (B,C).
- If the client deleted a block after import, its patch has no target. That item fails and is reported (C).
- Image alt text may live on the block or on the shared media item. The script writes to whichever one owns it. The client can't edit block alt text in the admin (GH #2943) (B,C).
- Menus, settings and media have their own APIs. Each gets its own probe for permissions and conflict handling (B).
- Evidence changes from "files on disk" (technical-seo-fix.md:112) to entry ID, revision and a served-page check for content fixes. `affected_files` stays for real file changes (B).
- Tokens: the CLI login token lasts about an hour. The leaf uses an admin-created bearer token held in an env var (C).

External operations (probed before handoff on throwaway entries: stale revision, lock, draft, SEO write, cache refresh):
- `GET /_emdash/api/content/{collection}/{id}` and `.../compare`: bearer token, read.
- `PUT /_emdash/api/content/{collection}/{id}` with `data` or `seo` and `_rev`: bearer token, write.
- `POST .../publish` with `_rev`: same token.
- Fresh public page fetch: no identity.

Reply `1a`, `1b` or `1c`.

Challenge check
- C first read `content get --published` as fixing the field report's draft-read bug. C conceded in rebuttal that the server blends drafts before the flag applies.
- C would auto-publish each fix. B adds that the page title and meta description skip drafts, so a draft can't stage a fix. Both lead to the same rule: approve first, then write and publish.
- Rebuttals (`content-authority-rebuttal-{B,C}.md`) corrected: owner by value or generator, not category (B), revision recorded at planning and rechecked at apply (B), draft blending (C conceded).
