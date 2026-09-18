# Brief: docs-connector-contract

## What
`connectors/context7.md` becomes the framework's single documentation-lookup contract: input `library`, `query`, `version` (requested), optional `source_url`; output one evidence block `{source_id, source_url, requested_version, evidence_version: <version>|unversioned, fetched_at, excerpt}` or `DOCS_UNAVAILABLE:<library>/<query>` as a warning. It never halts. It fetches context7 first and the given primary URL when the index has no matching version, parsing supported primary documentation HTML into sourced text. One warned retry on network or 429. `CONTEXT7_API_KEY` is sent when present. `.mcp.json` loses `astro-docs` and `svelte-docs`, and `dev-build-astro/SKILL.md:310` loses `mcp_tools`.

## Why
Three disconnected lookup mechanisms exist: a curl connector with one caller whose return shape the caller does not consume, an MCP server used as advice, and a broken Windows-only MCP entry. The connector halts while its caller continues, has no version input, and picks the first search result (operator note, 2026-09-18).

## Done-criteria
1. `context7.md` documents the inputs, the evidence block, the WARN-and-continue rule replacing the HALT table (:35-49,69-75), URL-encoding of parameters, version matching against the selected source's actual version, the primary-URL path with HTML-to-text extraction for documentation pages and rejection of error or login pages returned where the context7 API contract requires JSON or text; the optional cache section (:130-141) is removed.
2. `connectors/_principles.md` states the single lookup contract and that evidence lives in context for one run.
3. `.mcp.json` no longer declares `astro-docs` or `svelte-docs`; `.claude/mcp-tools.json:4-15`, `dev-build-astro/SKILL.md:310` and `whole-skill-default.md:222-227` no longer reference them.
4. `arch-create-analytics-config/subroutines/api/fetch-docs.md` consumes the evidence block (:95-101) and its error table (:180-197) matches the connector.
5. A scripted test under `.claude/hooks/tests` or the connector's fixture directory runs the connector's shell steps against recorded responses: exact version, nearest version, no version with a real primary-guide HTML fixture, 429 then success, network failure, API error or login HTML body; each yields the documented evidence or warning, none halts; nearest or unversioned evidence is never labelled as the requested version. `bun run hooks:parity && bun run contracts:verify` pass.

