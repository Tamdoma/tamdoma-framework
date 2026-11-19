# Brief: one-main-keyword

## What

Local keyword research writes one main keyword per service across all offices, never a "near me" term and never a term naming an office city. An operator pin can set it. `plan-pages.ts` prints the place-family keyword cells built from it, and `contracts.md` Keyword Cells states the operator's rule once. Head terms, read queries and term grouping do not change.

## Why

IA keyword cells come from the per-office read head term, so they vary by office and carry "near me" (17 near-me cells in the recorded Buffalo IA) (Tamdoma/tamdoma-framework#696).

## Done-criteria

1. Seed decision #696, by `build-phrases.ts` on the recorded Buffalo groups and on hand fixtures:
   - Every service has exactly one main keyword at any office count, with no "near me" and no office city word.
   - The winner has the highest volume summed over office codes, and ties go to group order.
   - When no provider term survives, the record phrase is used. When the record phrase is banned too, the run fails, naming the service and the pin that fixes it.
   - One deliberate break turns a case red.
2. A `main_keyword` pin in `overrides.yaml` sets that service's main keyword. `plan-keywords.ts` refuses a pin holding "near me" or an office city word, or naming an unknown service.
3. On the regenerated Buffalo fixture, every `head_term`, every `pages[].queries` value and `homepage.term` equal the values committed before the leaf, so no read is stale.
4. `plan-pages.ts` prints these cells for the Buffalo fixture and for a hand fixture with a region:
   - office landing: homepage term + city
   - `/<service>`: main keyword + `homepage.region` when present, else main keyword alone (market-region-pick switches this to `market_regions`)
   - office service page: main keyword + city
   - geo page: homepage term + area
   - `/` when it is no office landing: homepage term + `homepage.region` when present, else the term alone
   - the `main_keywords` list
5. `contracts.md` Keyword Cells states the #696 rule and the geo service form (main keyword + area), with no `city_phrase` exception. `group-terms.md` is unchanged. Read by the reviewing seat.
