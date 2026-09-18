# Review B: docs-connector-contract

Base: `0bde7fe637326d74c36e718787f5623dc61b7549` · Reviewed head: `3693a324e` · Verdict: **nits**

## Criteria check

1. `context7.md` — inputs `library`/`query`/`version`/`source_url` documented; evidence block fields match the brief verbatim; WARN-and-continue table replaces the HALT table (no `HALT` in file); `curl -G --data-urlencode` encoding; version matching against selected result's `versions[]`; primary-URL path with sed HTML-to-text and login/error rejection; cache section gone; exactly one `bash` fence. PASS.
2. `_principles.md` — "Documentation lookup" section states the single contract and one-run rule; caching example de-context7'd with the never-cached line; error table points at the warn path. PASS.
3. `.mcp.json` `{"mcpServers":{}}`; `mcp-tools.json` `"tools":{}`; `SKILL.md` `mcp_tools` block gone; `whole-skill-default.md` invokes the connector. Grep: zero `astro-docs`/`svelte-docs` outside `tests/fixtures/browser-policy/` (scanner fixtures, correctly untouched). PASS.
4. `fetch-docs.md` — entries carry `{library, query, version, source_url?, reason}`; consumes the evidence block; `DOCS_UNAVAILABLE` → `fetch_errors`; error table still non-blocking. PASS.
5. `context7-connector.test.ts` extracts the doc's bash block and runs it against a stub `curl` (PATH shim, chmod 0755) across 7 scenarios: exact, nearest, primary-URL HTML, unversioned, 429-then-success, network failure, error JSON + login HTML. Each asserts exit 0, no HALT, `evidence_version` ≠ `requested_version` on fallback paths. PASS.

## Verification evidence

- `bun test ./.claude/hooks/tests/context7-connector.test.ts`: 10/10 pass (red 0/10 on the old doc).
- `bun run hooks:selftest`: 1473 pass, 0 fail. `bun run hooks:parity`: 14 pass. `bun run contracts:verify`: `contracts: ok` (pre-existing warns only). `bun run hooks:typecheck`: clean.
- Live call `LIBRARY=astro QUERY=routing VERSION=latest`: exit 0, `source_id=/withastro/docs`, `evidence_version=unversioned`, 3374-char excerpt; metadata only recorded.
- `checksums.json` regenerated and contains `tests/context7-connector.test.ts`; no `issues/` files on the branch.
- Independent sed check: same-line and multi-line `<script>`/`<style>` blocks are both stripped; unclosed block deletes to EOF (safe).

## Findings

- N1 (Nit): `_principles.md` "Optional Caching" gained a lowercase orphan line "documentation evidence is never cached." — reads as a fragment; cosmetic.
- N2 (Nit): search pick uses `endswith($req)` on version entries, so `astro_16.3.1` would satisfy a `6.3.1` request; bounded by numeric `extract_ver` equality at pin time and recorded in the report's limitations.
- N3 (Nit): `Retry-After` HTTP-date form unparsed (defaults 1s, numeric capped 5s); documented limitation, matches plan D6.
- N4 (Nit): `fetch-docs.md` passes `version: "latest"` for all entries; honest placeholder until `docs-lookup-points` supplies declared versions — noted in plan D9, not a defect.

No Fix findings: every criterion verified, all blocking checks green, no `issues/` artifacts on the branch, no mock-of-unit-under-test (the test executes the shipped bash block verbatim).
