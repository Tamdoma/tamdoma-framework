---
name: write-network-link-plan
version: "0.1.0"
_schema_version: "3.0.1"
description: Per-site link-payload planner for client satellite-network blueprints. Sources verified non-niche local/industry authority citations, plans one primary-client referral per page in footer-xor-body position, allocates brand-safe anchor types via deterministic deficit/quota with seeded shuffle, and emits 04-content/dilutors.json (outbound authorities) plus 04-content/link-plan.json for Production or Direct Mode.
model: claude-sonnet-5-5
effort: high
tools: Read, Write, Bash, WebSearch
output-type: artifact
workspace: writing
context: fork
allowed-tools: [Read, Write, Bash, WebSearch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: sitemap_path
      type: path
      description: "Path to the per-site sitemap.json; the sitemap's site_type drives local_qa CTA planning."
    - key: persona_path
      type: path
      description: "Path to the per-site persona.json."
    - key: geography
      type: object
      description: "Network geography with city, region, and country."
    - key: niche
      type: string
      description: "Client niche used for non-competing authority filtering."
    - key: client_url
      type: string
      description: "Canonical client URL to assign once per page."
    - key: link_payload_config
      type: object
      description: "Body-link rate, body-link excluded page kinds, and qa_client_cta_density when site_type is local_qa."
    - key: anchor_distribution
      type: object
      description: "Network target shares for branded, partial_match, naked, and exact_match anchors."
    - key: exact_match_anchor_pool
      type: array
      description: "Exact-match phrase pool used when exact_match anchors are allocated."
    - key: dilutor_count_range
      type: object
      description: "Per-page dilutor count range with min and max integers."
    - key: seed
      type: string
      description: "Deterministic seed shared by page position, count, and anchor allocation."
  required_in_production_mode:
    - key: network_anchor_used_so_far
      type: object
      description: "Running network anchor counts supplied by the orchestrator."
    - key: planned_network_client_link_total
      type: number
      description: "Exact total client links planned across the network."
  optional:
    - key: excluded_slugs
      type: array
      description: "Body-position slugs refused by write-satellite-content during re-invocation."
    - key: site_type
      type: string
      description: "Optional handoff mirror of sitemap.site_type; when provided, it must match the sitemap value."
outputs:
  - key: dilutors_path
    type: path
    description: "Must end with 04-content/dilutors.json."
  - key: link_plan_path
    type: path
    description: "Must end with 04-content/link-plan.json."
kit:
  quickref: kit/quickref.md
  handoff-fieldmap: kit/handoff-fieldmap.md
routes:
  default:
    - validation/preflight
    - discovery/source-dilutor-candidates
    - connectors/blepsis-verify
    - prep/select-eligible-pages
    - prep/anchor-allocator
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS" --page 10`


# Write Network Link Plan

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `validation/preflight` | Verify blepsis availability before any WebSearch quota is consumed. | Every invocation. | ordered-only | blepsis CLI on PATH | preflight status or `BLEPSIS_UNAVAILABLE` |
| `discovery/source-dilutor-candidates` | Source site-level authority candidates and filter URL/title/H1 for niche conflicts. | Fresh candidate discovery is needed. | ordered-only | geography, niche, dilutor demand, query templates | filtered candidate list |
| `connectors/blepsis-verify` | Invoke blepsis `navigate`, `eval`, and `network` for candidate verification. | Candidate URLs must be live-verified. | ordered-only | candidate URLs | verified URL/title records or typed failures |
| `prep/select-eligible-pages` | Select footer-vs-body client-link positions with full re-derivation on excluded slugs. | Sitemap pages are loaded. | ordered-only | sitemap, site_type, body rate, excluded kinds, excluded slugs, qa_client_cta_density for local_qa, seed | per-page position list with `qa_client_cta` on local_qa pages |
| `prep/anchor-allocator` | Allocate anchor types by deterministic deficit/quota. | Client-link slots are known. | ordered-only | anchor distribution, running counts, planned totals, mode, seed | per-link anchor types and summary |

When the resolved route carries no entries, use `handoff.objective` plus resolved `handoff.inputs.*` to run the whole per-site plan in this order: `validation/preflight`, `discovery/source-dilutor-candidates`, `connectors/blepsis-verify`, `prep/select-eligible-pages`, `prep/anchor-allocator`, then artifact assembly and schema validation. Halt with `NEEDS_CLARIFICATION` when the handoff does not identify the required site inputs or output paths.

## Dispatch

Read the handoff JSON from `$ARGUMENTS` before any other operation. Validate `$schema: handoff-v1`, resolve all input paths, resolve `dilutors_path` and `link_plan_path`, and record the chosen subroutine plan in the execution log. A resolved route with entries executes exactly in array order; a resolved route with no entries delegates to the whole-plan path above.

## Mode Contract

Production Mode is active only when `network_anchor_used_so_far` is present and non-empty. Production Mode requires `planned_network_client_link_total`; missing that field halts with `MISSING_REQUIRED_INPUT`. Partial production state halts with `INVALID_MODE_INVOCATION`.

Direct Mode is active when no orchestrator state is supplied. Direct Mode may omit `planned_network_client_link_total`, allocates greedily against the current site's `total_pages`, and emits `mode: "direct"`. Direct Mode artifacts are not production-consumable.

## Output Contract

Write exactly two production artifacts for a successful invocation:

- `04-content/dilutors.json`: every page receives a seeded count inside `dilutor_count_range`; every emitted dilutor has `url`, `title`, `source`, and `verified_at`.
- `04-content/link-plan.json`: every page receives exactly one `client_link` with `position: "footer" | "body"` and a per-page `cross_links: []` array. Body-position pages include `body_link_planning`. For `local_qa`, every page receives `qa_client_cta`; exactly `round(link_payload_config.qa_client_cta_density * question_detail_count)` `question_detail` pages have `qa_client_cta: true` and body position, all other local QA pages are footer-only, and `topic_cluster`/`geo_cluster` are always footer-only.

Validate both artifacts against `dilutors.schema.json` and `link-plan.schema.json`, then write an execution log recording mode, runtime discovery counts, anchor summary, protocol path, and verification outcomes.

## Structured Errors

- `BLEPSIS_UNAVAILABLE`
- `MISSING_REQUIRED_INPUT`
- `INVALID_MODE_INVOCATION`
- `INSUFFICIENT_AUTHORITIES`
- `INSUFFICIENT_BODY_LINK_PAGES`
- `BODY_LINK_TARGET_UNSATISFIED`
- `DILUTOR_CANDIDATE_VERIFY_FAILED`
- `PARTIAL_GENERATION_FAILURE`
