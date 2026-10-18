# Worker brief 3: ecommerce fixture inputs (U3)

## 1. Goal

Author the `ecommerce` fixture tree under `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/` (plan D2, D3, D10): a small invented online store `granite-run-supply` with product records carrying `purchase_facts` blocks, plus IA, meta mapping, wireframes, record variants, a page variant and a broken fixture for the pre-launch gate.

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-capture-u3` (paths relative). Commit only your owned files: everything under `ecommerce/` except the recording dirs `good/`, `missing-record/`, `missing-fact/`, `omit-fact/` (later units write those).

## 2. Numbered acceptance criteria

1. The tree exists exactly: `README.md`; `business/{business/info.md, brand/voice.md, products/catalog-overview.md, products/sample-products/{pantry-pack,cooler-tote,camp-kit}.md, voc/research.md}`; `inputs/{ia/ia.md, meta-mapping.md, writer-objective.md, wireframes/{category.md,product.md}}`; `records/missing-record/` and `records/missing-fact/` each a complete `products/` tree; `pages/omit-fact/pantry-pack.md`; `broken/` = the complete fixture minus `business/products/catalog-overview.md`.
2. `ia/ia.md` frontmatter `skill: arch-create-ia`, `project: granite-run-supply`, `business_type: ECOMMERCE`; page inventory = `Category | /categories/camp-kitchen/ | CATEGORY | CATEGORY | "..."` plus three PRODUCT rows `/products/{pantry-pack,cooler-tote,camp-kit}/`. Mark `<!-- FIXTURE: invented ... -->` like the website fixture does.
3. `meta-mapping.md` mirrors `website/inputs/meta-mapping.md` shape (same header/table), one row per IA route.
4. `wireframes/product.md` `template-type: PRODUCT` with section list `[product-title, product-description, specifications, cta]`; `wireframes/category.md` `template-type: CATEGORY` with `[hero, category-intro, product-guide, cta]`; both carry "Section Contracts" lines like the existing wireframes.
5. `catalog-overview.md` lists the three products with their `sample-products/<slug>.md` paths (a markdown table or list is fine).
6. Each `sample-products/*.md` frontmatter carries `purchase_facts` in this exact shape:
   ```yaml
   purchase_facts:
     sale_quantity:
       state: known
       value: "case of 24 pouches"
       source: "supplier spec sheet 2026-09"
     storage_handling:
       state: not_applicable
       reason: "ambient dry goods; supplier declares no storage constraint"
     bundle_fulfilment:
       state: not_applicable
       reason: "single item, no bundle components"
   ```
   Values: pantry-pack `sale_quantity` known `"case of 24 pouches"`; cooler-tote `storage_handling` known `"store at 4-8 °C"`; camp-kit `bundle_fulfilment` known `"frame ships in a second parcel"`; each record keeps all three keys, the unused two as `not_applicable` with a reason. Each file's body has normal product prose (name, category, description, features, price).
7. `records/missing-record/` = `products/` with `catalog-overview.md` listing all three but only `sample-products/{cooler-tote,camp-kit}.md` (pantry-pack's record file absent). `records/missing-fact/` = `products/` where `pantry-pack.md` lacks the `sale_quantity` entry (the other two keys present).
8. `pages/omit-fact/pantry-pack.md` is a full product page: `---` frontmatter block (`page_type: product`, `slug: pantry-pack`, `route: /products/pantry-pack/`, plus a `title`), `<!-- section: product-title -->`, `<!-- section: product-description -->`, `<!-- section: specifications -->`, `<!-- section: cta -->`, and exactly one `<!-- METADATA -->` after the last section, with a metadata block after it. Its body prose must NOT contain the string `24 pouches` or any pack-quantity claim (this is the planted omission).
9. `broken/` is a copy of the fixture (`business/` + `inputs/` + `README` optional) with `business/products/` present but `catalog-overview.md` absent.
10. `README.md` follows `website/README.md` shape: fixture description (invented store, never publish), tree legend, recapture commands:
    ```bash
    bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce
    bun ... --case ecommerce --records missing-record --prep-only
    bun ... --case ecommerce --records missing-fact --prep-only
    bun ... --case ecommerce --page-variant omit-fact
    bun ... --case ecommerce --fixture broken
    ```

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/website/business/` + `website/inputs/` — mirror shape and FIXTURE comments.
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md` — README pattern.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` lines 600-625 — products folder contract.
- `skill-file: /home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/` — every file under it except case recording dirs.

Facts the content needs: store `granite-run-supply` (ECOMMERCE, online camp-kitchen gear store, DTC, no physical retail); business/info.md short identity block like the PT fixture; brand/voice.md a short voice; voc/research.md 2-3 invented quotes with `source_tag: client`; writer-objective.md mirrors website's.

## 5. Do-not, reasons and exceptions

- Do NOT create recording dirs (`good/`, `missing-record/`, `missing-fact/`, `omit-fact/` at `ecommerce/` root level) — those are live-run outputs owned by wave 2.
- Do NOT write tests or scripts; do NOT run the capture driver.
- Do NOT add `purchase_facts` to `website/` records or touch any file outside `ecommerce/`.
- Do NOT make `records/<variant>` diffs-only — they are complete `products/` trees, the driver copies the dir wholesale.
- Reasons: disjoint ownership and the driver's copy contract; exceptions only via a revised brief from A.

## 6. Ordered steps

1. `business/` files (info, voice, voc, catalog-overview, three product records).
2. `inputs/` files (ia, meta-mapping, writer-objective, two wireframes).
3. `records/missing-record/` and `records/missing-fact/` products trees.
4. `pages/omit-fact/pantry-pack.md`.
5. `broken/` (copy fixture, delete `business/products/catalog-overview.md`).
6. `README.md`.
7. `find ecommerce -type f | sort` pasted in report; commit.

Advisory size: ~25 files (mostly copies), under ~30 turns.

## 7. Commands

- `find .claude/hooks/tests/fixtures/client-voice-spine/ecommerce -type f | sort`
- `grep -L '24 pouches' .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/pages/omit-fact/pantry-pack.md` (must print the file)
- `test ! -f .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/broken/business/products/catalog-overview.md`

## 8. Done-when, evidence and report

- Tree per criterion 1, contents per 2-10, commit id returned.
- Report with the four fill-in lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
