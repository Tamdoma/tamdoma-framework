# Review A: price-cell-evidence

Base: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071`. Reviewed head: `ea5adfcdcabf3480f3698980b3811dafeeb104a3`. Blind initial review; peer review unread.

## Diff scope

- `candidate-binding.js`: `PRICE_CELL` rewritten (8 lines) and `deriveRelations` cell search bounded to `cells.slice(1)` — both inside this leaf's owned region (ISSUE.md architecture: `PRICE_CELL` + `deriveRelations` only; `checkBinding`, `resolveRefTargets`, sibling/n1 code untouched, matching the heading-only-ref split).
- `composition-spine.test.ts`: +96 lines, five cases appended inside the existing stage-5 describe; no existing expectation changed.

## Criteria vs evidence

1. Unpriced rows produce no parts/findings — `unpriced spec-table rows` case covers digits-alone (`20,5 cm`, `1.4116`, `B5S`), digits-separated-from-code-by-words (`80 mm EUR certified`), currency in the label column (`| $50 | Repair |`), and a single-column model row. Asserts zero `table-row-part`, zero `price-of`, zero `checkBinding` findings. Gates 12/13 run this same `checkBinding` over the same `buildInventory` (check-candidate-bindings.js:62-63); `check-extracted-entries.js` `synthesize` consumes only `table-row-part`/`price-of` from that inventory and holds no price detector of its own (:338-415), so the no-parts result reaches the extracted-entry path.
2. Real currency still splits and crossed bindings fail — `currency-code and symbol-adjacent` asserts `.service`=cells[0], `.price`=matched cell, `price-of` per row across code and symbol forms; `crossed bindings over code-priced` mirrors the existing `$` crossed case. Existing price cases at :600-716 unchanged and passing.
3. Label-cell self-pair gone — same spec-table case: `B5S`/`1.4116` in `cells[0]` and a lone `| B5S |` row emit no parts.
4. `.price` ref on unpriced row fails loudly — unshared emits `unresolved-ref`; shared emits `n1-unresolved` with the `unbound-unit` assertion proving the ref dangles rather than resolving through an H3-slice side path. No resolver code changed, matching plan D3 and design pitfall C.

## Verification evidence (run-check citations from A's report, all on reviewed head)

- `check price-cell-cases-final: 0 .../check-price-cell-cases-final-1793873380465-2997014.log` — 5/5 criterion cases pass.
- `check composition-spine-final: 0 .../check-composition-spine-final-1793873383091-2998888.log` — 104/104.
- Red evidence on base: `check price-cell-cases: 1 .../check-price-cell-cases-1793873298447-2987661.log` (natural red: parts emitted, refs resolve); `check price-cell-deliberate-break: 1 .../check-price-cell-deliberate-break-1793873304283-2987931.log` (symbol-only break turns code cases red). Fail-before/pass-after satisfied.
- `akrogon verify` on `ea5adfcdca`: green (implement report, exempt command).
- `Test-Change:` trailer present on `ea5adfcdca` citing the added cases; trailer-only empty commit is the allowed exception.

## Regex audit (D1)

`/\d ?[$€£]|[$€£] ?\d|\b(?:EUR|USD|GBP|AUD|CAD|NZD|CHF|HRK) \d|\d \b(?:EUR|USD|GBP|AUD|CAD|NZD|CHF|HRK)\b/` — symbol adjacency both orders, code token bounded on the space-adjacent side (correctly rejects `50EUR`, `EUR50`, `EUR:50`), literal single space per locked correction (C F1). Verified against the locked contract; `1.4116`-style unadorned digits and `EUR`-alone cannot match.

## Docs

No `AREA.md` in the diff. Checked the docs describing candidate-binding behavior (`composition-validator.md` Gate 12/13 rules, `kit/contracts.md`, `page-composition.md`, `template-composition.md`, check-extracted-entries.js header): none names which cell makes a row priced, so no documented behavior changed and none goes stale.

## Lessons

No LESSONS.md line touched; none applied.

## Verdict

`ready`. No Fixes, no Nits, no operator actions. Criterion scenarios, exclusion discipline, trailer rule and verify receipt all satisfied; the accepted bare-numbers cost is the design's locked trade-off, not a defect.
