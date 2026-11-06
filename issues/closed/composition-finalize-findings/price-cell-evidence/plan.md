# Plan: price-cell-evidence

## Decisions

- D1. Replace `PRICE_CELL` (`const PRICE_CELL = /(?:\d|[$€£])/;` at candidate-binding.js:73) with a currency-evidence pattern per the locked 2a contract: a digit run immediately beside `$`, `€` or `£` allowing one space (`/\d ?[$€£]|[$€£] ?\d/`), or a standalone token from `EUR, USD, GBP, AUD, CAD, NZD, CHF, HRK` beside a digit run allowing one space (`/\b(EUR|USD|GBP|AUD|CAD|NZD|CHF|HRK)\b \d|\d \b(EUR|USD|GBP|AUD|CAD|NZD|CHF|HRK)\b/` — one merged regex). "Immediately before or after, allowing one space" is read as a literal single space: `50 USD` and `USD 50` count; `EUR:50` and `50 EUR mm` do not. `EUR` alone (no adjacent digits) does not count; `50EUR` does not count (word boundary). Codes are case-sensitive per the locked token list.
- D2. In `deriveRelations`, the price cell search scans `unit.cells.slice(1)` instead of `unit.cells` — the first cell is never the price cell (locked 2a). `.service` stays `cells[0]`; `.price` stays the first matched non-label cell. No exception lists, no header-word lists.
- D3. Criterion 4 needs no resolver change: `resolveRefTargets` already returns `missing` for a `frag` matching no unit, `checkBinding` already emits `unresolved-ref`, and the shared-source path already emits `n1-unresolved` when a sibling binding shares or refs the source. Pin the behavior with tests only. Design pitfall C (a `.price` ref on a non-price row now dangles) is the intended correct failure.
- D4. New cases land in `.claude/hooks/tests/composition-spine.test.ts` inside the existing `stage 5: candidate-binding function check` describe, which already mirrors the Gate 12 call shape (`buildInventory` + `checkBinding` per page). No new fixture files, no new test file.
- D5. No doc edits: `composition-validator.md` (Gate 12/13 rules list), `kit/contracts.md`, `page-composition.md`, `template-composition.md` and `check-extracted-entries.js` header never describe which cell makes a row priced, so nothing goes stale. Verified by grep for `price`, `price-of`, `table-row-part`, `.service` over those files.
- D6. Shared-file discipline: edit only `PRICE_CELL` and the `table-row` branch of `deriveRelations` in candidate-binding.js (leaf architecture, issue ISSUE.md). `checkBinding`, sibling resolution and N:1 checks are heading-only-ref's region; untouched.

## Read-first

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — owned surface; `PRICE_CELL`, `deriveRelations`, `checkBinding` n1/unresolved blocks.
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `parseRef`, `resolveRefTargets` (missing-frag → dangling), `resolvePropValue`. Read to confirm D3; not edited.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — `synthesize` rowsWithParts/pricePartner (lines ~338-415): consumes only `table-row-part` units and `price-of` relations from the shared inventory; has no price detector of its own.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — the CLI Gates 12/13 run; same `checkBinding`, same inventory.
- `.claude/hooks/tests/composition-spine.test.ts` — existing price cases at :600-716 are the pattern to follow and the regression net.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 12/13 rules (verified: no price-cell text).

## Needed interfaces

No new interfaces. Changed: `PRICE_CELL` constant (module-private). Unchanged consumers: `checkBinding` price-of crossing rule, `check-extracted-entries.js` `synthesize`, `resolveRefTargets`.

## Checklist

### Wave 1 — serial-solo (one unit; A implements directly, no workers)

- [ ] `.claude/hooks/tests/composition-spine.test.ts` — add the five cases under Proof mapping inside `stage 5` describe. Commit first, alone, before product code.
- [ ] `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — D1 regex + D2 `slice(1)`; make the five cases green and keep the existing price cases green.

Docs checklist: no agent or human doc describes the priced-row rule (`composition-validator.md`, `kit/contracts.md`, `page-composition.md`, `template-composition.md`, check-extracted-entries.js header all verified) — one line, no doc touched.

## Proof mapping

Runner semantics: `bun test` needs a `./`-prefixed path or it name-filters to zero tests (lesson 2026-09-13); `-t` filters by test name.

### Criterion 1 — numbers without currency produce no price parts and no price findings

Test `unpriced spec-table rows produce no price parts or price findings` (new, red on base):

- Boundary: `buildInventory` + `checkBinding` (the library Gates 12/13 and `check-extracted-entries.js` share).
- Markdown: `| Property | Value |\n| --- | --- |\n| Length | 20,5 cm |\n| Steel | 1.4116 |\n| Model | B5S |\n| Head | $50 |` — digits with no currency, digits separated from a code by other words (`80 mm EUR certified` folded in as one row), and a leading symbol cell. 
- Assert: zero `table-row-part` units, zero `price-of` relations in the inventory; `checkBinding({ props: { table: { ref: 'specs' } }, shown: ['table'] }, ...)` → `[]`.
- Extracted-entry coverage: `synthesize` reads only `table-row-part` units/`price-of` relations (verified at check-extracted-entries.js:338-415); it holds no price detector, so zero emitted parts makes its findings impossible. The construct needed is absent from the inventory both consumers share — no second code path exists to re-derive it.
- Size: seconds. Rerun trigger: any change to `PRICE_CELL`, `deriveRelations`, or `parseSourceUnits` cell splitting.
- Condition checks (D1/D2 trace): the criterion is reachable-broken by a `PRICE_CELL` matching digits alone or digits separated from currency by other words, and by a price-cell search that includes `cells[0]`. Cases: the digit rows and `80 mm EUR certified` row above fail (parts emitted) under the first violation, shown by the natural red below; the `| Head | $50 |` row fails under the second, shown by D2's `cells.find` violation which is the current base code — `cells.find` sees `cells[0]` — so the same natural red covers it (one row asserting `B5S`-style label + a `$50` label cell covers both).

Red evidence (record at run time below).

### Criterion 2 — real currency still yields parts and crossed bindings still fail

Test `currency-code and symbol-adjacent rows yield service and price parts` (new):

- Inventory over `| Service | Price |\n| --- | --- |\n| Repair | 50 EUR |\n| Replace | $100 |`. Assert each row emits `.service` (= `cells[0]`) and `.price` (= the currency cell) `table-row-part` units plus a same-row `price-of` relation.

Test `crossed bindings over code-priced rows fail broken-relation` (new):

- Same inventory; binding `svc1→row2.service`, `price1→row3.price`, `svc2→row3.service`, `price2→row2.price` asserts `broken-relation` on `table-row-3.price` and `table-row-2.price` (mirrors the existing `$ ` case at :614).
- Existing cases at :600-716 (`$50`/`$100`) pin the symbol form and stay.
- Size: seconds. Rerun trigger: any change to `PRICE_CELL` or `deriveRelations`.
- Condition check (D1): a pattern requiring digits only, or one missing the code branch, breaks this. Deliberate break shown: on base, `50 EUR` already splits under `/\d/` — natural green, so the red is shown by the temporary violation edit recorded below (PRICE_CELL requiring a symbol: `50 EUR` unsplit → both tests red).

### Criterion 3 — a label cell never self-pairs

Test `a label cell holding a number or model code produces no self-pair` (new, red on base):

- Inventory over `| Model | Size |\n| --- | --- |\n| B5S | 20,5 cm |\n| 1.4116 | 32 mm |` plus a single-column row `| B5S |`. Assert no `table-row-part` units and no `price-of` relation anywhere; a `checkBinding` claiming every row yields no `broken-relation`.
- Under the old code `B5S` and `1.4116` at `cells[0]` self-pair as service+price of themselves — the exact failure the criterion names.
- Size: seconds. Rerun trigger: D2 region edits.

### Criterion 4 — `.price` ref on an unpriced row fails loudly

Test `a price ref on an unpriced row fails unresolved-ref` (new, red on base):

- Inventory over a spec table; binding prop `ref: 'specs#table-row-1.price'` → assert a `unresolved-ref` finding for that ref. On base the frag resolves (the part exists) → red.

Test `a price ref on an unpriced row fails n1-unresolved when the source is shared` (new, red on base):

- Same inventory; binding with `shared_with` carrying a sibling object `{ consumer_id: 'sib', sources: ['specs'], props: { s: { ref: 'specs#table-row-1' } } }` (passed via `options.siblings`) → assert `n1-unresolved`, never silent and never `unresolved-ref`.
- Size: seconds. Rerun trigger: changes to `deriveRelations`, `resolveRefTargets`, or `checkBinding`'s n1 block — the last two belong to heading-only-ref; if that leaf lands first and a conflict appears, rebase and keep these assertions.

## Verification commands

- Planned cases only: `bun test --isolate -t 'price|spec-table|self-pair|unpriced|crossed bindings over code' ./.claude/hooks/tests/composition-spine.test.ts` (each through `akrogon run-check --name <label> --`).
- Regression: `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` after the code edit.
- Covering check (merge gate, not added as a criterion proof): `cheap` from akrogon config.

## Credential and grant check

`akrogon status` lists `env_names: []` and no `Missing:` lines; the design names no credentials, no grants, no live or paid stage. Pure replay, no operator step.

## Notes for review

- Brief vs design: no conflict. The design's "digits together with a currency symbol or a currency code token" is implemented as adjacency-with-one-space per the locked correction (C F1); bare `EUR` alone does not price a row.
- Accepted cost per locked 2a: a price table written as bare numbers with the currency only in its header is checked as plain rows and loses the crossed-price check — intended, not a bug.

## Red evidence

Recorded via `akrogon run-check` (`check <label>: <exit> <path>` lines).

- `check price-cell-cases: 1 .../check-price-cell-cases-1793873298447-2987661.log` — natural red on base code: `unpriced spec-table rows` fails on emitted `table-row-part` units (`20,5 cm`, `1.4116`, `B5S` and the leading `$50` cell all split); `price ref on an unpriced row fails unresolved-ref` fails because `specs#table-row-2.price` resolves on base; `... n1-unresolved when the source is shared` fails because the row claims through its part instead of staying unbound. Covers criteria 1, 3, 4 and the D1/D2 condition violations (digits-alone evidence, code separated by other words, first cell as price cell — `cells.find` including `cells[0]` is the base code).
- `check price-cell-deliberate-break: 1 .../check-price-cell-deliberate-break-1793873304283-2987931.log` — deliberate break of D1's code branch (`PRICE_CELL` symbol-only): `currency-code and symbol-adjacent` fails (`50 EUR` emits no parts), `crossed bindings over code-priced` fails. Covers criterion 2's condition that digit-beside-code must still split. Reverted before the test commit.
- `check price-cell-cases-green: 0 .../check-price-cell-cases-green-1793873314473-2988291.log` — all five cases green under the implemented D1+D2.
- `check composition-spine-full: 0 .../check-composition-spine-full-1793873317396-2988627.log` — full file green, 104 tests, existing price cases (`$50`/`$100` at :600-716) unchanged and passing.

Fixture correction during the pass: `| Head | $50 |` was a real priced row, not a label-position case; changed to `| $50 | Repair |` so the currency cell sits at `cells[0]`.

## Proof command correction

None. The `-t` name-filter form proved red and green with the same runner; the full-file regression used `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`.
