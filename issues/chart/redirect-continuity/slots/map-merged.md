# Merged opening map, chart redirect-continuity

A's merge, 2026-11-12, of slots/map-A.md, map-B.md, map-C.md, map-D.md. Tags name the slots whose own lines say the point.

## Verified at HEAD ee56902b25

- V1 #598 true (A,B,C,D). Inventory has one source, a seo-spider crawl or a bound earlier run (`build-redirect-inventory.ts` `createRedirectInventory`); `prep/redirect-inventory.md` forbids other sources; the inventory schema demands crawl facts (`crawl_timestamp`, `status: 200`, `final_status: 200`, `final_canonical_url`) a list cannot honestly give (A,B,C,D). A bound saved run works offline, so reachability is required only for a fresh crawl (B). Distinct query variants per path and off-origin addresses throw (D, C).
- V2 Downstream reads only `origin` and `entries[].source`; `status`, `final_status`, `normalized_path`, `final_canonical_url` are unread by propose, freeze, emit and verify (D; C says the same of the consumers).
- V3 #599 true (A,B,C,D). `freezeRedirectMap` blocks only on unresolved; reason required only on `excluded` in all three map schemas; no per-target count anywhere; `propose-map.md` says "Do not infer decisions". B ran an all-to-`/` reasonless map through proposal, freeze, emit and `verifyRedirectContinuity`: PASS, errors empty (B F4).
- V4 #601 true (A,B,C,D). Verify has no network call; the extension inserts after `development-page-assembly` (website blueprints) or `apply-approved-fixes` (technical-seo-fix), before any deploy, so no extension phase can see a deployed host (A,B,C,D). `technical-seo-fix` has no deploy phase (B).
- V5 Slash folding hides temporary hops (D; B F6 same). Website builds use `trailingSlash: 'never'`, `format: 'file'` (`dev-build-astro/kit/pattern-astro-config-template.mjs`), no `html_handling` is set anywhere. `propose-map.ts` marks `/about/` `live-route` against route `/about`; verify accepts both slash forms. A charting probe (below) confirms the platform answers `/about/` with 307 and a target `/new/` with 301 then 307.
- V6 A decision row wins over a built route, so a redirect can shadow a built page (D; C P5 same).
- V7 `emit-map.ts` rewrites `_redirects` from the current inventory only; a later run of the extension drops every earlier redirect, and `validateMapInventoryParity` refuses map sources not in the new inventory (D).
- V8 Existing deployed requests do not cover old URLs: Workers go-live `createRouteProbe` (`dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`) follows up to 5 hops and keeps only the final status; the www/alias ruleset (`cf-rest.ts`) is created and never requested; Pages url-smoke wants direct 200 on new links (B,C,D). Extension `contributions[]` can merge inputs into a later phase's handoff (A).
- V9 Real consumer artifacts on this machine: Buffalo `old-urls-v2-wayback.tsv` (267 paths, header `path,first_capture,last_capture`), `old-urls-all-wayback.txt` (443), `redirect-map-v6.tsv`; All American `seo/aacckc-com/approved-redirect-map.json` (56 entries, reasons on all 40 redirects/merges); `dev-build-emdash` test fixtures consume approved maps without reasons (B). Fixtures need anonymizing (N6).

## Mechanism

One cause in three places (A,B,C,D): each stage proves a closed set is complete and copied faithfully, and none sees the fact that decides the outcome. The URL set is "what a crawl saw today" (#598, V7), the map is "every row has a class" (#599, V6), and continuity is "the files agree" (#601, V5). D adds that the final URL is computed three times with slash folding, so agreement between copies proves nothing about the host.

## Charting probe P1 (A, 2026-11-12T18:3xZ)

Local `bunx wrangler@4.54.0 dev` (the repo's pinned devDependency) over a scratch `dist/` with `index.html`, `about.html`, `new.html` and a `_redirects` file; curl without following. With rules `/old /new 301`, `/old/ /new 301`, `/about/ /about 301`, `/Mixed /new 301`, `/q /new 301`, `/chain /old 301`: `/` 200; `/about` 200; `/about/` 301 to `/about` (rule wins over slash handling); `/about.html` 307 to `/about`; `/old` and `/old/` 301 to `/new`; `/Mixed` 301, `/mixed` 404 (case-sensitive); `/q?x=1` 301 to `/new?x=1` (query carried); `/chain` 301 to `/old` (no collapse). Control with only `/old /new/ 301`: `/about/` 307 to `/about`; `/new/` 307 to `/new`; `/old` 301 to `/new/`. Cleanup: server stopped, scratch folder to delete. Limits: local workerd asset worker of wrangler 4.54.0, not the production edge; no host, http or www behavior; no Worker script in front of assets.

## Forks (merged notes)

### F1 url-sources (#598)

- Entry format. Plain text, one URL or path per line, repeatable `--url-list <label>=<path>`, the agent reduces any export to lines (A,C,D); D adds a file hash. One schema-validated supplied-source document with source kind, artifact path, capture dates and rows (B). Per-vendor parsers rejected (A,B,C,D); script fetching CDX itself rejected (A,C; D leaves CDX to the agent).
- Validity rule replacing reachability. At least one source, a crawl or a list, and a non-empty result (C,D); the request names crawl, list or both and an import is never a fallback for a failed crawl (B); crawl only when the old site still serves there (D,B).
- Normalization and status. Fold scheme and the www/apex twin into the origin (D,A); other hosts counted and dropped (D) or refused unless declared aliases (B). Query variants on supplied lists collapse to the path with a count (A,C,D); keep the collision error until the agent decides (B). Unknown status kept for the agent to classify (B,C,D). Drop the unread crawl fields (D) or keep them only on crawl provenance (A,C); entries list their sources (A,B,C,D). Keep case and encoding (B,C,D).
- Prior map as a source. An existing approved map's sources enter the next inventory, so a later run keeps earlier redirects (D); carry the map into later rebuilds (B).
- Cost: a widening change; removing the unreachable-origin refusal is a block change in the widening direction (C, B ask N4 to cover it).

### F2 map-judgment (#599)

- Drafting. The proposing agent drafts every non-live row with a reason; the script supplies facts only; no slug matcher, no threshold (A,B,C,D). C would allow script candidates later, deferred.
- Reason and concentration. Reason required on `redirect`, `merged`, `external` (A,B,C,D); freeze prints each target's count and share, sorted, plus the `live-route` rows (A,B,C,D); B adds share of redirected paths and the source/reason list per target. No block on concentration (A,B,C,D). Change all three map schemas together and give the two EmDash fixture maps reasons (C).
- Dead URLs: Google prefers 404/410 to an irrelevant target (D); `excluded` already emits no rule, so the platform answers 404.

### F3 exact-final-urls (V5, V6; serves #601's one-hop ask)

- `live-route` and every internal target must equal a page's exact final URL; an old slash twin of a route becomes a redirect row to it; emit writes only source forms that are not a final URL; propose refuses a redirect whose source is a built page or whose target is another row's source (D). B: drop alias-tolerant target assumptions. Removing verify's slash folding is a removed mask, an N4 item (D).
- Open (D Q1): propose runs before the rebuild and reads `src/pages`; `[slug]` routes cannot expand. D would share the final-URL fact with link-final-url's website-final-hrefs leaf (a cross-chart dependency); A would keep verify's own derivation exact (verifier independence, C).

### F4 deployed-check (#601)

- Where. Go-live in `dev-cf-workers-deploy` requests every old URL when the extension contributes `approved_redirect_map_path` (A,D). A standalone live route or script in `test-verify` run after go-live, plus a named step for technical-seo-fix (B,C). New extension phase rejected (A,B,C,D); a live mode flag in the offline verifier rejected (A,C; B keeps offline verify independent).
- Identity and hosts. Public unauthenticated GETs, `redirect: "manual"`, on the canonical production host bound to the deploy record, never a guessed host (B,C,D). Workers.dev at bring-up (A, C optional) is doubtful: a Worker in front of assets bypasses `_redirects` (B S3), and review mode runs a Worker.
- Asserts. Redirect sources (each emitted form): one 301, exact Location, target 200 direct (A,B,C,D). Live routes: direct 200 (B,C,D). Exclusions: observed (B) or not requested (C). http and www: sample `/` plus a moved path; B and C report host hops separately (Cloudflare host rules precede `_redirects`); D requires every hop permanent ending at canonical https.
- Transport. Reuse the public resolver and pinned fetch being built by deploy-lane (C,B: dependency on pages-public-liveness); D: extend `createRouteProbe` to return each hop, no dependency, but shared-dns-query also edits `domain-readiness.ts`.
- After cutover a failure reports and halts completion; it cannot undo (D).
- A new blocking live verdict is a change to what blocks: N4 (B).

### F5 retention and recrawl (#601)

- Keep-until. No date; prior map as a source (F1) makes dropping a redirect an explicit reasoned exclusion (D, A defers the date). A `keep_until` frozen into the map and written as a `_redirects` comment (C). A launch record with `launched_at` and `keep_until` one year on (B).
- Recrawl. Operator step under N8 in the extension text and the go-live summary, with the old-URL list taken from the inventory (A,B,C,D); C adds a written old-URL sitemap file; no Search Console call (A,B,C,D).

## Proposed split (merged)

One standalone issue owning #598, #599, #601. Leaves with independent outcomes and no real dependency: `supplied-url-inventory` (F1 plus the prior-map source), `reasoned-map` (F2), `exact-final-urls` (F3), `deployed-redirect-check` (F4 plus the F5 recrawl note). B would make the live check depend on the inventory, map and transport leaves; D orders final URLs before the reasons and the live check; C runs L1 before L2 for schema edits. File overlap is not a dependency.

## Where slots differ

1. Entry format: plain text lines (A,C,D) or one supplied-source document (B).
2. Query variants on supplied lists: collapse with a count (A,C,D) or keep the collision error (B).
3. Off-origin rows: count and drop (D) or refuse unless declared (B).
4. Final-URL rule: its own leaf and shared with link-final-url (D) or verify keeps its own exact derivation (A,C).
5. Live check home: go-live in the deploy skill (A,D) or a test-verify script run after go-live (B,C).
6. http/www verdict: report host hops (B,C) or require permanent hops to canonical https (D).
7. Retention: no date with prior-map source (A,D), `keep_until` comment (C), launch record (B).
8. Ordering: none (A), live check after inventory, map and transport (B), final URLs first (D).
