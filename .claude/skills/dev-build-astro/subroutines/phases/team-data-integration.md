---
name: team-data-integration
parent_skill: dev-build-astro
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: Where to build the Astro project under the active workspace artifact root
  - key: project_name
    type: string
    description: Project identifier (from blueprint)
  optional:
  - key: mockup_path
    type: path
    description: Path to HTML/Tailwind mockup file(s) to convert
  - key: chosen_variant_path
    type: path
    description: Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority
  - key: design_system_path
    type: path
    description: Path to design system with tokens
  - key: writer_content_path
    type: path
    description: Path to per-page writer deliverables folder (contains manifest.yaml)
  - key: component_map
    type: object
    description: Component map object (output of phases/mockup-analysis; used for subroutine execution)
  - key: analytics_config_path
    type: path
    description: Path to analytics-config.yaml (from arch-create-analytics-config)
  - key: component_library_path
    type: path
    description: Path to design component library HTML (_component-library.html with comp-* IDs). Required when design chain includes design-create-components.
  - key: ia_path
    type: path
    description: Path to IA deliverable. Used by content-extraction fallback when _navigation-spec.json is absent.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions). Also contains _navigation-spec.json for navigation hierarchy.
  - key: meta_mapping_path
    type: path
    description: Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)
  - key: schema_recommendations_path
    type: path
    description: Path to seo-planning schema-recommendations.md from Phase 2c/2b (authoritative source for structured-data recommendations when supplied)
  - key: media_manifest_path
    type: path
    description: Path to media manifest JSON mapping photos to pages/sections
  - key: media_manifest_mode
    type: enum
    values:
    - auto
    - require
    - skip
    description: Controls behavior when media_manifest_path is absent. 'auto' (default) generates manifest from photos via shared resolver; 'require' halts; 'skip' allows build without photos
  - key: media_path
    type: path
    description: Path to user-provided photos directory. Always passed by orchestrator when /.spec/shared/business/media/photos/ contains files. Used by auto-mode manifest generation in Phase 4D.
  - key: image_slots_path
    type: path
    description: 'Satellite-network only: path to the project''s 06-images/ directory for image-manifest-v1 slot wiring.'
  - key: team_data_path
    type: path
    description: Path to structured team JSON with provider-location assignments
  - key: annotations_path
    type: path
    description: Durable Lens annotation snapshot for a built-site review fix round.
  - key: site_url
    type: string
    description: Canonical site URL. Required for whole-build routes (phases/whole-skill-default); written to <output_path>/.env.production as SITE.
  variants:
  - when:
      blueprint:
      - local-business-website
      - national-brand-website
      - ecommerce-website
    required:
    - key: component_library_path
      type: path
      description: Path to component library from design-create-components
    - key: composition_maps_path
      type: path
      description: Path to composition maps from design-create-compositions
    - key: writer_content_path
      type: path
      description: Path to writer deliverables folder
    - key: analytics_config_path
      type: path
      description: Path to analytics-config.yaml from arch-create-analytics-config
---

# Subroutine: phases/team-data-integration

## Purpose

Consume structured team data JSON and map providers to location page data files. This is Phase 4E of dev-build-astro, executed after media asset integration (Phase 4D).

## When to Use

Invoke when `team_data_path` is provided in the handoff inputs. If absent, this phase is a no-op.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `team_data_path` | string | No | Path to structured team JSON (team-data-v1 schema) |

## Process

### Step 1: Condition Check

- If `team_data_path` is absent or null → **no-op** + emit `INFO: No team data provided — skipping provider integration`
- If path provided but file missing → **HALT: INVALID_INPUT: team_data_path — file not found**
- If path provided but invalid JSON → **HALT: INVALID_INPUT: team_data_path — invalid JSON**

### Step 2: Validate Team Data

1. Parse JSON from `team_data_path`
2. Verify `$schema` is `team-data-v1`
3. Verify top-level keys exist: `leadership`, `providers`
4. If validation fails → **HALT** with specific error describing what's missing

### Step 3: PII Denylist Check (BLOCKING)

Scan ALL keys and values in the team data JSON.

**HALT** if any key matches (case-insensitive): `license`, `dea`, `npi`, `email`, `phone`, `ssn`

**Validation commands:**
```bash
grep -i -E '"(license|dea|npi|email|phone|ssn)"' <team_data_path>
# Must return empty

grep -i -E '(license_number|dea_number|npi_number)' <team_data_path>
# Must return empty
```

Any match is a **blocking failure**.

**Important:** The Escribe CSV (clinical credentialing data with license numbers, DEA numbers, NPI) MUST NOT be read or consumed by this phase.

### Step 4: Safe Path Check on imageSrc (BLOCKING)

Scan ALL `imageSrc` values in the team data.

**HALT** if any value matches:
- `https?:` (external HTTP/HTTPS)
- `//` (protocol-relative URLs)
- `data:` (data URIs)
- `javascript:` (script injection)
- `../` (path traversal)

Only safe local paths (e.g., `/media/photos/team/...`) are permitted.

**Validation command:**
```bash
grep -E '"imageSrc"\s*:\s*"(https?:|//|data:|javascript:|\.\./)"' <team_data_path>
```
Must return empty.

### Step 5: Map Providers to Location Data Files

Lane rule: website-lane derived page data is never written here. The derivation (prep/derive-page-data) owns every file in its census, so this step writes only where `offer_slug` is bound (files under `src/offers/<slug>/data/`) or the lane keeps hand-written data outside the derivation census. In derivation-owned lanes the read below still runs against the derived files read-only; the `providers` mapping is recorded for the report only.

For each location in the project:
1. Read location data file `src/data/locations/<slug>.ts`
2. Filter `leadership` + `providers` entries whose `locations` array includes this location slug
3. In writing lanes, write the filtered provider list into the location data file's `providers` field
4. Each provider entry: `{ name, credentials, position, imageSrc }`

### Step 6: Update Shared Team Directory

Write `src/data/shared/team-directory.json` with the full team data:
- `leadership` array (all leadership entries)
- `providers` array (all provider entries)
- Each entry: `{ name, credentials, position, imageSrc, locations[] }`

## Output

- Location data files carrying a location-specific `providers` field in writing lanes
- `src/data/shared/team-directory.json` created/updated with full team data
- INFO log listing provider counts per location

## Validation

- [ ] No PII denylist fields in output (security check passed)
- [ ] No unsafe `imageSrc` paths (security check passed)
- [ ] Location data files carry `providers` with location-filtered entries in writing lanes
- [ ] In derivation-owned lanes no page-data file under `src/data/` was written
- [ ] `team-directory.json` contains all leadership + providers
- [ ] Provider count per location matches source data

## From the Finalize Wrapper

- Step 3 writes `src/offers/<slug>/data/team-directory.json` and maps providers to location data files under `src/offers/<slug>/data/locations/`. `src/data/shared/team-directory.json` stays read-only.

### Step 3: Team Data Integration

When `team_data_path` is provided, execute the team data integration logic from `phases/team-data-integration.md`:

1. Validate team data (schema, PII denylist, safe-path checks)
2. Map providers to per-location data files where the lane still writes them (offer lanes, hand-written data outside the derivation census); derivation-owned location files stay read-only
3. Write `src/data/shared/team-directory.json`

These are shared-artifact writes that require single-writer context.

**Skip if:** `team_data_path` not provided.

- [ ] Team integration runs in single-writer context (not parallel)
- [ ] `team-directory.json` written once (not per-page)

## Schema Reference

See: [`_shared/schemas/team-data.md`](../../../_shared/schemas/team-data.md)

## Prep Subroutine Reference

See: [`_shared/subroutines/prep/parse-team-csv.md`](../../../_shared/subroutines/prep/parse-team-csv.md) for upstream CSV parsing.
