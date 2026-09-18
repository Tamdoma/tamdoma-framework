---
version: "0.1.0"
skill: write-network-link-plan
---

# Write Network Link Plan Quick Reference

## Invocation

Use one handoff JSON path as `$ARGUMENTS`. The handoff supplies `sitemap_path`, `persona_path`, `geography`, `niche`, `client_url`, `link_payload_config`, `anchor_distribution`, `exact_match_anchor_pool`, `dilutor_count_range`, `seed`, output paths, and Production Mode state when applicable. The sitemap supplies `site_type`; an optional handoff `site_type` must match it. When it is `local_qa`, `link_payload_config.qa_client_cta_density` is required.

## Mode Boundary

| Mode | Trigger | Allocator | Output |
|---|---|---|---|
| Production | non-empty `network_anchor_used_so_far` plus `planned_network_client_link_total` | exact deficit/quota against network total | `mode: "production"` |
| Direct | no orchestrator state | greedy local against current site | `mode: "direct"` |

Production Mode without `planned_network_client_link_total` halts with `MISSING_REQUIRED_INPUT`. Partial orchestrator state halts with `INVALID_MODE_INVOCATION`.

## Browser-Core Preflight

Run before WebSearch:

```bash
node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" --self-check
```

Candidate verification uses:

```bash
node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" navigate <target> <url>
node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" eval <target> 'document.title'
node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" network <target>
```

## Runtime Discovery

Authority URLs are not bundled into the framework. Blueprint execution sources candidates from `dilutor-queries.json`, applies the niche filter, and verifies every emitted URL through browser-core during the current invocation. If runtime discovery cannot satisfy the configured demand, the skill halts with `INSUFFICIENT_AUTHORITIES`.

## Protocol

Editorial-justification coordination lives at `.claude/workflow/protocols/editorial-justification.md`. The orchestrator re-invokes this skill with `excluded_slugs` after `BODY_LINK_REFUSED`; this skill fully re-derives body-vs-footer positions.

For `local_qa`, the body/footer derivation is the QA CTA derivation: sort `question_detail` slugs by `sha256(slug|seed|qa-client-cta)`, mark exactly `round(qa_client_cta_density * question_detail_count)` as `qa_client_cta: true`, place only those marked question pages in body, and keep every unmarked question, `topic_cluster`, `geo_cluster`, `home`, and `about` page footer-only.

## Quick Checks

| Check | Pass condition |
|---|---|
| Client link cardinality | exactly one `client_link` per page |
| Body count | `count(position == "body") == round(rate * total_pages)` |
| Local QA body count | `count(question_detail where qa_client_cta && position == "body") == round(qa_client_cta_density * question_detail_count)` |
| Dilutor count | every page count is inside the invocation range |
| Anchor summary | counts sum to `total_pages` |
| Cross links | every page has `cross_links: []` until orchestrator post-populates |
