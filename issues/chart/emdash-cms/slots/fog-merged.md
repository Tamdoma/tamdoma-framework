Fog round: national-brand locations (C G9) and forms under live pages (C Q5). Paths under the EmDash clone (`packages/core/src/`) or `.claude/skills/`, read 2026-09-29.

### 1 · Hundreds of locations

D1 limits: 100 bound parameters per statement, 1,000 queries per request on Workers Paid (50 on Free), 100 KB per statement, 10 GB per database (developers.cloudflare.com/d1/platform/limits, B,C). Workers Paid is locked (landing-fleet 2a).

- A location page loads one entry by slug. One query at any count (B,C).
- The live `getEmDashCollection` has no default limit. With no limit it reads every row in one query. With a limit it reads one extra row to find the next page (loader.ts:1393-1400, B, checked by A). The REST default of 50 and max of 100 apply only to the API (C).
- A `where` array becomes one unchunked `IN` list (loader.ts:916-919, B, checked by A). Past about 100 values it breaks on D1 (C: GH #3256, #3593). EmDash's own reference loading chunks at 50 (utils/chunks.ts:17), so menus and references are safe (B,C).
- The "no ranges" claim is wrong. The live loader supports gt, gte, lt and lte (loader.ts:910-915, B).

**No operator question (A,B,C). Brief rule:** listings and the kit sitemap route read in cursor pages with an explicit limit and fail on a partial walk (already locked in seo-surfaces 1a). Filters use stored fields such as `region`, never ID arrays. No per-location fetch loop.

Split: C adds a conversion gate that fails a site above 100 × the per-request query cap (about 100,000 entries on Paid). B instead checks complete output and cold-request query counts at the imported size. A: the deployed crawl (verification 1a) already renders every route at real size, so neither extra gate is needed.

### 2 · Forms under live pages

Nothing in the forms flow reads `dist` (B,C):
- `forms.yaml` merges entries from page assembly, keyed by action and source (finalize/forms-declaration.md:51-59).
- The action URL is built from the Formspark `form_id` and `site_url` and written into the component (forms/formspark.md:25-40). No env var is read at request time (C, checked by A).
- `form-integration` checks source, `forms.yaml` provenance, one direct POST (only with explicit per-run consent, form-integration.md:94-104, B) and a browser run on the preview URL (validation/form-integration.md:22-150). All hold for live pages.
- Form blocks store only heading and intro (content-model 1a), so a form a client adds to a new page keeps the declared action (C).

`@emdash-cms/plugin-forms` is sandboxed. It needs a `LOADER` binding and `PluginBridge` (deployment/plugin-sandbox.mdx:7-19) and stores submissions in D1, a second forms system against the code lock (B,C).

**No operator question (A,B,C). Brief rule:** forms stay on Formspark through `forms.yaml`, unchanged. `plugin-forms` is not used, and `sandboxed` stays empty.

Split: B says `form-integration.md:141,193` still says "Cloudflare Pages preview URL" and should say Worker preview. A: the framework already deploys to Workers, so the stale wording belongs to every build, not this chart. The EmDash leaf runs the browser check on the Worker preview URL.

Rebuttals (`fog-rebuttal-{B,C}.md`): C none. B F2 accepted: C's 100,000-entry cutoff dropped, because menus, schema and references also spend queries. B F3 accepted: the test submission needs consent. B F1 settled by order: the Access gate blocks every public fetch until the import verifies (editor-access 1a), so the first-boot crawl is the first public fetch and runs cold. Completeness joins the existing sitemap rule: the sitemap URL count equals the published, indexable entry count. No separate query-count gate.
