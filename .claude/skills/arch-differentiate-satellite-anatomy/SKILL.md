---
name: arch-differentiate-satellite-anatomy
aliases:
  - arch-randomize-pbn-anatomy
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Generates per-site 03-ia/sitemap.json artifacts for satellite-network sites using deterministic page counts, page-kind mixes, slug pools, and parent-child rules. Produces partner_business, review_or_comparison, info_or_blog, and local_qa sitemaps for client satellite properties. Uses persona.brand_archetype routing, curated HVAC and Phoenix-AZ pools, and url_path identity so downstream schema, content, image, and link phases share one stable IA contract.
model: claude-opus-4-8
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: arch
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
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
      description: "Path to the persona JSON containing id and brand_archetype."
  optional: []
kit:
  quickref: kit/quickref.md
libraries:
  required: []
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# Differentiate Satellite Page Anatomy

## Purpose

Generate one deterministic satellite-network sitemap at 03-ia/sitemap.json. The skill owns page-kind mix bands, slug-pool routing, parent-child rules, and schema validation for the per-site IA artifact.

## Dispatch

This skill has no subroutines; it always executes the whole-skill path documented below. See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract

## Input

This skill receives all inputs via a handoff JSON file passed as $ARGUMENTS. The orchestrator resolves all paths before spawn; the skill reads persona_path and writes outputs.sitemap_path.

Required inputs are site_type, niche, geography, seed, and persona_path. Optional inputs are intentionally empty for v1.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from $ARGUMENTS.
2. If $ARGUMENTS is empty: HALT: MISSING_INPUT: handoff_path.
3. Validate $schema is handoff-v1.
4. Extract handoff.inputs and handoff.outputs.sitemap_path.
5. If the handoff is invalid or missing required fields: HALT: INVALID_HANDOFF.

### Step 1: Validate Input Contract

1. Confirm site_type is one of partner_business, review_or_comparison, info_or_blog, or local_qa.
2. Confirm niche resolves to a data folder under data/slug-pools/.
3. Confirm geography carries city, region, and country.
4. Read persona_path and confirm persona.id plus persona.brand_archetype are present.

### Step 2: Seed the PRNG

Derive the PRNG seed with sha256(persona.id + "|" + niche + "|" + geography.city + "|" + geography.region + "|" + seed), encoded as lowercase hex. Use this exact template for every deterministic draw.

### Step 3: Allocate Page Kinds

Read data/page-mix-tables.json. Draw counts inside each page-kind min/max band, then repair the total page floor by adding the declared filler_kind until the sitemap has at least min_total_pages.

### Step 4: Resolve Slug Pools

For each page kind, read its route. Route default reads data/slug-pools/<niche>/<page_kind>/default.json. Route by_archetype reads data/slug-pools/<niche>/<page_kind>/<persona.brand_archetype>.json. Missing pools halt with SLUG_POOL_MISSING; undersized pools halt with SLUG_POOL_TOO_SMALL.

### Step 5: Build Pages

Draw slugs without replacement, derive provider_review slugs from provider names, derive service_city slugs from neighborhoods, wire parent_url_path from data/parent-child-rules.json, compute url_path from the parent chain, and enforce reserved-slug exclusion.

### Step 6: Validate and Write

Validate the sitemap shape against data/sitemap.schema.json, then run script-only checks for unique url_path values, parent resolution, and depth consistency. Write the artifact to outputs.sitemap_path.

## Output

Write one JSON sitemap to handoff.outputs.sitemap_path. The sitemap uses url_path as canonical page identity and includes _schema_version, site_id, site_type, niche, geography, seed, and pages.

## Validation Checklist

- [ ] Handoff was read before any data files.
- [ ] All five required inputs were present.
- [ ] Every legacy sitemap has at least 10 pages; local_qa sitemaps have 26-51 pages with at least 20 question_detail pages.
- [ ] Every url_path is unique inside the sitemap.
- [ ] Every non-home parent_url_path resolves to another page.
- [ ] provider_review pages include provider_name, service_city pages include city, question_detail pages include question_text, topic_cluster pages include topic_slug, and geo_cluster pages include geo_scope.
- [ ] Missing archetype pools halt with SLUG_POOL_MISSING instead of falling back to default.
- [ ] Production Jaccard threshold lookup reads the Leaf 9 contract and halts with JACCARD_THRESHOLD_UNAVAILABLE if that contract is absent.

## Quality Criteria

Good outputs use the page-kind enum from data/page-mix-tables.json, keep provider_name and city as explicit handoff fields, and produce byte-identical JSON for repeated invocations with the same input tuple.

Bad outputs silently substitute default slug pools for archetype-routed page kinds, derive downstream handoff fields from url_path parsing, or read the test Jaccard fixture during production runtime.

## Handoff Requirements

The receiving orchestrator needs the generated sitemap path, the site tuple used for generation, and any structured halt code if generation could not complete.
