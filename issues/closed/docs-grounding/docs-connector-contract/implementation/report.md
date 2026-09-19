# Implementation report: docs-connector-contract

Base: `0bde7fe637326d74c36e718787f5623dc61b7549` · Head: `3693a324e` on `docs-connector-contract` · Mode: subagents (2 sequential workers)

## Changed files and reasons

- `.claude/skills/_shared/subroutines/connectors/context7.md` — rewritten as the single docs-lookup contract: inputs `library`/`query`/`version`(`latest`)/`source_url`; one runnable bash block emitting the JSON evidence block or `DOCS_UNAVAILABLE:<library>/<query>`; version pinning (exact → nearest ≤ requested → primary URL on empty `versions[]` + `source_url` → unversioned); one warned retry on transport failure/429 with capped `Retry-After`; optional `Authorization: Bearer $CONTEXT7_API_KEY`; `curl -G --data-urlencode` encoding; HALT table, cache section and stale "no authentication" note removed (criterion 1, D1–D6).
- `.claude/skills/_shared/subroutines/connectors/_principles.md` — "Documentation lookup" section: single contract, warn-never-halt, evidence in context for one run; caching example de-context7'd + "documentation evidence is never cached"; error table points at the docs connector's warn path (criterion 2, D7).
- `.mcp.json` — `{"mcpServers":{}}`; `.claude/mcp-tools.json` — `"tools":{}` (criterion 3, D8).
- `.claude/skills/dev-build-astro/SKILL.md` — `mcp_tools:` block removed; `subroutines/phases/whole-skill-default.md` — lookup guidance now invokes `connectors/context7` (criterion 3, D8).
- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — entries carry `{library, query, version, source_url?, reason}`; consumes the evidence block; `DOCS_UNAVAILABLE` → `fetch_errors`; template prints `source_id`/`evidence_version` (criterion 4, D9).
- `.claude/hooks/tests/context7-connector.test.ts` + `fixtures/context7-connector/` (7 scenarios, 21 files) — extracts the doc's bash block, stubs `curl` via PATH shim (chmod 0755), asserts per scenario (criterion 5, D10–D11).
- `.claude/hooks/checksums.json` — regenerated last (D13).

## Commands run

- `bun test ./.claude/hooks/tests/context7-connector.test.ts` — red 0/10 on old doc, green 10/10 after rewrite (worker 1, report-1.md).
- `bun run hooks:selftest` — 1473 pass, 0 fail (includes the new file).
- `bun run hooks:parity` — 14 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (24 pre-existing warns in test-audit-backlink-portfolio, untouched).
- `bun run hooks:typecheck` — clean.
- Criterion-3 greps: no `astro-docs`/`svelte-docs` outside `tests/fixtures/browser-policy/`; no `topic` left in fetch-docs.md; no `HALT`/`.spec/connectors/cache` in context7.md.
- Live call (D12): extracted block run with `LIBRARY=astro QUERY=routing VERSION=latest` → exit 0, `source_id=/withastro/docs`, `evidence_version=unversioned` (index `versions:[]`), `fetched_at=2026-09-18T11:32:46Z`, excerpt 3374 chars. Metadata only; excerpt not persisted.

Worker reports: `implementation/report-1.md`, `implementation/report-2.md`.

## Known limitations

- HTML-to-text is a heuristic sed pipeline; client-rendered primary pages yield thin excerpts beyond the login/error markers (plan D14).
- "Nearest" version ignores prerelease labels (numeric-tuple `sort -V` only).
- Search result pick uses suffix match on version entries (`16.3.1` could shadow `6.3.1`); single-result fixtures unaffected.
- `Retry-After` HTTP-date form not parsed; defaults to 1s, numeric capped at 5s.
- `fetch-docs.md` passes `version: "latest"` for all entries; declared versions arrive with sibling leaf `docs-lookup-points`.

## Unverified criteria

None. Criteria 1–5 verified by the commands above.
