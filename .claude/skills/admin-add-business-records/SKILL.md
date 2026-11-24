---
name: admin-add-business-records
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Creates missing business records under /.spec/shared/business/ from operator-supplied facts.
  Dispatchable in any phase where skill dispatch is admitted: not user phases, not under a
  checkpoint stop. Declared record files arrive via outputs.business_paths and writes are
  create-only. Records under facts/ are checked with check-business-facts.ts after the write.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: records
      type: array
      description: "Record items shaped { path, facts: [{ fact, source }], content? }; every path must match an outputs.business_paths entry"
  optional:
    - key: business_data_path
      type: path
      description: "Business data root (/.spec/shared/business/)"
    - key: facts_scope
      type: enum
      values: [local, national, ecommerce]
      description: "check-business-facts.ts --scope; present when any records[].path is under facts/"
    - key: facts_serp_list
      type: path
      description: "DataForSEO SERP location list for check-business-facts.ts --serp-list; present when any records[].path is under facts/"
    - key: facts_ads_list
      type: path
      description: "DataForSEO Ads location list for check-business-facts.ts --ads-list; present when any records[].path is under facts/"
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-add-business-records "$ARGUMENTS" --page 10`

# admin-add-business-records

## Purpose

Create missing business records under `/.spec/shared/business/` from operator-supplied facts. The skill is dispatchable in any phase where skill dispatch is admitted, never during user phases and never under a checkpoint stop. Declared record files arrive via `outputs.business_paths`; every write is create-only. Records under `facts/` are checked after the write.

## Procedure

### Step 0: Load Handoff (BLOCKING)

1. Read the handoff JSON from `$ARGUMENTS`. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`.
2. Validate `$schema` is `handoff-v1`. If the handoff is malformed or missing required fields: `HALT: INVALID_HANDOFF`.
3. Extract `handoff.inputs.records`, the optional `handoff.inputs.business_data_path` (default `/.spec/shared/business/`), the optional `handoff.inputs.facts_scope`, `handoff.inputs.facts_serp_list` and `handoff.inputs.facts_ads_list`, and `handoff.outputs.log_path`.

### Step 1: Check Each Target

For each `records[]` item:

1. Its `path` must appear in `outputs.business_paths`; a path outside that set is outside the declared write window.
2. If the target file already exists, or the path sits under `from-client/`: `HALT: BUSINESS_RECORD_EXISTS: <path>` and stop. The write gate admits creation only, never overwrite.

### Step 2: Create Missing Records

For each item whose target is missing, create the file with `Write`:

- When the item supplies `content`, write it verbatim.
- Without `content`, render `facts/gbp-profiles.yaml`, `facts/office-coordinates.yaml`, `facts/services.yaml`, `facts/market.yaml` and `facts/trust.yaml` as YAML matching their record shapes below, using only the supplied facts. `facts/office-coordinates.yaml` gets null coordinates for an office with none supplied. Keep each source in a YAML comment so it does not alter a field's value.
- For other records without `content`, render the standard record layout: `# <title>` then a `## Facts` section listing each supplied fact as `- <fact> (source: <source>)`.
- Never invent facts beyond the supplied set. Every fact carries a `source` (operator, URL, or a prior deliverable path).
- Use `Write` only. `Write` creates parent directories; Bash writes bypass the business-write gate.

Record shapes under `facts/`:

- `facts/gbp-profiles.yaml`: `{offices: [{name, place_id, phone, primary_category, secondary_categories: [..], office_type: plb|sab, read_place}]}`. `name` is the office folder under `business/locations/<name>/`. Categories are as in the `business-info` response. `office_type` is `sab` when the listing hides its address. `read_place` is a DataForSEO canonical location name, default the office city.
- `facts/office-coordinates.yaml`: `{offices: [{name, coordinates: {latitude, longitude} | null}]}`, one row per `gbp-profiles.yaml` office in the same order. `coordinates` is null on a `sab` office. Latitude is a number from -90 to 90 and longitude from -180 to 180.
- `facts/services.yaml`, optional: `{always_page: [..], never_page: [..], aliases: {<service>: [..]}}`. A missing file means no exceptions and no aliases.
- `facts/market.yaml`, optional: `{read_place, business_model: B2B|B2C|B2B2C|D2C, ecommerce_model: B2C|DTC|MARKETPLACE|B2B, regions: [..]}`. Every key is optional. `regions` holds 1-3 region entries residents use, the local homepage candidates; each entry is a bare name (covers every office) or `{name, offices: [..]}` where offices must name `gbp-profiles.yaml` offices.
- `facts/trust.yaml`, optional: `{licences: [..], insurance: [..], guarantees: [..], pricing_stance, disclosures: [{text, page_types: [..]}]}`. Every key is optional. Lists are non-empty lists of non-blank text, and `pricing_stance` is one non-blank text. Only disclosures carry `page_types`, the pageTypes (`CUSTOM`, `SECONDARY` or a named template type such as `SERVICE` or `PRODUCT`) whose pages must show that disclosure. It holds only operator-confirmed facts. A missing file means no trust facts.

Record shape for `customers/google-reviews-by-page.md`: the standard record layout, each row `- <label>: <reviewer>, <stars> stars: "<quote>" (source: <source>)`, with stars 1-5.

- A label starting `/` is the page route the review is assigned to.
- `Pool <service>` is the author's reserve. It is never placed on a page.
- `- Note: <text>` is free text, including do-not-quote lines.
- Any other label stops write-content prep Step 5d.

### Step 3: Check Facts Records

When any written path is under `facts/`, run the check with `facts_scope`, `facts_serp_list`, `facts_ads_list` and the business folder:

`bun .claude/skills/admin-add-business-records/scripts/check-business-facts.ts --business <business_data_path> --scope <facts_scope> --serp-list <facts_serp_list> --ads-list <facts_ads_list>`

Exit 0 prints `ok`. Exit 1 prints a `MISSING_BUSINESS_DATA` or refusal line: `HALT: BUSINESS_FACTS_INVALID: <check line>`.

### Step 4: Emit Log

Write the execution log at `outputs.log_path` with frontmatter:

- `skill: admin-add-business-records`
- `result: DONE`
- `coverage: complete`
- `inventory:` listing every record path created

Return `DONE` with `Log: <path>`.

## Constraints

- Records are written with `Write` only, never `Bash` and never `Edit`. Bash writes bypass the business-write gate.
- Bash runs only `check-business-facts.ts`.
- Create-only: write a file only when it does not exist; existing files and `from-client/` targets halt.
- Facts are operator-supplied and each carries a `source`; never invent facts.
- Exact declared paths only: every `records[].path` equals an `outputs.business_paths` entry.
- `outputs.business_paths` entries are the full write set; nothing else under the business root is written.
