# Leaf draft review: C

Read 2026-09-28, framework main. Paths are under `.claude/skills/` unless stated. Only disagreements follow.

## 1. Wrong lines and missed code paths

D1. Research needs are the max per pool file, not the sum. `arch-discover-providers/scripts/build-pools.ts:246-249` `put` keeps the largest `need` across sites for one `<page_kind>/<route_key>.json`. Two sites with the same archetype and 4 topn_list pages each need 8 records under QP-O1, and the build accepts 4. page-records criteria 2 and 3 do not touch this. Replacement for criterion 2, add: "The pool build sums record needs across every site that shares a record file, so single use per network is possible before any site is planned. A pool below the sum halts naming the file, the sum and the count."

D2. Slug and title producers the appended draft misses. `arch-plan-satellite-network/scripts/network-plan.ts:178` `slugifyTitle` derives a planned slug from the idea title. `write-satellite-content/scripts/update-units.ts:44,51` and `prepare-briefs.ts:333,341` fall back to `slugify(idea.title)` when `planned_slug` is null. `write-satellite-publish-cadence/scripts/run-drip-cadence.ts:624-627` invents idea titles as `<page title> seasonal guide`. Replacement for the appended brief Why: name all four. Replacement for criterion 1: "The cadence generator at `run-drip-cadence.ts:596-627` writes subject, slug and group on every idea it emits, and `slugifyTitle` plus the `slugify(idea.title)` fallbacks go."

D3. Idea schema path. The idea shape lives in `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json:831-854`, not under `arch-plan-satellite-network`. Replacement in the appended design owned surfaces: name that file.

D4. Record validation has no shared home. page-records criterion 2 puts it in `build-pools.ts`, a script. The appended design says the planner "reuses the record validation from page-records", but `network-plan.ts` cannot import a script's private checks. Replacement for the page-records design interface: "Record validation is one exported function in `.claude/workspaces/seo/satellite-network/lib/` beside `pool-paths.ts`. `build-pools.ts` and `network-plan.ts` both call it."

## 2. The split

The split is right once D4 holds. Appended pages need the record type, the validation function and the used-set reader before they can bind a record, so `appended-page-records` after `page-records` is the only order. One note: page-records criterion 7 says a network planned before this leaf keeps its frozen sitemap, and the appended leaf then runs on the fixture network from criterion 8. Both drafts must name the same fixture network path, or the appended leaf's criterion 6 has nothing to append to.

## 3. Criteria that force a guess

D5. Who allocates records. Criterion 3 says network planning allocates records to sites. Criterion 4 says the sitemap picks sections and pages together. Today the sitemap draws per site from the whole pool with a per-site seed (`generate-sitemap.ts:443-445`, `:218-225`) and the planner only runs it (`network-plan.ts:531-540`). Two implementers would place the used-set in different files. Replacement for criterion 3: "The planner passes each affected site an exclusion set: every record slug already in a peer's frozen `03-ia/sitemap.json` (read at `network-plan.ts:255-262`) or already drawn by an earlier affected site in config order. The sitemap selects only from records outside that set. The record file itself is never rewritten per site."

D6. Pages with no record. QL-O1 names article, topic_hub, topn_list and comparison. `provider_review` sits under `topn_list` and `service_city` under `service` (`arch-differentiate-satellite-anatomy/data/parent-child-rules.json:9,16`), and both take the modulo parent at `generate-sitemap.ts:283-289` today. Criterion 4 says the modulo goes for every site type, which leaves those two kinds with no parent rule. Replacement, add to criterion 4: "provider_review and service_city pages have no record. Each takes the parent of its kind in seeded hash order over the parent pages, spread evenly. That rule is stated in `parent-child-rules.json`." Also state that "hub" in criterion 2 means the parent kind from `parent-child-rules.json`, so a comparison record's group names a topn_list record.

D7. Comparison pages under one top-N list. A review site draws 2 to 4 topn_list and 2 to 4 comparison pages (`data/page-mix-tables.json` review_or_comparison). Joint selection under QO-O1 needs each chosen topn_list record to have enough comparison records in its group. Nothing says how many comparison records research writes per top-N group. Replacement for criterion 1: "Research writes at least two comparison records per topn_list record and at least three article records per topic_hub record, so any drawn count within the mix table has a coherent set. The build checks these minimums per group."

D8. Appended uniqueness set. Appended criterion 2 checks titles and slugs "already used anywhere in the network". A frozen record not yet drawn by any site is not used, so an appended article can take its slug and a later site then draws the same record. Replacement: "and not equal to the slug or title of any frozen record, drawn or not."

D9. Reserved slugs. `generate-sitemap.ts:164` rejects `home, index, admin, wp-admin, api, sitemap, robots, feed, rss` at draw time. A record with such a slug passes the build and halts the sitemap later. Replacement for criterion 2: "a slug in the sitemap's reserved list".

## 4. Contradictions with Taken

D10. ISSUE.md says `client-link-footprint` delivers QM-O1. The handed-off leaf still reads "the planned client link in the first rank item of the root top-N page" (`issues/open/client-link-footprint/readable-outbound-links/brief.md` criterion 5) and `one-client-link` criterion 2 says the same. QK-O1 replaced "root top-N page" with "one top-N list per review site picked by the planner". Replacement for ISSUE.md: "#78 closes by design under QM-O1. `client-link-footprint` delivers the rank item link once its leaves carry the QK-O1 wording, which they do not yet."
