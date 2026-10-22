# Build Providers File

## Purpose

Run the deterministic build script over the observations file and verify `providers.json` exists and validates. The script owns all ranking math and all halt codes; this subroutine passes handoff inputs through unchanged.

## Procedure

1. When the handoff carries `operator_ranking`, write that object verbatim to a scratch file (for example `mktemp`) so it can be passed by path. The object must carry a nonblank `label`; a missing or blank one halts `PROVIDERS_SCHEMA_INVALID`.
2. Run from the skill directory:

```bash
bun scripts/build-providers.ts \
  --network-config <network_config_path> \
  --observations <output_path>/provider-observations.json \
  --output-dir <output_path> \
  --min-providers <min_providers> \
  --operator-ranking <scratch path>
```

Omit `--min-providers` when the handoff omits `min_providers` (script default is 12). Omit `--operator-ranking` when the handoff omits `operator_ranking`.

3. Exit code 0 means the script wrote `<output_path>/providers.json` after validating it against `schemas/providers.schema.json`.
4. Exit code 1 is a halt: stderr carries `HALT: <CODE>: <detail>` with `CODE` one of `CLIENT_NOT_RANKABLE`, `PROVIDER_SEARCH_INSUFFICIENT`, `PROVIDERS_SCHEMA_INVALID`, `PROVIDERS_GBP_INVALID` (a non-null `google_business_profile` value that is neither a `https://www.google.com/maps/place/...` URL nor a `https://www.google.com/maps/search/?` URL with `api=1` and nonempty `query` and `query_place_id`; detail names the provider and value, and the remedy is a corrected or `null` observation). A refusal whose remedy is a corrected agent-written observation, pool or provider record (for example the corrected-or-`null` observation remedy on `PROVIDERS_GBP_INVALID`, or a bad value the same skill wrote) returns to the step of this skill that wrote it under the repair rule at `common-boilerplate.md#halt-protocol`, and this step reruns after the repair; ranking decisions and genuine sourcing shortages (`CLIENT_NOT_RANKABLE`, `PROVIDER_SEARCH_INSUFFICIENT`) still stop. Surface the stderr line and any stdout comparison table verbatim, both on the returned finding and on the refusal after the bound is spent.
5. Exit code 2 is a CLI usage error: surface stderr verbatim and stop.
6. On success, confirm `<output_path>/providers.json` exists and parses as JSON.

## Output

Return the providers file path plus the script's stdout line, or the verbatim halt output.
