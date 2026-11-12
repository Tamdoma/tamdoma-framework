# Opening map, ecommerce-keywords, slot A

Written before reading any other slot's map. HEAD 970a4c8d42, 2026-11-12.

## 1. Verified at HEAD

- ECOM-6 still assigns keywords from per-type templates and never compares pages: `.claude/skills/arch-create-ia/kit/process-ecommerce.md` "ECOM-6. Assign Target Keywords" (category `[category name]`, product `[product name]`, guide `best [category] for [use case]`). True.
- E-commerce checklist checks "No duplicate URLs" and no keyword rule: same file, "Validation Checklist — E-commerce Scope / Common". True.
- Keyword column has no uniqueness rule: `kit/contracts.md` "Tree Structure Rules" (five columns only). True.
- Ownership rule lives only in the national library: `libraries/national-keyword-guide.md` "Keyword Cannibalization Prevention". `kit/quickref.md` "Quality Criteria (All Scopes)" lists cannibalization under Bad IA, unenforced. True.
- New: `subroutines/mapping/product-catalog.md` "ECOM-1c" already says "Each category should contain at least 3 products (avoid single-product categories)". Flexadur's IA ignored it (4 of 7 categories hold one product, one holds none). The rule is advisory and cannot be met by a small catalog whose categories are applications (garages, stables), so the producer broke it rather than drop real landing pages.
- Meta planning only dedupes exact strings: `test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md` "Validation" (titles/descriptions unique), `subroutines/finalize/audit-merge.md` step 2. `test-verify/scripts/meta-plan-summary.js` `planViolations` flags exact title/description duplicates only. True.
- New: the meta description templates in the same file restate the overlap: CATEGORY `Shop [category]. ...`, BUYING_GUIDE `Find the best [product type]. ...`. Flexadur's HR "Pronađite najbolje garažne podne ploče" is that template translated.
- New: the meta-mapping parser already reads a per-route primary keyword (`_shared/libraries/meta-slice/meta-mapping.js`, field "target keyword" into `primary_keyword`), so a keyword comparison in `planViolations` reuses its existing `duplicates` helper.
- New: `test-verify` meta-content-coverage (render verify) fails exact duplicate titles/descriptions after build, too late for IA.
- Localization: no framework route does a localization mirror. The HR pass was a hand-written custom handoff in the consumer (`flexadur/.spec/workspaces/website/orchestrator/handoffs/2026-06-13T19-25-23Z__l3-croatian-seo-meta.json`, objective "CUSTOM LOCALIZATION MIRROR pass"). Report item 4 has no framework surface.
- Flexadur IA (`flexadur/.spec/.../ia/flexadur.md` Page Hierarchy): exact HR duplicates category/product "podloga protiv umora" (anti-fatigue) and "gumeni pod za štalu" (stable category vs cow-mat product). Guides add "vodič" to a category keyword. The keyword cell holds "HR / EN" in one column.
- `test-audit-deliverable/libraries/rules/architecture.md` "Tree Diagram Format" says 4 columns; contracts say 5. Stale, unrelated to keywords; recorded only.

## 2. Mechanism

Each page's keyword is derived alone from its own page-type template, and the templates for category, product and guide all start from the same noun. When a category is really one product, or a guide covers one category, the templates produce the same keyword by construction. No step holds a site-wide view of "which URL owns which query": IA has no ownership rule or check, meta planning inherits the keyword and its description templates repeat the same noun, and every later dedupe compares exact strings. One shared cause across IA and meta: no single ownership record per query.

## 3. Material forks

F1. Where does keyword ownership get decided? (a) ECOM-6 rewritten to assign by intent per page type (category = the application or broad commercial term, product = product name/spec, guide = informational "how to choose X", comparison = "A vs B"), plus one site-wide rule "each indexable URL owns one primary keyword no other URL shares, including a variant that differs only by a page-type word", stated once in `kit/contracts.md` keyword column rules for all scopes; the national library's copy points to it. (b) Only ECOM-6 changes. Pick (a): one rule, all scopes, fewer copies; local/national already distinct by geo or topic, so they gain nothing new to break. Risk: rule text in contracts read by every scope's writer; harmless because it states what quickref already calls Bad IA.

F2. Single-product category? (a) The category takes the broader application keyword ("pod za garažu") and the product its name/spec; ECOM-1c's "at least 3 products" advice is replaced by "a category exists only for a distinct shopping intent". (b) Drop the category; the product page owns the term. (c) Noindex the category. Pick (a): keeps real landing pages for application searches; (b) loses them, (c) keeps a thin page. Later invite: catalog growth fills the category; (a) needs no migration.

F3. Mechanical check, and where? (a) None; instructions only. (b) Exact normalized duplicate primary keyword (lowercase, Unicode diacritic fold, whitespace collapse, compare per language part of the cell) added to the existing `planViolations` in `meta-plan-summary.js`, which already parses `primary_keyword` and runs on every meta planning route and on any locale's meta-mapping. (c) New IA site-tree parser + check. (d) b and c. Pick (b): no new parser or part, attaches to the artifact every route writes, catches the two exact HR collisions on Flexadur, and a localized meta-mapping run gets it free. No suffix word list (signpost 4a). Blocks only as plan_violations already block, which is producer-reported, not a hook; making it hard-block is N4. Cost: IA itself is not checked; meta planning runs one phase later and is the first place keywords sit beside titles.

F4. Meta templates: CATEGORY and BUYING_GUIDE descriptions must state the page's own primary keyword and intent, not "Shop [category]" / "Find the best [product type]". Pick: rewrite those two rows to "[category primary keyword]" and "how to choose [guide topic]" frames. Same file only.

F5. Localization: Off route. No framework route; the check in F3b covers any meta-mapping a project writes.

F6. Built projects (6a): `framework:update` carries skill text; no built site migrates; Flexadur fixed by hand.

## 4. Pitfalls

- Bilingual keyword cell "hr / en": a check comparing whole cells misses HR-only collisions. Compare each part split on " / " (better-than-training: Flexadur IA, 2026-11-12).
- Diacritics: "garažni" vs "garazni" must collapse (NFKD fold).
- Plurals and inflection (Croatian cases) defeat exact checks; stays with the writer rule (signpost 4a).
- Homepage head term vs shop hub: Flexadur had both; the rule covers HOME and CUSTOM hubs too, not only CATEGORY/PRODUCT/GUIDE.
- Functional/secondary pages carry "-": skip empty and "-" in the check.
- Practitioner (Ahrefs keyword cannibalization guide; Aleyda Solis e-commerce keyword mapping): map one primary query per URL by intent; category = commercial broad, product = transactional specific, guide = informational. Not re-read this session; model-knowledge tier pending consultants' sources.

## 5. Split

One issue, two leaves, independent:
- keyword-intent: ECOM-6 intent rules, ownership rule in contracts.md, ECOM-1c rewrite, meta description templates. Model-facing text.
- keyword-duplicate-check: `planViolations` exact normalized primary-keyword duplicate (needs N4 yes).

## 6. Outside operations

None. Model-facing text change: proof by recorded run would need N1 (paid). Alternative: done-criterion proven on the existing schema-spine ecommerce producer recording only if its inputs change; otherwise the check (F3b) on the Flexadur meta-mapping as a known-bad fixture is the cheapest proof of the rule's effect.

## 7. Redundant

- National library's ownership rule duplicates the new contracts rule; replace with a pointer.
- ECOM-1c "at least 3 products" advice, contradicted by real small catalogs.
