# Select Eligible Pages

## Purpose

Assign exactly one client-link position per page.

## Procedure

1. Load sitemap pages in sitemap order.
2. Compute `body_count = round(body_link_rate_per_site * total_pages)`.
3. Build the eligible set from pages whose `page_kind` is not in `body_link_excluded_kinds` and whose `slug` is not in `excluded_slugs`.
4. If `body_count > eligible_count`, halt with `INSUFFICIENT_BODY_LINK_PAGES`.
5. Sort eligible slugs by `sha256(slug|seed|body-position)`.
6. Pick the first `body_count` slugs for body position.
7. Assign every other page footer position.

When `excluded_slugs` changes, repeat the entire derivation from step 1. Body assignments for unrefused pages may change.

## Output

Return one record per page:

```json
{"slug": "services", "page_kind": "service", "position": "body"}
```
