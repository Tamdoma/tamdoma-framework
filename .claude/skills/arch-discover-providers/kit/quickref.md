---
version: "0.1.0"
skill: arch-discover-providers
---

# Discover Providers Quick Reference

## Invocation

One handoff JSON path as `$ARGUMENTS`. Required inputs: `network_config_path` (the satellite-network config) and `output_path` (the `00-network` directory). Optional: `min_providers` (integer, default 12, per city, counting the client) and `operator_ranking` (`{criterion, direction, evidence}`, one evidence entry per provider in every geography).

## Flow

`discovery/search-providers` writes `<output_path>/provider-observations.json`; `finalize/build-providers-file` runs `bun scripts/build-providers.ts` which writes `<output_path>/providers.json`. The skill does no ranking math; the script owns ordering, evidence, and every halt.

## Search

Query template per distinct `review_or_comparison` `target_city`:

```text
<client.industry> in <target_city>
```

Gather at least `min_providers` providers per city including exactly one client record named `client.name`. Every field is `{value, source_url, observed_at}`; unsourced facts are dropped; unavailable rating or review count is `null`, never invented.

## Inactive path

No `review_or_comparison` site means no WebSearch: write `observations: []` and the script emits `providers.json` with `active: false` and `geographies: []`.

## Halts

All halts print `HALT: <CODE>: <detail>` on stderr from the script; surface them verbatim.

| Code | Cause |
|---|---|
| `CLIENT_NOT_RANKABLE` | Client missing, tied, or not strictly first under the ranking criterion; a comparison table prints on stdout |
| `PROVIDER_SEARCH_INSUFFICIENT` | A review city has fewer than `min_providers` observations |
| `PROVIDERS_SCHEMA_INVALID` | Observations, config, or output fails schema or invariant validation |

## Quick checks

| Check | Pass condition |
|---|---|
| Cities | one geography per distinct review-site `target_city` |
| Client | exactly one provider named `client.name` per city, `order[0]` is the client |
| Sourcing | every ranked or printed field carries `source_url` + `observed_at` |
| Inactive | no review sites produces `active: false`, `geographies: []` |
