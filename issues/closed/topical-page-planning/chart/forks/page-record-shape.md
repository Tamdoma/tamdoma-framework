# How does planning bind topic, slug, title and parent?

## Question
Q1 · Where is an article's topic bound to its slug, title and section?
- A Research freezes page records (subject, title, slug, parent group), and generate-sitemap picks a coherent subset.
- B generate-sitemap keeps independent pools and assigns parents by topic match.
Q2 · On a top-N list, where do the ranked entries after the client link? (#78)
- A Nowhere. Only the client's #1 item links, to the client website (client-link-footprint QJ as recorded).
- B The client's #1 item links the client website. Every other entry links its review page on the same site, and the list is cut to the reviewed providers.
- C Like B, but entries without a review page link their Google Business Profile.

### Carries
- client-link-footprint QJ (verbatim "only the client, which is #1, should be linked to from the rank list item"): the client's #1 rank item is the review site's one client link. Recorded as "no other rank list item links anywhere". Whether that bans internal review-page links is Q2.
- client-link-footprint QG-O1: provider links in review content go only to Google Business Profiles.
- plan-script (merged): local-QA question, group and slug are already bound (generate-sitemap.ts:291,470).
- pool-smell-freeze and research-pools (both merged): research freezes flat slug lists per page kind (arch-discover-providers/schemas/frozen-pools.schema.json slug-pool) with no subject or parent.
- satellite-update-loop: published routes are not re-slugged.

## Findings
- #68 modulo parent at generate-sitemap.ts:283-289. #75 titleize(rawSlug) at :482 and unbound slugs at :443,468,479. #78 slice vs full order at :447,482. (A,B,C)
- B recommends Q1-A: removes the mismatch at its source, extending QuestionRecord. A and C proposed Q1-B as the smaller change.
- B recommends Q2-A: keeps the evidence-backed ranking without making pages just to fill links. Client-domain destinations follow client-link-footprint.

## Taken
Blind round 2026-09-28: slots/page-record-shape-A.md, -B.md, -C.md, merged in slots/page-record-shape-merged.md, rebuttals -rebuttal-B.md and -rebuttal-C.md.
Operator 2026-09-28 (verbatim): "qk - o1 | ql - o1 | qm - o1 | qn - o1 | qo - o1 | qp - what do you mean by same page record? eli"

Taken 2026-09-28:
- QL-O1 (fork Q1-A): research freezes one record per page (subject, title, slug, section group) for article, topic_hub, topn_list and comparison, like question records. The sitemap takes parent, slug and title from the record, and the writer brief carries the subject. Modulo parenting and title-from-slug go. Titles get the pool-smell checks. Foreclosed: topic guessing from bare slugs (Q1-B).
- QM-O1 (fork Q2-A): on a top-N list only the client's item on the planned client-link list links, to the client website. Every other entry is plain text. #78 closes by design. Foreclosed: review-page links (O2), profile fallback (O3).
- QN-O1: pages added in later cycles bind the same record and join an existing matching section, or are reported unplaceable. Published routes never move. Foreclosed: initial build only (O2).
- QO-O1: sections and pages, question pages included, are selected together within the drawn counts. No coherent set halts with the missing section capacity. Foreclosed: flexing counts (O2).
- QP-O1 (operator "qp o1", after an explanation): each page record is used once per network, so no two sites share a title or slug. Research writes enough records for every site. Foreclosed: reuse across sites (O2).
