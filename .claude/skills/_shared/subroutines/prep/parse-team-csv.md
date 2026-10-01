---
name: prep/parse-team-csv
type: shared
version: "1.0.0"
description: |
  Parses provider CSV (Master List) into structured team-data-v1 JSON.
  Maps providers to locations, classifies leadership vs staff, matches photos.
  Includes blocking PII denylist and safe-path security checks.
inputs:
  required:
  - key: csv_path
    type: path
    description: Path to team CSV file.
  optional:
  - key: team_members_path
    type: path
    description: Path to team members JSON output.
  - key: photos_dir
    type: path
    description: Directory of team photos.
  variants: []
---

# Parse Team CSV

## Purpose

Transform a provider-location CSV into structured JSON for the development skill's team data integration phase. Produces `team-data-v1` JSON with leadership/provider arrays and location assignments.

## When to Use

- During orchestrator prep before `dev-build-astro` handoff
- When `/.spec/shared/business/team/` contains a provider CSV that needs parsing into structured JSON
- Before any development skill execution that requires `team_data_path`

## Invocation

The orchestrator dispatches a Skill subagent whose handoff declares `outputs.deliverable_dir` covering the target dir plus `outputs.log_path`; the main session never Writes the artifact.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `csv_path` | string | Yes | Path to provider CSV (e.g., `/.spec/shared/business/team/PROVIDERS by LOCATION - Master List.csv`) |
| `output_path` | string | Yes | Path to write output JSON (e.g., `/.spec/workspaces/<ws>/deliverables/development/data/team-data.json`) |
| `team_members_path` | string | No | Path to `team-members.json` for photo filename cross-reference |
| `photos_dir` | string | No | Path to provider photos directory (e.g., `/.spec/shared/business/team/photos/`) |

## Process

### Step 1: Parse CSV

1. Read the CSV file at `csv_path`
2. Parse header row to identify columns:
   - `Name` — provider full name
   - `Credentials` — credential string (MD, NP, PA-C, RN, LE, etc.)
   - `Position` — job title
   - Location columns — one per location (e.g., `SUMMIT`, `MORRISTOWN`, `SOMERVILLE`)
3. For each data row:
   - Extract name, credentials, position
   - Scan location columns: populated cell = provider works at that location
   - Build `locations[]` array of slugified location names

### Step 2: Classify Providers

Split providers into two groups:

- **Leadership:** MD credentials, founders, medical directors, practice owners
- **Providers:** All other clinical staff (NP, PA, PA-C, RN, LE, aestheticians)

### Step 3: Match Photos

For each provider:
1. If `team_members_path` provided: cross-reference `team-members.json` to find exact photo filename for this person
2. If `photos_dir` provided: check for matching file by slugified name (e.g., `hardik-soni.webp`)
3. Build `imageSrc` path: `/images/team/<filename>`
4. If no photo found: fall back to `/images/team/team.png`

### Step 4: Generate Slugs

Location column names → slugs:
- Uppercase city → lowercase with state suffix (e.g., `SUMMIT` → `summit-nj`)
- Use project-specific slug mapping if available

### Step 5: Write Output

Write `team-data-v1` JSON to `output_path`:

```json
{
  "$schema": "team-data-v1",
  "generated": "2026-02-19T12:00:00Z",
  "source": "/.spec/shared/business/team/PROVIDERS by LOCATION - Master List.csv",
  "leadership": [
    {
      "name": "Dr. Jane Smith",
      "credentials": "MD",
      "position": "Medical Director",
      "imageSrc": "/images/team/jane-smith.webp",
      "locations": ["summit-nj", "morristown-nj"]
    }
  ],
  "providers": [
    {
      "name": "Sarah Johnson",
      "credentials": "NP",
      "position": "Nurse Practitioner",
      "imageSrc": "/images/team/sarah-johnson.webp",
      "locations": ["summit-nj", "cherry-hill-nj", "hoboken-nj"]
    }
  ]
}
```

## Security (BLOCKING)

### PII Denylist Check

After writing output, verify no sensitive fields leaked from source data:

**Denied fields (case-insensitive):** `license`, `dea`, `npi`, `email`, `phone`, `ssn`

**Validation command:**
```bash
grep -i -E '"(license|dea|npi|email|phone|ssn)"' <output_path>
```
Must return empty (exit code 1). Any match is a **blocking failure**.

**Also check compound forms:**
```bash
grep -i -E '(license_number|dea_number|npi_number)' <output_path>
```
Must return empty.

### Safe Path Check on imageSrc

All `imageSrc` values must be safe local paths:

**Validation command:**
```bash
grep -E '"imageSrc"\s*:\s*"(https?:|//|data:|javascript:|\.\./)"' <output_path>
```
Must return empty. Any match is a **blocking failure**.

### Escribe CSV Exclusion

The `PROVIDERS by LOCATION - Escribe.csv` file contains clinical credentialing data (license numbers, DEA numbers, NPI). This file MUST NOT be read or consumed by this subroutine. Only the Master List CSV is a valid input.

## Output

| Field | Type | Description |
|-------|------|-------------|
| `$schema` | string | Always `"team-data-v1"` |
| `generated` | string | ISO 8601 generation timestamp |
| `source` | string | Path to source CSV |
| `leadership` | array | Leadership providers with location assignments |
| `providers` | array | Clinical staff with location assignments |

Each provider entry:

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Provider full name |
| `credentials` | string | Credential abbreviation(s) |
| `position` | string | Job title |
| `imageSrc` | string | Local path to headshot image |
| `locations` | string[] | Array of location slugs where provider works |
