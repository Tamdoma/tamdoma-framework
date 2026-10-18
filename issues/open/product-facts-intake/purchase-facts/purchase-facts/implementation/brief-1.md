# Sub-brief 1: purchase-facts intake, prep admission and spec carriage (unit U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-facts-u1` (all paths below are relative to it)

## 1. Goal

Plan decisions D1, D3, D6: the ecommerce blueprint asks for and documents `purchase_facts`, and `extract-unit-specs.md` makes prep the admission point that carries the record block into the unit spec, stops products missing record or fact, and runs the shared validator on each product spec.

## 2. Acceptance criteria

1. `ecommerce-website.md` Phase 1 "Required information" names `sale_quantity`, `storage_handling` and `bundle_fulfilment` and states they are required for every product the run authors or revises (the literal phrase "every product" appears), not only the 2-3 samples. It carries the three intake rules verbatim in meaning: an absent fact is unknown, never `not_applicable`; a single item is a known quantity of one; shelf-stable does not prove no handling constraint.
2. The blueprint documents, anywhere in the file, the finished-store update: the product record under `business/products/` is edited first, then the selected-page rewrite (`rewrite_unit_ids` prep → `batch-lane.ts rewrite` → `sync`) runs for exactly the affected product pages. The words "source-first" or "record ... before" and "rewrite_unit_ids" or "selected-page rewrite" appear. No backfill requirement.
3. The Phase 0 folder-structure comment for `products/sample-products/[product-slug].md` notes the `purchase_facts` frontmatter block (three facts; `known` value+source or `not_applicable` reason).
4. `extract-unit-specs.md` ecommerce spec template shows `inputs.purchase_facts` (the record's block verbatim) and `inputs.product_record_path` (repo-rooted `/.spec/shared/business/products/sample-products/<slug>.md`, `legal_source_path` precedent).
5. `extract-unit-specs.md` documents the admission rule: for each product page unit, the record at `<business_data_path>products/sample-products/<unit_id>.md` must exist. No record → spec written with `status: failed`, `reason: PRODUCT_RECORD_MISSING <unit_id>: <guided question>` (naming product and the intake question), staying in `_batch-assignments.candidate.yaml` and the manifest per the `LEGAL_SOURCE_EMPTY` precedent (Step 2.8 pattern). Record present but a fact key absent, or a `known` entry without `value` → `status: failed`, `reason: PURCHASE_FACT_MISSING <unit_id> <fact>: <guided question>`. `not_applicable` with a `reason` passes; a `known` entry requires `value` and `source`.
6. `extract-unit-specs.md` instructs prep to run `bun .claude/skills/write-content/scripts/check-purchase-facts.ts <spec> <record>` per emitted product spec; a nonzero exit writes that spec `status: failed`, `reason: PURCHASE_FACT_MISMATCH` and the unit joins the Step 7 `PREP-FAILED UNITS` block. A failed spec carries no `purchase_facts`/`product_record_path` fields.
7. `purchase_facts` is not added to the Step 6.5 depth-field table (it is never a depth field; `null` convention unchanged).

## 3. Read-first list

- `.claude/workspaces/website/blueprints/ecommerce-website.md` — folder structure `:600-620`, Phase 1 info gathering `:636-660`, Handoff Notes `:1592-1615`.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Step 2 read list `:163-195`, `LEGAL_SOURCE_EMPTY` precedent `:290-310`, ecommerce spec template `:556-650`, Step 6.5 table `:733-753`, Step 7 `PREP-FAILED UNITS` `:795-810`.
- `.claude/workflow/orchestrator/parallel.md` — §Selected-page rewrite `:99-109` (mechanism names to cite).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — minimal-diff rules.

## 4. Change list and needed interfaces

Files owned (only these):
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`

Spec block shape to document (both docs use it):

```yaml
inputs:
  purchase_facts:            # copied verbatim from the record's frontmatter
    sale_quantity:    { state: known|not_applicable, value|reason, source? }
    storage_handling: { state: known|not_applicable, value|reason, source? }
    bundle_fulfilment:{ state: known|not_applicable, value|reason, source? }
  product_record_path: "/.spec/shared/business/products/sample-products/<slug>.md"
```

Validator interface (already decided; another unit writes the script):
`bun .claude/skills/write-content/scripts/check-purchase-facts.ts <spec.yaml> <record.md>` → exit 0 match, exit 1 one line per dropped/changed fact key (`<fact>: spec=<…> record=<…>`), exit 2 usage. Prep treats nonzero as `PURCHASE_FACT_MISMATCH`.

## 5. Do-not, reasons and exceptions

- Do not touch `check-writing-pages.ts`, any capture script, any fixture or recording — other units own them.
- Do not change locked intake semantics: `purchase_facts` is one per-product block, never a second catalog, never a stored `unknown` state, never a checkpoint refusal at info-gathering. Exception: none; if the docs make these unexpressible, return a mismatch.
- Do not require backfill for finished stores — the design explicitly excludes it.
- Do not make `purchase_facts` a depth field, an `area_facts` entry, or optional-with-warning — it is admission data.
- If any planned edit conflicts with real file content, return a mismatch with evidence instead of changing scope.

Reasons restated: the leaf's whole sensor chain is record → prep admission → spec → writer/review; weakening any link breaks done-criteria 1-3 and 6. The exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. Blueprint folder-structure comment (criterion 3).
2. Blueprint "Required information" block (criterion 1): one bullet naming the three kebab-case facts, the every-product census phrase, and the three rules.
3. Blueprint finished-store note (criterion 2): add a numbered item under "## Handoff Notes" — "Product-record update for a finished store is source-first: edit `business/products/<area>/<slug>.md` first, then run the selected-page rewrite (`rewrite_unit_ids` prep → `batch-lane.ts rewrite` → `sync`) for exactly the affected product pages. No backfill." or tighter equivalent.
4. `extract-unit-specs.md` Step 2 ecommerce read list (criterion 5 setup): add the product-record read (`products/sample-products/<slug>.md` per PRODUCT unit) so the facts reach the spec.
5. Ecommerce spec template (criterion 4): add the two `inputs` fields to the product block with the comment `purchase_facts: copied verbatim from the product record; never a depth field`.
6. Admission + validator text (criteria 5, 6): one compact block in/near the ecommerce template or Step 2.8's neighbor, modeled on the `LEGAL_SOURCE_EMPTY` paragraph, naming both reason codes, the field-omission rule for failed specs, and the validator call per product spec.

Advisory size: 2 files, under 12 turns. Both are doc edits; the only risk is losing the test's literal strings — `sale_quantity`, `storage_handling`, `bundle_fulfilment`, "every product", "rewrite_unit_ids"/"selected-page rewrite", "source-first"/"record … before".

## 7. Commands

Setup first (once, serialized):
```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```

Targeted proof — the blueprint contract tests must go green for your text; all other tests in the file stay red until later waves land, do not chase them:
```bash
bun test .claude/hooks/tests/capture-purchase-facts.test.ts -t blueprint
```
Expect: the two `blueprint contract` tests pass.

## 8. Done-when, evidence and report

Blueprint tests green on your commit; a single commit touching only the two owned files, conventional message `feat(writing): …` or `docs(…)` matching repo style, no `Test-Change:` trailer needed (neither file is test-matched). Report the four lines below plus your commit ID and the pasted `bun test -t blueprint` result. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` — cite the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
