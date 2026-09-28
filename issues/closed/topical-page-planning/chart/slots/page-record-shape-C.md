# Page record shape: C

Read 2026-09-28, framework main. Paths are under `.claude/skills/` unless stated. generate-sitemap is `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`.

## Q1: where topic binds slug, title and section

Recommendation: A. Research freezes page records and generate-sitemap draws from them.

Why B cannot stand on its own. A slug pool entry is `{value, page_kind, route_key, source_url, observed_at}` (`arch-discover-providers/schemas/pool-observations.schema.json` slugEntry, `scripts/build-pools.ts:40-42`). It carries no topic, so "assign parents by topic match" has nothing to match on. B has to add a topic field to the research output before it can touch `resolveParentUrl`. Once research writes a topic per slug, it is one field away from a page record. The local_qa path already proves the record shape: a question record is `{question, slug, group}` (`.claude/workspaces/seo/satellite-network/lib/pool-paths.ts:30-34`) and `resolveQuestionParentUrl` (generate-sitemap.ts:291-299) finds the cluster whose `topic_slug` equals the group and halts `QUESTION_GROUP_CLUSTER_MISSING` when none exists. A extends that shape to the other slug-drawn kinds instead of keeping two parenting systems.

What each removes.
- #68 modulo parent (`:283-289`). A removes it, B removes it.
- #75 machine slugs and `titleize(rawSlug)` (`:185`, `:479`). A removes both because the record carries a written title and a subject-derived slug. B leaves them. `display_title` feeds the partial_match anchor (`arch-plan-satellite-network/scripts/link-allocator.ts:207`), the JSON-LD token `page.display_title` (`scripts/schema-mapper.ts:297`) and the writer brief title (`write-satellite-content/scripts/prepare-briefs.ts:230`), so a titleized slug leaks into three surfaces B does not fix.
- #78 is Q2, neither touches it.

Change size.
- A: pool-observations schema slugEntry and frozen-pools `slug-pool` def gain subject, title and parent group. `build-pools.ts:320-334` validates uniqueness of slug and title per kind and that every parent group names a hub record. `subroutines/discovery/search-pools-citations.md:15,24` tells research to write records instead of slug words. generate-sitemap.ts changes the `SlugPool` type (`:62`), the read at `:443`, the slug at `:468`, the title at `:479`, and replaces `resolveParentUrl` with the group match already used at `:291-299`. `titleize` goes. The pool-smell gate (`prepare-briefs.ts:478-493`) runs on titles too, since a title is reader text. The fixture recording under `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json` is re-recorded, the same step pool-smell-freeze already required.
- B: the same schema, build and research change minus the title, plus `:283-289`. It leaves `:185,:479` and every title consumer as they are.
A is roughly one third larger by touched lines and removes two intake items instead of one. The extra third is the title field and its validation.

Outside source. Google Search Central, URL structure best practices, updated 2025-12-10: "When possible, use readable words rather than long ID numbers in your URLs", with `example.com/wiki/Aviation` as the good example. `family-owned-topic-hub-brow-18` from #75 is the ID-number case with words around it.

Pitfalls for A.
- Research writes titles now. Titles need the same ban and phrase-repetition checks as slugs, or the tic bans move from the sitemap into the pool.
- A record's parent group must exist as a hub record for the same route key. The build must halt on a dangling group the way `:296-298` halts, or the sitemap halts late per site.
- Records are drawn per site without replacement (`:218-225`). Two sites in one network can still draw the same record. Whether that is allowed today for slugs is unchanged by A, but with written titles the duplicate is visible on two domains. The record file should say whether a record is single-use across the network.
- Published routes are frozen by the pools hash in the plan input (`arch-plan-satellite-network/scripts/network-plan.ts:456-465`). A re-run of research that rewrites records changes that hash and the planner treats it as new input. That is the existing behaviour, not a regression, but the leaf must not add a re-slug path for appended pages.

## Q2: where ranked entries after the client link

Recommendation: B. Cut the list to the reviewed providers, link every other entry to its review page on the same site, keep the client's #1 item on the client website per QJ.

Today. The sitemap ranks the full dossier order on the top-N page (`:489` `providers: providerOrder`) but draws review pages for `providerOrder.slice(0, count)` (`:447`). No script gives the top-N writer the review routes: the page brief has no sibling field (`write-satellite-content/data/page-brief.schema.json` properties are `_schema_version, site_id, slug, page_kind, url_path, title, schema_payload_path, client_link, dilutors, proper_noun_allowlist, banned_tokens, provider_context, update`) and `page-kind-topn_list.md:25` says only "numbered entries in `ranking.order`". The links in #78 rows 1 to 7 were written by guessing sibling URLs. Verify checks internal targets after the fact (`verify-network.ts:418` `link_target_missing`).

Why B. The review IA is a summary page over detail pages: `provider_review` sits under `topn_list` (`arch-differentiate-satellite-anatomy/data/parent-child-rules.json:13-19`). The chart destination says "every ranked provider links somewhere real". A ranked entry with a review page on the same site has a real destination. Google's ItemList guidance for summary pages (Search Central, carousel structured data, updated 2026-09-08): "All URLs in the list must be unique, but live on the same domain". The top-N schema already emits an `ItemList` from the `content-weaver:topn_list_items` slot (`arch-discover-page-schema/templates/review-topn-list.json:20-22`, `slots.md:15`). Internal review links are what that markup describes.

What each option does to `issues/open/client-link-footprint/readable-outbound-links`.
- A: criteria 4 and 5 stand as written. "No other rank list item contains any link" and "any link on a rank item other than the client's" fail. The leaf is untouched, but #78 stays: entries without a review page are still bare names unless A also cuts the list at `:489` to `providerNames`. A as written does not say so.
- B: criterion 4 (B) changes from "No other rank list item contains any link" to "Every other rank list item carries exactly one link, to that provider's review page on this site, and nothing else. Profile citations and dilutors sit outside rank items." Criterion 5 changes "any link on a rank item other than the client's" to "a rank item link whose target is not that provider's review route on this site". Criterion 8 drops the negative case "a link on a competitor's rank item" and adds "a rank item linking a provider without a review page". The leaf also needs the review routes in the brief, which is a new `prepare-briefs.ts` field and a page-brief schema change. That work belongs to whichever leaf owns Q2, not to readable-outbound-links, so B means one more leaf or an amendment before the leaf opens.
- C: same amendments as B plus external profile links inside rank items. It contradicts criterion 4 (B) twice and mixes on-site and off-site targets in one list, which is what the ItemList same-domain rule forbids. Reject.

Pitfalls for B.
- The client has a review page too (`:447` includes rank 1). Under QJ its rank item links off-site, so its own review page gets no list link. The blurb or verdict must carry that internal link, or the client review page is reachable only from the section nav (`dev-render-satellite/scripts/render-page.ts:160-163`).
- Cutting the list changes the top-N brief: `provider_records[]` is "every provider in `ranking.order`" (`page-kind-topn_list.md:15`). The brief must pass the cut list, or the writer ranks providers the sitemap no longer reviews.
- The cut count comes from the page mix draw (`:270-277`). A network with three review pages shows a top three. The page-mix minimum for `provider_review` decides how long lists are.
- QJ as recorded says "no other rank list item links anywhere". If the operator meant internal links too, B is foreclosed and A with the cut is the answer.

## Questions the fork misses

MQ1. What does `content-weaver:topn_list_items` emit as item `url` under QJ? Google's carousel rule needs same-domain URLs on a summary list. The client's item cannot carry the client website there. Either the client item carries the client review route in JSON-LD while the visible link goes off-site, or the ItemList drops URLs. `readable-outbound-links` criterion 7 says JSON-LD is unchanged, so this needs a decision.

MQ2. How do pages appended by the update loop get a page record? Appended pages come from ideas (`network-plan.ts:656-661` counts them separately). If they draw from the same frozen records the pool must be sized for growth. If ideas carry their own subject, title and slug, the record shape needs a second producer with the same validation.

MQ3. Is a page record single-use across the network or per site? Today slug draws are per site (`:443-445`). Written titles make a cross-site duplicate visible.
