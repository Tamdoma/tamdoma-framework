---
name: arch-discover-providers
description: Builds the frozen provider dossier for a satellite network's review_or_comparison sites. WebSearch gathers local providers per target city with Google rating, review count, website, and source-cited facts, then build-providers.ts ranks each geography with the client strictly first or halts. Writes provider-observations.json and providers.json under 00-network.
version: "0.1.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash, WebSearch
output-type: artifact
workspace: architecture
context: fork
allowed-tools: [Read, Write, Bash, WebSearch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: network_config_path
      type: path
      description: "Path to the satellite-network config JSON with network_id, client, and sites"
    - key: output_path
      type: path
      description: "Path to the network's 00-network directory; both artifacts are written here"
  optional:
    - key: min_providers
      type: integer
      default: 12
      description: "Minimum providers per review city, counting the client."
    - key: operator_ranking
      type: object
      description: "Operator-supplied ranking override: criterion, direction, and one evidence entry per provider in every geography"
produces:
  - key: providers_path
    output_path_pattern: "/seo/satellite-network/[network_id]/00-network/providers.json"
    format: json
    description: "Frozen provider dossier with per-city providers and ranking"
  - key: observations_path
    output_path_pattern: "/seo/satellite-network/[network_id]/00-network/provider-observations.json"
    format: json
    description: "Raw sourced provider observations written by the search step"
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - discovery/search-providers
    - finalize/build-providers-file
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS"`


# Discover Providers

## Purpose

Produce the network-level provider dossier once per network. The search step gathers sourced provider observations for each distinct `review_or_comparison` target city; the build step freezes them into `providers.json` with a per-city ranking that places the client strictly first or halts. The skill does no ranking math itself.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `discovery/search-providers` | Collect sourced provider observations per review city via WebSearch, or emit empty observations when no review site exists. | Every invocation; runs first. | ordered-only | network_config_path, output_path, min_providers | provider-observations.json |
| `finalize/build-providers-file` | Run build-providers.ts with the handoff inputs, surface halts verbatim, verify providers.json. | Every invocation; runs after search. | ordered-only | network_config_path, output_path, min_providers, operator_ranking | providers.json or a halt |

When the resolved route carries no entries, use `handoff.objective` plus resolved `handoff.inputs.*` to run the whole-skill path in this order: `discovery/search-providers`, then `finalize/build-providers-file`. Halt with `NEEDS_CLARIFICATION` when the handoff does not identify the required inputs or output path.

## Dispatch

Read the handoff JSON from `$ARGUMENTS` before any other operation. Validate `$schema: handoff-v1`, resolve `handoff.inputs.network_config_path` and `handoff.inputs.output_path`, and record the chosen subroutine plan in the execution log. A resolved route with entries executes exactly in array order; a resolved route with no entries delegates to the whole-skill path above.

## Input Rules

Required inputs are `network_config_path` and `output_path`. Optional inputs are `min_providers` (default 12) and `operator_ranking`. Do not search for missing inputs, invent provider records, or adjust ranking inputs; pass `min_providers` and `operator_ranking` through to the script unchanged.

## Process

1. Load and validate the handoff, then read the network config at `network_config_path`.
2. Execute `discovery/search-providers`: collect the distinct `target_city` of `review_or_comparison` sites; with none, write empty observations and skip WebSearch; otherwise search `<client.industry> in <target_city>` per city and write `provider-observations.json` to `output_path`.
3. Execute `finalize/build-providers-file`: run `bun scripts/build-providers.ts` with the handoff inputs, surface any `HALT: <CODE>: <detail>` verbatim, and verify `providers.json` exists.
4. Write the execution log requested by the handoff.

## Output

Write both artifacts under `output_path`:

- `provider-observations.json`: `network_id` plus one sourced observation per provider per review city.
- `providers.json`: `_schema_version`, `network_id`, `active`, `client`, and one geography per review city with providers and ranking; `active: false` with `geographies: []` when no review site exists.

## Validation Checklist

Before completing, verify:

- Handoff was loaded before reading inputs or writing output.
- All required inputs were present and resolved from the handoff.
- WebSearch ran only when at least one `review_or_comparison` site exists.
- Every observation field and fact carries `source_url` and `observed_at`; no value was invented.
- Each review city has at least `min_providers` observations including exactly one client record.
- `min_providers` and `operator_ranking` reached the script unchanged.
- Any script halt was surfaced verbatim with its code, detail, and comparison table.
- `provider-observations.json` and `providers.json` exist under `output_path`.
- The execution log exists on disk.
