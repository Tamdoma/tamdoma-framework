# Keyword ownership in the IA producer

## Question

Q1. Where does the "one indexable URL owns one primary keyword" rule live?
- 1a (recommended) Once, in `arch-create-ia/kit/contracts.md` beside the keyword column, for every scope. Each scope's assignment step keeps only its example patterns, and `libraries/national-keyword-guide.md` "Keyword Cannibalization Prevention" becomes a pointer to it.
- 1b Only in ECOM-6.

Q2. How does ECOM-6 separate a category, its product and its guide?
- 2a (recommended) It states the query each page type answers (category: the type or use shoppers browse; product: the item and its spec; guide: the buyer's question, such as "how to choose X"; comparison: the choice "A or B"), and the agent writes every page's keyword in one pass, then reads them as one list and fixes any two rows that claim the same query, including a variant that differs only by a page-type word ("X" vs "X guide", "shop X").
- 2b Fixed per-type patterns (the report's proposal).

Q3. What happens to a category with one product?
- 3a (recommended) A category page exists only when the agent can name a query it answers that differs from each of its products. Otherwise the product sits under the parent and stays reachable from Shop. This replaces the "at least 3 products" count in `subroutines/mapping/product-catalog.md` ECOM-1c and its Validation, and the "Thin categories with 1-2 products" bullet in `libraries/ecommerce-ia-guide.md`.
- 3b Keep the count and enforce it.
- 3c Noindex or canonical the category.

Q4. Who owns the site's head term?
- 4a (recommended) Exactly one of Home or the Shop hub, the agent's choice by which page answers the broad query. SECONDARY pages carry `-` or their own navigational keyword. `kit/architecture-template-ecommerce.md` drops the Shop keyword `shop [brand/category]`.
- 4b Home always.

Q5. What does e-commerce meta planning change?
- 5a (recommended) `test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md`: Input lists the IA primary keyword per page, Target Keyword is copied from the IA unchanged, and the CATEGORY and BUYING_GUIDE description formats build from the page's own keyword instead of `Shop [category]` / `Find the best [product type]`. A keyword change goes back to the IA targeted route.
- 5b No meta change.

### Carries

- Signposts 1a, 3a, 4a, 5a, 6a (issues/chart/form-delivery/forks/signposts.md Taken).
- Operator, 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Related: [keyword-check](keyword-check.md).

## Findings

Merged map and rebuttals: slots/map-merged.md, slots/rebuttal-{B,C,D}.md.

- Mechanism (A,B,C,D): each page's keyword comes from that page's own name and type pattern, and no step holds all keywords side by side under one rule. Meta copies the IA cell by template habit (`kit/planning-meta-mapping-template.md` `Target Keyword | [from IA]`), not by its Input contract (B,C,D).
- `arch-create-ia/SKILL.md` context_loading loads all seven libraries on `full` and `targeted/apply-change`, but the `ecommerce` route loads only `ecommerce-ia-guide.md` and `product-page-guide.md` (D; C's rebuttal claim that the national text was loaded is corrected). Observation: `bun .claude/skills/_shared/scripts/inject-context.ts arch-create-ia <scratch e-commerce handoff> --page 1..8`, repo 970a4c8d42, bun 1.4.4, local user (A), 2026-11-12: every page exit 0, the seven ecommerce subroutines resolved, `national-keyword-guide.md` never loaded; scratch handoff deleted; limits: context resolution only, no model session. The only ownership rule sat in a library the e-commerce route does not load, so the rule must be a step and a contract line every route reads.
- Same per-page construction outside e-commerce: SAB-6 gives Service Area and SERVICE-AREA-COMBO the same formula (B,C, D accepts). Proof stays e-commerce, stated (D).
- ECOM-1c "at least 3 products", its Validation line and ecommerce-ia-guide "merge or remove" already exist and were ignored; the count cannot be met by an 11-product catalog of use-based categories, and Flexadur's own repair kept the categories with broader keywords (A,B,C,D; INTAKE "Fix").
- Research: practitioner · Ahrefs "Keyword cannibalization" https://ahrefs.com/blog/keyword-cannibalization/ and "Keyword mapping" https://ahrefs.com/blog/keyword-mapping/, read 2026-11-12 by B, C, D · cannibalization is same intent, not same string, and one primary plus related secondaries belong on one page · made 2a an intent rule with a one-list re-read, not a pattern. Better-than-training · Google "Consolidate duplicate URLs" https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls, read 2026-11-12 (B,C,D) · canonical is for true duplicates, noindex removes the page from search · rejected 3c. Practitioner · Ahrefs e-commerce category pages (D) · categories take head and mid terms, products the long tail · supports 2a and 3a.
- Description templates CATEGORY `Shop [category]` and BUYING_GUIDE `Find the best [product type]` reproduce the overlap; Flexadur HR "Pronađite najbolje garažne podne ploče" is that template translated (A).
- `libraries/product-page-guide.md` "Keyword Targeting" row `Category: [product type]` tells a product page to target its category's query (C).
- `kit/quickref.md` "Keyword Format Cheat Sheet" restates each process file's formulas, including `shop [category]` and `buy [product]` (B,C,D). B would keep scope examples.
- `subroutines/mapping/buying-guides.md` "No duplicate topics across buying guides" is the only topic-level cross-row line and covers the two gym guides (C). D proposed removing it.
- The schema-spine recording `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce` names "any change to a planning subroutine" as its re-record trigger (recordings/README.md); 5a re-records it through the existing `scripts/capture.ts --stage producer-ecommerce` (A).

## Taken

A's picks, 2026-11-12, under full autopilot. Not operator words.

- Q1: 1a. Reason: one rule for a cross-page property every scope shares (signpost 3a, fewer copies); the only ownership rule sat in a library the e-commerce route does not load. Rejected 1b: leaves SAB-6's same-formula pair and future scopes on the class. Dissent: none.
- Q2: 2a. Reason: removes the cause, per-page generation, instead of patching patterns (signpost 4a keeps intent judgment with the producer). Rejected 2b: fixed patterns collide again when two types share a noun (D). Dissent: none.
- Q3: 3a. Reason: the count is a fixed threshold standing in for the real property (distinct query) and broke on a real small catalog; the operator's "functionality shouldn't be sacrificed" keeps use-based landing pages that answer real searches. Rejected 3b: forces dropping real landing pages or fake products; 3c: noindex removes the page from search and canonical is for duplicates. Dissent: B would allow an explicit navigation-only noindex page where justified; recorded, not adopted, because the rule already keeps the product reachable from Shop. C moved to 3a in rebuttal.
- Q4: 4a. Reason: one named owner, chosen by the page that answers the broad query; the template's `shop [brand/category]` rebuilds the Flexadur collision (D rebuttal R3). Rejected 4b: an unconditional homepage entitlement ignores sites whose shop hub answers the head query (B). Dissent: none.
- Q5: 5a, e-commerce planning file only. Reason: the keyword's copy becomes a contract instead of habit, and the two description formats that reproduced the overlap change. Local and national planning files carry no reported failure and keep their re-record cost at zero (signpost 1a). Rejected 5b: leaves the description templates restating another page's noun. Dissent: B, C would also write a stable field-name contract for locale meta files; D: the framework has no locale route, so no rule for an artifact with no producer. A sides with D; recorded under Off route. C (leaf review) would change all three planning files; not adopted for the same reason.

Binding decisions carried to leaves:
- Removals: national-keyword-guide "Keyword Cannibalization Prevention" becomes a pointer to the contracts rule; ECOM-1c count line, its Validation line and the ecommerce-ia-guide thin bullet are replaced by the 3a rule; product-page-guide `Category: [product type]` row removed; quickref "Keyword Format Cheat Sheet" removed with a pointer to the process files (C,D; B dissent: keep scope examples, not adopted because the process files keep them); architecture-template-ecommerce Shop keyword `shop [brand/category]` removed.
- Kept: buying-guides "No duplicate topics across buying guides" (C; D's removal not adopted, the exact keyword rule does not cover topic overlap).

Leaf review corrections (A, 2026-11-12, slots/leaf-review-{B,C,D}.md; final-shape check folded into this exchange):
- Contracts rule is scope-neutral; the Home-or-Shop head term moves to ECOM-6 (B). SAB-6 owned by keyword-intent: Service Area `[business type] [county] ([base location])`, combo `[specific service] [county] ([base location])`; no local recording (C, D).
- Shop row becomes `"[head term or the hub's own keyword]"` (C). product-catalog Validation treats a product directly under its parent as valid (B).
- The spine e-commerce IA fixture gains CATEGORY and BUYING_GUIDE rows and Cart `-`; criterion 2 checks Target Keyword equals the fixture tree cell and the two descriptions name their own keyword (B, C, D). Recordings run at a leaf revision holding every instruction change, revision recorded (D). Criterion 1 needs a BUYING-GUIDE and a SECONDARY row, its own fixture and scratch consumer path; the first granted session is the headless proof (C, D).
- Criterion 3 drops "only statement" (content-hub files also mention cannibalization) and lists diff-observable items (C, D). An inconclusive run cuts the criterion at the run limit (B, signpost 5a).
- Dissent: B wanted a carry-path proof on a built consumer (6a); not adopted, `framework:update` copies skill files wholesale and `test:factory-update` covers it.
