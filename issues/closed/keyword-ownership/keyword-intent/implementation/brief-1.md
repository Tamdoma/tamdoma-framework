# Brief 1: arch-create-ia keyword ownership instructions (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/keyword-intent-u1`. All paths below are relative to it. Prerequisite already landed: test commit `4ed9ec926e`. Owned paths: only the 13 files in section 4. Shared test resource: none.

## 1. Goal

Plan decisions D1-D9: one keyword ownership rule for every IA scope, intent-based e-commerce keywords, a category page only when it answers its own query, removed per-page keyword formulas, and a distinct SAB Service Area formula.

## 2. Numbered acceptance criteria

1. Every criterion 3 case of `.claude/hooks/tests/keyword-intent.test.ts` that reads arch-create-ia files passes: minimum product count, `shop [...]` keyword, product-targets-category row, cheat sheet, SAB `[service]` formula, national pointer. (The test's meta-file case belongs to another worker and stays red here.)
2. The new text says exactly what section 4 gives, in plain words. No other file changes.
3. `bun test --isolate ./.claude/hooks/tests/map-unit-types.test.ts` still passes (it parses the architecture templates).

## 3. Read-first list

- Each file in section 4, the whole file, before editing it.
- `/home/ivan/.akrogon/releases/d44920b8d45e0713450b374d9f0ec18bce5a2112/skills/implement-issue/ponytail.md`
- `kit/contracts.md` "Site Tree Format Specification" (the 5-column line `[emoji] Page Name | /url/ | TYPE | pageType | "keyword"`).

## 4. Change list (all under `.claude/skills/arch-create-ia/`)

1. `kit/contracts.md`: insert directly after the fenced format line block under `## Site Tree Format Specification` (before `### pageType Values`):

   ```
   ### Keyword Ownership

   - Each indexable URL owns one primary keyword that no other URL holds. A variant that differs only by a page-type word ("X" vs "X guide", "shop X", "buy X") is the same keyword.
   - A noindex page carries `-`.
   - Write every page's keyword in one pass. Then read all keywords as one list and fix any two rows that claim the same query: give the query to the page that answers it, and give the other page the query it answers itself.
   ```

2. `kit/process-ecommerce.md`:
   - Replace the whole body of `### ECOM-6. Assign Target Keywords` (the six bullets) with:

     ```
     Follow Keyword Ownership in `kit/contracts.md`. Give each page the query it answers:

     - Category pages: the product type or use shoppers browse ("dutch ovens", "camping cookware").
     - Product pages: the item and its spec ("7 qt cast iron dutch oven").
     - Buying guide pages: the buyer's question ("how to choose a cast iron skillet").
     - Comparison pages: the choice ("enameled vs bare cast iron dutch oven").
     - Collection pages: the theme the collection gathers.
     - Head term: the store's broad query belongs to exactly one of Home or the Shop hub, whichever page answers the broad query. The other page takes its own keyword.
     - SECONDARY pages carry `-` or their own navigational keyword ("[brand] shipping policy").
     - FUNCTIONAL pages carry `-`.
     ```
   - In `## Validation Checklist — E-commerce Scope`, add after the `### Catalog Structure` group a new group:

     ```
     ### Keywords
     - [ ] Read all keywords as one list: no two indexable rows claim the same query or a page-type variant of it
     ```
   - Replace the checklist line `- [ ] Category pages exist for every level of the hierarchy` with `- [ ] Every category page answers a query that differs from each of its products; a product without such a category sits directly under its parent and is reachable from Shop`.
   - Replace the Bad-architecture bullet `- Products orphaned from category pages` with `- Products unreachable from Shop`.

3. `subroutines/mapping/product-catalog.md`:
   - ECOM-1c: replace `- Each category should contain at least 3 products (avoid single-product categories)` with `- Create a category page only when you can name a query it answers that differs from each of its products. Otherwise place the product directly under its parent (department or Shop) and keep it reachable from Shop.`
   - ECOM-1c example tree: drop the ` (5-20 products)` suffixes; ECOM-1d example tree: drop the ` (5-15 products)` suffixes. Keep ECOM-1d's "Only add subcategories where a category has 15+ products".
   - ECOM-1e: heading `### ECOM-1e: Assign Products to Parents`; first line `Assign each product to exactly one parent (category, subcategory, department or Shop):`.
   - Validation: `- [ ] Every product assigned to exactly one category/subcategory` becomes `- [ ] Every product assigned to exactly one parent (category, subcategory, department or Shop)`; `- [ ] No orphaned products (products without a category)` becomes `- [ ] No orphaned products: a product directly under its parent is valid when it is reachable from Shop`; `- [ ] Categories contain at least 3 products each` becomes `- [ ] Every category answers a query that differs from each of its products`.

4. `libraries/ecommerce-ia-guide.md`: replace `- Thin categories with 1-2 products (merge or remove)` with `- A category whose query is the same as its only product's (place the product directly under the parent instead)`.

5. `libraries/product-page-guide.md`: delete the `| **Category** | \`[product type]\` | ... |` row from the "Keyword Targeting" table.

6. `kit/quickref.md`: delete the whole `## Keyword Format Cheat Sheet` section (heading and table) and put in its place:

   ```
   ## Keyword Patterns

   Each scope's keyword patterns live in its process file (`kit/process-local.md`, `kit/process-national.md`, `kit/process-ecommerce.md`). Every scope follows Keyword Ownership in `kit/contracts.md`.
   ```

7. `libraries/national-keyword-guide.md`: replace the body of `## Keyword Cannibalization Prevention` (the `### The Problem`, `### Prevention Rules` and `### Detection` subsections, up to the next `## ` heading) with one line: `See Keyword Ownership in \`kit/contracts.md\`. It applies to every scope.`

8. `kit/architecture-template-ecommerce.md`: the Shop row keyword `"shop [brand/category]"` becomes `"[head term or the hub's own keyword]"`. Nothing else.

9. `subroutines/output/site-tree-diagram.md` E-commerce Example: Home keyword `"outdoor gear shop"` becomes `"outdoor gear"`; Shop keyword `"shop outdoor gear"` becomes `"camping and hiking gear"`.

10. `kit/process-local.md` SAB-6: `- Service Area pages: \`[service] [county] ([base location])\`` becomes `- Service Area pages: \`[business type] [county] ([base location])\`` (keep the "plumber Somerset County (Franklin Township)" example); `- SERVICE-AREA-COMBO: \`[service] [county] ([base location])\`` becomes `- SERVICE-AREA-COMBO: \`[specific service] [county] ([base location])\`` followed by an indented example line `  - Example: "drain cleaning Somerset County (Franklin Township)"`.

11. `subroutines/mapping/sab-service-areas.md` "Keyword Assignment": the same two changes as item 10.

12. `kit/architecture-template-service-area-business.md`: `**Keyword Format:** \`[service] [county] ([base location])\`` becomes `**Keyword Format:** \`[business type] [county] ([base location])\``; the two SERVICE-AREA rows' keyword `"[service] [county] ([base])"` becomes `"[business type] [county] ([base])"`.

13. `libraries/geo-hierarchy-guide.md` "Keyword Format": `` `[service] [county] ([base location])` `` becomes `` `[business type] [county] ([base location])` ``; the example "HVAC repair Morris County (Morristown)" becomes "HVAC contractor Morris County (Morristown)".

## 5. Do-not, reasons and exceptions

- Do not edit any other file, including `kit/process-ecommerce-addon.md`, `subroutines/mapping/buying-guides.md`, `libraries/content-hub-guide.md`, `subroutines/mapping/content-hub.md`, local/national process steps other than SAB-6: the design keeps them.
- Do not edit or add any test: the planned test is A's. A test that stays red for an arch-create-ia reason after your edits is a mismatch you return with the failing output.
- Do not reword surrounding text or fix unrelated issues: minimal diff keeps review on the decision.
- Exception for all three: a revised brief from A.

Reasons restated: the design locks the scope; tests are locked after planning; unrelated edits hide the change. Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Apply items 1-13, each after reading its file.
3. Run the commands in section 7; all named cases green.
4. Commit once: `docs(arch-create-ia): one keyword per URL and intent-based e-commerce keywords`. No co-author line.

Advisory size: 13 files, under 50 turns.

## 7. Commands

- `akrogon run-check --name u1-c3 -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts -t "criterion 3"` (expect every case green except "e-commerce meta planning lists the IA keyword and drops the old formats", owned by brief 2)
- `akrogon run-check --name u1-map -- bun test --isolate ./.claude/hooks/tests/map-unit-types.test.ts`

## 8. Done-when, evidence and report

Done when items 1-13 are committed and section 7 commands show the expected results. Paste the `check <label>: <exit> <path>` lines and short excerpts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
