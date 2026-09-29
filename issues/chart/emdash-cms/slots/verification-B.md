# Verification position B

Evidence paths: `F` = `.claude/skills/dev-build-astro/`; `E` = inspected EmDash checkout, core matching `emdash@1.0.1`; `D` = `E/docs/src/content/docs/`. Commands below are source-supported, not executed proofs.

## Q1: Prove approved-site parity

**O1, recommended:** one route-aware comparison against archived, approved static output. Keep its origin, page map and gate evidence. Crawl every approved route, plus sitemap/CMS/link-discovered routes, redirects and an unknown-route 404. Compare HTTP status, ordered visible content and component placement, headings, links, image identity/alt/dimensions, metadata, canonical/indexability, parsed JSON-LD, navigation, forms and analytics behavior. Compare both directions: missing approved content and added imported text fail. Check imported text against the corresponding static page's rendered text/attributes, excluding only the recorded metadata allowlist.

Normalize exact source/target origins, explicitly mapped media URLs, JSON object-key order and HTML-collapsible whitespace outside pre/code. Allow documented development-toolbar nodes and generated asset hashes only when equivalent assets and script behavior are verified. Preserve array order, paragraph/list boundaries, punctuation, Unicode and URL targets. Browser screenshots/interactions cover layouts and behavior that semantic HTML cannot prove. Never normalize away robots, SEO, sections or arbitrary scripts.

Run **`npm run dev -- --host 127.0.0.1`**, whose Cloudflare template script is `astro dev` (`E/templates/starter-cloudflare/package.json:10`). Fill and crawl that same local server through its API using local D1/R2 bindings. Development-only `/_emdash/api/setup/dev-bypass?token=1` supplies headless credentials (`E/packages/core/src/astro/routes/api/setup/dev-bypass.ts:47,146,215`). Prove write/read/media persistence before filling everything. Do not assume `emdash seed --database ./data.db` fills Cloudflare D1: that command targets SQLite (`D/reference/cli.mdx:82–100`). Export from this verified server.

**O2:** screenshots/manual sampling alone. Reject: cannot prove every page, metadata or conversion fidelity.

## Q2: Gates and deployed acceptance

**O3, recommended:** reuse existing assertions through one crawl adapter, retaining response status/headers and actual route evidence. Do not manufacture passing manifests.

| Gates | Disposition after conversion |
|---|---|
| default-404, markdown-leak-dist, h1-meta-content, sitemap-shape, page-map, archetype-intent, nav-closure, consent-lifecycle, analytics-id-presence, schema-conformance | Re-run against captured runtime HTML/XML and route responses. |
| script-execution | Re-run browser assertions against live origin, not the static snapshot server. |
| data-granularity | Re-run public JSON/payload limits, replace obsolete static per-page-data assumptions. |
| architecture-compliance | Re-run applicable source invariants; replace static data/sitemap-finalizer requirements with CMS mapping and live sitemap assertions. |
| motion-coverage | Re-run source check on changed components/scripts, plus browser behavior. |
| composition-coverage | Retain static evidence; comparison and conversion mapping prove all fields/sections survived. |
| mockup-prefix | Retain unchanged fixture-test evidence. |

No quality requirement disappears. Physical static artifacts cease being mandatory. Pitfall: the supplied affected list misses nav/schema dist reads (`F/scripts/verify-nav-closure.js:134`, `verify-schema-conformance.js:195`). Motion's routine check is source-based (`verify-motion-coverage.js:17–42`).

**O4:** rely only on the original 16 passes. Reject: they cannot prove changed rendering, bindings or cache behavior.

## First boot and operations

**A1:** After protected OAuth setup, import into the empty target. Check completed receipt/digests, declared transformations, relationships, media retrieval and revision meaning, not just counts (`D/guides/site-transfer.mdx:10–80`). Repeat full crawl; check expected origin separately, again after domain/site-URL cutover.

**A2:** Check per-page cache headers/tags, warm pages, edit draft, verify anonymous visitors still see published content, publish and prove affected pages/listings refresh. Admin/API must remain private. Publish invalidates collection/entry tags (`E/packages/core/src/astro/routes/api/content/[collection]/[id]/publish.ts:101`). Cookies do not bypass edge cache (`D/deployment/cloudflare.mdx:171–179`).

**A3:** Round-trip true/false, omitted datetime, Unicode, multiline paragraphs, tables, nested lists and links locally and remotely. Fail losses. Admin reads can overlay drafts, so CLI `--published` is not visitor proof (`E/packages/core/src/emdash-runtime.ts:3246–3308`).

External operations: local API writes/export, browser/HTTP reads, deployment/OAuth, remote import analysis/upload and execution, controlled draft/publish writes and tag purge, domain attachment. Remote import analysis writes staging state. None executed here.
