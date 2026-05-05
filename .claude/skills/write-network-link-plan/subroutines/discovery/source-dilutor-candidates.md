# Source Dilutor Candidates

## Purpose

Build one site-level candidate pool before per-page allocation.

## Procedure

1. Load `dilutor-queries.json`.
2. Compute `dilutor_demand = sum(dilutor_count[page.slug])`.
3. Rotate query templates by `sha256(category|seed)` so repeated runs use the same order for the same input.
4. Query until the raw candidate set reaches `(dilutor_count_range.max + 2) * page_count` or the template list is exhausted.
5. Normalize candidates to `{url, title, h1, category, source: "fresh"}`.
6. Apply the niche filter to URL, title, and H1. Do not inspect body text.
7. Pass survivors to `connectors/browser-core-verify`.
8. If verified fresh candidates are fewer than `dilutor_demand`, load the matching `authority-pools/<geo>.json` or `authority_pool_override`, then run the same niche filter and browser-core verification on pool entries.
9. If fresh plus verified pool candidates are still fewer than `dilutor_demand`, halt with `INSUFFICIENT_AUTHORITIES` and include `{site_id, geography, page_count, dilutor_demand, fresh_count, pool_count}`.

## Output

Return one verified authority pool. Pool entries are not trusted output until this subroutine and browser-core verification both pass during the current invocation.
