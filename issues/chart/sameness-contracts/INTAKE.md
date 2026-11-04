# Intake: sameness-contracts

## Scope

Sibling satellite sites are not forced into one shape: writer and designer contracts carry no fixed section skeleton, client-link host, client-first ranking or heading formula; the client link never sits inside the publisher's self-description or a designer-written label; ranked pages name the ranking in plain words. Each surface lands as its own leaf.

Merged map charts 4 and 5, joined after C's rebuttal R1 (one writer-template surface, one recording grant); label and ranking-order stay separate leaves (B rebuttal F2).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#526
- GitHub: Tamdoma/tamdoma-framework#527
- GitHub: Tamdoma/tamdoma-framework#528
- GitHub: Tamdoma/tamdoma-framework#529
- GitHub: Tamdoma/tamdoma-framework#530
- Operator: door pane wA:pMT 2026-11-02T18:26:29Z

## Source: Tamdoma/tamdoma-framework#526

# Satellite home pages still share one skeleton after #398/#504: every site gets a "who writes it" section that hosts the client link, so the publisher describes itself next to the client

Source: Tamdoma/tamdoma-framework#526
URL: https://github.com/Tamdoma/tamdoma-framework/issues/526

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-greenwich-ct-2026-q4` (5 sites, client See Beyond Beauty), observed 2026-11-02 at `network-human-gate` after `network-review-verify` passed with 0 repairs. The operator spotted these during the human review:

1. 4 of 5 homepages have a "who writes" H2 with the same formula: "Who writes this journal" (site-1), "Who writes these guides" (site-2), "Who writes these comparisons" (site-4), "Who is behind these reviews" (site-5). Site-3 has the same section as "The reading behind the notes".
2. On the 3 home-placement sites, the client link sits inside that self-description paragraph, so the publisher describes itself and the client in one breath:
   - site-3: "Cos Cob Beauty Notes reads the footnotes before the headline and keeps the sources open while each page is written. See Beyond Beauty publishes a location page at seebeyondbeauty.com, and we read its wording the way we read any provider's..."
   - site-5: "We are not a clinic and we do not diagnose. When a reader wants a local practice to put these questions to, See Beyond Beauty is one place to start."
   - site-1: "Readers nearby who want to put these questions to someone local can start with See Beyond Beauty in Greenwich."
   The client is the only provider named in the homepage's "who we are" text on every home site.
3. About pages share one 6-part order on 4/4 sites with an about page: why it exists, what it covers, how it researches, principles, the local connection, next step (for example "How sources are read and compared", "Where the checklists come from", "How the comparisons are researched", "How the sources get checked").
4. All 5 sites' `04-content/editorial-direction.json` carry the same required fact, "Say that the page is general education and not medical advice". The phrase "general education" now appears on 85 of about 90 built pages across the 5 sites.

No two sites share a sentence. The footprint is the shared structure and the client's position in it.

## Location

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md:9` (`required_sections` includes `who writes it`), `:11` (`body_link_host: who writes it`), `:24`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md:9` (fixed 6-part list)
- `seo/satellite-network/sbb-greenwich-ct-2026-q4/site-{1,3,5}/04-content/bodies/home.body.md`, `site-*/04-content/editorial-direction.json`
- Workflow: satellite-network-v2 content phases, framework release `521ffe4af255d660e1ca9433c5cdc40d8f7f15d6`

## Reproduction

Plan and write any satellite-network-v2 network with home-placement sites, then compare homepage H2s and the paragraph around the client link. Seen on 5/5 sites here.

## Expected behavior

Homepage and about section plans vary per site. The client link never sits in the paragraph where the publisher describes who it is or how it works, and the copy does not single out the client as the one provider the site reads or recommends. Required disclaimer facts do not converge on one phrase across sites.

## Urgency

Every network. A reviewer reading two sibling homepages sees the same "who writes" section with the same client next to it, which links the sites to each other and to the client. Workaround: hand-rewrite each homepage and re-run build and review.

## Suspected cause

Supported hypothesis: `page-kind-home.md` still requires a `who writes it` part on every home page and names it as the only `body_link_host`, so every home-placement site puts the client link inside its own self-description. `page-kind-about.md:9` passes one fixed part list. #398 and #504 were closed, but these two files still carry the fixed part lists they named. Contributing: editorial direction is written per site without seeing siblings, so required facts converge, and no network check compares section plans or the sentence around the client link across sites.
Whose view: both (operator saw the pattern, agent traced the subroutine lines).
Files read: `page-kind-home.md`, `page-kind-about.md:9`, `subroutines/shared/disclaimer-instruction.md`, the 5 built `index.html` and about pages, the 5 `home.body.md`, the 5 `editorial-direction.json`, site-3 `04-content/briefs/home.json`. These are the consumer repo's vendored copies from the release above, not the destination source.
Not inspected: `page-kind-parts.ts` after #504, where `editorial-direction.json` required facts are generated, and the network audit similarity checks.
Related reports: Tamdoma/tamdoma-framework#398 (closed: home pages share section order and heading formulas, same file, recurrence), #504 (closed: fixed part lists and headings per archetype), #409 (closed: about pages repeat one outline). Searched Tamdoma/tamdoma-framework, states all, own reports since 2026-10-31 (limit 20) and queries "page-kind-home", "who writes", "section skeleton footprint" (limit 6).

## Source: Tamdoma/tamdoma-framework#527

# Satellite design lane lets the designer write free text around {{{client_link}}}: site footer printed "Greenwich location: See Beyond Beauty", presenting the client as the site's own location

Source: Tamdoma/tamdoma-framework#527
URL: https://github.com/Tamdoma/tamdoma-framework/issues/527

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-greenwich-ct-2026-q4`, observed 2026-11-02 at `network-human-gate`. Site-4 (footer client-link placement) has this in `05-design-system/site-design/chrome.html:17`:

```html
<p class="footer-client text-role-muted">Greenwich location: {{{client_link}}}</p>
```

Every one of its 18 built pages ends with "Greenwich location: See Beyond Beauty". This reads as if the client is the site's own Greenwich branch. `check-site-design.ts` and `network-review-verify` passed it. The Scarsdale network's footer site uses a bare `{{{client_link}}}` with no label.

## Location

- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:24` and `:58` (`SITE_PACKAGE_CLIENT_LINK` requires the slot in the footer and says nothing about text around it), same rule in `subroutines/repairs/site-design-repair.md:54`
- `seo/satellite-network/sbb-greenwich-ct-2026-q4/site-4/05-design-system/site-design/chrome.html:17`

## Reproduction

Run `network-homepage-design` for a footer-placement site. Whether a label appears depends on the designer. Seen once in 2 footer sites across 2 networks.

## Expected behavior

Text the designer writes next to the client link never states or implies a relation between the publisher and the client (location, branch, partner, sponsor). The check rejects such a label or the slot carries no designer text.

## Urgency

The sitewide footer is the most repeated client signal on a footer site. A label that calls the client "our location" ties the site to the client on every page. Workaround: hand-edit `chrome.html` and rebuild.

## Suspected cause

Supported hypothesis: the design unit requires `{{{client_link}}}` inside the footer but puts no rule on the surrounding text, and `check-site-design.ts` only checks that the slot exists and the rendered anchor matches the link plan. The designer filled the empty-looking footer line with a place label.
Whose view: agent.
Files read: `site-design.md:24,42,58`, `site-design-repair.md:38,54`, site-4 `chrome.html`, Scarsdale site-2 `chrome.html`, site-4 built pages. Consumer repo's vendored copies from release `521ffe4af255d660e1ca9433c5cdc40d8f7f15d6`, not the destination source.
Not inspected: `check-site-design.ts` client-link rule code, `content-weaver-contract.ts` footer injection.
Related reports: Tamdoma/tamdoma-framework#436 (closed: footer site passed without the slot, different defect), #79 (closed: chrome converges across sites). Searched Tamdoma/tamdoma-framework, states all, queries "footer client label", "client_link chrome" (limit 6).

## Source: Tamdoma/tamdoma-framework#528

# Satellite pages print the raw ranking criterion key "hormone_peptide_therapies_listed" after #328: a label-less dossier with a custom criterion derives the label from the key

Source: Tamdoma/tamdoma-framework#528
URL: https://github.com/Tamdoma/tamdoma-framework/issues/528

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

Network `dr-v-wellness-2026-q4` (blueprint `satellite-network-v2`, framework release 521ffe4a, renderer 1.13.5) was at `network-human-gate` after `network-review-verify` passed with 0 repairs. During manual review the operator found the snake_case key `hormone_peptide_therapies_listed` printed as visible text on public pages. It appears 20 times in built `index.html` files on sites 5, 6, 8 and others, for example:

> We rank providers by the number of hormone and peptide therapies they list (<code>hormone_peptide_therapies_listed</code>), highest first.

> Dr. Cindy Ross, in Orange Beach, ranks 6th of 12 on hormone_peptide_therapies_listed.

Example page: `site-5/07-build/dist/nonhormonal-menopause-treatments/dr-v-wellness/index.html`. No content, verify, review or audit gate flagged it.

## Location

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:520-532` `parseRanking`
- `seo/satellite-network/dr-v-wellness-2026-q4/00-network/providers.json` `geographies[0].ranking` (`criterion: "hormone_peptide_therapies_listed"`, no `label`)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md:35` (methodology note names `ranking.label`)
- Workflow: satellite-network-v2 content-writing, then network-build

## Reproduction

Take a network whose `providers.json` ranking has a custom criterion and no `label`, for example one written before #328's fix. Write its ranked pages and build them. Frequency: every topn_list, comparison and provider_review page in this network that names the criterion.

## Expected behavior

Public pages name the ranking in plain words. No field key appears as visible text.

## Urgency

This is a visible machine-made footprint on every ranked page of the network, and it blocks operator approval. Workaround: rewrite the affected bodies by hand. Bodies stay frozen once written, so a rewrite does not reach existing content.

## Suspected cause

Supported hypothesis: `parseRanking` (`content-weaver-contract.ts:520-532`) derives a label only for `google_rating` and `google_review_count`. Any other label-less criterion falls through to `label = ranking.criterion`, so writers receive the raw key as the "writer-facing name" and copy it, sometimes in backticks. Contributing condition: no gate rejects snake_case or code-span identifiers in public prose. `operator_ranking` requires a nonblank label (`arch-discover-providers/scripts/build-providers.ts:386-388`), but this dossier has none.
Whose view: both. The reporter saw the strings, and the agent traced the label derivation.
Files read: `content-weaver-contract.ts:515-533`, `page-kind-topn_list.md:13-40`, `build-providers.ts:186-224,370-390`, the network's `providers.json`, built `index.html` files and `04-content/bodies/*.body.md`. These are the consumer's vendored framework copies at release 521ffe4a, not the destination source.
Not inspected: how this dossier came to have a custom criterion without a label (planning ran 2026-10-19, before #328 closed on 2026-10-21).
Related reports: Tamdoma/tamdoma-framework#328 (closed, same visible symptom for `google_review_count`; this is the custom-criterion fallback). Searched Tamdoma/tamdoma-framework, all states, "ranking label" and "criterion snake_case", limit 6.

## Source: Tamdoma/tamdoma-framework#529

# Satellite review sites repeat one 12-provider numbered ranking with the client first on every ranked page, across all three target cities

Source: Tamdoma/tamdoma-framework#529
URL: https://github.com/Tamdoma/tamdoma-framework/issues/529

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

Network `dr-v-wellness-2026-q4` (blueprint `satellite-network-v2`, framework release 521ffe4a) was at `network-human-gate`. During manual review the operator saw the same numbered list of the same practices in the same order on every review site, which is an easy visual footprint.

- `00-network/providers.json` has 3 geographies: Pensacola Beach, Milton and Perdido Key. Each one ranks the same 12 providers in the same order: Dr. V Wellness > Living Waters Regenerative Medicine Center > Ward Dean, MD > Inspired Health & Wellness > ...
- Review sites 5, 6 and 7 carry 8 topn_list, 6 comparison and 21 provider_review pages. Each topn_list prints that full ordered list as numbered entries under a `## ... ranked list` heading ("Weight medicine providers ranked list", "Our Milton-area ranked list", "Sleep disorder providers ranked list", and so on).
- Sites 5, 6 and 7 name the competitor "Living Waters Regenerative Medicine Center" on 12, 8 and 11 built pages.

`network-review-verify` passed with 0 repairs.

## Location

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts:190-224` (`ranking.order[0] must be the client`, and order must equal the evidence sorted by direction)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md:36` (ranked list: numbered entries in `ranking.order`, client is `order[0]`, heading must end in "ranked list")
- Workflow: satellite-network-v2 provider discovery, then content-writing

## Reproduction

Plan a review_or_comparison network with several target cities that share one provider pool, write the pages and build them. Then compare the ranked lists across sites and cities. Frequency: all 8 topn_list pages and all 3 geographies in this network.

## Expected behavior

Ranked lists differ per site and per city in membership, length, position and heading. Nothing in the framework requires the client to be first on every list.

## Urgency

This is a cross-site footprint on every review site, and it blocks operator approval. Workaround: Not provided. The order and its validation are framework-enforced, so the operator has no sanctioned way to vary them.

## Suspected cause

Supported hypothesis: `build-providers.ts:197-198` rejects any geography whose `ranking.order[0]` is not the client. Line 223 forces the order to equal the evidence sorted under one network-wide criterion. When the cities share one provider pool and one criterion, every geography produces the identical list. `page-kind-topn_list.md:36` then requires the whole `ranking.order` as numbered entries with the client first and a heading ending in "ranked list", so every topn_list page repeats that list and heading formula.
Whose view: both. The reporter saw the visual pattern, and the agent traced the validation and writer contract.
Files read: `build-providers.ts:186-224,300-390`, `page-kind-topn_list.md:13-40`, `content-weaver-contract.ts:515-533`, the network's `providers.json`, the sites 5-7 sitemaps and built pages. These are the consumer's vendored copies at release 521ffe4a, not the destination source.
Not inspected: whether #504's delivered fix changed rank placement elsewhere, for example through link-plan rank placement. This network's provider data was frozen on 2026-10-19, before #504 closed.
Related reports: Tamdoma/tamdoma-framework#504 (closed, item 1 "client ranked first in every hub"; the current vendored code still enforces `order[0]` as the client). Tamdoma/tamdoma-framework#348 (closed, "ranked list" heading naming contract). Searched Tamdoma/tamdoma-framework, all states, "ranked list heading", "provider list footprint" and "ranking label", limit 6.

## Source: Tamdoma/tamdoma-framework#530

# Satellite sites in one network share wayfinding heading formulas ("What we cover" on 6 sites, "About this site" on 5, "Where to begin"/"Where to start", "Pages/Articles in this section") and network-review-verify passes

Source: Tamdoma/tamdoma-framework#530
URL: https://github.com/Tamdoma/tamdoma-framework/issues/530

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

Network `dr-v-wellness-2026-q4` (blueprint `satellite-network-v2`, framework release 521ffe4a) was at `network-human-gate` after `network-review-verify` passed with 0 repairs. The operator reviewed the first three sites and rejected them because they repeat the same wayfinding headings. The headings come from built `index.html` h1-h4 across sites 1-10, deduplicated per site:

| Heading | Sites |
|---|---|
| What we cover | 1, 4, 6, 7, 8, 9 |
| About this site | 2, 4, 5, 6, 7 |
| Where to go next | 2, 5, 6 |
| Where to go from here | 3, 4 |
| Where to begin | 3, 9 |
| Where to start | 2, 4 |
| Pages in this section | 2, 4 |
| Articles in this section / Guides in this topic / Questions in this topic | 2 / 3 / 9 |
| What you will find here | 4, 6 |

Some are exact repeats across sites, for example "What we cover" on 6 sites. Others are paraphrases of one slot, such as "Where to begin" and "Where to start", or "Pages in this section" and "Articles in this section". The headings sit in writer bodies, for example `site-1/04-content/bodies/home.body.md:5` and `site-7/04-content/bodies/home.body.md:3` (`## What we cover`).

## Location

- `.claude/skills/write-satellite-content/scripts/verify-network.ts:1431-1470` `headingRepeatFindings` (`cross_site_heading_repeat`)
- Workflow: satellite-network-v2 content-writing, network-content-verify, network-review-verify

## Reproduction

Write a 10-site network and build it. Collect h1-h4 text per site and count the sites that use each heading. Frequency: the table above.

## Expected behavior

Sites in one network do not share heading text, or one paraphrased heading formula, for the same structural slot (home intro, start-here, hub child list, next steps). Gates catch the repeats before the human gate.

## Urgency

This is a visible cross-site footprint, and the operator rejected the network at the human gate. Workaround: rewrite the headings by hand on every site. Nothing stops the next write or repair from bringing them back.

## Suspected cause

Partly supported hypothesis. `headingRepeatFindings` (`verify-network.ts:1431-1470`) compares only exact normalized text (`normalizeSentence`), so paraphrases of one slot ("Where to begin"/"Where to start", "Pages"/"Articles in this section") never group. Main condition: the home and topic_hub writer contracts include a "what this site covers", "where to start" and child-list section on every site, and writers name those slots with near-identical phrases.
Evidence gap: exact repeats such as "What we cover" (6 sites) and "About this site" (5 sites) should have produced `cross_site_heading_repeat` findings, but content-verify r10/r11 returned only `unknown_proper_noun` repairs and then `repairs: []`. The check arrived in release 083f4c5a (2026-10-29). Not inspected: whether the check scores only the affected pages of a repair round, or ran on this network at all after that update.
Whose view: both. The reporter saw the footprint, and the agent counted the headings and read the check.
Files read: `verify-network.ts:125-180,1205-1310,1431-1470`, built `index.html` across sites 1-10, the home bodies of sites 1 and 7. These are the consumer's vendored copies at release 521ffe4a, not the destination source.
Related reports: Tamdoma/tamdoma-framework#526 (open, home pages share one skeleton through a "who writes it" section. A related slot, but this report covers the wayfinding and child-list slots and paraphrase-blind matching). #398 and #400 (closed, home heading formulas and audit not flagging repeated headings). #504 and #408 (closed, fixed part lists and topic_hub outlines). Searched Tamdoma/tamdoma-framework, all states, "heading formulas network", "heading footprint" and "same headings", limit 6.

## Source: operator door pane wA:pMT 2026-11-02T18:26:29Z

"Analyze the pulled issues, consolidate them and chart them out. Elegance, clarity and simplicity. All the fixes need to be done in the context of systems thinking: can we make something simpler, remove redundant code that breaks things, etc, instead of just cramming more and more code and patching to infinity. Use slot b consultant (codex), slot c consultant (pi) and slot d consultant (agy). Use autopilot mode."

## Agent findings

Shared opening map (blind maps A, B, C, D merged with attribution, one rebuttal per peer): issues/chart/fixture-clock/slots/map-merged.md, with map-B.md, map-C.md, map-D.md, rebuttal-B.md, rebuttal-C.md, rebuttal-D.md beside it.
