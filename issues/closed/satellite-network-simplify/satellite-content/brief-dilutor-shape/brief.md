# Brief: brief-dilutor-shape

## What
`write-satellite-content/scripts/prepare-briefs.ts` writes each dilutor in a page brief as exactly `{url, title}`, dropping plan's provenance fields (`source`, `verified_at`). Before writing any brief, content-prep validates it against `write-satellite-content/data/page-brief.schema.json`. An invalid brief halts content-prep with a typed error naming the site, slug and schema path, and no brief or manifest is written.

## Why
live-replay's live run failed at content-writing. Plan writes `04-content/dilutors.json` entries as `{url, title, source, verified_at}`. `prepare-briefs.ts:646` copies them verbatim into briefs, and the brief schema allows only `{url, title}` with `additionalProperties: false`. content-prep never validates its output, so it exits 0, and every content-writing worker then fails with `ASSEMBLY_BRIEF_SCHEMA_INVALID` before writing a page. The reproduction is in `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #2.

## Done-criteria
1. Briefs written by `prepare-briefs.ts` carry dilutors as exactly `{url, title}` when the input `dilutors.json` entries also carry `source` and `verified_at`.
2. `prepare-briefs.ts` validates every brief against `page-brief.schema.json` before writing, loading the schema the same way `assemble-page.ts` does (no second copy of the schema). A failure halts with a typed error naming site, slug and the failing schema path, and writes nothing.
3. Tests: a `dilutors.json` fixture with provenance fields yields schema-valid briefs, and a forced invalid brief halts with the named error and no write.
4. The satellite fixture network's content-prep output passes `assemble-page.ts` brief validation with plan's real provenance-stamped dilutors.
5. The write-satellite-content tests, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck` and `bun run framework:verify` pass.
