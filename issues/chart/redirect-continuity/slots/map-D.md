# Opening map, redirect-continuity, slot D

Read 2026-11-12 at HEAD ee56902b25. Paths are under `.claude/skills/` unless they start with another root. The four cited scripts are unchanged since release c5d1ea5ae872 (only `dev-build-redirects/SKILL.md` changed, e6ffcf9ca0).

## 1. Verified at HEAD

- V1 (#598) True. `build-redirect-inventory.ts` has one source: `runSeoSpiderCrawl` (:332) or a bound earlier crawl run. `test-audit-technical-seo/subroutines/prep/redirect-inventory.md` requires `target_url` and says "Do not infer prior URLs from the new site, sitemap, analytics, or operator memory". `.claude/extensions/redirect-continuity/extension.md` says selection is pointless "when no authoritative pre-change crawl exists". The SEO Spider integration has no list mode (`integrations/seo-spider/shared.ts:586-596`, grep only).
- V2 (#598, not-inspected item) A hand-filled inventory cannot bypass the crawl: the phase always runs the script with `--target-url`, and the schema demands crawl-only fields (`status: 200`, `final_status`, `final_canonical_url`, `crawl_timestamp`).
- V3 (#599) True. `freezeRedirectMap` throws only on unresolved rows (`review-and-freeze.ts:23`). `mapping-decisions.schema.json` requires `reason` only for `excluded`. No script counts sources per target. `buildProposedMap` marks `live-route` by path equality with a slash strip (`propose-map.ts:54`), everything else `unresolved`; `propose-map.md` says "Do not infer decisions".
- V4 (#601) True. `verify-redirect-continuity.ts` has no network call; it reads `public/_redirects`, `dist/_redirects`, the dist tree and `wrangler.jsonc`. `extension.yaml` ends at `redirect-continuity-verify`. Zero hits for keep-until, retention or sitemap in the extension, `dev-build-redirects` or the verify subroutine.
- V5 New. Slash folding hides non-301 hops. Website builds use `trailingSlash: 'never'` and `format: 'file'` (`dev-build-astro/kit/pattern-astro-config-template.mjs:98,109`) and ship no `html_handling`, so the platform default answers `/about/` with a 307 to `/about`. An old WordPress-style `/about/` is classified `live-route` (`propose-map.ts:54`) and passes verify (`validateInventoryEntry`, slash strip), yet the host serves a temporary redirect. A redirect row whose target is written `/new/` passes `validateRedirectEntry` the same way and gives 301 then 307.
- V6 New. A decision row wins over route existence (`propose-map.ts:52-53`), so a `redirect` row can shadow a built page. Nothing refuses it before the link-final-url href-gate.
- V7 New. `emitRedirects` rewrites the whole file (`emit-map.ts:62`) from the current inventory only. A second run (for example `technical-seo-fix` after a crawl of the new site) silently drops every earlier redirect. `validateMapInventoryParity` (:338) also refuses any map source that is not in the crawl.
- V8 New. Distinct query variants of one path are a hard error (`build-redirect-inventory.ts:209`), and an address on another origin throws (:135). A Wayback or backlink list has both.
- V9 New. Downstream reads only `inventory.origin` and `entries[].source`. `status`, `final_status`, `normalized_path` (always equal to `source`) and `final_canonical_url` are never read by propose, freeze, emit or verify.
- V10 The deployed-host probes exist but do not fit yet. Workers go-live `createRouteProbe` (`dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts:346`) follows up to 5 pinned hops and keeps only the final status. The www/apex 301 rule is created (`cf-rest.ts:607-635`) and never requested. No skill requests `http://`. Pages url-smoke reads dist links, not `_redirects`.

## 2. Mechanisms

- M1 The inventory is defined as "what a crawler saw today", not "URLs that ever had value". The crawl is baked into the phase input, the schema and the verifier's parity rule, so any other evidence of an old URL has no way in. V1, V2, V7 and V8 are this one cause.
- M2 The walk checks that every row has a class, never what the class means. The script neither drafts a match nor shows the reviewer the facts needed to judge one (reason, share per target, which rows are `live-route`), so the checkpoint approves a list it cannot read. V3 and V6.
- M3 "Final URL" is computed three times with slash folding (propose, emit, verify), and the verifier re-derives the emitter from the same files. Agreement between two copies of one assumption proves nothing about the host. V4, V5 and V10.
- Shared cause: every phase trusts a stand-in for the real fact (a crawl for the URL history, a class for relevance, the file tree for host behavior). One fix does not cover all three, but one exact final-URL rule and one inventory entry point remove most of it.

## 3. Material forks

- K1 How supplied lists enter.
  - O1 Per-format parsers (CDX JSON, Search Console CSV, backlink exports). More parts, and the export column names are not documented (section 4, S6).
  - O2 The script takes plain text files, one URL or path per line, each with a provenance label and file hash. The agent reduces any export to lines. Entries from all files and an optional crawl are merged by path, each entry listing where it was found.
  - O3 Hand-written inventory JSON. No provenance, schema still crawl-shaped.
  - Pick O2. Formats change, lines do not, and noise filtering is a judgment (4a).
- K2 What replaces "old origin must be reachable". Pick: the phase needs at least one source, a crawl or a list. `target_url` is crawled only when the operator states the old site is still served there; a crawl of a replaced domain lists the wrong site. The extension's selection rule becomes "no prior URL evidence of any kind".
- K3 Normalization and statuses. Pick: fold scheme and the www/apex twin into the one origin; count and drop other hosts; collapse query variants to the path with a count (Cloudflare cannot match queries, S3); keep case and encoding as given. Supplied entries carry no status, so drop the unread fields of V9. This removes two blocks (query collision, off-origin throw) and is an N4 item.
- K4 Prior map as a source. Pick: an existing approved map's redirect sources enter the next inventory as a labelled source. This closes V7 with the K1 entry point and no new part.
- K5 Best-fit matching.
  - O1 Script matching by slug or title. A fixed rule over meaning, against 4a.
  - O2 The proposing agent drafts a decision with a reason for every unresolved row. The script supplies facts only: the built routes and each old URL's sources. The operator checkpoint stays.
  - O3 Leave to the operator (today).
  - Pick O2. It changes the text "refuses to invent mappings" to "drafts, never freezes without the checkpoint". Risk: confident wrong drafts, bounded by K6.
- K6 Reason and concentration. Pick as N4 states: `reason` required on `redirect`, `merged` and `external` rows, and the freeze prints each target with its count, share and sources, plus the `live-route` rows, largest first. No threshold. A reason is one sentence on why this target answers the old page's intent, or why none exists. Offer the reviewer the 404 choice: Google prefers 404 or 410 to an irrelevant target, and today a dead URL can only be `excluded`.
- K7 One final-URL rule. Pick: `live-route` and every internal target must equal a built page's exact final URL, the same fact the link-final-url website gate uses. An old `/about/` becomes a redirect row to `/about`. Emit writes only source forms that are not a final URL, and propose refuses a redirect whose source is a built page (V6) or whose target is another row's source (chain, now caught only at verify). This removes the slash masks in propose and verify, so it is an N4 item.
- K8 Deployed-host check.
  - O1 A new extension phase. The extension inserts once, after `development-page-assembly` (`.claude/workspaces/website/blueprints/local-business-website.md:279-281`), which is before deploy, so it cannot run there.
  - O2 Extend the Workers go-live step: `createRouteProbe` returns each hop's status and location, and go-live, when the project has an approved map, requests every source.
  - O3 A separate script run by hand after launch. Easy to skip.
  - Pick O2. Asserts: redirect rows give exactly one hop, 301, the mapped location, then 200; `live-route` rows give 200 direct; `http://` and the twin host of `/` end at the canonical https host with every hop permanent. Requests are plain public GETs with no credentials on the canonical host. It runs after cutover, so it reports and halts completion; it cannot undo.
- K9 Keep-until. Pick: no deadline. Record `frozen_at` in the approved map and rely on K4, which makes dropping a redirect an explicit, reasoned exclusion. Google says keep "as long as possible", and a date invites deletion. Deferred: an enforced date.
- K10 Recrawl. Pick N8 as A recommends: an operator step, worded in `extension.md` and repeated in the go-live summary, with the old-URL list taken from the inventory. No launch-notes artifact exists today. Deferred: a hosted old-URL sitemap and any Search Console call.
- Q1 for A: does a dist exist when the proposal phase runs? K7 needs built final URLs; `collectAstroRoutes` reads `src/pages` and cannot expand `[slug]` routes. If not, the proposal must build first or read the page inventory the gate uses.

## 4. Pitfalls and sources

Sources, all read 2026-11-12. Official: S1 Google "Site move with URL changes" (developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes); S2 Google "Redirects and Google Search" (.../301-redirects); S3 Cloudflare Workers static-assets redirects (developers.cloudflare.com/workers/static-assets/redirects/); S4 Cloudflare html-handling (.../static-assets/routing/advanced/html-handling/); S5 Wayback CDX server README (github.com/internetarchive/wayback, wayback-cdx-server); S6 Search Console help 7576553, 9049606, 7440203. Source code: S7 cloudflare/workers-sdk `packages/workers-shared` (main). Practitioner: S8 Screaming Frog audit-redirects and site-migration tutorials; S9 Glenn Gabe, gsqi.com immediate-seo-checks-cms-migration; S10 Barry Adams, seoforgooglenews.com site-migrations-for-publishers. Not fetched: Aleyda Solis checklist (403).

- P1 Query strings: `_redirects` cannot match them and carries them to the target (S3, S7). Archive lists are full of them.
- P2 Case and encoded paths: static rules are an exact key lookup (S7, inferred, not documented). Needs a live reply.
- P3 Wayback noise: use `filter=statuscode:200`, `filter=mimetype:text/html`, `collapse=urlkey` (S5). Spam and soft-404 captures still pass these, so the agent judges them. No practitioner page read covers archive noise.
- P4 Temporary hops: platform slash redirects are 307 and the `_redirects` default is 302; Google does not treat either as a canonical signal (S2, S3, S4). Adams: a slash change counts as a full URL change (S10).
- P5 Many-to-one: "Don't redirect many old URLs to one irrelevant single URL destination ... might be treated as a soft 404" (S1).
- P6 Chains: point each old URL at the final URL; a later rebuild must rewrite old targets, not stack hops (S1, K4).
- P7 Rule limits: 2,000 static and 100 dynamic rules, 1,000 characters each. After the first splat rule, later plain rules count as dynamic (S3, S7). Emit doubles slash forms, so about 1,000 old URLs fit. Splats and Bulk Redirects are deferred.
- P8 http and www: `_redirects` has no domain-level rules (S3). The twin-host rule is a separate Cloudflare rule that nothing requests today (V10).
- P9 Href-gate: internal links to old URLs fail the rebuild by design (the lock). A redirect that shadows a built page fails there too unless K7 refuses it first.
- P10 False passes: a 301 is not enough, it must end at a 200 (S9). Verify after launch with a list of old URLs (S8).
- P11 Old-URL sources that practitioners merge: crawl, Search Console, analytics, backlink tools, logs, sitemaps (S1, S8, S9). Search Console tables cap at 1,000 rows (S6).

## 5. Proposed split

- L1 supplied-inventory: K1 to K4. Outcome: a rebuild with no live old site gets a complete inventory from supplied lists, alone or merged with a crawl, with provenance, and a second run keeps earlier redirect sources. No dependency.
- L2 final-url-map: K7. Outcome: no frozen map can produce a non-301 hop, a chain or a shadowed page. Depends on link-final-url leaf website-final-hrefs for the shared final-URL fact.
- L3 judged-map: K5 and K6. Outcome: every redirect row has a reason and the freeze output shows concentration. Depends on N4. Touches the same schema as L2, so order L2 then L3.
- L4 live-redirect-check: K8, K9 and K10. Outcome: go-live proves each old URL on the canonical host and names the recrawl step. Depends on L2 (the asserts need exact targets). It does not need the public-liveness leaves, because the Workers probe is separate, but it edits `domain-readiness.ts`, which leaf shared-dns-query also edits.

## 6. Outside operations and smallest proof

- E1 Wayback CDX query for a list (L1, used by the agent, not by the script): one recorded reply with the S5 filters. Four attempts on 2026-11-12 failed (three timeouts, one 503), so this proof is still open.
- E2 Cloudflare static-assets behavior (L2, L4): recorded GETs against one public Workers static-assets site with `_redirects`, covering slash and no-slash sources, a mixed-case source, a source with a query, and a `format: 'file'` page requested with a slash. No such site is approved (N7 is deploy-lane only). A local `wrangler dev` run exercises the same asset-worker code and costs nothing. This is the proof for P2 and V5.
- E3 Twin host and `http://` (L4): recorded GETs to one live consumer site's `http://` and www forms, free public reads.
- E4 Search Console export shapes: not needed under K1 O2.

## 7. Redundant, can go with the fix

- G1 Inventory fields nothing reads: `status`, `final_status`, `normalized_path`, `final_canonical_url` (V9).
- G2 Three copies of path normalization and slash expansion (`redirect-contract.ts`, `emit-map.ts`, `verify-redirect-continuity.ts`) become one exact rule under K7. The verifier keeps its own reading of `_redirects`.
- G3 Verify's re-derived checks (chain, terminal target, rule parity) stay as the pre-deploy check, but stop being called independent proof. That claim moves to L4.
- G4 Text that forbids other sources and forbids drafting (`redirect-inventory.md`, `propose-map.md`, `extension.md` line 7).
- G5 `collectAstroRoutes` if Q1 lets the proposal read built final URLs.

## Not established

- Handoff code that makes `target_url` mandatory was not found; the requirement comes from subroutine frontmatter. `extension.yaml` passes no `target_url`.
- Whether a later full `dev-build-astro` build can delete `public/_redirects`.
- P2 and V5 host behavior rest on docs and source reading, not on a recorded reply (E2).
