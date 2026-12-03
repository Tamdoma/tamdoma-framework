# Build Providers File

## Purpose

Run the deterministic build script over the observations file and verify `providers.json` exists and validates. The script owns all ranking math and all halt codes; this subroutine passes handoff inputs through unchanged.

## Procedure

1. When the handoff carries `operator_ranking`, write that object verbatim to `<output_path>/operator-ranking.json` with the Write tool so it can be passed by path. The object must carry a nonblank `label`; a missing or blank one halts `PROVIDERS_SCHEMA_INVALID`.
2. Run from the repo root:

```bash
bun .claude/skills/arch-discover-providers/scripts/build-providers.ts \
  --network-config <network_config_path> \
  --observations <output_path>/provider-observations.json \
  --output-dir <output_path> \
  --min-providers <min_providers> \
  --operator-ranking <output_path>/operator-ranking.json
```

The script reads the exclusion list itself from `excluded-providers.json` beside the network folders, resolved from `--network-config`; there is no flag for it. The script also carries a read-only `--check` mode used by the SKILL.md step-2 preflight; it never writes `providers.json`, and routing on its exit codes lives there.

Omit `--min-providers` when the handoff omits `min_providers`; the flag is optional with no default, and the build halts below the count only when it is provided. Omit `--operator-ranking` when the handoff omits `operator_ranking`; both build and preflight then use `<output_path>/operator-ranking.json` when present. An explicit ranking path takes precedence.

3. Exit code 0 means the script wrote `<output_path>/providers.json` after validating it against `schemas/providers.schema.json`. Before the `wrote` line it prints one `excluded <city>: <name> (<website>) by domain|name <value>` line per dropped business.
4. Exit code 1 is a halt: stderr carries `HALT: <CODE>: <detail>` with `CODE` one of `CLIENT_NOT_RANKABLE`, `PROVIDER_SEARCH_INSUFFICIENT`, `PROVIDERS_SCHEMA_INVALID`, `EXCLUDED_PROVIDER_IS_CLIENT` (an `excluded-providers.json` entry matches the network's own client; the remedy is an operator edit of `excluded-providers.json`, so it stops and is not a skill-written record repair), `PROVIDERS_GBP_INVALID` (a non-null `google_business_profile` value that is neither a `https://www.google.com/maps/place/...` URL nor a `https://www.google.com/maps/search/?` URL with `api=1` and nonempty `query` and `query_place_id`; detail names the provider and value, and the remedy is a corrected or `null` observation), `PROVIDER_MAPS_READ_MISSING` (a review-city observation carries no `maps_read`; detail names the city and provider) and `PROVIDER_MAPS_READ_INVALID` (the record's fields contradict its outcome — a `profile` `url` outside the GBP form, a Google field's `source_url` off the read `url`, a null value under `profile`, or a non-null Google field under `no_listing`; detail names the city, provider, and field). A refusal whose remedy is a corrected agent-written observation, pool or provider record (for example the corrected-or-`null` observation remedy on `PROVIDERS_GBP_INVALID`, a corrected or re-read observation on `PROVIDER_MAPS_READ_MISSING`/`PROVIDER_MAPS_READ_INVALID`, or a bad value the same skill wrote) returns to the step of this skill that wrote it under the repair rule at `common-boilerplate.md#halt-protocol`, and this step reruns after the repair; ranking decisions, genuine sourcing shortages and the operator-owned exclusion list (`CLIENT_NOT_RANKABLE`, `PROVIDER_SEARCH_INSUFFICIENT`, `EXCLUDED_PROVIDER_IS_CLIENT`) still stop. Surface the stderr line and any stdout comparison table verbatim, both on the returned finding and on the refusal after the bound is spent.
5. Exit code 2 is a CLI usage error: surface stderr verbatim and stop.
6. On success, confirm `<output_path>/providers.json` exists and parses as JSON.

## Output

Return the providers file path plus the script's stdout line, or the verbatim halt output.
