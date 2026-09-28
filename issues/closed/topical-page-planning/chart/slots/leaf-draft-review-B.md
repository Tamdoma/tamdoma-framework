# Leaf draft review · B

Paths below are repository-relative. Skill paths start at `.claude/skills/`. Draft paths start at `issues/chart/topical-page-planning/slots/leaf-draft/`.

## R1 · The group contract does not cover the parents it promises

`page-records.brief.md:14` requires every leaf group to name a hub, but comparisons have `topn_list` parents, not `topic_hub` parents (`arch-differentiate-satellite-anatomy/data/parent-child-rules.json:17`). Criterion 4 covers every page kind while criterion 1 supplies records for only four kinds. `service_city` and `provider_review` also use the modulo path, but neither has a group record (`generate-sitemap.ts:458`, `:472`). QA topics remain strings rather than records with explicit titles (`:425`). The implementer must guess which kinds lose title derivation and how the remaining parents work.

Replace criteria 1, 2 and 4's group and scope wording with:

> `topic_hub` and `topn_list` records declare their own group keys. An `article` references a `topic_hub` group. A `comparison` references a `topn_list` group. Each selected child resolves to exactly one selected parent of the required kind on that site. Root sections remain children of `/`. QA selection uses the existing question-to-topic group relationship and takes question titles from question text and topic titles from topic text. The new record contract covers the four named kinds. Before handoff, settle the parent and title rules for the other kinds if deleting modulo parenting and title derivation globally remains required. Do not leave that choice to implementation.

Also add `route_key` to the research record's internal routing metadata. It is required by the current observation schema at `arch-discover-providers/schemas/pool-observations.schema.json:97` and selects pools at `generate-sitemap.ts:438`. The draft currently mentions keeping it internal but drops it from the record shape.

## R2 · Comparison subjects are not bound to their actual participants

`write-satellite-content/subroutines/targeted/page-kind-comparison.md:15` supplies every provider in the geography ranking. `prepare-briefs.ts:684` passes the whole geography. A record titled for two providers can therefore still produce a comparison of the full ranking. A subject string alone also leaves allocation across different geographies undefined.

Add to page-records criteria 1 and 5:

> For a provider comparison, research records the compared provider identities from the applicable geography's dossier alongside the subject. The planner allocates that record only to a site whose dossier contains those providers. The sitemap and writer brief preserve the selected identities. Comparison instructions use that selected set and the recorded subject. They do not substitute the full ranking. Top-N pages still use the full ranking. A fixture with several dossier providers proves a comparison of a selected subset preserves its title, participants and subject through brief generation. A record naming a provider unavailable in the site's geography fails with a named error.

## R3 · Single use needs reservations before site selection

`arch-discover-providers/scripts/build-pools.ts:246` provisions the maximum need among sites sharing a pool, not their combined need. `network-plan.ts:536` visits sites in config order. It discovers read-only peers only as it reaches them. `peerState` reads their sitemaps at line 261 but returns no record inventory at line 275. Site-by-site allocation could consume a later peer's record or exhaust another site's only compatible group.

Replace page-records criterion 3 with:

> Pool provisioning covers the combined record demand of the network under the existing routing constraints. Before selecting any new records, planning reads every retained site allocation, including read-only peers, and reserves its record identities, slugs and titles. It selects the remaining sites jointly within their drawn counts. An allocation is feasible only if all sites can be filled without reuse. A feasible network never fails because a greedy site order consumed another site's only compatible records. Existing owners keep their records on reruns. Read-only peer files remain byte-identical. Missing required peer inventory halts with the site and missing path.

## R4 · The first leaf must persist the interface needed by the second

The first design makes the sitemap schema change conditional on adding `subject`. Neither current sitemap type stores the group or record identity (`generate-sitemap.ts:127`, `arch-plan-satellite-network/scripts/schema-mapper.ts:33`). The schema rejects additional properties (`arch-differentiate-satellite-anatomy/data/sitemap.schema.json:68`). The second leaf cannot match an existing section or reserve peer records using only a title and URL.

Replace the page-records design's interface and dependency text with:

> `page-records` delivers the shared record type, reusable copy validation and persisted sitemap record metadata. Record-backed pages retain their subject, group and stable record identity with their slug and title. Section metadata is sufficient to resolve later children without inferring a group from display text. Sitemap schemas and both sitemap type declarations carry this interface. Group-reference validation receives the applicable parent inventory. Initial records use the researched inventory and appended records use the site's retained sections. `appended-page-records` remains blocked by this completed interface and owns later-cycle ingestion and placement.

Add `_shared/scripts/pool-smell.ts` and its tests to page-records owned surfaces. Its extractor at lines 85–96 recognizes flat pools and QA records, but not the proposed page records or their titles. Replace the ownership omission with:

> Extend the existing shared pool-smell extractor to read page-record titles and slugs. Both initial and appended record validation reuse the same copy rules. Do not create a second ban implementation.

## R5 · The append leaf omits the actual schemas and slug producers

The idea type is in `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:4`. The persisted schema is `schemas/ledger.schema.json:848` beside it, not under `arch-plan-satellite-network`. Cadence suggestions have another closed schema at `write-satellite-publish-cadence/data/drip-suggestions.schema.json:133`. Cadence drops all fields except title, kind and rationale when making an idea at `run-drip-cadence.ts:458`. Its live draft producer at line 621 also needs the new fields. Editing its prompt alone does not change that producer because `llmIdeate` uses canned or deterministic drafts at line 573.

Replace appended criterion 1 and its corresponding ownership bullet with:

> Carry the record through cadence draft generation, suggestion validation, conversion to `UpdateIdea`, ledger validation and planner input. Owned surfaces include `run-drip-cadence.ts`, `data/drip-suggestions.schema.json`, the new-article prompt and mapping instructions, `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`, `schemas/ledger.schema.json` and their fixtures. Cadence receives the site's retained section groups. Both canned and deterministic draft paths produce the required fields.

The planner still derives `planned_slug` from the title at `network-plan.ts:602`. The writer repeats that fallback at `prepare-briefs.ts:333` and `:342`, and `update-units.ts:51` does it again.

Add this criterion:

> The authored record slug is authoritative. Planning records that exact value as `planned_slug`. Brief preparation and update-unit resolution use that value without deriving another slug from the title. An existing conflicting `planned_slug` fails. A fixture whose valid slug differs from slugifying its title preserves the authored slug through cadence, ledger, plan and brief generation.

## R6 · Appended blog posts have no matching section under the current rules

`UpdateIdea` permits both `blog_post` and `article` (`.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:4`). A partner site's blog post is parented directly at `/` (`arch-differentiate-satellite-anatomy/data/parent-child-rules.json:10`). Appended criterion 3 requires a matching existing section for every idea, but the first leaf creates no blog section records. This either rejects every supported blog addition or forces an undocumented root exception.

Replace appended criterion 3 with:

> For an `article`, resolve the recorded group against an existing `topic_hub` on that site. Before handoff, record whether a `blog_post` keeps its existing root-parent contract or becomes unplaceable without a topical section. Define its group value for the selected behavior and include a partner-business cycle fixture. No new section is created and no parent is guessed.

## R7 · Uniqueness and frozen-page criteria need an idempotent reservation rule

Appended criterion 2 rejects any title or slug already used anywhere. That includes the same article on a rerun after deployment. `effectiveIdeas` deliberately replays applied ideas from deployed cycles (`.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:104`). The current planner checks collisions only within the current site's inventory (`network-plan.ts:591`). It also regenerates the drawn sitemap before reading the snapshot at lines 570–583. Adding record metadata to old entries would fail the whole-entry drift comparison at lines 366–369 even if their URLs stayed fixed.

Replace page-records criterion 7 and appended criterion 2's uniqueness wording with:

> Retain existing planned page entries and their allocations. Do not regenerate or decorate frozen entries during an update. Reserve existing records across all sites before allocating new ones. A replay of the same accepted idea retains its record and is not a collision. A different idea or record claiming that title or slug fails, including collisions with read-only peers and other pending ideas. If an older frozen section lacks the metadata needed to place a new article, report the article unplaceable rather than inferring or rewriting the section.

## R8 · The proposed proof stops before several claimed outcomes

Page-records criterion 8 does not run brief preparation despite criterion 5. One site of each type does not prove competition for a shared pool, and no read-only peer case is required. Appended criterion 6 has no runnable command and stops at planning despite changing cadence and briefs. Its title-collision example also does not prove rerun ownership.

Replace page-records criterion 8's fixture and assertion wording with:

> Run the named E2E command through pool build, network planning, sitemap generation and brief preparation. Include two sites competing for the same record pool, a read-only peer ordered after an affected site, QA groups and a provider comparison. Assert record ownership, matching parents, exact subject and title projection, and unchanged peer bytes. Include a feasible inventory that defeats greedy selection, an insufficient combined inventory and a second identical run. Check artificial numeric suffixes and archetype markers on researched record slugs. Do not ban all digits from provider-name routes, which criterion 6 preserves.

Replace appended criterion 6 with:

> `bun test .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` runs cadence suggestion conversion, ledger validation, planning and brief preparation on a fixture update cycle. It proves the authored slug and subject survive, the matching section is selected, an absent section fails, a read-only peer collision fails and replay of the same deployed idea succeeds without changing existing sitemap entries. It also exercises the settled blog-post behavior. Save run output under the OS temp directory and record the command, exit result and artifact path in the implementation report.
