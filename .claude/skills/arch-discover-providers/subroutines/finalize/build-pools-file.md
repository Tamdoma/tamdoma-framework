# Build Pools File

## Purpose

Preflight the frozen pool and citation files with `build-pools.ts --check` before any search session, then, after the session writes `pool-observations.json`, build `pools/` plus `citations.json`. The script owns every check and halt code; this subroutine surfaces halts verbatim and never patches observations or frozen files.

## Procedure

1. Preflight, before any WebSearch session writes pool or citation data. Run from the skill directory:

```bash
bun scripts/build-pools.ts --check \
  --network-config <network_config_path> \
  --output-dir <output_path>
```

Obey the exit-code trio:

- Exit 0, stdout `OK <n> files pass`: every expected frozen file exists and validates. Run no session and write nothing; the skill completes with every `00-network` byte unchanged.
- Exit 1, stderr `HALT: <CODE>: <detail>`: partial or invalid frozen state. `FROZEN_POOLS_INVALID` names the file plus the failed rule (missing file, parse failure, schema, vocabulary, uniqueness, size below need, or source rule); `POOLS_SCHEMA_INVALID` reports a config failure. Surface the stderr line verbatim, halt, and write nothing. Frozen pools are never regenerated because a new draw would move planned slugs.
- Exit 3, stdout `EMPTY`: no file under `<output_path>/pools/` and no `<output_path>/citations.json`. Continue to the search session, then run the build below.

2. Build, after `<output_path>/pool-observations.json` exists. Run from the skill directory:

```bash
bun scripts/build-pools.ts \
  --network-config <network_config_path> \
  --observations <output_path>/pool-observations.json \
  --output-dir <output_path>
```

3. Exit code 0 means the script validated the observations against `schemas/pool-observations.schema.json`, built every needed pool file, ran all checks before any write, and wrote `<output_path>/pools/` plus `<output_path>/citations.json`, printing `wrote <path>` per file.
4. Exit code 1 is a halt: stderr carries `HALT: <CODE>: <detail>` with `CODE` one of `POOLS_SCHEMA_INVALID` (observations or pool-file shape, vocabulary, uniqueness, empty-file, or source failures) or `POOL_COUNT_INSUFFICIENT` (`<label>: have <n> need <m>` where the label names the pool, for example `slug pool <page_kind>/<route_key>`). Surface the halt verbatim. The only remedy for `POOL_COUNT_INSUFFICIENT` is additional sourced entries covering the named key in `pool-observations.json` followed by a build rerun; never hand-edit observations counts or frozen files and never retry unchanged.
5. Exit code 2 is a CLI usage error: surface the usage line plus error verbatim and stop.
6. On success, confirm `<output_path>/pools/` and `<output_path>/citations.json` exist and parse as JSON.

## Output

Return the preflight verdict plus, after a build, the script's `wrote` lines, or the verbatim halt output.
