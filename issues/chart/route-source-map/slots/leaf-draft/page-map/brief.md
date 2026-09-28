# Brief: page-map

## What
`dev-build-astro` writes `.page-map.json` at the project root: one entry per built route with the route, its data file, its template and the repo-relative source files it renders from. A build gate proves the map matches dist. `render-paragraph-coverage` pairs data files through the map, treats `content` reference strings as references, and extracts SECONDARY archetype copy.

## Why
`route-pairing.ts:15-29,61-68` pairs by final route segment, so `/botox-filler/claim-thank-you/` and `/hydrafacial/claim-thank-you/` halt `PAIRING_UNMATCHED_FILE`, although each data file declares its own `route`. `data-extractor.ts:78-83` reports `"content": "treatmentList"` as a missing paragraph and extracts nothing from form-error and 404 pages (#101). The changelog needs the same page-to-source facts (#98).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. A schema for `.page-map.json` lives in `dev-build-astro`: `{route, data_file: string|null, template: string|null, sources: string[]}` per entry, `sources` holding the route file plus the data and template files. Dynamic routes produce one entry per built route.
2. Page assembly records route-to-source bindings for static pages and collection-generated dynamic pages (`getCollection` and `entry.slug`, `page-assembly.md:173-175,242-255`). One deterministic writer builds `.page-map.json` from those bindings. Finalize installs the writer into the production build so every build refreshes the map. A post-build gate halts with a named code when a dist route has no entry, an entry has no dist route, or a declared data-file `route` differs from its entry. (B)
3. `route-pairing.ts` pairs each data file with the entry whose `data_file` it is. `coverage-core.ts` passes the project map to the pairing reader. The composition-maps lookup and the final-segment fallback in `pairOne` are removed, so the map is the only pairing source. A missing map halts with a named code. (both)
4. `data-extractor.ts` skips a `content` string that names a sibling structured object, and extracts SECONDARY archetype copy (form-error, 404, thank-you) outside `blocks[].content`.
5. Coverage fixtures under `bun run validators:verify-render-coverage-fixtures`, which invoke the real map writer before coverage: two nested routes sharing a final segment, a collection-based dynamic route with no top-level data `route` field, a `content` reference to a list, form-error and 404 copy. Gate negatives under a new `test:page-map` script in `package.json` running the map verifier with `--self-test`: a map missing a dist route, and a data file whose `route` disagrees with the map, each fail with a named error. (both)
6. The configured `checks` commands from `issues/config.yaml` pass.
