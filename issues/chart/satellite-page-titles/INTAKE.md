# Intake: satellite-page-titles

## Scope

Destination: satellite page titles render as their sourced names: the home page H1 is not "Home", and provider_review display titles keep the provider's casing, "&" and accents (#323, #327). Part of the autopilot handed list (#313-#341). The handed list names this chart without its seeds; A grouped these two by title on 2026-10-21 (satellite H1 and display_title), and the chart's opening map confirms or regroups. Unassigned handed seeds still waiting for their charts: #322, #325 (satellite-identity-spread), #329 (hsts-header), #330, #331 (spider-triage-rows), #332 (seo-fix-call), #336 (unplaced; the map decides).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#323
- GitHub: Tamdoma/tamdoma-framework#327
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT


A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#323

# Every satellite home page renders the H1 "Home"

Source: Tamdoma/tamdoma-framework#323
URL: https://github.com/Tamdoma/tamdoma-framework/issues/323

Unverified intake.

## Observation
On all 10 sites in a satellite network, `04-content/pages/home.md` has `title: Home`, and the renderer prints it as the page H1: `<h1 class="text-role-heading">Home</h1>`. `heroModule` in `render-page.ts` uses `source.title` for the H1. Rendered review also noted several pages repeating the H1 text under the hero.

## Location
dev-render-satellite `scripts/render-page.ts` (`heroModule`), home page title from the satellite sitemap and content weave (`arch-differentiate-satellite-anatomy`, `write-satellite-content`). Blueprint satellite-network-v2.

## Reproduction
1. Build any satellite site.
2. Open `07-build/dist/index.html`. The H1 is "Home".

Happens on every site.

## Expected behavior
The home page H1 names the site or its topic, not "Home", and it differs between sibling sites.

## Urgency
A generic, identical H1 on every network home page weakens the page for search and is a shared footprint across the network. Workaround: Not provided.

## Source: Tamdoma/tamdoma-framework#327

# Satellite sitemap builds provider_review display_title from the slug, so provider names lose casing, "&" and accents (e.g. "Ar E Health" for "Arōe Health")

Source: Tamdoma/tamdoma-framework#327
URL: https://github.com/Tamdoma/tamdoma-framework/issues/327

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On network apollo-house-nyc-2026-q4 (blueprint satellite-network-v2), 10 `provider_review` pages had a `display_title` in `03-ia/sitemap.json` that was the titleized slug, not the provider's real name. The same record already held the correct `provider_name`. Example from site-7:

```json
"display_title": "Timelyss Med Spa",
"page_kind": "provider_review",
"provider_name": "TimeLyss Med Spa",
"slug": "timelyss-med-spa"
```

Other cases: "Ar E Health" (real name "Arōe Health"), "Dr Syra Aesthetics Longevity Institute" ("Dr. Syra Aesthetics & Longevity Institute"), "Collagen Bar Nyc", "Invita Wellness", "Rebalance Nyc", "Renaissance Medical By Dr Yixiu Zheng", "Zohar Aesthetics Wellness", "Rejuvamed", "Future Face Body Medspa". The names in `00-network/providers.json` were all correct.

The wrong spelling carried downstream into the page frontmatter `title` and `meta_description`, `04-content/briefs/<slug>.json` (`title` and `proper_noun_allowlist`), `04-content/evidence/<slug>.json`, `02-schema/schema.json` (`name`), and the rendered nav and link text (`dev-render-satellite/scripts/site-dist.ts` reads `display_title`). The page body H1s were correct because the writer used the provider record.

## Location

`.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:650` (sitemap generation, network-plan phase).

## Reproduction

1. Plan a satellite network whose `review_or_comparison` sites have providers with mixed-case names, "&", periods or non-ASCII letters.
2. Open `site-N/03-ia/sitemap.json`. Each `provider_review` entry's `display_title` differs from its `provider_name`.

Seen on every affected provider in this network (10 of 10).

## Expected behavior

A `provider_review` page's `display_title` equals the provider's real name (`provider_name`).

## Urgency

Business names are misspelled in browser titles, nav, link text, meta descriptions and JSON-LD on every review page whose name doesn't survive slugify plus titleize. Review copy rules forbid editing the satellite `title`, so the editor cannot fix it. Workaround: hand-correct the name in the sitemap, page frontmatter, brief, evidence and schema, then rerun finalize-network and content-verify.

## Suspected cause

Line 650 sets `display_title: pickedRecord?.title ?? questionRecord?.question ?? topicName ?? titleize(rawSlug)`. For `provider_review` none of the first three values is set, so it falls back to `titleize(rawSlug)`. `titleize` (line 212) only uppercases the first letter of each hyphen part. Line 652 then writes `provider_name: providerNames[index]` on the same record, so the real name is available and unused.
View: agent.
Files read: generate-sitemap.ts:212-214 and :640-660, site-dist.ts (display_title use), the network's sitemap.json, providers.json, briefs, schema.json.
Not inspected: whether the slug itself (`ar-e-health` from "Arōe Health") should transliterate instead of splitting on the accent. Would disprove: a provider_review sitemap entry where display_title already matches a provider_name that titleize cannot reproduce.
Related reports: Tamdoma/tamdoma-framework#323 (home page H1 is "Home"; also a generic page title, but a different page kind and code path). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-10-18 (limit 30), "generate-sitemap display_title" (limit 10), "titleize provider_review" (limit 10).
