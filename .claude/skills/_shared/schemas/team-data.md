---
name: team-data-v1
type: schema
version: "1.0.0"
description: |
  JSON schema for structured provider data with location assignments.
  Produced by parsing provider CSV via the prep/parse-team-csv subroutine.
  Consumed by the development skill's team data integration phase.
---

# Team Data Schema (v1)

## Purpose

Defines the structure of `team-data.json` — the handoff artifact that maps providers to locations for the development skill's team integration phase, written to `/.spec/workspaces/<ws>/deliverables/development/data/team-data.json`. Created by the orchestrator from the provider CSV in `/.spec/shared/business/team/`.

## Top-Level Structure

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `$schema` | string | Yes | Must be `"team-data-v1"` |
| `generated` | string | Yes | ISO 8601 date of generation |
| `source` | string | Yes | Path to source CSV file |
| `leadership` | array | Yes | Leadership providers (MD, founders, directors) |
| `providers` | array | Yes | Clinical staff (NP, PA, RN, LE, aestheticians) |

## Provider Entry Format

Both `leadership` and `providers` arrays use the same entry format:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Provider full name |
| `credentials` | string | Yes | Credential abbreviation(s) (e.g., `"MD"`, `"NP"`, `"PA-C"`) |
| `position` | string | Yes | Job title |
| `imageSrc` | string | Yes | Local path to headshot image (e.g., `/images/team/jane-smith.webp`) |
| `locations` | string[] | Yes | Array of location slugs where provider works |

## Classification Rules

- **Leadership:** MD credentials, founders, medical directors, practice owners
- **Providers:** All other clinical staff (NP, PA, PA-C, RN, LE, aestheticians)

## Full Example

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
    },
    {
      "name": "Dr. John Doe",
      "credentials": "MD",
      "position": "Founder & CEO",
      "imageSrc": "/images/team/john-doe.webp",
      "locations": ["summit-nj", "cherry-hill-nj", "hoboken-nj"]
    }
  ],
  "providers": [
    {
      "name": "Sarah Johnson",
      "credentials": "NP",
      "position": "Nurse Practitioner",
      "imageSrc": "/images/team/sarah-johnson.webp",
      "locations": ["summit-nj", "cherry-hill-nj", "hoboken-nj"]
    },
    {
      "name": "Emily Chen",
      "credentials": "PA-C",
      "position": "Physician Assistant",
      "imageSrc": "/images/team/emily-chen.webp",
      "locations": ["morristown-nj", "somerville-nj"]
    },
    {
      "name": "Maria Lopez",
      "credentials": "LE",
      "position": "Licensed Aesthetician",
      "imageSrc": "/images/team/maria-lopez.webp",
      "locations": ["summit-nj"]
    }
  ]
}
```

## Security Validation Rules (BLOCKING)

Before consuming any team data, the development skill MUST validate:

### PII Denylist Check

No sensitive fields may be present in the output. **HALT** if any key matches (case-insensitive):

**Denied fields:** `license`, `dea`, `npi`, `email`, `phone`, `ssn`

```bash
grep -i -E '"(license|dea|npi|email|phone|ssn)"' <team_data_path>
# Must return empty

grep -i -E '(license_number|dea_number|npi_number)' <team_data_path>
# Must return empty
```

### Safe Path Check on imageSrc

All `imageSrc` values must be safe local paths. **HALT** if any value matches:
- `https?:` (external HTTP/HTTPS)
- `//` (protocol-relative URLs)
- `data:` (data URIs)
- `javascript:` (script injection)
- `../` (path traversal)

```bash
grep -E '"imageSrc"\s*:\s*"(https?:|//|data:|javascript:|\.\./)"' <team_data_path>
# Must return empty
```

### Escribe CSV Exclusion

The `PROVIDERS by LOCATION - Escribe.csv` file contains clinical credentialing data (license numbers, DEA numbers, NPI). This file MUST NOT be read or consumed. Only the Master List CSV is a valid source.
