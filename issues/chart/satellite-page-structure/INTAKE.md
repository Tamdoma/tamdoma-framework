# Intake: satellite-page-structure

## Scope

Destination: Each satellite page shows one h1, home section headings written for readers, the 404 message once, and a ranked-list heading that the content phase and the network-build audit judge by the same rule. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#343
- GitHub: Tamdoma/tamdoma-framework#346
- GitHub: Tamdoma/tamdoma-framework#348
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#343

# Satellite pages show two h1 titles (65 of 85 pages) and home pages show internal section ids such as "Hero" and "Services summary" as visible headings

Source: Tamdoma/tamdoma-framework#343
URL: https://github.com/Tamdoma/tamdoma-framework/issues/343

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On satellite network `sbb-scarsdale-ny-2026-q4` (5 info_or_blog sites, 85 built pages, renderer 1.8.6), 65 of 85 built pages have two visible `<h1>` titles. On most pages both read the same text, for example `<h1 class="text-role-heading">About Us</h1>` twice. On 4 of 5 home pages the hero h1 reads "Home" and the real headline appears lower as a second h1.

Separately, all 5 home pages show internal section ids as visible headings: "Hero", "Services summary", "About snippet", "Local proof", "Call to action" or "CTA", and "Footer".

The per-site audit, the network audit, content-verify and the rendered review did not flag either defect. The rendered reviewer recorded the section labels only as a non-blocking observation.

## Location

- dev-render-satellite: `.claude/skills/dev-render-satellite/scripts/render-page.ts` (`heroModule`)
- write-satellite-content page-kind templates: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-article.md`, `page-kind-blog_post.md`, `page-kind-provider_review.md`, `page-kind-service.md`, `page-kind-service_city.md`, `page-kind-home.md`
- Blueprint satellite-network-v2, phases content-writing and network-build

## Reproduction

1. Run content-writing and network-build for any satellite network.
2. Count `<h1` in each `site-*/07-build/dist/**/index.html`. Pages whose body starts with `# <Title>` have 2.
3. Open any site's `07-build/dist/index.html` and read the h2 headings.

Seen on 62 of 80 bodies and all 5 home bodies in one network.

## Expected behavior

Each page has one h1. Home page headings are written for readers, not copied from template section ids.

## Urgency

Duplicate h1 titles appear on about 3 of every 4 pages of every satellite site. Section ids like "Hero" and "Footer" read as unfinished pages to visitors. Neither defect is caught before the human gate.

Workaround used locally: a renderer 1.8.7 patch moves the body's first top-level `# ` heading into the hero as the only h1. It keeps the token count, so `parseBodyBlocks` indexes and photo targets stay unchanged. A write-review-copy pass then rewrote the home section-label headings.

## Suspected cause

Two template contracts don't match the renderer:

1. `render-page.ts` `heroModule` always emits `<h1>` from `source.title`, which is the sitemap title. `page-kind-article.md:19` (and the blog_post, provider_review, service and service_city templates) tells the writer to write "`title`: H1 matching the article topic". The writer therefore starts the body with `# <Title>`, and the markdown renderer emits a second h1.
2. `page-kind-home.md` gives the "section order" as section ids (`hero`, `services-summary`, `about-snippet`, optional `local-proof`, `cta`, `footer`) and says nothing about heading text. The writers emitted those ids as `##` headings. Its Validation line "Required sections exist in order" pushes the writer toward literal labels.

Contributing: no audit counts h1 elements or checks headings against section ids.

Whose view: both (reporter and agent).

Files read: `.claude/skills/dev-render-satellite/scripts/render-page.ts` (createMarkdown, parseBodyBlocks, heroModule), `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md`, `page-kind-article.md`, `page-kind-about.md`. Also read the built dist HTML and `04-content/bodies/*.body.md` for all 5 sites. These are consumer copies of framework files. Local edits are limited to the renderer 1.8.7 patch.

Not inspected: the blog_post, provider_review, service and service_city templates beyond a grep for "H1". Also not inspected: whether assemble-page.ts or content-verify checks section headings.

Related reports: Tamdoma/tamdoma-framework#323. It covers the "Home" h1 from the sitemap title only. It does not cover the duplicate h1 from body titles or the section-id headings. Searched Tamdoma/tamdoma-framework with all states: "render-page h1" (limit 10), "page-kind-home" (limit 10), "duplicate h1" (limit 8) and the filing account's reports since 2026-10-19 (limit 40).

## Source: Tamdoma/tamdoma-framework#346

# Satellite 404 page shows its message twice (hero lede and first body paragraph) on sites whose hero module renders a lede

Source: Tamdoma/tamdoma-framework#346
URL: https://github.com/Tamdoma/tamdoma-framework/issues/346

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

On network sanara-lodi-2026-q4 (renderer 1.8.7), the 404 pages of site-2 through site-9 show the same message twice: once as the hero lede and again as the first paragraph of `<main>`. Example, site-2 `07-build/dist/404.html`: "This link goes nowhere. Pick a guide from the menu and work through it step by step." appears in the hero and again in main.

Sites 1 and 10 use the `hero-plain` hero module and show the message once.

The rendered review passed these pages.

## Location

dev-render-satellite: `.claude/skills/dev-render-satellite/scripts/render-page.ts` (`render404()`, `heroModule()`). Blueprint satellite-network-v2, network-build and network-rendered-review.

## Reproduction

1. Build a satellite site whose hero assignment is `hero-lede`, `hero-split` or `hero-band`.
2. Open `07-build/dist/404.html`.
3. The chrome.json `not_found.body` text appears in the hero and again in main.

Seen on 8 of 10 sites in one network (every site not on `hero-plain`).

## Expected behavior

The 404 message appears once.

## Urgency

Visible on every satellite 404 page that uses a lede hero. Low impact, but it makes the page read as unfinished. Workaround: Not provided.

## Suspected cause

Supported hypothesis: `render404()` builds its `PageSource` with `metaDescription: notFound.body` and `bodyMarkdown: notFound.body + '\n\n[' + notFound.returnLink + '](/)'`. `heroModule()` prints `source.metaDescription` as `<p class="lede">` for `hero-lede`, `hero-split` and `hero-band` (not `hero-plain`), so the same text renders twice. Contributing: the rendered-review rubric (`test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`) judges not_found pages for P1 only, keeps them out of P2, and has no check for repeated text.

Whose view: both (operator saw it, agent traced it).

Files read: `render-page.ts` (`heroModule`, `renderPage`, `render404`), `rendered-satellite-review.md`, built `404.html` for all 10 sites. These are this consumer's installed copies. Local renderer 1.8.5-1.8.7 changes do not touch `render404` or the hero lede.

Not inspected: whether the thank_you page has the same pattern when its meta description equals its first body paragraph (only one site in this network has a thank_you page and it uses hero-plain).

Related reports: Tamdoma/tamdoma-framework#41 (closed) covers the 404 page being identical across sites, not the repeated text. Searched Tamdoma/tamdoma-framework, state all: filing account since 2026-10-19 (limit 40), "render404 not_found" (limit 10), "404 page satellite" (limit 10).

## Source: Tamdoma/tamdoma-framework#348

# Satellite topn_list page with a ranked-list h2 not named "Ranked list" passes content assembly and verify, then network-build audit halts position_mismatch

Source: Tamdoma/tamdoma-framework#348
URL: https://github.com/Tamdoma/tamdoma-framework/issues/348

Origin repo: MDConsultingNY/skinsation-aesthetics-website

Unverified intake.

## Observation

On satellite network `skinsation-aesthetics-2026-q4` (blueprint satellite-network-v2), the site-5 rank page `glp1-medications-patients-ask-about` (page_kind `topn_list`, client link placement `rank`) used `## The ranking` as the h2 over its numbered list. The first item is `[[BODY_LINK_HOST]]`. The page passed `assemble-page.ts` (`ASSEMBLY_OK`), content-verify and the photo gate. Network-build then halted:

```
HALT NETWORK_BUILD_FAILED site=site-5: site site-5 audit: {
  "routes_checked": 17,
  "site_id": "site-5",
  "site_placement": "rank",
  "violations": [
    {
      "reason": "position_mismatch",
      "route": "/glp1-medications-patients-ask-about",
      "slug": "glp1-medications-patients-ask-about"
    }
  ]
}
```

The render log recorded `CLIENT_LINK_PAYLOAD_MISSING`. In the same network, the rank pages on site-6 and site-7 wrote `## Ranked list` and passed. Sites after site-5 were never rendered.

## Location

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` (required_sections and output structure, line 33)
- `.claude/skills/write-satellite-content/scripts/` (content-weaver contract and `assemble-page.ts`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1016` (`firstRankedListItem`)
- Blueprint satellite-network-v2, phases content-writing through network-build

## Reproduction

1. Write a `topn_list` page on a rank-placement site whose ranked-list section has an h2 such as `## The ranking`, with `[[BODY_LINK_HOST]]` as item 1.
2. Run assembly, content-verify and the photo gate. All pass.
3. Run network-build. The per-site audit fails `position_mismatch` for that route.

Seen once in one network (1 of 3 rank pages).

## Expected behavior

A heading that the render audit will reject is caught in the content phase, or the audit and the content rules agree on how the ranked-list section is found.

## Urgency

One full network-build run was lost, and sites after the failing site never rendered. The late fix is to rename the heading to `## Ranked list`. Then the body's `anchor_judgments_body_sha256` must be recomputed, `assemble-page.ts` rerun and photo-gate content hashes refreshed before network-build can run again.

## Suspected cause

Suspected: the content rules and the render audit disagree about the ranked-list heading, and no check sits between them. `page-kind-topn_list.md` lists `required_sections` only as ids (`intro`, `methodology-note`, `ranked-list`, `entry-blurbs`, `verdict`). Its output structure (line 33) describes `ranked-list` content but never says the h2 text must name "ranked list". `firstRankedListItem` in `audit-core.ts` (comment at about line 1011, code at about 1016) only finds the list under an h2 whose canonical text ends in `ranked-list` (`Ranked list`, `ranked-list` or `The ranked list`). A grep of `write-satellite-content/scripts` for `ranked-list` / `ranked list` found no heading check in the contract or assembly, so a different heading passes every content gate.
Whose view: both.
Files read: `page-kind-topn_list.md`, `audit-core.ts` lines 1000-1035, the site-5 body, and the write-satellite-batch SKILL.md hash and assembly steps. All are the consumer repo's vendored framework copies.
Not inspected: the verify-network.ts checks, line by line. If verify does check this heading on some route, this hypothesis is wrong.
Related reports: Tamdoma/tamdoma-framework#343 is related but different. It is about template section ids rendered as visible home-page headings and duplicate h1s, not a heading the audit requires. #78 (closed) is about topn_list rank count, which is different. Searched `ranked list` (all states, limit 10) and own reports since 2026-10-19 (all states, limit 30).

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
