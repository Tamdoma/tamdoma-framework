---
name: arch-differentiate-satellite-anatomy
aliases:
  - arch-randomize-pbn-anatomy
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Generates per-site 03-ia/sitemap.json artifacts for satellite-network sites using deterministic page counts, page-kind mixes, slug pools, and parent-child rules. Produces partner_business, review_or_comparison, info_or_blog, and local_qa sitemaps for client satellite properties. Uses persona.brand_archetype routing, curated HVAC and Phoenix-AZ pools, and url_path identity so downstream schema, content, image, and link phases share one stable IA contract.
model: claude-opus-5-5
effort: low
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: arch
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: site_type
      type: enum
      values: [partner_business, review_or_comparison, info_or_blog, local_qa]
      description: "Satellite site type to generate."
    - key: niche
      type: string
      description: "Niche key, with hvac supported in v1."
    - key: geography
      type: object
      description: "Geography object with city, region, and country."
    - key: seed
      type: string
      description: "Operator seed string used in the canonical PRNG template."
    - key: persona_path
      type: path
      description: "Path to the persona JSON containing persona_id and brand_archetype."
    - key: providers_path
      type: path
      description: "Path to the providers JSON containing client, geographies, and ranking."
    - key: pool_paths
      type: object
      description: "Pool path set, no default. Fixture runs pass networkPoolPaths; skill routes pass skillPoolPaths."
  optional:
    - key: contact_slug
      type: string
      description: "Recorded slug for the contact page that the update path feeds; fresh plans leave it unset and the contact page uses slug 'contact'."
    - key: contact_pair
      type: object
      description: "Field-profile/layout pair stamped on the contact page. Defaults to the first drawable pair, whose profile has a message field."
kit:
  quickref: kit/quickref.md
libraries:
  required: []
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS" --page 10`


# Differentiate Satellite Page Anatomy

## Purpose

Generate one deterministic satellite-network sitemap at 03-ia/sitemap.json. The skill owns page-kind mix bands, slug-pool and page-record routing, parent-child rules, and schema validation for the per-site IA artifact.

## Dispatch

This skill has no subroutines; it always executes the whole-skill path documented below. See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract

## Input

This skill receives all inputs via a handoff JSON file passed as $ARGUMENTS. The orchestrator resolves all paths before spawn; the skill reads persona_path and providers_path and writes outputs.sitemap_path.

Required inputs are site_type, niche, geography, seed, persona_path, providers_path, and pool_paths. Optional inputs are contact_slug (the slug an update cycle replays; fresh plans use 'contact') and contact_pair (planner-drawn pair for the single contact page).

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from $ARGUMENTS.
2. If $ARGUMENTS is empty: HALT: MISSING_INPUT: handoff_path.
3. Validate $schema is handoff-v1.
4. Extract handoff.inputs and handoff.outputs.sitemap_path.
5. If the handoff is invalid or missing required fields: HALT: INVALID_HANDOFF.

### Step 1: Validate Input Contract

1. Confirm site_type is one of partner_business, review_or_comparison, info_or_blog, or local_qa.
2. Confirm niche resolves to a data folder under data/slug-pools/ and a records file at data/page-records/<niche>.json.
3. Confirm geography carries city, region, and country.
4. Read persona_path and confirm persona_id plus persona.brand_archetype are present.
5. Confirm providers_path is present; the providers file itself loads in Step 5.

### Step 2: Seed the PRNG

Derive the PRNG seed with sha256(persona_id + "|" + niche + "|" + geography.city + "|" + geography.region + "|" + seed), encoded as lowercase hex. Use this exact template for every deterministic draw.

### Step 3: Allocate Page Kinds

Read data/page-mix-tables.json. Draw counts inside each page-kind min/max band, then repair the total page floor by adding the declared filler_kind until the sitemap has at least min_total_pages.

### Step 4: Resolve Pools

For the record kinds article, topic_hub, topn_list, and comparison, read pool_paths.page_records_path and select records by exact group match: topic_hub and topn_list sections plus their child pages are chosen together in one seeded search, so a feasible pool never halts on draw order and an infeasible one halts PAGE_RECORD_GROUP_CAPACITY naming site, page kind, need, and have. For other page kinds, read the slug-pool route. Route default reads data/slug-pools/<niche>/<page_kind>/default.json. Route by_archetype reads data/slug-pools/<niche>/<page_kind>/<persona.brand_archetype>.json. Missing pools halt with SLUG_POOL_MISSING; undersized pools halt with SLUG_POOL_TOO_SMALL.

### Step 5: Build Pages

For review_or_comparison, load the providers file at providers_path (shape per data/providers.schema.json), select the geography where target_city equals geography.city, and exclude providers whose maps_read.outcome is no_listing from ranking.order to form the drawable order. Draw provider_review names as drawable_order.slice(0, count) in order; provider_review skips the pool draw and topn_list pages carry the full drawable order in providers. For the remaining kinds draw without replacement from their pools: slugs for the non-record kinds, question records for question_detail, topics for topic_cluster, geo scopes for geo_cluster, and neighborhoods for service_city slugs. Record-backed pages take slug and display_title from the record and parent by exact group match: article pages under the topic_hub page of their group, comparison pages under the topn_list page of their group. question_detail display titles come from the question text, topic_cluster titles from the topic text, provider_review takes its provider_name, service_city takes its city, geo_cluster takes its geo_scope, and about takes persona.editorial_identity.about_title when present and otherwise titleize(slug), while other slug-pool kinds keep titleize(slug). provider_review and service_city order their rule-named parents by sha256(seed + slug) ascending, then assign children round-robin across that order; parent-child-rules.json declares this in its _selection block. The contact page takes slug 'contact' (or the contact_slug an update cycle replays) and stamps contact_pair (the handoff value or the first drawable pair, whose profile has a message field); every contact page gains a nested thank_you child at <contact>/thank-you with slug thank-you and noindex: true. Record-backed pages persist record_id, subject, and group; topic_cluster pages persist group. Compute url_path from the parent chain and enforce reserved-slug exclusion.

### Step 6: Validate and Write

Validate the sitemap shape against data/sitemap.schema.json, then run script-only checks for unique url_path values, parent resolution, and depth consistency. Write the artifact to outputs.sitemap_path.

## Output

Write one JSON sitemap to handoff.outputs.sitemap_path. The sitemap uses url_path as canonical page identity and includes _schema_version, site_id, site_type, niche, geography, seed, and pages.

## Validation Checklist

- [ ] Handoff was read before any data files.
- [ ] All seven required inputs were present.
- [ ] Every non-local_qa sitemap has at least 11 pages; local_qa sitemaps have 28-53 pages with at least 20 question_detail pages.
- [ ] Every url_path is unique inside the sitemap.
- [ ] Every non-home parent_url_path resolves to another page.
- [ ] provider_review pages include provider_name drawn from the drawable order with no_listing providers excluded, topn_list pages carry that full drawable order in providers, service_city pages include city, question_detail pages include question_text, topic_cluster pages include topic_slug, and geo_cluster pages include geo_scope.
- [ ] Missing archetype pools halt with SLUG_POOL_MISSING instead of falling back to default.
- [ ] Record-backed pages persist record_id, subject, and group; topic_cluster persists group; an infeasible record selection halts PAGE_RECORD_GROUP_CAPACITY.
- [ ] Production Jaccard threshold lookup reads the Leaf 9 contract and halts with JACCARD_THRESHOLD_UNAVAILABLE if that contract is absent.

## Quality Criteria

Good outputs use the page-kind enum from data/page-mix-tables.json, keep provider_name and city as explicit handoff fields, and produce byte-identical JSON for repeated invocations with the same input tuple.

Bad outputs silently substitute default slug pools for archetype-routed page kinds, derive downstream handoff fields from url_path parsing, or read the test Jaccard fixture during production runtime.

## Handoff Requirements

The receiving orchestrator needs the generated sitemap path, the site tuple used for generation, and any structured halt code if generation could not complete.
