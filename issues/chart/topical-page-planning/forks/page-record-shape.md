# How does planning bind topic, slug, title and parent?

## Question
Q1 · Where is an article's topic bound to its slug, title and section?
- A Research freezes page records (subject, title, slug, parent group), and generate-sitemap picks a coherent subset.
- B generate-sitemap keeps independent pools and assigns parents by topic match.
Q2 · Where does a ranked provider without a review page link?
- A Its sourced public site.
- B Nowhere: the list is cut to reviewed providers.

### Carries
- plan-script (merged): local-QA question, group and slug are already bound (generate-sitemap.ts:291,470).
- pool-smell-freeze (implement) and research-pools (merged).
- satellite-update-loop: published routes are not re-slugged.

## Findings
- #68 modulo parent at generate-sitemap.ts:283-289. #75 titleize(rawSlug) at :482 and unbound slugs at :443,468,479. #78 slice vs full order at :447,482. (A,B,C)
- B recommends Q1-A: removes the mismatch at its source, extending QuestionRecord. A and C proposed Q1-B as the smaller change.
- B recommends Q2-A: keeps the evidence-backed ranking without making pages just to fill links. Client-domain destinations follow client-link-footprint.

## Taken
