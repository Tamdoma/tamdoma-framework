# Select Eligible Pages

## Purpose

Assign exactly one client-link position per page and mark the exact local-QA question pages that receive the client CTA.

## Procedure

1. Load sitemap pages in sitemap order.
2. If `site_type === "local_qa"`, split the flow:
   - `question_detail` pages are CTA-eligible. Compute `qa_cta_count = round(qa_client_cta_density * question_detail_count)`.
   - Sort `question_detail` slugs by `sha256(slug|seed|qa-client-cta)` and set `qa_client_cta: true` on the first `qa_cta_count` records. Set it to `false` on every other page.
   - Set `client_link.position = "footer"` for `topic_cluster` and `geo_cluster`.
   - Use the normal body/footer placement flow only for pages whose `qa_client_cta` is true and whose `page_kind` is not `topic_cluster` or `geo_cluster`.
3. Compute `body_count = round(body_link_rate_per_site * total_pages)`.
4. Build the eligible set from pages whose `page_kind` is not in `body_link_excluded_kinds` and whose `slug` is not in `excluded_slugs`.
5. If `body_count > eligible_count`, halt with `INSUFFICIENT_BODY_LINK_PAGES`.
6. Sort eligible slugs by `sha256(slug|seed|body-position)`.
7. Pick the first `body_count` slugs for body position.
8. Assign every other page footer position.

When `excluded_slugs` changes, repeat the entire derivation from step 1. Body assignments for unrefused pages may change.

## Output

Return one record per page:

```json
{"slug": "why-short-cycling", "page_kind": "question_detail", "position": "body", "qa_client_cta": true}
```
