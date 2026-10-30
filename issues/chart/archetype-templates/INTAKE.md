# Intake: archetype-templates

## Scope

Sites of one archetype stop sharing framework-fixed titles, outlines and citation-line formats, and client-first ranking is kept or changed by an explicit recorded decision.

Split by A under autopilot at the shared opening map (merged notes: issues/chart/design-prep-reruns/slots/map-merged.md). Six charts, one per destination: design-prep-reruns (#496, #499), satellite-answer-attribution (#501), satellite-nav-contract (#497, #498, #500), renderer-output-signatures (#503), dilutor-overlap (#502), archetype-templates (#504). Reason: each outcome has its own authority and can pass alone (B rebuttal B6, C rebuttal R4); #500 sits with the measures because what the measures must locate depends on the nav contract (B,C; C rebuttal R5). Rejected: A's first grouping of #501/#502/#504 into one chart by shared feedback loop (a shared detection gap is not a shared destination), and #500 with #503 by renderer-version owner (version numbering is sequencing, settled at merge). Rejected: a global sameness census (B rebuttal B1); each chart adds a narrow measure only where no check exists (C rebuttal R6, B rebuttal B1). Standing dissent: B would split client-first ranking out of archetype-templates into its own chart; A keeps it as a fork there.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#504
- Operator: door pane wA:pMT, 2026-10-29T15:24Z, /chart-issues arguments

## Source: Tamdoma/tamdoma-framework#504

# Satellite sites of one archetype share fixed templates: client ranked first in every hub, homepage titled "Home", fixed part lists and headings, "Thank You" page on every site

Source: Tamdoma/tamdoma-framework#504
URL: https://github.com/Tamdoma/tamdoma-framework/issues/504

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, one 10-site network for the client, observed 2026-10-29 at `network-human-gate`. Sites of one archetype read as one network because planning and content rules give every site the same page templates.

1. On all 3 review sites, the client is ranked first in every ranked hub. Each site uses the same "15 categories" scoring scale and the same `Source: <provider>, <capture date>` line format (39, 48 and 71 occurrences in `site-5`, `site-6`, `site-7` `04-content/bodies`). Every ranking `order` in `00-network/providers.json` starts with the client.
2. The homepage `display_title` is "Home" on 10/10 sites (`site-N/03-ia/sitemap.json` `pages[0].display_title`). Built homepages emit `<title>Home | <Brand></title>`, `og:title` "Home" and JSON-LD WebPage `name` "Home" on every site.
3. 9/10 about pages open with `## Why this site exists` followed by a "What we cover"-style heading. Sites of one archetype share heading sequences (review: verdict, pros and cons, comparison table, methodology note. QA: short answer, diagnostic context, next steps, expert note).
4. The thank_you page is titled "Thank You" with slug `thank-you` under the contact/booking page on 10/10 sites (parent varies, e.g. `/schedule-appointment/thank-you`, `/contact-us/thank-you`).

## Location

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts:307-313` (halts `CLIENT_NOT_RANKABLE` unless the client is strictly first, also `:369`)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:598` (home page `display_title: 'Home'`) and `:705` (`${contactPage.url_path}/thank-you`)
- `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts:25-27` (about), `:42` (provider_review), `:46` (comparison), `:58` (question_detail)
- Workflow: satellite-network-v2 plan and content phases

## Reproduction

Plan and write any satellite-network-v2 network with several sites per archetype, then compare homepage titles, about headings, review rankings and thank-you pages across sites. Frequency: 10/10 sites for items 2 and 4, 9/10 for about headings, 3/3 review sites for item 1.

## Expected behavior

Client rank position, scoring rubric and source-line format vary per site. The homepage title is brand-led. Part lists and section headings vary per site. Thank-you page title and slug vary per site.

## Urgency

Cross-site fingerprint visible in titles, headings and rankings across the whole network, which defeats the purpose of independent-looking satellite sites. Workaround: content-review rewording only partly covers headings. Rank order and the "Home" title are framework-generated, so the operator has no sanctioned way to vary them.

## Suspected cause

Supported hypothesis: the variation is fixed in framework code, not in operator input. `build-providers.ts:307-313` accepts a geography only when the client sorts strictly first, so every ranked hub puts the client at position 1. `generate-sitemap.ts:598` hard-codes the home `display_title` as "Home", and `:705` hard-codes the thank-you slug. `page-kind-parts.ts` gives each page kind one required part list with no per-site draw, and the `page-kind-*.md` subroutines (e.g. `page-kind-provider_review.md:9`, `page-kind-question_detail.md:9`) pass those parts as required sections, so writers produce the same heading sequence per archetype. Contributing: no network audit check compares rank position, homepage title or heading sequences across sites.
Whose view: both (reporter observation, agent traced the code lines).
Files read: `build-providers.ts:295-320`, `generate-sitemap.ts:206-209,598,705`, `page-kind-parts.ts:20-60`, `page-kind-provider_review.md`, `page-kind-question_detail.md`, the 10 sitemaps, about bodies and built `index.html` files. These are the consumer repo's vendored framework copies from release 985ab996, not the destination source.
Not inspected: where the "15 categories" scale and the `Source:` line format are defined (no framework file matched "15 categor"), whether the write subroutines are expected to vary headings within the fixed part list, and the network audit similarity checks.
Related reports: Tamdoma/tamdoma-framework#409 (closed: about pages repeat one outline on every site, "Why this site exists" recurs here), #477 (closed: part names kept as headings, same page-kind-parts.ts labels), #398 (closed: home pages share section order and heading formulas), #400 (closed: audit does not flag repeated headings across sites), #475 (closed: every site labels about page "About"), #502 (open: near-identical dilutor link sets, a different cross-site fingerprint). Searched Tamdoma/tamdoma-framework, states all, own reports since 2026-10-27 (limit 40) and keyword queries "page-kind-parts", "strictly first", "display_title Home", "same headings", "thank-you" (limit 10 each).

## Source: operator 2026-10-29T15:24Z

Look at the latest pooled issues, use consultant slot B and slot c which are already active in this herder pane. Make sure to use autopilot mode, chart them out. After charting, nudge the watch framework tab here in Herder. This is the watcher tab. Tell it to move the handoffs to production.

## Agent findings

See the merged opening map at issues/chart/design-prep-reruns/slots/map-merged.md (A, B, C independent maps and rebuttals in the same folder). Chart-specific findings are recorded in this chart's forks.
