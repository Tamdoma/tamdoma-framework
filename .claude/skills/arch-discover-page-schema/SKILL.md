---
name: arch-discover-page-schema
description: |
  Produces a per-site JSON-LD schema map for client satellite-network pages by combining site type, sitemap page kinds, persona, geography, seed, site base URL, and operator-supplied entity intake. The skill writes `02-schema/schema.json` with page-slug keys, producer-bound literal values, and content-weaver `$ref` markers while preserving strict type-purity by site type. Business identity is never invented.
version: "0.2.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write
output-type: artifact
workspace: architecture
context: fork
allowed-tools: [Read, Write]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: site_type
      type: enum
      values: [partner_business, review_or_comparison, info_or_blog, local_qa]
      description: "Satellite site type controlling allowed Schema.org entity shapes"
    - key: sitemap_path
      type: path
      description: "Path to the site sitemap JSON with page slugs and page kinds"
    - key: persona_path
      type: path
      description: "Path to persona.json from the entity definition leaf"
    - key: geography
      type: object
      description: "Resolved geography object with locality data used for identity binding context"
    - key: seed
      type: string
      description: "Deterministic seed for the identity-binding hash"
    - key: site_base_url
      type: string
      description: "Canonical site base URL used for JSON-LD url and @id values"
  optional:
    - key: client
      type: object
      description: "Client object required for local_qa, including name and primary_site, with optional expert_name and expert_title"
    - key: entity_intake
      type: object
      description: "Operator-supplied partner-business identity (NAP, geo, hours, relationship). Required when site_type is partner_business."
    - key: providers_path
      type: path
      description: "Path to `00-network/providers.json`; required when `site_type` is `review_or_comparison`"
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

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS" --page 10`


# Discover Page Schema

## Purpose

Create a deterministic `02-schema/schema.json` artifact for one satellite property. The output maps each sitemap page slug to the page-appropriate Schema.org `@graph`, using literal producer-owned values where this leaf owns the data and preserving content-weaver `$ref` markers for deferred content fields, resolved by the renderer at build. For `partner_business` sites, all NAP and geo identity comes from operator `entity_intake`.

## Dispatch

This skill has no subroutines. Always execute the whole-skill path described here after loading the handoff JSON.

## Input Rules

Read the handoff JSON from `$ARGUMENTS` before any other work. Validate `$schema: handoff-v1`, then resolve only `handoff.inputs.*` and `handoff.outputs.*`.

Required inputs are `site_type`, `sitemap_path`, `persona_path`, `geography`, `seed`, and `site_base_url`. Optional inputs are `client`, `entity_intake`, and `providers_path`; `client` is required when `site_type` is `local_qa`; `entity_intake` is required when `site_type` is `partner_business`; `providers_path` is required when `site_type` is `review_or_comparison`. Do not search for missing inputs, invent identity fields, or infer NAP from geography pools.

## Process

1. Load and validate the handoff, then read `sitemap_path` and `persona_path`.
2. Confirm `site_type` is one of `partner_business`, `review_or_comparison`, `info_or_blog`, or `local_qa`.
3. For `partner_business`, bind NAP exclusively from `entity_intake` per `entity-intake.md`. Halt if intake is missing or incomplete.
4. Compute `_identity_binding_hash` from operator intake plus persona/geography/seed for audit idempotency only.
5. For `local_qa`, resolve `answer_author` once from `client`: use `{type: "Person", name: client.expert_name}` when `client.expert_name` exists, otherwise `{type: "Organization", name: client.name}`. Use `client.primary_site` for every client-owned `url` and `sameAs`. The stored binding stays; the renderer removes answer `author`, answer `url` and the `answer-author` node from published local_qa output.
6. For each sitemap page, resolve the page kind to the site-type mapping and select the matching schema template.
7. Substitute producer-bound tokens from persona, geography, site, NAP, provider, client, and derived `answer_author` data; preserve all content-weaver `$ref` markers.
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
- `_identity_binding_hash`
- `site_id`
- `site_type`
- `pages`, keyed by page slug, with each entry carrying an `@graph` payload

## Validation Checklist

Before completing, verify:

- Handoff was loaded before reading inputs or writing output.
- All required inputs were present and resolved from the handoff.
- `partner_business` sites used operator `entity_intake` only (no invented NAP).
- Output path ends in `02-schema/schema.json`.
- Every sitemap page has exactly one schema entry.
- Top entity type matches the resolved site-type and page-kind mapping.
- Forbidden Schema.org types do not leak into disallowed site types.
- Content-weaver `$ref` markers are preserved verbatim.
- The artifact and execution log exist on disk.
