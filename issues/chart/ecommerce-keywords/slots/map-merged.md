# Merged opening map, ecommerce-keywords

A's merge of map-A.md, map-B.md, map-C.md, map-D.md, 2026-11-12, HEAD 970a4c8d42. Slot tags name who wrote the line.

## Verified

- ECOM-6 builds each keyword from the page's own name and compares nothing; quickref cheat sheet and architecture-template-ecommerce repeat the patterns, the template gives Shop `shop [brand/category]` (A,B,C,D; template detail D).
- Checklist has "No duplicate URLs", no keyword item; contracts.md keyword column has no rule; `arch-create-ia/scripts/` is empty, no IA step runs a script (A,B,C,D; scripts C,D).
- "One primary keyword per page" lives in national-keyword-guide, which SKILL.md context_loading loads only for national subroutines (A,B,C,D; loading D). quickref Bad IA bullet is the only all-scope mention (A,B,C,D).
- Same per-page construction in other scopes: SAB-6 gives Service Area and SERVICE-AREA-COMBO the identical formula; NAT-B2C-4 resource can equal a solution name; one-location PLB homepage vs location page (B,C,D).
- ECOM-1c "at least 3 products" and ecommerce-ia-guide "merge or remove thin categories" already exist and were ignored; buying-guides ECOM-4a "avoid guides under 5 products" too (A,B,C,D; ECOM-4a C). The rule assumes 3-10 categories of 5-20 products and says nothing for an 11-product catalog (D).
- Meta: ecommerce-meta-tag-generation Input requires only template_type and page_name; `kit/planning-meta-mapping-template.md` says `Target Keyword | [from IA]` (B,C,D; template D). meta-plan-summary.js compares exact title/description; meta-mapping.js parses primary_keyword and nothing compares it (A,B,C,D). Description templates CATEGORY `Shop [category]` and BUYING_GUIDE `Find the best [product type]` restate the same noun (A).
- audit-merge.md is on the finalize route, which the e-commerce blueprint never runs; its Step 2 masks a collision by adding qualifiers (C mask, D route).
- write-content extract-unit-specs Step 2.5 takes primary/secondary keywords from meta-mapping, flattened to `seo.keywords[]` (B,C,D). Compositions page-planner reads the IA keyword (B); `write-content/scripts/map-unit-types.ts` parseIaRows reads the five columns (D).
- No framework localization route; the HR mirror was a custom consumer handoff from an orchestrator-written plan (A,B,C,D). The blueprint that ran was ecommerce-website (D).
- The parser returns 43 rows from Flexadur EN meta-mapping and 0 from HR, because HR renamed headers (`URL (hr canonical)`); verify discovery globs only `*/meta-mapping.md` (B,C).
- Flexadur keyword cell is a bilingual pair "HR / EN"; whole-cell exact compare finds 0 duplicates, per-language segments find 3 exact groups; the other 6 groups are suffix variants or intent overlap (A,B,C,D).
- test-audit-deliverable architecture rule still says 4 columns (A,D); recorded only.

## Mechanism

Every producer generates a page's keyword alone from that page's name and type, and no step holds all keywords side by side under one ownership rule; meta, writing and the ad hoc localization copy the IA cell (A,B,C,D). Exact title/description dedupe proves a different property (A,B,C,D).

## Options per fork

Q1 Where the rule lives. One ownership rule in contracts.md beside the keyword column, all scopes; per-scope steps keep example patterns (A,B,C,D). Proof limited to e-commerce, said so (D).

Q2 How ECOM-6 separates pages. State the query each type answers (category = the type or use shoppers browse, product = the item/spec, guide = the question, comparison = the choice) (A,B,C,D); write all keywords in one pass and re-read them as one list before finishing (B,C,D). Fixed patterns rejected: two types sharing a noun collide again (D).

Q3 Single-product category. A category exists only when it answers a query different from each of its products; otherwise the product sits under the parent and stays reachable from Shop (B,D; A agrees, framed as "distinct shopping intent"). Replace the "at least 3 products" count (A,D). C: keep the count, carry ECOM-1c and ECOM-4a into the checklist, merge as default, broader keyword only when a real broader intent exists. Noindex/canonical rejected (A,B,C,D).

Q4 Head term. Belongs to one of Home or Shop hub; SECONDARY pages carry `-` or their own navigational keyword (C,D; A pitfall).

Q5 Keyword cell. One primary phrase per cell (A,B,C,D). Bilingual: split on " / " and compare per segment (A,C); one keyword in one language per cell, localized rows carry their own phrase, multi-language as new intake (B,D). Intent column rejected; TYPE carries intent (C,D) / intent recorded in page definition, not the cell (B).

Q6 Meta inherits. ia_pages carries the keyword, Target Keyword copied verbatim, titles/descriptions built from the page's own keyword, a keyword change goes back to IA targeted route (A,B,C,D). Rewrite CATEGORY/BUYING_GUIDE description templates (A). Stable field names for locale files (B,C); parser accepting renamed headers rejected (B,C).

Q7 Mechanical check. Needed under 4a (A,B,C,D). Where: `planViolations` in meta-plan-summary.js, existing parser, runs on every meta write (A,C); at the IA artifact, run by the IA agent on full and targeted routes (B,D; D: one check only, meta copy makes a second a duplicate). Normalization: NFC, casefold, collapse whitespace, skip `-` (A,B,C,D); fold diacritics (A,D) vs keep (B,C); no suffix or stem lists (A,B,C,D).

Q8 Proof. One recorded arch-create-ia e-commerce run on a small catalog with one-product categories and guides, under N1 (B,C,D; A). Flexadur IA as free "before" fixture, anonymized under N6 (D). Check proven offline (A,B,C,D). Carry: framework:update ships text; a built IA changes at its next targeted run (B,D).

## Removal candidates

- national-keyword-guide "Keyword Cannibalization Prevention" → pointer (A,B,C,D).
- quickref "Keyword Format Cheat Sheet" restating formulas (B,C,D).
- product-page-guide Keyword Targeting "Category: [product type]" row (C).
- audit-merge Step 2 qualifier mask (C); off the e-commerce route (D).
- buying-guides "No duplicate topics across buying guides" (D).
- ECOM-1c count lines and ecommerce-ia-guide thin bullet (A,D) vs keep (C).

## Differences

- D1 Check location: meta summary (A,C) vs IA artifact (B,D).
- D2 Bilingual cell: split segments (A,C) vs one language per cell (B,D).
- D3 Diacritic folding: fold (A,D) vs keep (B,C).
- D4 Category count rule: replace with distinct-query rule (A,B,D) vs keep and enforce (C).
- D5 Split: 2 leaves (A,C) vs 3 with meta inheritance separate (B,D).
