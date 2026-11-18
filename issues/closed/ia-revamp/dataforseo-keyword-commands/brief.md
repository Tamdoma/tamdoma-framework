# Brief: dataforseo-keyword-commands

## What

Two thin commands in `integrations/dataforseo/commands/`, built like `business-info.ts` (same `--input <tasks.json> --out <dir> --max-cost <usd>` contract, one `runPaidBatch` call, an allowed-field list, registered in `index.ts`, `config.yaml` and the README): (A,B,C,D)

- `keyword-ideas`: `POST keywords_data/google_ads/keywords_for_keywords/live`; each task holds up to 20 seed keywords, `location_code` (or canonical `location_name`) and `language_code`; saves the raw response and a manifest with cost; each idea keeps its `search_volume`.
- `search-volume`: `POST keywords_data/google_ads/search_volume/live`, exact phrases, same location fields; saves the raw response and manifest.

Coordinates are refused, since the endpoint documents country-level data for them.

## Why

The keyword research phase needs search terms and volume per office area. No keyword-ideas or volume command exists (page-selection K3; proofs P34, P35).

## Done-criteria

1. `keyword-ideas` run with three Buffalo seeds at location 1022764 saves the response with each idea's volume and a manifest with the call cost; the recording of one real call is committed and replays through the command in the integration tests. (A,B,C,D)
2. `search-volume` run with three region phrases at location 21167 saves the response with null volumes kept as null and a manifest with cost; the recording is committed and replays the same way. (A,B,C,D)
3. More than 20 seeds, a missing location or a coordinate location is refused before any request is sent.
4. Both commands run through the integration's entry and are listed by its registry, and the integration's existing tests pass with them. (A,B,C,D)
