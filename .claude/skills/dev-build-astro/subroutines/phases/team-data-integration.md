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

Only safe local paths (e.g., `/images/team/...`) are permitted.

**Validation command:**
```bash
grep -E '"imageSrc"\s*:\s*"(https?:|//|data:|javascript:|\.\./)"' <team_data_path>
```
Must return empty.

### Step 5: Map Providers to Location Data Files

For each location in the project:
1. Read location data file `src/data/locations/<slug>.ts`
2. Filter `leadership` + `providers` entries whose `locations` array includes this location slug
3. Write/update the location data file with a `providers` field containing the filtered provider list
4. Each provider entry: `{ name, credentials, position, imageSrc }`

### Step 6: Update Shared Team Directory

Write `src/data/shared/team-directory.json` with the full team data:
- `leadership` array (all leadership entries)
- `providers` array (all provider entries)
- Each entry: `{ name, credentials, position, imageSrc, locations[] }`

## Output

- Location data files updated with location-specific `providers` field
- `src/data/shared/team-directory.json` created/updated with full team data
- INFO log listing provider counts per location

## Validation

- [ ] No PII denylist fields in output (security check passed)
- [ ] No unsafe `imageSrc` paths (security check passed)
- [ ] Location data files have `providers` field with location-filtered entries
- [ ] `team-directory.json` contains all leadership + providers
- [ ] Provider count per location matches source data

## Schema Reference

See: [`_shared/schemas/team-data.md`](../../../_shared/schemas/team-data.md)

## Prep Subroutine Reference

See: [`_shared/subroutines/prep/parse-team-csv.md`](../../../_shared/subroutines/prep/parse-team-csv.md) for upstream CSV parsing.
