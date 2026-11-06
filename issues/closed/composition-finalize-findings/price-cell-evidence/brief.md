# Brief: price-cell-evidence

## What

The composition inventory treats a table row as a priced row, and splits it into service and price parts, only when a non-label cell holds a digit run directly beside a currency symbol (`$`, `€`, `£`) or a currency code (`EUR`, `USD`, `GBP`, `AUD`, `CAD`, `NZD`, `CHF`, `HRK`). Digits alone, such as dimensions, steel grades or model codes, no longer create price parts. Real priced rows keep their crossed-price check.

## Why

On the Korvat ecommerce walk, composition-maps-finalize printed 332 `broken-relation *#table-row-N.price` findings on cells like `20,5 cm`, `1.4116` and `B5S`. None held a currency sign or code. The operator accepted them as residue to advance, and a gate that floods false findings teaches acceptance of real ones too (Tamdoma/tamdoma-framework#557).

## Done-criteria

1. Spec, listing and buying-advice tables whose cells hold numbers without a currency symbol or code produce no price parts and no `broken-relation` price findings at Gates 12 and 13 or in extracted-entry checks.
2. A row whose non-label cell prints a price with a currency symbol or code still yields service and price parts, and a binding that crosses service and price between rows still fails.
3. A label cell holding a number or model code never pairs with itself as both service and price.
4. A composition that binds a price part of a row that is not priced fails at Gate 12 as `unresolved-ref`, or as `n1-unresolved` when that source is shared, instead of passing silently.
