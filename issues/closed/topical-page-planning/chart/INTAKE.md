# Intake: topical-page-planning

## Scope
v2 sitemaps file each article under the section that matches its topic, give pages subject-bound slugs and titles, and link every ranked provider somewhere real. Owns #68, #75, #78.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#68
- GitHub: Tamdoma/tamdoma-framework#75
- GitHub: Tamdoma/tamdoma-framework#78
- Operator: 2026-09-28 "go, create the handoff structure", "for everything needed"

## Source: Tamdoma/tamdoma-framework#68
# arch-differentiate-satellite-anatomy files articles under sections round-robin, ignoring topic

Source: Tamdoma/tamdoma-framework#68
URL: https://github.com/Tamdoma/tamdoma-framework/issues/68

Unverified intake.

## Observation
On all ten sites of a medical-aesthetics satellite network, `03-ia/sitemap.json` assigns leaf pages (`article` under `topic_hub`, `question_detail` under `topic_cluster`) to sections in strict rotation, with no topical matching. Examples from the built sites:
- `/microneedling/what-should-i-avoid-after-botox`
- `/chemical-peels/can-botox-make-my-eyebrows-droop`
- `/cost-and-pricing/what-is-radiofrequency-microneedling`
- `/seasonal-skin/how-botox-softens-forehead-lines`
- `/prp-facials-explained/sunscreen-is-the-only-miracle-product`

In several cases the section topics can't hold the page set at all. On one info_or_blog site, a "PRP Facials Explained" section exists while only one of eight articles is about PRP. The mismatch shows directly in the built navigation menus. The operator found it during visual review, and no gate reported it.

## Location
`.claude/skills/arch-differentiate-satellite-anatomy`: `scripts/generate-sitemap.ts`, section/leaf parent assignment, `data/parent-child-rules.json`. Blueprint `seo/satellite-network`, phase `per-site-ia`. Seen on sitemaps generated 2026-09-15 and 2026-09-18.

## Reproduction
Generate sitemaps for `info_or_blog` or `local_qa` sites in `medical_aesthetics`, then list each leaf's `parent_url_path` next to its slug. Leaves alternate across sections in order (leaf i goes to section i mod n). Seen on 10 of 10 sites.

## Expected behavior
Each leaf is filed under a section whose topic matches it, and section topics are chosen so the leaf set can fill them.

## Urgency
High for any network going live: every site's primary navigation is incoherent. Workaround used: hand-amend each sitemap (keep the slugs, re-parent the leaves, redefine the sections) and validate against `data/sitemap.schema.json`. Re-running the skill is not a workaround, because the current release also requires `providers_path`, which re-slugs everything for networks that predate `network-provider-discovery`.

## Source: Tamdoma/tamdoma-framework#75
# arch-differentiate-satellite-anatomy slug pools ship machine-made slugs such as family-owned-topic-hub-brow-18 as public page URLs

Source: Tamdoma/tamdoma-framework#75
URL: https://github.com/Tamdoma/tamdoma-framework/issues/75

Unverified intake.

## Observation
Every topic_hub, article, topn_list and comparison page on the non-local_qa satellite sites went live, in local preview, at a URL taken straight from the slug pools. These slugs are archetype + page kind + topic word + two-digit number, for example:

- `/family-owned-topic-hub-brow-18/family-owned-article-facial-35`
- `/luxury-topic-hub-renew-05/luxury-article-dermal-34`
- `/local-expert-topic-hub-glow-01`
- `/editorial-topn-list-relax-15/rivkin-aesthetics`
- `/eco-comparison-peel-25`

The pool files look like `.claude/skills/arch-differentiate-satellite-anatomy/data/slug-pools/aesthetic-medicine/topic_hub/editorial.json` (`"editorial-topic-hub-glow-01"`, `"editorial-topic-hub-lift-02"`, …).

The topic word is often unrelated to the page. For example, `family-owned-article-facial-35` is a brow-balancing article, `luxury-topic-hub-lines-49` is the microneedling hub, and `eco-comparison-peel-25` compares two named providers. The same slugs also flow into the IA, `schema.json` headlines (`"Editorial Topn List Relax 15"`) and image folder names.

Operator report during localhost review, 2026-09-25: "What is this slug - /family-owned-topic-hub-brow-18? That sounds human made - fix across all 10."

Scale on this network: 81 routes across 8 of 10 sites (site-1 12, site-2 15, site-3 15, site-4 10, site-5 11, site-6 6, site-7 5, site-8 7). The two local_qa sites (9, 10) got readable question slugs.

Operator workaround applied: a site-scoped rename to readable slugs across 04-content, 02-schema, 03-ia, 05-design-system, 06-images and 07-build, 545 files in total.

Related, but not the same: #47 covers the pool-smell gate missing numbered filler. This report is about the slug values themselves shipping as public URLs, and about the topic word not matching the page.

## Location
satellite-network blueprint, release 44612466. `arch-differentiate-satellite-anatomy` slug pools (`data/slug-pools/<niche>/<page_kind>/<route_key>.json`), consumed through `per-site-ia` into routes. Observed on network `my-aesthetic-doctor-2026-q3`.

## Reproduction
Run per-site-ia for any site whose archetype uses topic_hub, article, topn_list or comparison page kinds, then build it. Every such route uses a `<route_key>-<page-kind>-<word>-<NN>` slug. Seen on every one of the 81 affected routes.

## Expected behavior
Public URLs are short, readable and derived from the page's actual subject. They carry no archetype, page-kind or numeric tokens, and they don't repeat one formula across sibling sites.

## Urgency
The URLs are visible to readers and search engines, and they act as a cross-site footprint: the same `-topic-hub-` / `-topn-list-` / `-NN` pattern on 8 sites. Workaround: a manual rename, with all references updated, before launch.


## Source: Tamdoma/tamdoma-framework#78
# satellite topn_list ranks more providers than the IA gives review pages, so the lower-ranked entries render as unclickable names

Source: Tamdoma/tamdoma-framework#78
URL: https://github.com/Tamdoma/tamdoma-framework/issues/78

Unverified intake.

## Observation
On the review_or_comparison sites, each topn_list ranks the full dossier order, usually ten providers, but the sitemap generates provider_review pages for only a subset. Entries without a review page render as plain text with no link, so part of every "top ten" can't be clicked.

On site-6 (/wrinkle-relaxer-providers, previously /editorial-topn-list-relax-15), rows 1-7 link to review pages. Rows 8-10 (Los Feliz Med Spa, Cienega Medical, Double J Medical Aesthetics and Hair Clinic) are bare names. Their only source reference is a raw URL in a code span in the next column.

Linked entries per list on this network:

- site-6: 7 reviewed providers against ten ranked, on all four lists
- site-7: 5 reviewed providers; its ten-provider list has 5 unlinked rows
- site-8: 7 reviewed providers against ten ranked, on three of four lists

`subroutines/targeted/page-kind-topn_list.md` specifies "`ranked-list`: numbered entries in `ranking.order`", with `provider_records[]` for every provider in the order. It doesn't say what an entry without a review page links to.

Operator report during localhost review, 2026-09-25: "top 10 in order - not all are clickable - the 8,9,10".

## Location
satellite-network blueprint, release 44612466. The interaction between `arch-differentiate-satellite-anatomy` / `per-site-ia` (which providers get provider_review pages) and `write-satellite-content` `page-kind-topn_list`. Observed on network `my-aesthetic-doctor-2026-q3`, sites 6, 7 and 8.

## Reproduction
Build any review_or_comparison site whose dossier ranking has more providers than the sitemap has provider_review pages. The entries past the reviewed subset render unlinked. This happens on every such list.

## Expected behavior
Every ranked entry has a consistent destination: its review page when one exists, otherwise a defined fallback such as the provider's sourced website or listing. Alternatively, the list length matches the reviewed set. A ranked list never shows a mix of clickable and dead entries with no explanation.

## Urgency
Every list page looks unfinished to readers. Workaround: a manual edit that links the unreviewed entries to their sourced websites with rel="nofollow".

## Agent findings
Full drain maps: [merged](../legacy-route-retirement/slots/drain-map-merged.md), with A, B, C maps and rebuttals beside it. Framework read at 2708b59f1 on 2026-09-28. All reports came from legacy Astro runs.
- #68: generate-sitemap.ts:283-289 picks article parents by modulo. Local-QA parenting is already covered (:291,470). (A,B,C)
- #75: partly covered, unproven. Research pools plus pool-smell replace niche pools, but pool-smell-freeze is still implement and live-replay failed on that check. Slugs are not bound to a subject record, and titles are titleize(rawSlug) (:443,468,479,482). (A,B,C)
- #78: reviews take providerOrder.slice(0, count) but topn_list takes the full order (:447,482). page-kind-topn_list.md:25 asks for every ranked entry without a destination rule. (A,B,C)
- Published routes must not be re-slugged by satellite-update-loop. (B)
