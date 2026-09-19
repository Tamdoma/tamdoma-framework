# Brief 1: context7 connector contract + scripted test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract`. All paths below are relative to it. Read `ponytail.md` in this skill folder before editing.

## 1. Goal

Rewrite `.claude/skills/_shared/subroutines/connectors/context7.md` into the framework's single documentation-lookup contract (plan D1–D6) and prove it with a scripted test (D10–D11) that executes the doc's own bash block against recorded responses.

## 2. Acceptance criteria

1. `context7.md` documents inputs `library`, `query`, `version` (required; literal `latest` = no constraint), optional `source_url`; output is one JSON evidence block `{source_id, source_url, requested_version, evidence_version, fetched_at, excerpt}` or `DOCS_UNAVAILABLE:<library>/<query>`; it never halts (no `HALT` anywhere); exactly one fenced `bash` block contains the complete runnable procedure.
2. The bash block: reads `LIBRARY`, `QUERY`, `VERSION`, `SOURCE_URL`, `CONTEXT7_API_KEY` from env; URL-encodes all query params via `curl -G --data-urlencode`; sends `Authorization: Bearer $CONTEXT7_API_KEY` only when set; one retry only on curl transport failure or HTTP 429 (stderr `WARN:` line, honor `Retry-After` capped); emits the evidence JSON on stdout or `DOCS_UNAVAILABLE:<library>/<query>` on stdout with a stderr warning; exit 0 always.
3. Version matching against the selected search result's `versions[]`: `latest` → highest entry (numeric-tuple compare) when non-empty else unversioned; exact entry → fetch `libraryId=<id>/<entry>`; non-empty without exact → nearest = highest entry ≤ requested else lowest; empty + `source_url` → primary-URL path; empty without `source_url` → unversioned fetch. `evidence_version` is the matched entry or `unversioned`, never the requested string. Search picks the first result whose `versions[]` contains the requested version, else the first result.
4. Primary-URL path: `curl -fSL`; sed pipeline drops `script|style|nav|header|footer|form` blocks, strips tags, decodes `&amp; &lt; &gt; &quot; &#39; &nbsp;`, collapses blank lines; rejects (→ `DOCS_UNAVAILABLE`) on non-2xx after retry, login/error markers (`sign in|log in|password|404|not found` in title or first lines), or empty extraction. `source_id=primary`, `source_url`=fetched URL, `evidence_version=unversioned`.
5. `.claude/hooks/tests/context7-connector.test.ts` extracts the bash block from `context7.md`, writes it + a stub `curl` (bun script) into a temp dir under `.temp/`, `chmod 0755` both, spawns the script with the stub first on `PATH`, and asserts per scenario. Stub reads the scenario's `requests.json` (ordered `{match, status|netfail, bodyFile, headers}` entries), logs each request line to `requests.log`, serves the first matching unconsumed response; `netfail` exits 6. Stub handles `-G --data-urlencode` (appends encoded params to URL), `-H`, `-o`, `-f` (exit 22 on status ≥ 400), `-w` (append status), `-s/-S/-L`.
6. Scenarios under `.claude/hooks/tests/fixtures/context7-connector/`: `exact-version` (versions `["astro_6.3.1","astro_5.9.0"]`, request `6.3.1` → `source_id=/withastro/astro/astro_6.3.1`, `evidence_version=astro_6.3.1`); `nearest-version` (request `6.0.0` → `evidence_version=astro_5.9.0`); `primary-url` (versions `[]` + `source_url` → real Astro-guide-shaped HTML fixture → `source_id=primary`, `unversioned`, excerpt has guide text, no tags); `unversioned-no-source` (versions `[]`, no `source_url` → unversioned context fetch); `rate-limit` (search 429 then 200 → one WARN, two logged requests, evidence returned); `network-failure` (netfail twice → `DOCS_UNAVAILABLE`, exit 0); `error-body` (context returns `{"error":...}` JSON → `DOCS_UNAVAILABLE`; `source_url` returning login HTML → `DOCS_UNAVAILABLE`). Every case asserts exit 0 and no `HALT`.
7. `bun test ./.claude/hooks/tests/context7-connector.test.ts` green (note the `./` prefix — bare path is a name filter that runs zero tests).

## 3. Read-first list

- `.claude/skills/_shared/subroutines/connectors/context7.md` — current doc; HALT table :69-75, cache :130-141, "no authentication" :146 all replaced
- `.claude/hooks/tests/browser-policy.test.ts` — fixture-loading test conventions
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — temp-dir + shim pattern (chmod after writeFile)
- `learnings/LESSONS.md` in the registered checkout — shim chmod, `bun test` `./` prefix
- Live API facts (measured 2026-09-18): `GET /api/v2/libs/search?libraryName&query` → `{results:[{id,versions[],...}]}`; `GET /api/v2/context?libraryId&query&type=txt` → text or `{"error","message"}`; version pin = `<id>/<entry>`; auth = `Authorization: Bearer` header

## 4. Change list and needed interfaces

- Rewrite `.claude/skills/_shared/subroutines/connectors/context7.md` (frontmatter `description` updated; keep `name`/`type`/`version`).
- New `.claude/hooks/tests/context7-connector.test.ts`.
- New `.claude/hooks/tests/fixtures/context7-connector/<scenario>/{requests.json,<body files>}`.
- Do NOT regenerate `checksums.json` — B does that last.

## 5. Do-not, reasons and exceptions

- Do not touch `_principles.md`, `.mcp.json`, `mcp-tools.json`, `fetch-docs.md`, `dev-build-astro/*` — brief 2 owns them; parallel edits would collide.
- Do not add a helper script or new dependency — the contract is one self-contained bash block using `curl`, `jq`, `sed`, `grep`, `sort`, `date` only.
- Do not write cache files or workspace artifacts — evidence lives in context for one run (locked design).
- Do not weaken a criterion or invent a second bash fence — the test extracts exactly one; a conflict returns a mismatch with evidence to B, whose exception is a revised brief.
- Restated: scope stays in the three owned paths; contract stays warn-never-halt; any blocker returns a mismatch, not a workaround.

## 6. Ordered steps

1. Write the test file + all seven scenario fixtures first; run `bun test ./.claude/hooks/tests/context7-connector.test.ts` against the OLD `context7.md` — expect red (no bash block / extraction fails). Paste the red output.
2. Rewrite `context7.md` per criteria 1–4.
3. Run the test until green; iterate on the bash block, not the assertions, unless an assertion contradicts a criterion (then mismatch).
4. Sanity-run the extracted block once manually with the stub for `rate-limit` to eyeball `requests.log` ordering.

Advisory size: ~10 files (1 rewrite + 1 test + ~8 fixture files), under 40 turns.

## 7. Commands

`bun test ./.claude/hooks/tests/context7-connector.test.ts`

## 8. Done-when, evidence and report

All criteria verified; red-then-green output pasted; fixture paths listed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
