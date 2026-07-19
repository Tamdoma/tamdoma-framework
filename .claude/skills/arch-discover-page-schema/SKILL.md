---
name: arch-discover-page-schema
description: |
  Produces a per-site JSON-LD schema map for satellite-network pages by combining site type, sitemap page kinds, persona, geography, seed, and site base URL. The skill writes `02-schema/schema.json` with page-slug keys, producer-bound literal values, and content-weaver `$ref` markers while preserving strict type-purity by site type.
version: "0.1.0"
_schema_version: "3.0.1"
model: opus
tools: Read, Write
output-type: artifact
workspace: architecture
context: fork
allowed-tools: [Read, Write]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
inputs:
  required:
    - key: site_type
      type: enum
      values: [fake_business, review_or_comparison, info_or_blog, local_qa]
      description: "Satellite site type controlling allowed Schema.org entity shapes"
    - key: sitemap_path
      type: path
      description: "Path to the site sitemap JSON with page slugs and page kinds"
    - key: persona_path
      type: path
      description: "Path to persona.json from the entity definition leaf"
    - key: geography
      type: object
      description: "Resolved geography object with locality data used for deterministic fabrication"
    - key: seed
      type: string
      description: "Deterministic seed for fabrication and reviewer draws"
    - key: site_base_url
      type: string
      description: "Canonical site base URL used for JSON-LD url and @id values"
  optional:
    - key: client
      type: object
      description: "Client object required for local_qa, including name and primary_site, with optional expert_name and expert_title"
    - key: nap_override
      type: object
      description: "Explicit fake-business NAP values to use instead of deterministic fabrication"
produces:
  - key: schema_path
    output_path_pattern: "/seo/satellite-network/[network_id]/[site_id]/02-schema/schema.json"
    format: json
    description: "Per-site schema map keyed by page slug"
kit:
  quickref: kit/quickref.md
libraries:
  required: []
---

# Discover Page Schema

## Purpose

Create a deterministic `02-schema/schema.json` artifact for one site. The output maps each sitemap page slug to the page-appropriate Schema.org `@graph`, using literal producer-owned values where this leaf owns the data and preserving content-weaver `$ref` markers for deferred content fields.

## Dispatch

This skill has no subroutines. Always execute the whole-skill path described here after loading the handoff JSON.

## Input Rules

Read the handoff JSON from `$ARGUMENTS` before any other work. Validate `$schema: handoff-v1`, then resolve only `handoff.inputs.*` and `handoff.outputs.*`.

Required inputs are `site_type`, `sitemap_path`, `persona_path`, `geography`, `seed`, and `site_base_url`. Optional inputs are `client` and `nap_override`; `client` is required when `site_type` is `local_qa`. Do not search for missing inputs or infer values from unrelated files.

## Process

1. Load and validate the handoff, then read `sitemap_path` and `persona_path`.
2. Confirm `site_type` is one of `fake_business`, `review_or_comparison`, `info_or_blog`, or `local_qa`.
3. Build the deterministic fabrication seed from persona, geography, and seed inputs.
4. For `fake_business`, resolve one NAP source: use `nap_override` when provided; otherwise fabricate deterministic NAP values from the geography and seed.
5. For `local_qa`, resolve `answer_author` once from `client`: use `{type: "Person", name: client.expert_name}` when `client.expert_name` exists, otherwise `{type: "Organization", name: client.name}`. Use `client.primary_site` for every client-owned `url` and `sameAs`.
6. For each sitemap page, resolve the page kind to the site-type mapping and select the matching schema template.
7. Substitute producer-bound tokens from persona, geography, site, NAP, seed, provider, client, and derived `answer_author` data; preserve all content-weaver `$ref` markers.
8. Enforce positive type-purity: each page payload top entity must match the mapping for its `(site_type, page_kind)`.
9. Enforce negative type-purity: forbidden entities for the site type must not appear outside documented exceptions.
10. Assemble the site-level schema document and write `02-schema/schema.json`.
11. Write the execution log requested by the handoff.

## Output

Write the schema artifact to a path ending in:

```text
02-schema/schema.json
```

The JSON document contains:

- `_schema_version`
- `_fabrication_seed`
- `site_id`
- `site_type`
- `pages`, keyed by page slug, with each entry carrying an `@graph` payload

## Validation Checklist

Before completing, verify:

- Handoff was loaded before reading inputs or writing output.
- All required inputs were present and resolved from the handoff.
- Output path ends in `02-schema/schema.json`.
- Every sitemap page has exactly one schema entry.
- Top entity type matches the resolved site-type and page-kind mapping.
- Forbidden Schema.org types do not leak into disallowed site types.
- Content-weaver `$ref` markers are preserved verbatim.
- The artifact and execution log exist on disk.
