# Title source, slot A blind notes (2026-11-03)

## Pick

Each editorial identity in `.claude/skills/arch-define-entity/data/editorial-identities.json` (20 records, ed-01..ed-20) gains one hand-written `about_title` that names what that identity's about page explains (its site_reason and research_method), for example ed-01 "Before You Pay Anyone". generate-sitemap sets the about page's `display_title` from the site's persona identity instead of `titleize(slug)`. Distinctness within a network comes from the existing identity spread: network-plan draws identities under an identity blacklist so sites in one network carry different identities (.claude/skills/arch-define-entity/scripts/generate-persona.ts:436-503; network-plan.ts:860-890). A test asserts the catalog's 20 titles are distinct, so distinct identities imply distinct titles.
Cost: 20 short strings in the framework catalog, one branch in generate-sitemap, the persona passed to it (network-plan already generates persona before sitemap, network-plan.ts header). No paid call for the product. Open: whether the fixture network's recorded content weave sees a changed about title (see question 1).

## Rejected

- Researched about-title pool (the failed proof, forks/title-source.md Proof 2026-11-03): research reproduces "About Us" and "About <Name>".
- A static free-standing title list drawn per network: a second draw with its own seed and spread rule; the identity draw already gives one distinct choice per site.
- `About <name>` or site numbers: a formula (lock).
- A model writer step for titles: paid and needs recordings for a two-word string.
- Writer-chosen title at content time: display_title is committed in the sitemap at network-plan.

## Evidence

- better-than-training: editorial-identities.json has 20 records with site_reason, topic_focus, research_method, voice (read 2026-11-03); identity draw and blacklist generate-persona.ts:282-285, :436-503; network-plan identity_blacklist network-plan.ts:860-890; about display_title fallback generate-sitemap.ts:216-218, :658-666.
- operator: #537 intake: the operator's own workaround hand-wrote per-site about titles and left slugs.

## Pitfalls

- A network larger than 20 sites exhausts identities before titles do; the identity draw already refuses or reuses there, and the title follows the identity; a test at 20 and at 21 states what happens.
- Cross-network: every network shares the same 20 titles, as it already shares the 20 identities' site_reason and voice text; titles add no new shared footprint.
- Frozen plans: recorded sitemaps keep recorded display_title (drift check), so live networks are untouched.
- Seeded draws: no new draw, so sibling draws do not shift (LESSONS 2026-10-24).

## Questions the fork should ask

1. Does the fixture network's recorded content weave consume the about page's display_title (briefs or front matter)? If yes, changing it is a model-facing input change and needs a fresh weave re-record under a grant, unless the fixture's recorded plan keeps its titles by the frozen-plan rule.
2. Should thank_you and contact (also titleized slugs) follow the same identity title? Scope only.
