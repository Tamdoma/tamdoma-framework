# Opening map, chart redirect-continuity, slot A

HEAD ee56902b25, 2026-11-12. Written before reading any other slot's map.

## 1. Verified at HEAD

- #598 true. `.claude/extensions/redirect-continuity/extension.md` (para 2, 3) requires a still-live `target_url` and calls selection pointless without a pre-change crawl. `test-audit-technical-seo/subroutines/prep/redirect-inventory.md` requires `target_url`, must fail on an unreachable origin, and forbids "sitemap, analytics, or operator memory". `build-redirect-inventory.ts` `createRedirectInventory` only binds a seo-spider run; `projectInventory` drops non-200 rows and throws on distinct query variants per path (`coalesceRows`). `schemas/existing-url-inventory.schema.json` requires `crawl_timestamp`, `status: 200`, `final_status: 200`, `final_canonical_url`, so a supplied list cannot be written as an inventory today.
- #599 true. `review-and-freeze.ts` `freezeRedirectMap` throws only on `unresolved`. `mapping-decisions.schema.json` requires `reason` only for `excluded`. `propose-map.ts` `buildProposedMap`: decision, else exact route match is `live-route`, else `unresolved`; no target count anywhere (also not in `verify-redirect-continuity.ts`). The YAML is called "operator-authored" in every doc, yet the phases are agent-run; no instruction tells the agent how to choose a target.
- #601 true. `verify-redirect-continuity.ts` reads files only (no fetch). New finding: the extension is inserted `after_phase: development-page-assembly` in the three website blueprints (`local-business-website.md` extension_points), while `deployment-bringup` (workers.dev) and `deployment-go-live` (custom domain) run much later via `dev-cf-workers-deploy`. So no extension phase can ever see a deployed host as the extension is placed today.
- Existing parts to reuse: the extension manifest supports `contributions[]` (`workflow/orchestrator/extension-composition.md` "Contribution Merge"): an extension can merge inputs into a later phase's handoff. `dev-cf-workers-deploy/scripts/deploy-core.ts` already GETs deployed URLs (`fetchJoinRouteStatuses`, `fetchSitemapResource` with `redirect: "manual"`, `verifyDeployedSitemap` on `workers_dev_url`), and `cf-rest.ts` creates the www/alias-to-canonical redirect ruleset at go-live. `dev-index-urls` Direct Mode accepts any URL list (Monkey Indexer, paid credits).

## 2. Mechanism

One cause: the extension treats "the old URL set" as "what a crawl of the old origin returns today", and treats "continuity" as "the files agree with each other". Inventory, map quality and deployed behavior are each judged against the wrong record: a live crawl (gone for #598), schema completeness (#599), and build files (#601). The real record is the set of old URLs that still carry links or traffic, and the real outcome is what the canonical host answers for each.

## 3. Material forks

F1 Inventory sources. (a, pick) The inventory script takes one or more supplied URL lists (`--url-list <label>=<path>`, plain text one absolute URL per line; any CDX, Search Console or backlink export reduces to that), alone or merged with a crawl; each entry records its provenance labels; `target_url` stays the origin (host to normalize against) but need not be reachable when lists are given; the schema gains `provenance[]` and makes crawl-only fields (`final_status`, `final_canonical_url`, `crawl_timestamp`) belong to crawl provenance. Asset paths (images, css, js) dropped by extension; query variants collapse to the path for supplied lists (the crawl collision error stays crawl-only). (b) Accept a pre-filled `existing-url-inventory.json`: reverses #105's fix and skips normalization. (c) Script fetches Wayback CDX itself: more parts, a network dependency the operator can already satisfy with one curl. Breaks later: junk in archives (observed: encoded `%C2%A0` variants and 404s in a CDX reply) reaches the map; removed by the agent excluding with reason at mapping, not by word lists.
F2 Who picks targets, and what a row must say. (a, pick) The proposing agent writes every non-live row with a `reason` naming why the target serves the old URL's intent (a reason required on `redirect`, `merged`, `external`); freeze prints a fan-in table (sources per target, sorted) and the list of `live-route` rows for the checkpoint reviewer; no threshold, no block on concentration (N4 item already worded this way). (b) Script best-fit by slug similarity: guesses relevance by string, against 4a. (c) Block when a target exceeds N%: fixed threshold, against 4a.
F3 Where the deployed-host check lives. (a, pick) The extension contributes `approved_redirect_map_path` to `deployment-bringup` and `deployment-go-live`; `dev-cf-workers-deploy` reads it when present: at bring-up it requests every emitted source (both slash forms) on `workers_dev_url` with `redirect: "manual"` and requires one 301 whose Location is the target and a 200 at the target; at go-live it requests the canonical host for the same and adds http:// and www/alias samples, expecting one hop to https canonical. No new phase. (b) New extension phase after go-live: the extension has one insertion point (insert-or-skip), so this needs a second extension or blueprint edit. (c) A live mode in `verify-redirect-continuity.ts`: a multi-mode flag, and verify runs before deploy anyway. Breaks later: review mode Worker on workers.dev may run before assets and skip `_redirects` (needs a probe); rate limits on hundreds of GETs (sequential with small pacing, the existing retry shape).
F4 Keep-until and later rebuilds. (a, pick) Defer: no path today drops a frozen map except a new run of the same extension, whose inventory would then miss the old sources; recorded in Off route with that path. (b) A `keep_until` field plus a check: a field nothing reads is decoration.
F5 Recrawl after go-live. (a, pick) Operator step in the go-live result and extension doc: submit the old-URL list as a temporary sitemap in Search Console (N8, no access needed). (b) Contribute old URLs to `url-indexing` (Monkey Indexer): paid credits, not Google's recommended route.
F6 Phase count. Proposal and review-and-freeze both rebuild the proposal from the YAML; keep both (the first gives the agent the work list, the second is the checkpoint). Recorded only.

## 4. Pitfalls over the lifetime

- Rule budget: `emit-map.ts` expands each path into two lines and halts above 2,000 lines, so about 1,000 redirecting sources fit; a large archive hits it. Cloudflare Workers static assets `_redirects`: 2,000 static plus 100 dynamic rules (better-than-training, developers.cloudflare.com/workers/static-assets/redirects, model knowledge of the limit, to re-read). Splat rules would compress; deferred.
- Query strings: sources are path-only (platform cannot match queries); supplied lists with `?id=` pages collapse to one path, possibly sending different old pages to one target. Shown in the fan-in table.
- Case and encoding: sources keep case; Wayback lists `http://` and `https://` and `www.` forms of the same path; normalization must fold scheme and host to `target_url`'s and keep the path.
- Redirect to a page the href-gate (link-final-url lock) also forbids linking: internal links must name new URLs; unchanged.
- Old URL equal to a new route but a different topic (`live-route`): listed for the reviewer, not blocked.
- Archive covers years of URL schemes; very old URLs with no links are noise. Excluding them needs a reason, not a threshold.
- Google: many-to-one irrelevant redirects can be soft 404s; keep redirects at least one year; submit old URLs in a sitemap (Google Search Central "Site move with URL changes", better-than-training, read from the report text, re-read pending).

## 5. Proposed split

One standalone issue, three leaves, no dependency between them (each touches its own surface):
1. `supplied-url-inventory` (#598): inventory script, schema, subroutine, extension doc selection rule.
2. `map-reasons` (#599): schema reason, agent instruction for target choice, freeze fan-in and live-route listing.
3. `deployed-redirect-check` (#601): extension contribution, `dev-cf-workers-deploy` bring-up and go-live request check, go-live operator note for recrawl. Needs only the existing approved map shape.

## 6. Outside operations and proofs

- Wayback CDX API: free GET. Observed 2026-11-12T18:19Z `curl "https://web.archive.org/cdx/search/cdx?url=www.iana.org/domains/root/&matchType=prefix&output=json&fl=original,statuscode,mimetype,timestamp&collapse=urlkey&limit=5"`: 200 in 10.7 s, JSON array rows; a wildcard on example.com timed out (504 at 60 s). Limits: proves the reply shape only; the leaf need not call it if F1a holds.
- Deployed `_redirects` behavior on workers.dev and a custom domain: free public GETs on an existing deployed site with a `_redirects` file, if one exists on this machine's consumers; else a recorded reply. Probe review-mode interaction.
- No paid call.

## 7. Removable

- The "operator-authored" wording for an agent-written YAML. The "still-live" and "Do not infer prior URLs from ... operator memory" rules become provenance rules.
