# Opening map: A

Written before reading map-B.md. Facts gathered by two read-only lookups and spot-checked by A.

## Current state (inspected)

- Fixed outlines. Every page kind file under `write-satellite-content/subroutines/targeted/` prescribes one part order. Home: opening tied to `site_reason`, offers, who writes it, optional local proof, call to action, closing line (`page-kind-home.md:19-26`). About: site_reason, topic_focus, research_method, voice, community, timeline, call to action (`page-kind-about.md:21-27`). Contact: invitation, details, hours, map, no-reply note, service area (`page-kind-contact.md:19-22`). Topic hub: intro, subtopic list, glossary, next steps (`page-kind-topic_hub.md:21-24`). Same order on every site of every network (#398, #408, #409).
- Headings. One line in all 15 page-kind files: "choose headings a reader would choose, never placeholder or field names" (e.g. `page-kind-home.md:17`). No per-site input, so sibling sessions converge on "What we cover", "Where to start" (#398). Backticked part labels such as `the opening` are the only other heading cue, and #408 shows "Topic intro" printed as a heading.
- Voice cut off. `persona.json` carries `voice_seed` (sentence band, formality, signature and banned transitions, clause depth), `tone_of_voice`, `writing_instructions`, `brand_archetype`, `temperament` (`persona.schema.json:32-148`). The writer brief takes only `editorial_identity` from the persona (`prepare-briefs.ts:872`), and no writer instruction or brief field names the others (grep). Per-site voice machinery exists and is dropped before writing.
- Identity pool. 20 `editorial_identities` records, each `site_reason` starting "This site exists" (`arch-define-entity/data/editorial-identities.json`), copied whole into the persona (`generate-persona.ts:437,448`), unique per network by blacklist (`network-plan.ts:874-930`), cap 20 sites (`generate-persona.ts:489-491`). Home and about tell the writer to tie or state it (#397).
- No anatomy. `arch-differentiate-satellite-anatomy` outputs only `sitemap.json` (SKILL.md "Outputs"). `page-kind-home.md:12,34` cite an "anatomy range" no brief carries (fixtures only).
- Nav. `site-dist.ts` builds nav as `sectionRoots(pages, siteType)` (`chrome-copy.ts:41-74`): section-kind pages under `/`, then About last, on every site (#407). Labels are model-written in `chrome.json` `nav_labels` (max 22 chars, `chrome-copy.ts:39`).
- Contact slug. One network contact pool `00-network/pools/slug-pools/contact/default.json` (`network-plan.ts:663-674`), built by the WebSearch pools session from the client's contact-area URLs (`build-pools.ts:328-340`), so it holds `parking`, `billing-finance`, `insurance` (#412). `page-mix-tables.json` gives every site exactly one contact page.
- Cross-site check. `audit-core.ts:982-1001,1922-1936`: 5-word shingles, max pairwise containment over page pairs, threshold 0.3, site-invariant shingles removed per site. A heading or framing repeated on a few pages moves containment very little (#400). Tag near-similarity is advisory only (`network-near-similarity.ts:3-7`). Nothing compares headings or short phrases across sites. Writer verify gate already emits repair items (`paragraphs`, `chrome`, `display`) through `phases/verify` (SKILL.md table).

## Forks

K1 Where outline variety comes from (#398, #408, #409).
- O1 (pick) A network content plan: one model unit sees all sites and writes, per site and per page kind, the section intents in that site's order plus the required facts each page must still carry. A script checks that no two sites share a kind's order and that required facts are present. The writer follows the site's plan instead of the fixed order. Same pattern the design chart chose for looks (`issues/open/satellite-generated-design/site-design-producer`): one view of the whole network spreads sites, a model alone converges. Cost: one more model session per network; breaks if the plan and writer drift, removed by the writer and checker sharing one plan schema.
- O2 Drop fixed orders, keep a must-cover list, let each writer choose. Cheaper, but independent sessions with the same prompt converge (#398 shows that for headings), so sameness returns.
- O3 Code-drawn outline variants. A catalog again; conflicts with the operator lock on predictable patterns.

K2 Voice (#397, #398, #400). Wire `voice_seed`, `tone_of_voice`, `writing_instructions` and `temperament` into the writer brief and state them in the page-kind instructions. Smaller fork; pick yes. Cost: brief schema and drift-axis update (`content-weaver-contract.ts:79` already lists `voice_seed_schema`).

K3 Self-reference (#397).
- O1 (pick) Rewrite the 20 `site_reason` values as bare reasons with no shared sentence frame, and change home and about from "state/tie to site_reason" to "use its meaning; never open with the site naming itself". The phrase check (K4) catches leftovers.
- O2 Let the content plan write a per-site reason. Moves identity out of the persona; more change for the same effect.

K4 Cross-site phrase and heading check (#400).
- O1 (pick) A writer-side network check after finalize: any `##` heading whose normalized text appears on two or more sites fails, and any 4-or-more-word phrase found on three or more sites fails unless it is made only of allowed terms (proper nouns, topic facts, niche vocabulary already in the brief). Fails route to the existing `paragraphs` repair with the colliding text and the other sites' versions named. One repair per page, then the network blocks to the operator. Writer and checker share the rule: the instructions state it, the check names it.
- O2 Lower the containment threshold or shingle size. Whole-page scores still hide short repeats and raise false fails on shared topic words.
- O3 Advisory report only. Leaves the footprint shipping.
- Calibration risk: niche terms ("lower back pain") repeat legitimately. Removed by the allowed-term rule and by testing at target size with real network content.

K5 Nav (#407 nav part).
- O1 (pick) The content plan also picks each site's nav entries from its sitemap pages (which section pages, whether About and Contact appear, order), within rules the validator checks: every section root reachable from home or nav, 2-7 entries, consistent on every page of a site. `sectionRoots` stays the default only for legacy pinned sites.
- O2 Keep section roots plus About and vary labels only. Labels already vary; the shape is the footprint.

K6 Contact page name (#412).
- O1 (pick) The contact page is named for what it is: the content plan names each site's contact page (label and slug) in that site's voice, distinct across the network, and the contact slug pool and its draw are removed. A slug check refuses duplicates and bad grammar; whether the name means "contact" is judged in the content plan's own review line and the live run.
- O2 Keep the pool and filter it to contact-purpose slugs in the pools session. Keeps a WebSearch-sourced pool whose entries come from a clinic's service pages; the filter is a model judgment anyway.

K7 Template part names as headings (#408). A deterministic check: a heading equal to any part label in that kind's instructions fails. One label list, read by both the instructions' agreement test and the check. Smaller fork; pick it.

## Practitioner questions

- How do content farms and PBN detectors spot sibling sites? Shared templates, boilerplate phrasing, identical section skeletons and nav (model knowledge; no search run yet, to verify by search before the round).
- How do you stop a model converging across N parallel sessions? Give one planner the whole set (same as the design chart's finding).

## Pitfalls

- P1 variety in name only: headings differ by one word ("What we cover"/"What we check"). Removed by K4's normalized heading rule plus the plan's per-site order.
- P2 two rulebooks: plan schema and check drift. One schema module, imported by plan check, brief builder and verify.
- P3 false fails on niche vocabulary block every network. Allowed-term rule; tested at real network size.
- P4 removed fact coverage: free outlines drop required facts (contact details, research method). Plan carries required facts; verify checks them.
- P5 repair loop: the check fails, repair recreates another collision. One repair per page, then operator block.
- P6 catalog creep: a fixed list of outlines or contact names. No lists; model plan plus checks.
- P7 legacy sites: pinned sites must rebuild unchanged. New inputs only apply on new writes; nav default kept for pinned versions.
- Lesson 2026-09-29: share one function between writer and checker; run a thin real path early; prove the check is satisfiable at target scale.

## Suggested split

1. content-plan: network content plan unit, plan schema and check, brief wiring (plan plus voice fields), page-kind instructions follow the plan, identity rewrite (K1, K2, K3, K5, K6).
2. cross-site-copy-check: heading and phrase check plus part-name check and repair routing (K4, K7). Independent of 1.
3. Possibly split K5 nav and K6 contact naming out of 1 if they touch planning code the writer leaf does not.

## Operator questions

- Gate or report for the phrase check (K4)?
- Is a network content plan session acceptable cost (K1)?
