# Territory map, chart ecommerce-keywords, slot D

HEAD 970a4c8d42, read 2026-11-12. Paths are under `.claude/skills/` unless they start with another root. Flexadur = `/home/ivan/Work/mutual/flexadur` (read only).

## 1. Verified at HEAD

- V1 TRUE. `arch-create-ia/kit/process-ecommerce.md` "ECOM-6. Assign Target Keywords" builds each keyword from the page's own name (`[category name]`, `[product name]`, `best [category] for [use case]`) and compares nothing. The same patterns are repeated in `kit/quickref.md` "Keyword Format Cheat Sheet" and `kit/architecture-template-ecommerce.md` "Page Hierarchy" (which also gives Shop the keyword `shop [brand/category]`, the head term plus a verb).
- V2 TRUE. `process-ecommerce.md` "Validation Checklist" has "No duplicate URLs" and no keyword item. `kit/contracts.md` "Tree Structure Rules" defines the five columns with no rule on the keyword cell. `arch-create-ia/scripts/` is empty.
- V3 TRUE, and worse. "One primary keyword per page" sits in `libraries/national-keyword-guide.md` "Keyword Cannibalization Prevention". `SKILL.md` `context_loading` loads that library only for national subroutines, so the e-commerce route never sees it. Its only reach is one "Bad IA" bullet in `quickref.md` "Quality Criteria (All Scopes)".
- V4 TRUE, with a corrected location. `test-audit-technical-seo/subroutines/finalize/audit-merge.md` is on the `finalize` route, which the e-commerce blueprint never runs. The check that runs is `test-verify/scripts/meta-plan-summary.js` (`duplicates` on `record.title` and `record.description`, exact strings). `_shared/libraries/meta-slice/meta-mapping.js` parses `Target Keyword` into `primary_keyword` on every plan record, and no code compares it.
- V5 NEW. Meta planning inherits the keyword only through the template: `test-audit-technical-seo/kit/planning-meta-mapping-template.md` says `Target Keyword | [from IA]`, while `planning/ecommerce-meta-tag-generation.md` "Input" requires only `template_type` and `page_name`. write-content then takes the keyword from the meta map (`write-content/subroutines/prep/extract-unit-specs.md` "Step 2.5"). So the IA cell is the single source for every later step.
- V6 PARTLY TRUE. "LOCALIZATION MIRROR" has zero hits in the framework. No blueprint, route or extension localizes anything. On Flexadur it was an orchestrator-written track (`.spec/workspaces/website/orchestrator/bilingual-localization-plan.md`) whose L3 handoff told the planner to mirror approved EN rows. The blueprint that ran was `ecommerce-website`, not `shopify-headless-commerce` (which does not exist here).
- V7 NEW. A rule against single-product categories already exists and was not followed: `arch-create-ia/subroutines/mapping/product-catalog.md` "ECOM-1c" ("at least 3 products") and its Validation, plus `libraries/ecommerce-ia-guide.md` "Common Category Page Mistakes" ("merge or remove"). Flexadur's IA has four one-product departments and one with zero (`flexadur.md` Catalog Taxonomy, lines 149-153). The rule assumes 3-10 categories of 5-20 products and says nothing for an 11-product catalog.
- V8 NEW. Flexadur's keyword cell holds two languages in one string (`"garažni pod / garage floor tiles"`, lines 81-123). A whole-cell exact compare finds zero duplicates there. Per language it finds three category/product pairs (lines 84/94 EN, 86/98 HR, 87/99 HR). The other reported groups (guide = category + "vodič", homepage head term in other titles, the two gym guides) are not exact duplicates.
- V9 NEW. Nothing reviews the IA: the blueprint's IA phase has a human checkpoint only, and `test-audit-deliverable/libraries/rules/architecture.md` "Tree Diagram Format" still expects 4 columns.

## 2. Mechanism

Each page's keyword is produced alone, from that page's own name and a page-type pattern, so pages about one thing get one keyword by construction. No step ever holds all keywords side by side, and the only ownership rule is in a library the e-commerce route does not load. Meta planning, writing and the ad hoc localization all copy the IA cell, so there is one shared cause, and it is in the IA.

## 3. Material forks

- F1. Where does the ownership rule live? O1: rewrite ECOM-6 only. Leaves the same pattern lists in PLB-5, SAB-6, NAT-B2B-5, NAT-B2C-4, where a one-location business gets `[business type] in [city]` on both homepage and location page. O2: one rule in `kit/contracts.md` next to the keyword column (each page owns one query, no other page's keyword plus a page-type word, homepage owns the head term), and the per-scope steps keep only their example patterns. Pick O2: one rule, all scopes, loaded wherever the column is defined. Risk: changes local and national runs that have no report against them. Limit the proof to e-commerce and say so.
- F2. How does ECOM-6 separate pages? O1: fixed patterns per type (report's proposal). Invites the same collision when two types share a noun. O2: state the query each type answers (category = the type or use shoppers browse, product = the specific item, guide = the question, comparison = the choice) and make the agent write all keywords in one pass, then read them as one list before finishing. Pick O2: it removes the "each page alone" cause. No word list, per 4a.
- F3. Single-product category. O1: broader keyword, keep page. O2: drop or merge below a product count. O3: noindex or canonical to the product (Google advises against noindex for canonical choice, section 4). O4: no count at all: a category page exists only when the agent can name a query different from each product in it. Otherwise the product sits under the parent. Pick O4, replacing the "at least 3 products" lines. Flexadur's use-based departments ("podovi za štale" vs "cow mat") survive under it, and a category with nothing different to say goes. Risk: navigation loses a tile, so the rule must say the product stays reachable from Shop.
- F4. Mechanical exact-duplicate check: needed, and where? The producer rewrite cannot guarantee uniqueness and the failure is silent in production, so one check fits 4a. O1: in `meta-plan-summary.js` (one line, parse exists, covers three scopes). The agent that sees it cannot fix the IA, and it fires two phases late. O2: at the IA, run by the IA agent before it reports done, on every route including `targeted/apply-change`. O3: both. Pick O2 only. With V5 fixed the meta map copies the cell, so a second check is a duplicate part.
- F5. Normalization. Pick: decode HTML entities, Unicode NFC, lowercase, fold diacritics, strip punctuation, collapse spaces. Compare whole cells. Skip `-`. No suffix lists, no stemming, no plural folding (Google can treat plurals as different queries). Risk: diacritic folding can merge two real words in some language. If the operator wants zero false refusals, drop folding.
- F6. Language. The check and the rule assume one keyword in the site's content language per cell. O1: split cells on " / " to support Flexadur's habit. O2: contract says one keyword, one language, and multi-language sites are filed as new intake. Pick O2. The framework has no localization route to fix (V6). Translation collapse cannot be checked until a per-language keyword exists.
- F7. Keyword column content. O1: add an intent column. Six columns touch `write-content/scripts/map-unit-types.ts` `parseIaRows`, two `iaRoutes` readers, page-planner and the audit rule. O2: keep five; the keyword itself carries the intent ("kako odabrati pod za garažu"). Pick O2.
- F8. Meta planning. O1: flag shared stems in titles (report item 3). That is a word-list judgment. O2: producer text only: `ia_pages` entries carry the keyword, `Target Keyword` is copied unchanged, and each title and description is built from its own page's keyword, not the homepage's. Pick O2. Not verified: I did not read the description patterns that produced "gumeni i plastični podovi" on ten service pages.

## 4. Practitioner questions and pitfalls

Sources read 2026-11-12 through a summarizing fetch. Spot-check a quote before citing it. T1 = Google, T2 = recognized practitioner or vendor.

- P1. Cannibalization is same intent, not same string, and is not always harmful. T2 ahrefs.com/blog/keyword-cannibalization (updated 2024-01-10). T1 via searchenginejournal.com/google-answers-seo-question-about-keyword-cannibalization/556472 (2025-09-22, Mueller). So an exact check is only a floor, and F2 does the real work.
- P2. Sameness is judged by SERP overlap. No source uses string rules. T2 ahrefs.com/blog/keyword-mapping (2023-11-30). Plurals can differ: T1 via searchenginejournal.com/singular-plural-keywords/267177 (2018-08-28).
- P3. Categories take head and mid terms, products the long tail. T2 ahrefs.com/blog/seo-ecommerce-category-pages (2022-09-05).
- P4. Thin categories: Shopify suggests removing collections under five products. T2 shopify.com/blog/ecommerce-category-page-seo (2025-09-16). No noindex for canonical choice: T1 developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls.
- P5. Homepage and boilerplate titles: T1 developers.google.com/search/docs/appearance/title-link ("Avoid repeated or boilerplate text").
- P6. Diacritics: Google recommends the correct form. T1 via seroundtable.com/google-seo-accented-characters-31666.html (2021-06-28).
- P7. Languages: research keywords per language, do not translate them. T2 semrush.com/blog/multilingual-seo (2023-03-28). Translation collapse has no named source (unconfirmed).
- P8. Facets: block or canonicalize to the category. T1 developers.google.com/search/docs/crawling-indexing/crawling-managing-faceted-navigation. Facets get no keyword cell, which `ecommerce-ia-guide.md` "Faceted Navigation" already says.
- P9. Lifetime: catalog growth turns a merged category back into a real one, through `targeted/apply-change`, where the F4 check must also run. An old IA with duplicates will be refused on its next unrelated change. Blog vs guide: `buying-guides.md` Validation checks duplicate topics among guides only, which F1 replaces.
- Not fetched (403): Aleyda Solis, Search Engine Land, Moz.

## 5. Proposed split

- L1 keyword-ownership (arch-create-ia text): F1, F2, F3, F6 rule. Outcome: a recorded e-commerce run on a small catalog with one-product categories and guides yields no two pages with the same query.
- L2 ia-keyword-check: F4, F5 script and its call in the IA skill. Depends on L1, because today's patterns would trip it by construction. Consumes N4.
- L3 meta-keeps-keyword (test-audit-technical-seo planning text): F8. Independent of L1 and L2.

## 6. Outside operations and proof

- No outside service. L1 and L3 are model-facing. L1 needs one recorded `arch-create-ia` e-commerce run (paid, N1). Flexadur's existing IA is the free "before" record and needs anonymizing as a fixture (N6). L2 is proven offline against that fixture.
- Path to built projects (6a): the framework update delivers the text and script. A built project's IA is corrected the next time `targeted/apply-change` runs on it. Live pages change only through that project's normal rebuild. No migration.

## 7. Redundant, can go with the fix

- `quickref.md` "Keyword Format Cheat Sheet" (copy of the per-scope steps).
- `national-keyword-guide.md` "Keyword Cannibalization Prevention" (replaced by the F1 rule).
- `product-catalog.md` "at least 3 products" lines and `ecommerce-ia-guide.md` "Thin categories" bullet (replaced by F3).
- `buying-guides.md` "No duplicate topics across buying guides" (covered by F1).
- Noted only, outside this chart: the stale 4-column rule in `test-audit-deliverable` (V9), and `audit-merge.md` title dedupe repeating `meta-plan-summary.js`.

## Main point for A

Row N4's "exact same normalized primary keyword" check catches 3 of Flexadur's 9 groups, and none if the two-language cell is compared whole. The fix that matters is L1: write all keywords as one list under one ownership rule.
