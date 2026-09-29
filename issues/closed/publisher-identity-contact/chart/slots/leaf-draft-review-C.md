# Leaf draft review: C

Read 2026-09-28, framework main. Paths under `.claude/skills/` unless stated.

## contact-page

R1. Criterion 2 says the thank-you URL has no query string. The HTML standard's "Mutate action URL" steps serialize the entry list and set the action's query to the result even when the list is empty (html.spec.whatwg.org/multipage/form-control-infrastructure.html, fetched 2026-09-28), so the browser lands on `/thank-you/?`. Controls with no name are skipped when the entry list is built (same page). Replacement: "so a submission sends no field data and the thank-you URL carries nothing after `?`."

R2. Criterion 3 cannot be met as written. `dev-render-satellite/scripts/site-dist.ts:245` renders only routes in `sitemapPages`, and `:444-451` builds `sitemap.xml` from the same list. A page outside `03-ia/sitemap.json` is never rendered. The audit hashes and shingles every html file in dist (`test-audit-satellite-network/scripts/audit-core.ts:544,553-554`), so a plain short thank-you page repeated on every site raises `cross_site_content_overlap` and `dom_structural_similarity`, and `pageKindEntries` (`:698-709`) drops any html not in `sitemap.json`. Replacement: "The thank-you page is a `sitemap.json` entry with `page_kind: thank_you` and `noindex: true` (`data/sitemap.schema.json` gains the field). The renderer leaves `noindex` entries out of `sitemap.xml` and nav and emits a robots meta tag. Its copy is written per site from the brief like any page."

R3. Missing surface. `arch-discover-page-schema/templates/` holds `partner-business-contact.json` only, no contact template for info, review or local_qa sites, and the thank-you kind has none. The schema step resolves templates per site type and kind. Replacement in owned surfaces: "`arch-discover-page-schema/templates/`: `info-contact.json`, `review-contact.json`, `local-qa-contact.json` and a thank-you template per site type."

R4. Criterion 1 says the contact slug is unique per network. Today `generate-sitemap.ts:443-445` draws per site with a per-site seed and no exclusion, and `arch-discover-providers/scripts/build-pools.ts:246-249` sizes a pool by the largest single-site need, which is 1. Two sites can draw the same contact slug. `issues/open/topical-page-planning/page-records/brief.md` criterion 3 adds the exclusion set. Replacement: "Blocked by `page-records`. The contact slug joins its exclusion set, and the contact pool must hold at least `package.size` slugs or the pool build halts naming the pool and the count." The repo holds only `slug-pools/hvac/contact/default.json`, so the fixture network needs its own.

R5. Missing dependency. `issues/open/client-link-footprint/one-client-link/brief.md` criterion 5 bumps `RENDERER_VERSION`, freezes a version, rewrites `footerModule` (`render-page.ts:168-184`) and drops the authored-footer extraction (`:42-66`). Criteria 4 and 7 here edit the same function and freeze another version. The design says "Dependencies: none" and "whichever lands second rebases". Replacement: "Blocked by `one-client-link`. The footer module is rewritten once, with the client link and the contact link, and one frozen version follows theirs." If the chain through `repair-shutdown-deploy` is too long, say so in state.yaml and keep the rebase note, but not both.

## editorial-identity

R6. Criterion 5 puts `editorial_identity` in the brief, and `write-satellite-content/data/page-brief.schema.json:6` has `additionalProperties: false`, checked at `prepare-briefs.ts:685-690`. The design's owned surfaces omit the schema. Replacement in owned surfaces: "`write-satellite-content/data/page-brief.schema.json` and `test/content-batch-schemas.test.ts`."

R7. Criterion 7 says a repeated sentence becomes one repair entry naming each site. `verify-network.ts:84-100` maps every item code to a repair kind (`paragraphs`, `review`, `links`) per page unit, and unknown codes are blocked by emit's fail-closed rule. Replacement: "A repeated sentence emits item code `cross_site_sentence_repeat`, kind `paragraphs`, on every page that carries it, one entry per site and route, with the other sites and the sentence in the item detail."

R8. Criterion 4 adds supplied facts to the site config. `satellite-network-config.schema.json:926` is `additionalProperties: false` and `:38-39` pins `_schema_version` to 0.5.0 with no upgrade step. `one-client-link` criterion 1 moves the config to 0.6.0. Replacement: "The site entry gains an optional `supplied_facts` object under the config schema version that `one-client-link` sets. The leaf that lands second bumps once more, and a config on an older version halts with the existing version error."

No contradiction with QQ-O1 or QU-O1 found. `schema-mapper.ts:305-311` sets NAP tokens only with `entity_intake`, which matches criterion 6.
