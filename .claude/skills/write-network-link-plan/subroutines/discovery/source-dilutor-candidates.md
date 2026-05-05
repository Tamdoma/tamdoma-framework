# Source Dilutor Candidates

## Purpose

Build one site-level candidate set before per-page allocation.

## Procedure

1. Load `dilutor-queries.json`.
2. Compute `dilutor_demand = sum(dilutor_count[page.slug])`.
3. Rotate query templates by `sha256(category|seed)` so repeated runs use the same order for the same input.
4. Query until the raw candidate set reaches `(dilutor_count_range.max + 2) * page_count` or the template list is exhausted.
5. Normalize candidates to `{url, title, h1, category, source: "fresh"}`.
6. Apply the niche filter to URL, title, and H1. Do not inspect body text.
7. Pass survivors to `connectors/browser-core-verify`.
8. If verified fresh candidates are fewer than `dilutor_demand`, continue runtime discovery through the remaining query templates. Do not load framework-bundled authority links.
9. If verified runtime-discovered candidates are still fewer than `dilutor_demand`, halt with `INSUFFICIENT_AUTHORITIES` and include `{site_id, geography, page_count, dilutor_demand, fresh_count}`.

## Output

Return one verified runtime-discovered authority set. Every emitted entry must be found and verified during the current invocation.
