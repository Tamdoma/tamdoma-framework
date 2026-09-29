### 1 · National-brand sites with hundreds of locations

Limits:
- D1: 100 bound parameters per query, 100 KB per statement, 1,000 D1 queries per request on Workers Paid and 50 on Free, 10 GB / 500 MB per database (https://developers.cloudflare.com/d1/platform/limits/).
- EmDash lists page at 50 by default, 100 at most (reference/rest-api.mdx:562, reference/api.mdx:285, guides/querying-content.mdx:136-166).
- EmDash chunks its own `IN` lists at 50 (utils/chunks.ts:17, loader.ts:645), so entry loading never trips the parameter cap. A `where` array over 100 values returns nothing on D1 (map-C.md:168, GH #3256, #3593).

What breaks, and when:
- A location page is one entry by slug: one query at any count.
- A listing or the kit sitemap route (seo-surfaces 1a) walks at 100 per page. 300 locations is 3 reads. On Free a route gets 50 reads, so the sitemap walk breaks near 5,000 entries. Workers Paid, the fleet lock (landing-fleet 2a), allows about 100,000.
- A filter written as `where: { slug: [..] }` breaks at 101 values. A stored field (`region: "north"`) is one parameter at any size.

No operator question, brief rule: listings and the sitemap page by cursor at limit 100 and fail on a partial walk; filters are stored fields, never id arrays; conversion fails a site whose entry count exceeds 100 × the plan's per-request read cap.

### 2 · Forms under live pages

Nothing in the forms flow reads `dist` or built HTML:
- `forms.yaml` is merged from entries page assembly collected from code (finalize/forms-declaration.md:41-56).
- The action URL is built from the operator's `form_id` and `site_url` and written into the component (forms/formspark.md:32-39). The id is in the URL, so no key or env var is read at request time.
- `form-integration` checks `<form>` structure in source (validation/form-integration.md:22-31), submission code statically (:44-58), `forms.yaml` provenance by action URL (:66-75), one direct POST (:94-98), and the browser against the deployed preview URL (:140-141). All hold for server-rendered pages.

Forms as blocks store only heading and intro (content-model 1a), so the action stays in code and still matches `forms.yaml` when a client adds the block to a new page.

`@emdash-cms/plugin-forms` is sandboxed, wanting `email:send`, `media:write` and `network:request` (plugins/forms/src/index.ts:75), so it needs Workers Paid, a `LOADER` binding and a `PluginBridge` export (deployment/plugin-sandbox.mdx:16-19, plugins/installing.mdx:34). It stores submissions in D1, a second forms system that moves form definitions out of code, against the lock.

No operator question, brief rule: forms stay on Formspark through `forms.yaml` unchanged; `plugin-forms` is not used and `sandboxed: []` stays empty.
