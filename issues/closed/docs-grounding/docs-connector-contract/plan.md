# Plan: docs-connector-contract

Debate off (`debate: "no"`); synthesized directly from brief + locked design.

## Decisions

- **D1 — One runnable contract block.** `connectors/context7.md` is rewritten around a single fenced `bash` block that is the connector's complete, runnable procedure: env-in (`LIBRARY`, `QUERY`, `VERSION`, optional `SOURCE_URL`, optional `CONTEXT7_API_KEY`), one JSON evidence object or `DOCS_UNAVAILABLE:<library>/<query>` on stdout, warnings on stderr, exit 0 always. Prose documents the contract; the bash block is what the criterion-5 test extracts and executes, so doc and test cannot drift. Exactly one `bash` fence in the file.
- **D2 — Inputs.** `library` (required), `query` (required, replaces `topic` everywhere including `fetch-docs.md`), `version` (required; the literal `latest` means "no constraint, prefer newest"), `source_url` (optional primary documentation page). All four are URL-encoded at the boundary via `curl -G --data-urlencode` (lesson 2026-09-12: raw interpolation into a query string retargets the request).
- **D3 — Source selection.** Search `GET /api/v2/libs/search?libraryName&query`. Pick the first result whose `versions[]` contains the requested version; else the first result. Version matching against the selected result's `versions[]`:
  - `version=latest` → pin the highest version entry (numeric-tuple compare, `sort -V` semantics) when `versions[]` is non-empty, else unversioned fetch.
  - exact entry present → fetch `GET /api/v2/context?libraryId=<id>/<entry>&query&type=txt`, `evidence_version=<entry>`.
  - `versions[]` non-empty, no exact → fetch `<id>/<nearest>` where nearest = highest entry ≤ requested by numeric-tuple compare, else lowest entry; `evidence_version=<entry>` (never the requested string).
  - `versions[]` empty + `source_url` → primary-URL path (D5), `evidence_version=unversioned`.
  - `versions[]` empty, no `source_url` → unversioned context fetch, `evidence_version=unversioned`.
- **D4 — Evidence block.** One JSON object on stdout: `{source_id, source_url, requested_version, evidence_version, fetched_at, excerpt}`. `source_id` = context7 library id including the version suffix when pinned (`/withastro/astro/astro_6.3.1`), or `primary` for the URL path. `source_url` = `https://context7.com<id>` or the fetched URL. `requested_version` echoes the input verbatim. `fetched_at` = `date -u +%Y-%m-%dT%H:%M:%SZ`. `excerpt` = the fetched text. Callers keep it in context; nothing is written to disk.
- **D5 — Primary-URL path.** `curl -fSL` the `source_url`; non-2xx after retry → `DOCS_UNAVAILABLE`. HTML-to-text is a documented sed pipeline: drop `script|style|nav|header|footer|form` blocks, strip tags, decode the named entity subset (`&amp; &lt; &gt; &quot; &#39; &nbsp;`), collapse blank lines. Reject as unavailable when the body smells like an error or login page (documented markers: `sign in|log in|password|404|not found` in title/first lines) or extraction yields empty text. This path exists because context7's index frequently carries `versions: []` (measured 2026-09-18: `/withastro/docs` and `/websites/astro_build_en` both empty).
- **D6 — Retry and auth.** Exactly one retry, only on curl transport failure (exit ≠ 0) or HTTP 429; the retry emits `WARN: retrying <library>/<query>` to stderr and honors `Retry-After` when present (cap documented). A second failure, any other HTTP error, or an unparseable/HTML body where JSON or text is required → `DOCS_UNAVAILABLE:<library>/<query>` on stdout plus a stderr warning naming the cause. `CONTEXT7_API_KEY` is sent as `Authorization: Bearer $CONTEXT7_API_KEY` only when set (API guide: all requests accept the header; unauthenticated search measured 200 today); the value is never logged.
- **D7 — `_principles.md`.** Gains a "Documentation lookup" section stating the single contract: `connectors/context7` is the only docs lookup, output is the D4 evidence block or `DOCS_UNAVAILABLE`, it never halts, and evidence lives in context for one run — no cache files, no workspace writes. The generic "Optional Caching" section keeps its rule for API connectors but drops the context7 example and gains one line: documentation evidence is never cached. The error table gains a pointer that the docs connector warns instead of halting.
- **D8 — MCP removal.** `.mcp.json` → `{"mcpServers":{}}`. `.claude/mcp-tools.json` → `"tools":{}` (registry file stays; `loadToolRegistry` and `validate-tool-budget` parse `mcp_tools` generically and need no change). `dev-build-astro/SKILL.md:310` loses the two-line `mcp_tools:` block. `whole-skill-default.md:222-227` replaces "query the astro-docs MCP tool" with a connector invocation (`library: astro`, `query: <topic>`, `version: <installed astro or latest>`). Fixture copies under `.claude/hooks/tests/fixtures/browser-policy/` are not touched — they are scanner fixtures, not live config.
- **D9 — `fetch-docs.md` consumes the contract.** `docs_to_fetch` entries carry `{library, query, version, source_url?, reason}`; GTM entries pass `version: "latest"`, the astro entry passes `version: "latest"` plus `source_url: https://docs.astro.build/en/guides/view-transitions/` (real versions arrive with docs-lookup-points' `docs:` declarations — noted, not built here). Invocation passes the new input names; success pushes `{library, query, evidence}` (the parsed block) into `fetched_docs`; a `DOCS_UNAVAILABLE` line pushes `{library, query, error: "DOCS_UNAVAILABLE"}` into `fetch_errors` with the existing WARN-and-continue behavior unchanged. Output template prints `source_id`/`evidence_version` per entry.
- **D10 — Test harness.** New `.claude/hooks/tests/context7-connector.test.ts` + `.claude/hooks/tests/fixtures/context7-connector/<scenario>/`. Per scenario the test extracts the D1 bash block from `context7.md`, writes it to a temp dir, `chmod 0755` (lesson 2026-09-13: `Bun.spawn` execve fails on 0644), and spawns it with a stub `curl` first on `PATH`. The stub is a generated bun script, `chmod 0755`, that reads the scenario's `requests.json` (ordered `{match, status|netfail, bodyFile, headers}` list), logs each request line to `requests.log`, and serves the next matching response — sequential entries model 429-then-success without extra machinery. Assertions parse stdout as JSON and check `requests.log` for retry counts and pinned ids.
- **D11 — Scenarios.** `exact-version` (versions `["astro_6.3.1","astro_5.9.0"]`, request `6.3.1` → pinned id, `evidence_version=astro_6.3.1`); `nearest-version` (request `6.0.0` → `evidence_version=astro_5.9.0`, never `6.0.0`); `primary-url` (versions `[]` + `source_url` → real Astro-guide-shaped HTML fixture → `source_id=primary`, `evidence_version=unversioned`, excerpt contains guide text, no tags); `unversioned-no-source` (versions `[]`, no `source_url` → unversioned context fetch); `rate-limit` (search 429 then 200 → one stderr WARN, two logged requests, evidence returned); `network-failure` (netfail twice → `DOCS_UNAVAILABLE`, exit 0); `error-body` (context returns `{"error":...}` JSON, or `source_url` returns login HTML → `DOCS_UNAVAILABLE`). Every case asserts no `HALT` and exit 0.
- **D12 — Live call.** Verification includes one real connector run (`LIBRARY=astro QUERY=routing VERSION=latest`) executed by the implementer; the report records only library, source id, evidence_version and outcome — the excerpt stays in context and is never committed (design exclusion).
- **D13 — Checksums last.** The new test `.ts` lands inside the checksummed hook tree; regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` as the final write (lesson 2026-09-13).
- **D14 — Open limitation.** HTML-to-text is a heuristic sed pipeline: a primary page that renders content client-side or wraps prose in the stripped elements yields a thin excerpt the connector cannot detect beyond the login/error markers. Accepted — the fallback is a warning path, not a correctness gate. Numeric-tuple "nearest" ignores prerelease labels.

## Read-first

- `.claude/skills/_shared/subroutines/connectors/context7.md` — whole file; HALT table :69-75, cache section :130-141, "no authentication" :146 all get replaced
- `.claude/skills/_shared/subroutines/connectors/_principles.md` — error table, `halt_on_error` mode, Optional Caching section, connector table
- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — invocation :90-101, error table :180-197
- `.mcp.json`, `.claude/mcp-tools.json` — entries to remove
- `.claude/skills/dev-build-astro/SKILL.md:305-315` and `subroutines/phases/whole-skill-default.md:220-230`
- `.claude/hooks/tests/browser-policy.test.ts` + `fixtures/browser-policy/` — fixture conventions; `default-browser-policy.test.ts` — scanner fixtures stay untouched
- `.claude/hooks/scripts/generate-checksums.ts`, `.claude/hooks/checksums.json` — tests/ is inside the checksummed tree
- `.claude/hooks/validation/validate-tool-budget.ts:47-90` — generic `mcp_tools` parsing, unaffected
- `.claude/skills/_shared/subroutines/README.md:32` — connector index line
- `issues/chart/docs-grounding/slots/map-B-item6.md` — measured API behavior, contract pitfalls
- `learnings/LESSONS.md` — shim chmod, `bun test` `./` prefix, artifacts in authoritative checkout, checksums last

## Interfaces

- Connector stdout: `{"source_id","source_url","requested_version","evidence_version","fetched_at","excerpt"}` or `DOCS_UNAVAILABLE:<library>/<query>`; stderr `WARN:` lines; exit 0.
- Connector env: `LIBRARY`, `QUERY`, `VERSION` (`latest` allowed), `SOURCE_URL` (optional), `CONTEXT7_API_KEY` (optional, Bearer header).
- `fetch-docs.md` entry shape: `{library, query, version, source_url?, reason}`; `fetched_docs[]` gains `evidence` (parsed block).

## Ordered checklist

1. `connectors/context7.md` — rewrite per D1-D6: frontmatter description, inputs table (`library`, `query`, `version`, `source_url`), the single bash block, evidence-block spec, version-matching rules, WARN-and-continue table replacing the HALT table, delete the cache section and the stale "no authentication" note → criterion 1
2. `connectors/_principles.md` — D7 edits → criterion 2
3. `.mcp.json`, `.claude/mcp-tools.json`, `dev-build-astro/SKILL.md:310`, `whole-skill-default.md:222-227` — D8 removals/replacement → criterion 3
4. `fetch-docs.md` — D9 entry shape, invocation, consumption, output template → criterion 4
5. `fixtures/context7-connector/<scenario>/` + `context7-connector.test.ts` — D10/D11 → criterion 5
6. `bun .claude/hooks/scripts/generate-checksums.ts` — last hook-tree write → D13
7. `bun test ./.claude/hooks/tests/context7-connector.test.ts` then `bun run hooks:parity && bun run contracts:verify` → criterion 5
8. One live connector call per D12; record metadata only in the implementation report → design exclusion

## Verification

- `bun test ./.claude/hooks/tests/context7-connector.test.ts` green — all D11 scenarios, each asserting exit 0, no `HALT`, and `evidence_version` never equal to `requested_version` on nearest/unversioned paths.
- `bun run hooks:parity && bun run contracts:verify` green (criterion 5); `bun run hooks:selftest` green via the new file living under `tests/`.
- `grep -rn "astro-docs\|svelte-docs" .mcp.json .claude/mcp-tools.json .claude/skills/dev-build-astro/` → no hits outside `tests/fixtures/browser-policy/` (criterion 3).
- `grep -n "HALT\|\.spec/connectors/cache" .claude/skills/_shared/subroutines/connectors/context7.md` → no hits (criterion 1).
- Live call per D12 returns a parseable evidence block for `astro`/`routing`/`latest`; report records metadata only.
- `git status` in the worktree shows no `issues/` artifacts; `plan.md`/`implementation/` live in the authoritative checkout only.
