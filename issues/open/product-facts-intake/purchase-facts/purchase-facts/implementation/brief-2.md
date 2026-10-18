# Sub-brief 2: product-page writer contract and review-lane fact coverage (unit U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-facts-u2` (all paths below are relative to it)

## 1. Goal

Plan decisions D1, D3 (consumer side), D4, D5: the writer requires `inputs.purchase_facts` and `inputs.product_record_path`, states every `known` fact's `value` verbatim before `<!-- METADATA -->`, and the website copy-review lane checks each `known` fact against visible copy by meaning.

## 2. Acceptance criteria

1. `product-page.md` Step 1 required-fields list gains `inputs.purchase_facts` and `inputs.product_record_path`; the missing-field fail-fast text applies (`Missing inputs.purchase_facts` / `Missing inputs.product_record_path`). The `inputs` list in §Input gains both lines.
2. `product-page.md` instructs: every `purchase_facts` entry with `state: known` is stated in the page's visible copy before `<!-- METADATA -->`, using the entry's `value` verbatim (the record text is the sanctioned statement of the fact; sentence framing is the writer's). `not_applicable` entries are never surfaced as copy claims.
3. `contracts.md` ecommerce `inputs:` block gains `purchase_facts` and `product_record_path` with the same one-line shape as the spec template (three facts; `known` carries `value`+`source`, `not_applicable` carries `reason`), plus the prep-failure line: a product in scope with no record or an absent fact is a `status: failed` spec (`PRODUCT_RECORD_MISSING`, `PURCHASE_FACT_MISSING`), parallel to the `LEGAL_SOURCE_EMPTY` line style.
4. `lanes/website.md` gains `inputs.purchase_facts` in the Facts input line and a process step (after step 6): for each product page, compare every `known` purchase-fact entry against the visible copy before `<!-- METADATA -->` by meaning — an omitted fact is a `record`-lens edit inserting the record's `value` wording; a contradicting passage is a `record`-lens edit corrected to the record's `value`; equivalent wording passes untouched. `not_applicable` entries require nothing. The `## Edits` `source` column cites the unit spec's `inputs.product_record_path`.
5. No wording anywhere makes `value` a suggestion or invites paraphrase; no change to approved-text, title, or METADATA byte-identity rules.

## 3. Read-first list

- `.claude/skills/write-content/subroutines/units/product-page.md` — required-fields check `:139-165`, Input list `:103-135`, Forbidden Reads `:82-90`, METADATA step `:330-340`.
- `.claude/skills/write-content/kit/contracts.md` — spec field schema `:64-96`, ecommerce inputs block (search `product_name`), `LEGAL_SOURCE_EMPTY` precedent near `:227`.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` — whole file (short); Facts line and steps 5-6.
- `.claude/skills/write-review-copy/SKILL.md` — Step 4 lens wording `:116-135`, `## Edits` table shape in `:150-170`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — minimal-diff rules.

## 4. Change list and needed interfaces

Files owned (only these):
- `.claude/skills/write-content/subroutines/units/product-page.md`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`

Interfaces the docs consume (already decided; other units own the machinery):
- `inputs.purchase_facts`: `{sale_quantity, storage_handling, bundle_fulfilment}` each `{state: known|not_applicable, value|reason, source?}`.
- `inputs.product_record_path`: repo-rooted `/.spec/shared/business/products/sample-products/<slug>.md`.
- Prep emits `status: failed` specs with reasons `PRODUCT_RECORD_MISSING`/`PURCHASE_FACT_MISSING`/`PURCHASE_FACT_MISMATCH`; a failed spec carries no `purchase_facts`.

## 5. Do-not, reasons and exceptions

- Do not touch `extract-unit-specs.md`, the blueprint, any script, fixture or recording — other units own them.
- Do not weaken the fail-fast contract: the writer must not read the product record itself (Forbidden Reads keeps `Product catalog` out); facts arrive only through the spec. Exception: none.
- Do not add `not_applicable` handling to copy — those entries are record-internal; surfacing them would invent claims. Exception: none.
- Do not make the review step a verbatim-matching rule on the page: review judges by meaning, and a page that rewords the fact passes. The verbatim rule binds the writer's insertion and the review's repair text, not the page's existing wording. Confusing these two is the main error mode; if you cannot express both, return a mismatch.
- Do not modify `## Edits` table columns or `check-review-edit.ts` expectations.

Reasons restated: the writer contract carries criterion 4, the lane step carries criterion 5, and keeping the record out of the writer's reads is the spec-first invariant this leaf extends. The exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. `product-page.md` Input section (criterion 1): add both `inputs.` lines after `inputs.product_price`-area entries.
2. `product-page.md` Step 1 YAML required list (criterion 1) and its fail-fast line stays generic.
3. `product-page.md` one new sentence-level instruction in the writing steps (a good home is beside the specifications/features steps, criteria 2): the verbatim-`value` rule and the `not_applicable` silence rule.
4. `contracts.md` ecommerce inputs block (criterion 3): two lines of field schema plus the prep-failure sentence under the block (match the `LEGAL_SOURCE_EMPTY` line's style and placement).
5. `lanes/website.md` Facts input line: append `inputs.purchase_facts` for product pages.
6. `lanes/website.md` new numbered step after step 6 (criterion 4): the three-outcome comparison (omit→insert `value`, contradict→correct to `value`, equivalent→pass) with the `record` lens and the `source` column citing `inputs.product_record_path`.

Advisory size: 3 files, under 14 turns.

## 7. Commands

No targeted test command exists for this unit — the recordings that exercise it are re-captured in a later wave. Run nothing; do not chase reds in `capture-purchase-facts.test.ts` (several belong to other units).

## 8. Done-when, evidence and report

One commit touching only the three owned files, conventional `feat(writing): …`/`docs(…)` message matching repo style, no `Test-Change:` trailer (none of these paths is test-matched). Report the four lines below plus your commit ID and a short quote of the new lane step.

Changed files and reasons: <paths and why>
Tests run: <none — recording-dependent>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
