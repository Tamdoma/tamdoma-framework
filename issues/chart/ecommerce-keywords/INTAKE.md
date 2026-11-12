# Intake: ecommerce-keywords

## Scope

E-commerce IA gives each indexable URL its own primary search intent, so a category, its product and its buying guide do not compete for the same query.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#603
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#603

# E-commerce IA gives a category, its product and its buying guide the same target keyword, and no phase checks keyword overlap, so the built site cannibalizes itself (seen on Flexadur)

Source: Tamdoma/tamdoma-framework#603
URL: https://github.com/Tamdoma/tamdoma-framework/issues/603

Origin repo: Tamdoma/flexadur

Unverified intake.

## Observation

On the live Flexadur store (flexadur.eu, blueprint shopify-headless-commerce, 41 HR URLs), a colleague's `site:flexadur.eu gumeni i plastični podovi` search showed many pages competing for the same queries. A crawl of title, meta description and H1 on every HR page found these groups, each targeting one keyword:

- Home, `/trgovina/` and `/o-nama/` all had "gumeni i plastični podovi" in the title. The homepage H1 was just "Flexadur". About 10 service pages (shipping, returns, contact and others) repeated the phrase in their meta descriptions.
- `/trgovina/garaze/` "Kupite garažne podne ploče" against `/proizvodi/garazne-podne-ploce/` "Garažne podne ploče", with near-identical descriptions. The guide description also said "Pronađite najbolje garažne podne ploče".
- Stables: category "podove za štale i krave", product "Podovi za krave", guide "Odabir podova za štale i krave".
- Anti-fatigue: category "Industrijske podloge protiv umora", guide "Podloge protiv umora za radionice", product "Radne ploče protiv umora".
- Playgrounds and PVC doormats: each single-product category shared its product's description wording.
- Two gym guides (`kako-odabrati-pod-za-teretanu`, `pod-za-kucnu-teretanu`) with the same topic frame and FAQ topics, and descriptions both opening "Pronađite najbolji pod za ..." (text similarity is only 0.18, so the overlap is in intent, not text).

The site is 9 days old, so Ahrefs shows no rankings yet. This is targeting overlap, not a measured ranking loss.

The colliding keywords were already in the IA artifact (`.spec/workspaces/website/deliverables/architecture/ia/flexadur.md`):

- `:86` category `/shop/industry-workplace/` "podloga protiv umora / anti-fatigue matting", `:98` product `/products/anti-fatigue-mat/` "podloga protiv umora / anti-fatigue mat", `:108` guide "podloga protiv umora vodič".
- `:84` category `/shop/garages/` "garažni pod / garage floor tiles", `:94` product "garažne podne ploče / garage floor tiles", `:106` guide "garažni pod vodič".
- `:87` category "gumeni pod za štalu / stable mats", `:109` guide "gumeni pod za štalu vodič".
- `:85` category "playground safety tiles" against `:97` product "rubber playground safety tile". `:88` "pvc spaghetti mat" against the product "pvc spaghetti coil mat".

Four of six categories hold one product (`:149-152`). In those categories the "[category name]" keyword and the "[product name]" keyword describe the same thing. Adding "vodič" / "guide" to the category keyword does not separate the guide's intent.

## Location

- arch-create-ia, e-commerce scope: `.claude/skills/arch-create-ia/kit/process-ecommerce.md` (ECOM-6 and the checklist), `kit/contracts.md`, `kit/quickref.md`.
- test-audit-technical-seo planning and finalize: `subroutines/planning/meta-tag-generation.md`, `subroutines/finalize/audit-merge.md`.
- HR localization mirror of the meta map: handoff `2026-06-13T19-25-23Z__l3-croatian-seo-meta.json`.

Framework release b2f823b6b (281a0cd6).

## Reproduction

1. Run the shopify-headless-commerce blueprint (ECOM IA) on a catalog where a category holds one product and has a buying guide on the same topic.
2. Read the IA keyword column, then the meta-mapping. The category, product and guide get the same or near-same keyword, and every check passes.

Frequency: every category, product and guide on this project; 9 groups found.

## Expected behavior

Each indexable URL owns one primary keyword. No two pages share a keyword, or a variant that differs only by a type suffix such as "vodič" or "guide". A single-product category gets a broader keyword than its product. Guides take an informational keyword ("kako odabrati X"). The IA and meta planning phases fail when two URLs claim the same keyword.

## Urgency

Medium to high for every e-commerce client. Pages split ranking signals and Google picks the URL. The problem is invisible until someone does a site: search or reads Search Console. Workaround: a manual crawl and keyword map after build (done on Flexadur, see below).

## Suspected cause

Supported hypothesis (agent's view, built from the reporter's report):

1. ECOM-6 assigns keywords from page-type templates, `process-ecommerce.md:97-103`: category = "[category name], shop [category]", product = "[product name]", buying guide = "best [category] for [use case], how to choose [product type]". It never compares keywords across pages. For single-product categories, these templates produce the same keyword by construction.
2. The ECOM checklist, `process-ecommerce.md:150-154`, checks "No duplicate URLs" but not duplicate keywords. The keyword column in `contracts.md:159` has no uniqueness rule.
3. The only ownership rules ("One primary keyword per page", `libraries/national-keyword-guide.md:131`) are in the national library. `kit/quickref.md:76` lists cannibalization as "Bad IA" but nothing enforces it.
4. Meta planning carries the IA keyword forward and checks only exact title strings: `meta-tag-generation.md` "Unique per page" and `audit-merge.md:69` "Verify no two pages share the same title tag". So "Kupite garažne podne ploče" and "Garažne podne ploče" both pass. Exact-string dedupe in test-verify (`meta-plan-summary.js`, `test-meta-content-coverage.ts`) has the same limit.
5. The HR meta pass was a "LOCALIZATION MIRROR pass, NOT a fresh planning run" (handoff above, :12). It copied the EN collisions and ran no check in the target language.

Files read: the files and lines cited above, the project IA, meta-mapping.md and meta-mapping-hr.md (grep), and the built HTML of all 41 HR pages.
Not inspected: the local and national scope runs end to end, and write-content's use of the keyword column. Disproof would be a keyword-overlap check somewhere else in the ECOM path that should have fired; grep found none.

Related reports:
- #187: write-content repetition inside one page, a different defect.
- #583: satellite topic draws ignoring target_keywords, a different pipeline.
- Searched Tamdoma/tamdoma-framework, all states, limit 10, for "keyword cannibalization", "cannibalization", "same keyword", "target keyword duplicate", "ECOM-6 keyword", "arch-create-ia keyword", "meta-mapping keyword" and "title description duplicate". No other related reports found.

## Fix (the reporter asked for this section)

Downstream fix applied on Flexadur (titles, descriptions and H1s only, no URL changes):

- The homepage owns the head term. H1 is "Gumeni i plastični podovi", and the phrase is removed from the `/trgovina/` and `/o-nama/` titles and the service-page descriptions.
- Categories target "podovi za X" / "pod za garažu", products keep the product name, and guides target "kako odabrati X".
- The gym guides are split into a general/commercial guide and a home/garage guide.
- An anchor "gumene ploče ravni rub" pointed at a guide instead of the product (HR and EN), and now points to the product.
- Afterwards, no duplicate titles, and the head phrase appears in one title.

Proposed framework fix:

1. ECOM-6 assigns keywords by intent per page type: category = broad commercial ("podovi za X"), product = product name or spec, guide = informational ("kako odabrati X"), comparison = "A ili B". It forbids a suffix-only variant ("X vodič") as a different keyword. When a category holds one product, it gives the category a broader keyword or drops the category.
2. A mechanical check in arch-create-ia and again in test-audit-technical-seo planning: normalize the keyword column (lowercase, strip diacritics, drop page-type suffixes such as vodič/guide/kupite/shop) and fail on any keyword shared by two indexable URLs. This checks function, not wording.
3. Meta planning flags title or description pairs that share the same primary-keyword stem across URLs, not only exact duplicate strings.
4. Localization mirror passes rerun check 2 in the target language, because translated keywords can collapse ("garage floor" and "garage floor tiles" both become "garažne podne ploče").

## Agent findings

Opening map 2026-11-12 at framework HEAD 970a4c8d42 (slots/map-merged.md). Every report claim holds at HEAD, with these additions: the ownership prose in `libraries/national-keyword-guide.md` is loaded on every scope's full and targeted runs (`arch-create-ia/SKILL.md` context_loading), so it was in context and did not act; ECOM-1c already advises at least 3 products per category and Flexadur's 11-product catalog ignored it; the CATEGORY and BUYING_GUIDE meta description templates restate the same noun; the meta-mapping parser reads `primary_keyword` but nothing compares it; the HR meta-mapping parses to 0 rows because the hand-written mirror renamed headers; no framework localization route exists. On Flexadur's IA a whole-cell compare finds 0 exact duplicates and a per-language compare finds 3; the other 6 reported groups are suffix variants or intent overlap. The blueprint that ran is `ecommerce-website`.
