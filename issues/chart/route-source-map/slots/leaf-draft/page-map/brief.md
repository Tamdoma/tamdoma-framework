# Brief: page-map

## What
`dev-build-astro` writes `.page-map.json` at the project root: one entry per built route with the route, its data file, its template and the repo-relative source files it renders from. A build gate proves the map matches dist. `render-paragraph-coverage` pairs data files through the map, treats `content` reference strings as references, and extracts SECONDARY archetype copy.

## Why
`route-pairing.ts:15-29,61-68` pairs by final route segment, so `/botox-filler/claim-thank-you/` and `/hydrafacial/claim-thank-you/` halt `PAIRING_UNMATCHED_FILE`, although each data file declares its own `route`. `data-extractor.ts:78-83` reports `"content": "treatmentList"` as a missing paragraph and extracts nothing from form-error and 404 pages (#101). The changelog needs the same page-to-source facts (#98).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. A schema for `.page-map.json` lives in `dev-build-astro`: `{route, data_file: string|null, template: string|null, sources: string[]}` per entry, `sources` holding the route file plus the data and template files. Dynamic routes produce one entry per built route.
2. A deterministic `dev-build-astro` script writes the map during page assembly finalize from route files, template imports and each data file's `route` field. A verification gate halts with a named code when a dist route has no entry, an entry has no dist route, or a data file's `route` differs from its entry.
3. `route-pairing.ts` pairs each data file with the entry whose `data_file` it is. A missing map halts with a named code.
4. `data-extractor.ts` skips a `content` string that names a sibling structured object, and extracts SECONDARY archetype copy (form-error, 404, thank-you) outside `blocks[].content`.
5. New fixtures under `bun run validators:verify-render-coverage-fixtures`: two nested routes sharing a final segment, a `content` reference to a list, form-error and 404 copy. Negative cases: a map missing a dist route, and a data file whose `route` disagrees with the map, each fail with a named error.
6. The configured `checks` commands from `issues/config.yaml` pass.
