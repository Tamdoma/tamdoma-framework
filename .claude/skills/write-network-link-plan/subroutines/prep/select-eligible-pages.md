---
name: select-eligible-pages
parent_skill: write-network-link-plan
inputs:
  required:
  - key: sitemap_path
    type: path
    description: Path to the per-site sitemap.json; the sitemap's site_type drives local_qa CTA planning.
  - key: persona_path
    type: path
    description: Path to the per-site persona.json.
  - key: geography
    type: object
    description: Network geography with city, region, and country.
  - key: niche
    type: string
    description: Client niche used for non-competing authority filtering.
  - key: client_url
    type: string
    description: Canonical client URL to assign once per page.
  - key: link_payload_config
    type: object
    description: Body-link rate, body-link excluded page kinds, and qa_client_cta_density when site_type is local_qa.
  - key: anchor_distribution
    type: object
    description: Network target shares for branded, partial_match, naked, and exact_match anchors.
  - key: exact_match_anchor_pool
    type: array
    description: Exact-match phrase pool used when exact_match anchors are allocated.
  - key: dilutor_count_range
    type: object
    description: Per-page dilutor count range with min and max integers.
  - key: seed
    type: string
    description: Deterministic seed shared by page position, count, and anchor allocation.
  optional:
  - key: excluded_slugs
    type: array
    description: Body-position slugs refused by write-satellite-content during re-invocation.
  - key: site_type
    type: string
    description: Optional handoff mirror of sitemap.site_type; when provided, it must match the sitemap value.
  required_in_production_mode:
  - key: network_anchor_used_so_far
    type: object
    description: Running network anchor counts supplied by the orchestrator.
  - key: planned_network_client_link_total
    type: number
    description: Exact total client links planned across the network.
---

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
