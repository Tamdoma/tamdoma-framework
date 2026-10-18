# Brief: meta-summary-table

## What
The meta-mapping parser keeps an escaped pipe inside its cell, takes page membership from the summary table only, and lets per-page detail blocks enrich only rows the table holds. A backticked route matches the same row as the plain route.

## Why
`splitMarkdownRow` splits on every `|`, including `\|` inside titles, and `parsePageMappingTables` adds a plan row for every detail block below the summary table, so the meta coverage plan contradicts itself and the verifier falls back to a hand comparison (#243).

## Done-criteria
1. A summary-table title containing `\|` parses as one cell holding a literal `|`.
2. A mapping with a summary table and per-page detail blocks yields exactly one plan row per summary row, and detail blocks add fields only to rows the table holds.
3. A detail block for a route the summary table lacks adds no plan row.
4. A backticked route in the table or a detail block matches the same row as the plain route.
5. Removing one page's summary row removes that page from the plan.
